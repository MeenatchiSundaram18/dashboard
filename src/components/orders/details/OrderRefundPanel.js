"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Input, Table } from "reactstrap";
import {
  useFulfillmentReturnProductsMutation,
  useOrderFulfillmentRefundProductsMutation,
  useOrderRefundMutation,
  useTransactionRequestRefundForGrantedRefundMutation,
} from "@/utils/graphql/generated/hooks";
import OrderActionModal from "./OrderActionModal";
import { formatMoney, getActionError, toPositiveNumber } from "./orderActionUtils";
import I18NextContext from "@/helper/i18NextContext";

const OrderRefundPanel = ({ order, refetch, setMessage }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const [modal, setModal] = useState(null);
  const [refundMethod, setRefundMethod] = useState("line-items");
  const [amount, setAmount] = useState("");
  const [includeShippingCosts, setIncludeShippingCosts] = useState(false);
  const [refundLines, setRefundLines] = useState({});
  const [fulfillmentLines, setFulfillmentLines] = useState({});
  const [orderRefund, refundState] = useOrderRefundMutation();
  const [refundProducts, refundProductsState] = useOrderFulfillmentRefundProductsMutation();
  const [returnProducts, returnProductsState] = useFulfillmentReturnProductsMutation();
  const [sendGrantedRefund, sendGrantedRefundState] = useTransactionRequestRefundForGrantedRefundMutation();

  const unfulfilledLines = order.lines?.filter((line) => line.quantityToFulfill > 0) || [];
  const fulfilledLines = order.fulfillments?.flatMap((fulfillment) =>
    (fulfillment.lines || []).map((line) => ({
      ...line,
      fulfillment,
    })),
  ) || [];

  const closeModal = () => setModal(null);

  const handleResult = async (payload, key, successMessage) => {
    const error = getActionError(payload?.[key]);
    if (error) {
      setMessage(error);
      return;
    }
    setMessage(successMessage);
    closeModal();
    await refetch();
  };

  const buildLineInput = () => ({
    orderLines: Object.entries(refundLines)
      .map(([orderLineId, quantity]) => ({ orderLineId, quantity: toPositiveNumber(quantity) }))
      .filter((line) => line.quantity > 0),
    fulfillmentLines: Object.entries(fulfillmentLines)
      .map(([fulfillmentLineId, quantity]) => ({ fulfillmentLineId, quantity: toPositiveNumber(quantity) }))
      .filter((line) => line.quantity > 0),
  });

  const handleAmountRefund = async () => {
    if (!toPositiveNumber(amount)) {
      setMessage("Enter a refund amount.");
      return;
    }
    const result = await orderRefund({ variables: { id: order.id, amount } });
    await handleResult(result.data, "orderRefund", "Refund requested.");
  };

  const handleProductRefund = async () => {
    const lineInput = buildLineInput();
    const hasLines = lineInput.orderLines.length || lineInput.fulfillmentLines.length;
    if (!hasLines && !toPositiveNumber(amount) && !includeShippingCosts) {
      setMessage("Select product quantities, shipping, or refund amount.");
      return;
    }
    const result = await refundProducts({
      variables: {
        order: order.id,
        input: {
          ...lineInput,
          amountToRefund: toPositiveNumber(amount) ? amount : null,
          includeShippingCosts,
        },
      },
    });
    await handleResult(result.data, "orderFulfillmentRefundProducts", "Products refunded.");
  };

  const handleReturn = async () => {
    const lineInput = buildLineInput();
    const result = await returnProducts({
      variables: {
        order: order.id,
        input: {
          orderLines: lineInput.orderLines.map((line) => ({ ...line, replace: false })),
          fulfillmentLines: lineInput.fulfillmentLines.map((line) => ({ ...line, replace: false })),
          amountToRefund: toPositiveNumber(amount) ? amount : null,
          includeShippingCosts,
          refund: true,
        },
      },
    });
    await handleResult(result.data, "orderFulfillmentReturnProducts", "Return created.");
  };

  const handleRefundMethodProceed = () => {
    if (refundMethod === "manual") {
      router.push(`/${i18Lang}/order/details/${encodeURIComponent(order.id)}/manual-refund`);
      return;
    }

    router.push(`/${i18Lang}/order/details/${encodeURIComponent(order.id)}/refund`);
  };

  const handleSendGrantedRefund = async (grantedRefund) => {
    const result = await sendGrantedRefund({
      variables: {
        grantedRefundId: grantedRefund.id,
        transactionId: grantedRefund.transaction?.id || null,
      },
    });
    await handleResult(result.data, "transactionRequestRefundForGrantedRefund", "Granted refund sent.");
  };

  const renderLineInputs = () => (
    <>
      {unfulfilledLines.map((line) => (
        <div key={line.id} className="row g-2 align-items-center mb-2">
          <div className="col-8">{line.productName} <span className="text-muted">max {line.quantityToFulfill}</span></div>
          <div className="col-4">
            <Input type="number" min="0" max={line.quantityToFulfill} value={refundLines[line.id] || ""} onChange={(event) => setRefundLines((current) => ({ ...current, [line.id]: event.target.value }))} />
          </div>
        </div>
      ))}
      {fulfilledLines.map((line) => (
        <div key={line.id} className="row g-2 align-items-center mb-2">
          <div className="col-8">{line.orderLine?.productName} <span className="text-muted">fulfilled max {line.quantity}</span></div>
          <div className="col-4">
            <Input type="number" min="0" max={line.quantity} value={fulfillmentLines[line.id] || ""} onChange={(event) => setFulfillmentLines((current) => ({ ...current, [line.id]: event.target.value }))} />
          </div>
        </div>
      ))}
    </>
  );

  return (
    <Card className="mb-4">
      <CardBody>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="mb-0">Refunds and returns</h5>
          <div className="d-flex gap-2">
            <Button size="sm" color="primary" onClick={() => setModal("method")}>New refund</Button>
            <Button size="sm" color="light" onClick={() => setModal("return")}>Return</Button>
          </div>
        </div>
        <Table className="saleor-lines-table align-middle">
          <thead>
            <tr>
              <th>Type</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Charged</td>
              <td>{formatMoney(order.totalCharged)}</td>
              <td>-</td>
              <td>-</td>
            </tr>
            <tr>
              <td>Balance</td>
              <td>{formatMoney(order.totalBalance)}</td>
              <td>-</td>
              <td>-</td>
            </tr>
            <tr>
              <td>Granted total</td>
              <td>{formatMoney(order.totalGrantedRefund)}</td>
              <td>-</td>
              <td>-</td>
            </tr>
            {order.grantedRefunds?.map((grantedRefund) => (
              <tr key={grantedRefund.id}>
                <td>Granted refund</td>
                <td>{formatMoney(grantedRefund.amount)}</td>
                <td>{grantedRefund.status}</td>
                <td>
                  <Button size="sm" color="light" disabled={sendGrantedRefundState.loading || grantedRefund.status === "SUCCESS"} onClick={() => handleSendGrantedRefund(grantedRefund)}>
                    Send refund
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </CardBody>

      <OrderActionModal open={modal === "amount"} title="Refund amount" confirmLabel="Refund" loading={refundState.loading} onClose={closeModal} onConfirm={handleAmountRefund}>
        <label className="form-label">Amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </OrderActionModal>

      <OrderActionModal open={modal === "method"} title="Create new refund" confirmLabel="Proceed" onClose={closeModal} onConfirm={handleRefundMethodProceed}>
        <div className="mb-3">Select refund method:</div>
        <label className={`refund-method-tile ${refundMethod === "line-items" ? "active" : ""}`}>
          <Input type="radio" name="refund-method" checked={refundMethod === "line-items"} onChange={() => setRefundMethod("line-items")} />
          <span>
            <strong>Refund with line items</strong>
            <small>Use the product list to suggest refund amount. Ideal for returning specific items or entire order.</small>
          </span>
        </label>
        <label className={`refund-method-tile ${refundMethod === "manual" ? "active" : ""}`}>
          <Input type="radio" name="refund-method" checked={refundMethod === "manual"} onChange={() => setRefundMethod("manual")} />
          <span>
            <strong>Refund with manual amount</strong>
            <small>Enter the refund amount without using the product list. Ideal for overcharges and custom adjustments.</small>
          </span>
        </label>
        <style jsx>{`
          .refund-method-tile {
            align-items: flex-start;
            border: 1px solid #edf1f5;
            border-radius: 4px;
            cursor: pointer;
            display: flex;
            gap: 10px;
            margin-bottom: 10px;
            padding: 14px;
          }
          .refund-method-tile.active {
            border-color: #0da487;
            box-shadow: 0 0 0 1px rgba(13, 164, 135, 0.12);
          }
          .refund-method-tile strong,
          .refund-method-tile small {
            display: block;
          }
          .refund-method-tile small {
            color: #667085;
            font-size: 12px;
            margin-top: 4px;
          }
        `}</style>
      </OrderActionModal>

      <OrderActionModal open={modal === "products"} title="Refund products" confirmLabel="Refund products" loading={refundProductsState.loading} onClose={closeModal} onConfirm={handleProductRefund}>
        {renderLineInputs()}
        <label className="form-label mt-2">Manual refund amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <label className="d-flex gap-2 mt-3"><Input type="checkbox" checked={includeShippingCosts} onChange={(event) => setIncludeShippingCosts(event.target.checked)} /> Include shipping costs</label>
      </OrderActionModal>

      <OrderActionModal open={modal === "return"} title="Return products" confirmLabel="Create return" loading={returnProductsState.loading} onClose={closeModal} onConfirm={handleReturn}>
        {renderLineInputs()}
        <label className="form-label mt-2">Refund amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <label className="d-flex gap-2 mt-3"><Input type="checkbox" checked={includeShippingCosts} onChange={(event) => setIncludeShippingCosts(event.target.checked)} /> Include shipping costs</label>
      </OrderActionModal>

    </Card>
  );
};

export default OrderRefundPanel;
