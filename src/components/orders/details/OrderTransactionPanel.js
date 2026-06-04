"use client";

import { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Input, Table } from "reactstrap";
import {
  useOrderCancelMutation,
  useOrderCaptureMutation,
  useOrderMarkAsPaidMutation,
  useOrderVoidMutation,
  useTransactionCreateMutation,
  useTransactionRequestActionMutation,
} from "@/utils/graphql/generated/hooks";
import OrderActionModal from "./OrderActionModal";
import { formatMoney, getActionError, getOrderCurrency, toPositiveNumber } from "./orderActionUtils";
import I18NextContext from "@/helper/i18NextContext";

const OrderTransactionPanel = ({ order, refetch, setMessage }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const [modal, setModal] = useState(null);
  const [activeTransaction, setActiveTransaction] = useState(null);
  const [action, setAction] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [requestAction, requestActionState] = useTransactionRequestActionMutation();
  const [transactionCreate, transactionCreateState] = useTransactionCreateMutation();
  const [markPaid, markPaidState] = useOrderMarkAsPaidMutation();
  const [capture, captureState] = useOrderCaptureMutation();
  const [voidOrder, voidState] = useOrderVoidMutation();
  const [cancelOrder, cancelState] = useOrderCancelMutation();

  const closeModal = () => {
    setModal(null);
    setActiveTransaction(null);
    setAction("");
  };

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

  const handleTransactionAction = async () => {
    if (!activeTransaction || !action) return;
    const result = await requestAction({
      variables: {
        transactionId: activeTransaction.id,
        action,
        amount: toPositiveNumber(amount) ? amount : null,
        reason: reason || null,
      },
    });
    await handleResult(result.data, "transactionRequestAction", "Transaction action requested.");
  };

  const handleManualTransaction = async (type) => {
    if (!toPositiveNumber(amount)) {
      setMessage("Enter an amount.");
      return;
    }
    const currency = getOrderCurrency(order);
    const result = await transactionCreate({
      variables: {
        orderId: order.id,
        transaction: {
          name: type === "capture" ? "Manual capture" : "Manual refund",
          pspReference: reference || null,
          amountCharged: type === "capture" ? { amount, currency } : null,
          amountRefunded: type === "refund" ? { amount, currency } : null,
        },
        transactionEvent: {
          pspReference: reference || null,
          message: description || null,
        },
      },
    });
    await handleResult(result.data, "transactionCreate", type === "capture" ? "Manual capture added." : "Manual refund added.");
  };

  const handleOrderAction = async () => {
    if (modal === "markPaid") {
      const result = await markPaid({ variables: { id: order.id, transactionReference: reference || null } });
      await handleResult(result.data, "orderMarkAsPaid", "Order marked as paid.");
      return;
    }
    if (modal === "capture") {
      const result = await capture({ variables: { id: order.id, amount } });
      await handleResult(result.data, "orderCapture", "Payment captured.");
      return;
    }
    if (modal === "void") {
      const result = await voidOrder({ variables: { id: order.id } });
      await handleResult(result.data, "orderVoid", "Order payment voided.");
      return;
    }
    if (modal === "cancel") {
      const result = await cancelOrder({ variables: { id: order.id } });
      await handleResult(result.data, "orderCancel", "Order canceled.");
    }
  };

  const actionLoading =
    requestActionState.loading || transactionCreateState.loading || markPaidState.loading || captureState.loading || voidState.loading || cancelState.loading;

  return (
    <Card className="mb-4">
      <CardBody>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">Transactions</h5>
          <div className="d-flex gap-2">
            <Button size="sm" color="light" onClick={() => setModal("capture")}>Capture</Button>
            <Button size="sm" color="light" onClick={() => setModal("markPaid")}>Mark paid</Button>
            <Button size="sm" color="light" onClick={() => setModal("manualCapture")}>Manual capture</Button>
            <Button size="sm" color="light" onClick={() => router.push(`/${i18Lang}/order/details/${encodeURIComponent(order.id)}/manual-refund`)}>Manual refund</Button>
            <Button size="sm" color="danger" onClick={() => setModal("cancel")}>Cancel order</Button>
            <Button size="sm" color="warning" onClick={() => setModal("void")}>Void</Button>
          </div>
        </div>
        {order.transactions?.length ? (
          <Table className="saleor-lines-table align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Charged</th>
                <th>Refunded</th>
                <th>Canceled</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {order.transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td>{transaction.name || transaction.pspReference || transaction.id}</td>
                  <td>{formatMoney(transaction.chargedAmount)}</td>
                  <td>{formatMoney(transaction.refundedAmount)}</td>
                  <td>{formatMoney(transaction.canceledAmount)}</td>
                  <td>
                    <div className="d-flex gap-2">
                      {transaction.actions?.map((availableAction) => (
                        <Button
                          key={availableAction}
                          size="sm"
                          color="light"
                          onClick={() => {
                            setActiveTransaction(transaction);
                            setAction(availableAction);
                            setModal("transactionAction");
                          }}
                        >
                          {availableAction}
                        </Button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="text-muted">No transactions to be shown.</div>
        )}
      </CardBody>

      <OrderActionModal open={modal === "transactionAction"} title={`${action} transaction`} loading={actionLoading} onClose={closeModal} onConfirm={handleTransactionAction}>
        <label className="form-label">Amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
        {action === "REFUND" ? (
          <>
            <label className="form-label mt-2">Reason</label>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} />
          </>
        ) : null}
      </OrderActionModal>

      <OrderActionModal open={modal === "manualCapture" || modal === "manualRefund"} title={modal === "manualCapture" ? "Manual capture" : "Manual refund"} loading={actionLoading} onClose={closeModal} onConfirm={() => handleManualTransaction(modal === "manualCapture" ? "capture" : "refund")}>
        <label className="form-label">Amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <label className="form-label mt-2">PSP reference</label>
        <Input value={reference} onChange={(event) => setReference(event.target.value)} />
        <label className="form-label mt-2">Description</label>
        <Input value={description} onChange={(event) => setDescription(event.target.value)} />
      </OrderActionModal>

      <OrderActionModal open={modal === "markPaid"} title="Mark order as paid" loading={actionLoading} onClose={closeModal} onConfirm={handleOrderAction}>
        <label className="form-label">Transaction reference</label>
        <Input value={reference} onChange={(event) => setReference(event.target.value)} />
      </OrderActionModal>

      <OrderActionModal open={modal === "capture"} title="Capture payment" loading={actionLoading} onClose={closeModal} onConfirm={handleOrderAction}>
        <label className="form-label">Amount</label>
        <Input type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
      </OrderActionModal>

      <OrderActionModal open={modal === "void"} title="Void order payment" confirmLabel="Void" loading={actionLoading} onClose={closeModal} onConfirm={handleOrderAction}>
        Void the payment for this order?
      </OrderActionModal>

      <OrderActionModal open={modal === "cancel"} title="Cancel order" confirmLabel="Cancel order" loading={actionLoading} onClose={closeModal} onConfirm={handleOrderAction}>
        Cancel this order? This action follows Saleor order cancellation rules.
      </OrderActionModal>
    </Card>
  );
};

export default OrderTransactionPanel;
