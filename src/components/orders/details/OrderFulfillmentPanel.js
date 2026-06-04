"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Input, Table } from "reactstrap";
import {
  useOrderFulfillmentApproveMutation,
  useOrderFulfillmentCancelMutation,
  useOrderFulfillmentUpdateTrackingMutation,
} from "@/utils/graphql/generated/hooks";
import OrderActionModal from "./OrderActionModal";
import { getActionError, getFirstWarehouse } from "./orderActionUtils";
import I18NextContext from "@/helper/i18NextContext";

const OrderFulfillmentPanel = ({ order, refetch, setMessage }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const [modal, setModal] = useState(null);
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [activeFulfillment, setActiveFulfillment] = useState(null);
  const [approveFulfillment, approveState] = useOrderFulfillmentApproveMutation();
  const [cancelFulfillment, cancelState] = useOrderFulfillmentCancelMutation();
  const [updateTracking, updateTrackingState] = useOrderFulfillmentUpdateTrackingMutation();

  const fulfillableLines = useMemo(
    () => order?.lines?.filter((line) => line.quantityToFulfill > 0 && getFirstWarehouse(line)) || [],
    [order],
  );

  const closeModal = () => {
    setModal(null);
    setActiveFulfillment(null);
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

  const handleApprove = async () => {
    const result = await approveFulfillment({
      variables: {
        id: activeFulfillment.id,
        notifyCustomer,
        allowStockToBeExceeded: false,
      },
    });
    await handleResult(result.data, "orderFulfillmentApprove", "Fulfillment approved.");
  };

  const handleCancel = async () => {
    const result = await cancelFulfillment({
      variables: {
        id: activeFulfillment.id,
        input: {
          warehouseId: activeFulfillment?.warehouse?.id || null,
        },
      },
    });
    await handleResult(result.data, "orderFulfillmentCancel", "Fulfillment canceled.");
  };

  const handleTrackingUpdate = async () => {
    const result = await updateTracking({
      variables: {
        id: activeFulfillment.id,
        input: {
          trackingNumber,
          notifyCustomer,
        },
      },
    });
    await handleResult(result.data, "orderFulfillmentUpdateTracking", "Tracking updated.");
  };

  return (
    <Card className="mb-4">
      <CardBody>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h5 className="mb-0">Fulfillment</h5>
          <Button size="sm" color="primary" disabled={!fulfillableLines.length} onClick={() => router.push(`/${i18Lang}/order/details/${encodeURIComponent(order.id)}/fulfill`)}>
            Fulfill
          </Button>
        </div>

        {order.fulfillments?.length ? (
          <Table className="saleor-lines-table align-middle">
            <thead>
              <tr>
                <th>Fulfillment</th>
                <th>Status</th>
                <th>Tracking</th>
                <th>Warehouse</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {order.fulfillments.map((fulfillment) => (
                <tr key={fulfillment.id}>
                  <td>#{fulfillment.fulfillmentOrder}</td>
                  <td>{fulfillment.statusDisplay || fulfillment.status}</td>
                  <td>{fulfillment.trackingNumber || "-"}</td>
                  <td>{fulfillment.warehouse?.name || "-"}</td>
                  <td>
                    <div className="d-flex gap-2">
                      {fulfillment.status === "WAITING_FOR_APPROVAL" ? (
                        <Button size="sm" color="success" onClick={() => { setActiveFulfillment(fulfillment); setModal("approve"); }}>
                          Approve
                        </Button>
                      ) : null}
                      <Button size="sm" color="light" onClick={() => { setActiveFulfillment(fulfillment); setTrackingNumber(fulfillment.trackingNumber || ""); setModal("tracking"); }}>
                        Tracking
                      </Button>
                      {fulfillment.status !== "CANCELED" ? (
                        <Button size="sm" color="danger" onClick={() => { setActiveFulfillment(fulfillment); setModal("cancel"); }}>
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="text-muted">No fulfillments yet.</div>
        )}
      </CardBody>

      <OrderActionModal open={modal === "approve"} title="Approve fulfillment" loading={approveState.loading} onClose={closeModal} onConfirm={handleApprove}>
        Approve this fulfillment and notify warehouse/customer where configured?
      </OrderActionModal>

      <OrderActionModal open={modal === "cancel"} title="Cancel fulfillment" confirmLabel="Cancel fulfillment" loading={cancelState.loading} onClose={closeModal} onConfirm={handleCancel}>
        Cancel this fulfillment? Items will be restocked in the fulfillment warehouse when possible.
      </OrderActionModal>

      <OrderActionModal open={modal === "tracking"} title="Update tracking" confirmLabel="Update tracking" loading={updateTrackingState.loading} onClose={closeModal} onConfirm={handleTrackingUpdate}>
        <label className="form-label">Tracking number</label>
        <Input value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} />
        <label className="d-flex gap-2 mt-3">
          <Input type="checkbox" checked={notifyCustomer} onChange={(event) => setNotifyCustomer(event.target.checked)} />
          Notify customer
        </label>
      </OrderActionModal>
    </Card>
  );
};

export default OrderFulfillmentPanel;
