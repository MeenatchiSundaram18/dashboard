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
  useRefundSettingsQuery,
  useTransactionRequestActionMutation,
} from "@/utils/graphql/generated/hooks";
import { formatMoney, getActionError, getOrderCurrency, toPositiveNumber } from "./orderActionUtils";

const isRefundableTransaction = (transaction) =>
  (transaction?.chargedAmount?.amount || 0) > (transaction?.refundedAmount?.amount || 0);

const OrderManualRefundPage = ({ updateId }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const orderId = decodeURIComponent(updateId);
  const [transactionId, setTransactionId] = useState("");
  const [amount, setAmount] = useState("");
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
  const [requestRefund, requestRefundState] = useTransactionRequestActionMutation();
  const order = data?.order;
  const transactions = useMemo(() => order?.transactions || [], [order]);
  const refundableTransactions = useMemo(() => transactions.filter(isRefundableTransaction), [transactions]);
  const selectedTransactionId = transactionId || refundableTransactions[0]?.id || "";
  const currency = getOrderCurrency(order);
  const reasonOptions = useMemo(
    () =>
      [...(reasonModelsData?.pages?.edges || [])]
        .map((edge) => edge.node)
        .filter(Boolean)
        .sort((first, second) => first.title.localeCompare(second.title)),
    [reasonModelsData],
  );

  const goBack = () => router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`);

  const handleTransferFunds = async () => {
    setMessage("");

    if (!selectedTransactionId) {
      setMessage("Select a refundable transaction.");
      return;
    }
    if (!toPositiveNumber(amount)) {
      setMessage("Enter a refund amount.");
      return;
    }

    const result = await requestRefund({
      variables: {
        action: "REFUND",
        transactionId: selectedTransactionId,
        amount,
        reason: reason || null,
        reasonReferenceId: reasonReferenceId || null,
      },
    });

    const error = getActionError(result.data?.transactionRequestAction);
    if (error) {
      setMessage(error);
      return;
    }

    goBack();
  };

  if (loading && !order) return <Loader />;
  if (!order) return <Card><CardBody>Order not found.</CardBody></Card>;

  return (
    <div className="saleor-manual-refund-page">
      <div className="manual-refund-header">
        <Button color="light" size="sm" onClick={goBack}>
          <RiArrowLeftLine />
        </Button>
        <h4>Refund with manual amount</h4>
      </div>

      {message ? <div className="alert alert-danger py-2">{message}</div> : null}

      <Row>
        <Col xxl="9" lg="8">
          <Card>
            <CardBody>
              <h5 className="mb-3">Select transaction to refund</h5>
              <Table className="saleor-lines-table align-middle">
                <tbody>
                  {transactions.map((transaction) => {
                    const refundable = isRefundableTransaction(transaction);

                    return (
                      <tr key={transaction.id} className={!refundable ? "disabled-row" : ""}>
                        <td style={{ width: 44 }}>
                          <Input
                            type="radio"
                            name="manual-refund-transaction"
                            checked={selectedTransactionId === transaction.id}
                            disabled={!refundable}
                            onChange={() => setTransactionId(transaction.id)}
                          />
                        </td>
                        <td>
                          <div className="fw-semibold">{transaction.name || "Transaction"}</div>
                          <div className="text-muted small">{transaction.pspReference || transaction.id}</div>
                        </td>
                        <td>{formatMoney(transaction.chargedAmount)}</td>
                        <td>Capture</td>
                        <td>{transaction.pspReference || "-"}</td>
                        <td className="text-end">
                          Charged<br />
                          {formatMoney(transaction.chargedAmount)}
                        </td>
                      </tr>
                    );
                  })}
                  {!transactions.length ? (
                    <tr>
                      <td className="text-muted">No transactions to refund.</td>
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
                Enter the refund amount directly. No additional calculations will be made.
              </p>
              <div className="summary-row">
                <span>Total</span>
                <div className="amount-input">
                  <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
                  <span>{currency}</span>
                </div>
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
              <div className="text-muted small mb-3">
                {reasonReferenceType?.id ? "Manage available refund reasons" : "Enable refund reasons in settings to use this dropdown."}
              </div>
              <label className="form-label">Reason notes</label>
              <Input type="textarea" rows="6" value={reason} onChange={(event) => setReason(event.target.value)} />
              <div className="manual-warning mt-3">
                Performing a manual refund will immediately trigger a refund request for the selected transaction.
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <div className="manual-refund-footer">
        <Button color="light" onClick={goBack}>
          Back
        </Button>
        <Button color="primary" disabled={requestRefundState.loading} onClick={handleTransferFunds}>
          {requestRefundState.loading ? "Transferring..." : "Transfer funds"}
        </Button>
      </div>

      <style jsx>{`
        .saleor-manual-refund-page {
          background: #fff;
          margin: -24px;
          min-height: calc(100vh - 80px);
          padding: 18px;
          padding-bottom: 86px;
        }
        .manual-refund-header {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #edf1f5;
          margin: -18px -18px 24px;
          padding: 14px 18px;
        }
        .manual-refund-header h4 {
          font-size: 18px;
          margin: 0;
        }
        .manual-refund-footer {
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
          padding: 14px 12px;
        }
        .disabled-row {
          opacity: 0.55;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: center;
        }
        .amount-input {
          align-items: center;
          display: flex;
          gap: 8px;
          max-width: 180px;
        }
        .manual-warning {
          background: #fff7e6;
          border: 1px solid #ffd591;
          border-radius: 4px;
          color: #8a5a00;
          font-size: 12px;
          padding: 10px;
        }
      `}</style>
    </div>
  );
};

export default OrderManualRefundPage;
