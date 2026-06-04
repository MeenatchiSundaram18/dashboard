"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Col, Input, Row, Table } from "reactstrap";
import { RiArrowLeftLine } from "react-icons/ri";
import I18NextContext from "@/helper/i18NextContext";
import Loader from "@/components/commonComponent/Loader";
import {
  useModelsOfTypeQuery,
  useOrderDetailsQuery,
  useOrderGrantRefundCreateMutation,
  useRefundSettingsQuery,
} from "@/utils/graphql/generated/hooks";
import { formatMoney, getActionError, toPositiveNumber } from "./orderActionUtils";

const getLineUnitAmount = (line) => line?.unitPrice?.gross?.amount || 0;

const getLineTotal = (line, quantity) => getLineUnitAmount(line) * toPositiveNumber(quantity);

const OrderRefundPage = ({ updateId }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const orderId = decodeURIComponent(updateId);
  const [lineQuantities, setLineQuantities] = useState({});
  const [lineReasons, setLineReasons] = useState({});
  const [includeShipping, setIncludeShipping] = useState(false);
  const [manualAmount, setManualAmount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [reasonReferenceId, setReasonReferenceId] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const { data, loading } = useOrderDetailsQuery({
    variables: { id: orderId },
    fetchPolicy: "cache-and-network",
  });
  const { data: refundSettingsData } = useRefundSettingsQuery();
  const reasonReferenceType = refundSettingsData?.refundSettings?.reasonReferenceType;
  const { data: reasonModelsData, loading: reasonModelsLoading } = useModelsOfTypeQuery({
    variables: { pageTypeId: reasonReferenceType?.id || "" },
    skip: !reasonReferenceType?.id,
  });
  const [createRefund, createRefundState] = useOrderGrantRefundCreateMutation();
  const order = data?.order;
  const reasonOptions = useMemo(
    () =>
      [...(reasonModelsData?.pages?.edges || [])]
        .map((edge) => edge.node)
        .filter(Boolean)
        .sort((first, second) => first.title.localeCompare(second.title)),
    [reasonModelsData],
  );

  const refundableLines = useMemo(() => order?.lines || [], [order]);
  const chargedTransactions = useMemo(
    () => order?.transactions?.filter((transaction) => transaction.chargedAmount?.amount > transaction.refundedAmount?.amount) || [],
    [order],
  );
  const selectedTransactionId = transactionId || chargedTransactions[0]?.id || "";

  const selectedProductsValue = useMemo(
    () =>
      refundableLines.reduce(
        (total, line) => total + getLineTotal(line, lineQuantities[line.id] ?? line.quantity),
        0,
      ),
    [lineQuantities, refundableLines],
  );
  const shippingValue = includeShipping ? order?.shippingPrice?.gross?.amount || 0 : 0;
  const refundAmount = toPositiveNumber(manualAmount) || selectedProductsValue + shippingValue;
  const currency = order?.total?.gross?.currency || "GBP";

  const goBack = () => router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`);

  const handleSaveDraft = async () => {
    setMessage("");
    if (!selectedTransactionId) {
      setMessage("Select a transaction to refund.");
      return;
    }

    const lines = refundableLines
      .map((line) => ({
        id: line.id,
        quantity: toPositiveNumber(lineQuantities[line.id] ?? line.quantity),
        reason: lineReasons[line.id] || undefined,
      }))
      .filter((line) => line.quantity > 0);

    if (!lines.length && !includeShipping && !toPositiveNumber(manualAmount)) {
      setMessage("Select products, shipping, or enter a refund amount.");
      return;
    }

    const result = await createRefund({
      variables: {
        orderId,
        input: {
          amount: toPositiveNumber(manualAmount) ? manualAmount : null,
          reason: reason || null,
          ...(reasonReferenceId ? { reasonReference: reasonReferenceId } : {}),
          grantRefundForShipping: includeShipping,
          transactionId: selectedTransactionId,
          lines,
        },
      },
    });

    const error = getActionError(result.data?.orderGrantRefundCreate);
    if (error) {
      setMessage(error);
      return;
    }

    goBack();
  };

  if (loading && !order) return <Loader />;
  if (!order) return <Card><CardBody>Order not found.</CardBody></Card>;

  return (
    <div className="saleor-refund-page">
      <div className="refund-header">
        <Button color="light" size="sm" onClick={goBack}>
          <RiArrowLeftLine />
        </Button>
        <h4>Create refund with line items</h4>
      </div>

      {message ? <div className="alert alert-danger py-2">{message}</div> : null}

      <Row>
        <Col xxl="9" lg="8">
          <Card className="mb-4">
            <CardBody>
              <h5 className="mb-3">Select quantities to refund</h5>
              <div className="table-responsive">
                <Table className="saleor-lines-table align-middle">
                  <tbody>
                    {refundableLines.map((line) => {
                      const quantity = lineQuantities[line.id] ?? line.quantity;

                      return (
                        <tr key={line.id}>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              {line.thumbnail?.url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={line.thumbnail.url} alt={line.thumbnail.alt || line.productName} width="32" height="32" />
                              ) : null}
                              <div>
                                <div className="fw-semibold">{line.productName}</div>
                                <div className="text-muted small">{line.variantName || line.variant?.name || "-"}</div>
                              </div>
                            </div>
                          </td>
                          <td className="text-nowrap">{quantity} x {formatMoney(line.unitPrice?.gross)}</td>
                          <td style={{ width: 180 }}>
                            <div className="d-flex align-items-center gap-2">
                              <Input
                                type="number"
                                min="0"
                                max={line.quantity}
                                value={quantity}
                                onChange={(event) =>
                                  setLineQuantities((current) => ({
                                    ...current,
                                    [line.id]: event.target.value,
                                  }))
                                }
                              />
                              <span className="text-muted text-nowrap">of {line.quantity}</span>
                            </div>
                          </td>
                          <td style={{ width: 120 }}>
                            <Button
                              color="light"
                              size="sm"
                              onClick={() =>
                                setLineQuantities((current) => ({
                                  ...current,
                                  [line.id]: line.quantity,
                                }))
                              }
                            >
                              All
                            </Button>
                          </td>
                          <td style={{ width: 220 }}>
                            <Input
                              bsSize="sm"
                              placeholder="Add reason"
                              value={lineReasons[line.id] || ""}
                              onChange={(event) =>
                                setLineReasons((current) => ({
                                  ...current,
                                  [line.id]: event.target.value,
                                }))
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h5 className="mb-3">Select transaction to refund</h5>
              <Table className="saleor-lines-table align-middle">
                <tbody>
                  {chargedTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td style={{ width: 44 }}>
                        <Input
                          type="radio"
                          name="refund-transaction"
                          checked={selectedTransactionId === transaction.id}
                          onChange={() => setTransactionId(transaction.id)}
                        />
                      </td>
                      <td>
                        <span className="status-success me-2">SUCCESS</span>
                        {formatMoney(transaction.chargedAmount)}
                      </td>
                      <td>{transaction.name || "Transaction"}</td>
                      <td>{transaction.pspReference || transaction.id}</td>
                      <td className="text-end">
                        Charged<br />
                        {formatMoney(transaction.chargedAmount)}
                      </td>
                    </tr>
                  ))}
                  {!chargedTransactions.length ? (
                    <tr>
                      <td className="text-muted">No charged transaction available.</td>
                    </tr>
                  ) : null}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        </Col>

        <Col xxl="3" lg="4">
          <Card className="mb-4">
            <CardBody>
              <h5>Refund amount</h5>
              <p className="text-muted small">
                The refund amount is calculated automatically based on the items submitted. You can modify it manually if needed.
              </p>
              <div className="summary-row">
                <span>Selected products</span>
                <strong>{formatMoney({ amount: selectedProductsValue, currency })}</strong>
              </div>
              <label className="summary-row shipping-row">
                <span>
                  <Input type="checkbox" checked={includeShipping} onChange={(event) => setIncludeShipping(event.target.checked)} /> Shipping
                </span>
                <strong>{formatMoney(order.shippingPrice?.gross)}</strong>
              </label>
              <hr />
              <label className="form-label">Manual amount</label>
              <Input type="number" min="0" value={manualAmount} onChange={(event) => setManualAmount(event.target.value)} />
              <div className="summary-row total-row mt-3">
                <span>Total</span>
                <strong>{formatMoney({ amount: refundAmount, currency })}</strong>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <h5>Refund reason</h5>
              <Input
                type="select"
                className="mb-2"
                value={reasonReferenceId}
                disabled={!reasonReferenceType?.id || reasonModelsLoading}
                onChange={(event) => setReasonReferenceId(event.target.value)}
              >
                <option value="">
                  {reasonReferenceType?.id ? "Select a reason type" : "No refund reason type configured"}
                </option>
                {reasonOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                  </option>
                ))}
              </Input>
              <div className="mb-3">
                {reasonReferenceType?.id ? (
                  <span className="text-muted small">Manage available refund reasons</span>
                ) : (
                  <span className="text-muted small">Enable refund reasons in settings to use this dropdown.</span>
                )}
              </div>
              <label className="form-label">Reason notes</label>
              <Input type="textarea" rows="6" value={reason} onChange={(event) => setReason(event.target.value)} />
            </CardBody>
          </Card>
        </Col>
      </Row>

      <div className="refund-footer">
        <Button color="light" onClick={goBack}>
          Back
        </Button>
        <Button color="primary" disabled={createRefundState.loading} onClick={handleSaveDraft}>
          {createRefundState.loading ? "Saving..." : "Save draft"}
        </Button>
      </div>

      <style jsx>{`
        .saleor-refund-page {
          background: #fff;
          margin: -24px;
          min-height: calc(100vh - 80px);
          padding: 18px;
          padding-bottom: 86px;
        }
        .refund-header {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #edf1f5;
          margin: -18px -18px 24px;
          padding: 14px 18px;
        }
        .refund-header h4 {
          font-size: 18px;
          margin: 0;
        }
        .refund-footer {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          background: #fff;
          border-top: 1px solid #edf1f5;
          padding: 14px 24px;
          z-index: 5;
        }
        .saleor-lines-table {
          font-size: 13px;
        }
        .saleor-lines-table :global(td) {
          border-color: #edf1f5;
          padding: 12px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .shipping-row {
          align-items: center;
          cursor: pointer;
        }
        .shipping-row :global(input) {
          margin-right: 8px;
        }
        .total-row {
          font-size: 16px;
        }
      `}</style>
    </div>
  );
};

export default OrderRefundPage;
