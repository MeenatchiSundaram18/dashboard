"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Input, Modal, ModalBody, ModalFooter, ModalHeader, Table } from "reactstrap";
import { RiArrowLeftLine } from "react-icons/ri";
import I18NextContext from "@/helper/i18NextContext";
import Loader from "@/components/commonComponent/Loader";
import { useOrderDetailsQuery, useOrderFulfillMutation, useWarehouseListQuery } from "@/utils/graphql/generated/hooks";
import {
  getActionError,
  getFirstWarehouse,
  getFulfillmentWarehouses,
  getLineAvailableQuantityInWarehouse,
} from "./orderActionUtils";

const OrderFulfillPage = ({ updateId }) => {
  const { i18Lang } = useContext(I18NextContext);
  const router = useRouter();
  const orderId = decodeURIComponent(updateId);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [quantities, setQuantities] = useState({});
  const [warehouses, setWarehouses] = useState({});
  const [warehouseSearch, setWarehouseSearch] = useState("");
  const [activeWarehouseLine, setActiveWarehouseLine] = useState(null);
  const [draftWarehouseId, setDraftWarehouseId] = useState("");
  const [message, setMessage] = useState("");
  const { data, loading } = useOrderDetailsQuery({
    variables: { id: orderId },
    fetchPolicy: "cache-and-network",
  });
  const { data: warehouseData } = useWarehouseListQuery({
    variables: {
      first: 100,
      sort: {
        field: "NAME",
        direction: "ASC",
      },
    },
  });
  const [fulfillOrder, fulfillState] = useOrderFulfillMutation();
  const order = data?.order;
  const allWarehouses = useMemo(() => warehouseData?.warehouses?.edges?.map((edge) => edge.node).filter(Boolean) || [], [warehouseData]);

  const fulfillableLines = useMemo(
    () => order?.lines?.filter((line) => line.quantityToFulfill > 0 && getFulfillmentWarehouses(line, allWarehouses).length > 0) || [],
    [allWarehouses, order],
  );

  const getSelectedWarehouseId = (line) => warehouses[line.id] || getFirstWarehouse(line)?.id || getFulfillmentWarehouses(line, allWarehouses)[0]?.id || "";
  const getSelectedWarehouse = (line) => getFulfillmentWarehouses(line, allWarehouses).find((warehouse) => warehouse.id === getSelectedWarehouseId(line));

  const openWarehouseSelector = (line) => {
    const selectedWarehouseId = getSelectedWarehouseId(line);
    setActiveWarehouseLine(line);
    setDraftWarehouseId(selectedWarehouseId);
    setWarehouseSearch("");
  };

  const closeWarehouseSelector = () => {
    setActiveWarehouseLine(null);
    setDraftWarehouseId("");
    setWarehouseSearch("");
  };

  const selectWarehouse = () => {
    if (!activeWarehouseLine || !draftWarehouseId) return;

    setWarehouses((current) => ({
      ...current,
      [activeWarehouseLine.id]: draftWarehouseId,
    }));
    closeWarehouseSelector();
  };

  const filteredWarehouses = useMemo(() => {
    const search = warehouseSearch.trim().toLowerCase();
    const list = activeWarehouseLine ? getFulfillmentWarehouses(activeWarehouseLine, allWarehouses) : [];

    return list
      .filter((warehouse) => !search || warehouse.name.toLowerCase().includes(search))
      .sort((first, second) => first.name.localeCompare(second.name));
  }, [activeWarehouseLine, allWarehouses, warehouseSearch]);

  const handleFulfill = async () => {
    setMessage("");
    const lines = fulfillableLines
      .map((line) => {
        const quantity = Number(quantities[line.id] ?? line.quantityToFulfill);
        const warehouse = getSelectedWarehouseId(line);

        return quantity > 0 && warehouse
          ? {
              orderLineId: line.id,
              stocks: [{ quantity, warehouse }],
            }
          : null;
      })
      .filter(Boolean);

    if (!lines.length) {
      setMessage("Select at least one line quantity to fulfill.");
      return;
    }

    const result = await fulfillOrder({
      variables: {
        orderId,
        input: {
          lines,
          trackingNumber: trackingNumber || null,
          notifyCustomer,
        },
      },
    });

    const error = getActionError(result.data?.orderFulfill);
    if (error) {
      setMessage(error);
      return;
    }

    router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`);
  };

  if (loading && !order) return <Loader />;
  if (!order) return <Card><CardBody>Order not found.</CardBody></Card>;

  return (
    <div className="saleor-fulfill-page">
      <div className="fulfill-header">
        <Button color="light" size="sm" onClick={() => router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`)}>
          <RiArrowLeftLine />
        </Button>
        <h4>Order no. {order.number} - Add Fulfillment</h4>
      </div>

      {message ? <div className="alert alert-danger py-2">{message}</div> : null}

      <Card className="mb-4">
        <CardBody>
          <h5 className="mb-3">Items ready to ship</h5>
          <div className="table-responsive">
            <Table className="saleor-lines-table align-middle">
              <thead>
                <tr>
                  <th>Product name</th>
                  <th>SKU</th>
                  <th style={{ width: 220 }}>Quantity</th>
                  <th style={{ width: 140 }}>Stock</th>
                  <th style={{ width: 280 }}>Warehouse</th>
                </tr>
              </thead>
              <tbody>
                {fulfillableLines.map((line) => {
                  const selectedWarehouseId = getSelectedWarehouseId(line);
                  const selectedWarehouse = getSelectedWarehouse(line);
                  const stock = getLineAvailableQuantityInWarehouse(line, selectedWarehouseId);

                  return (
                    <tr key={line.id}>
                      <td>
                        <div className="fw-semibold">{line.productName}</div>
                        <div className="text-muted small">{line.variantName || line.variant?.name || "Default variant"}</div>
                      </td>
                      <td>{line.productSku || line.variant?.sku || "-"}</td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <Input
                            type="number"
                            min="0"
                            max={line.quantityToFulfill}
                            value={quantities[line.id] ?? line.quantityToFulfill}
                            onChange={(event) =>
                              setQuantities((current) => ({
                                ...current,
                                [line.id]: event.target.value,
                              }))
                            }
                          />
                          <span className="text-muted text-nowrap">/ {line.quantityToFulfill}</span>
                        </div>
                      </td>
                      <td>{stock}</td>
                      <td>
                        <button type="button" className="warehouse-select-button" onClick={() => openWarehouseSelector(line)}>
                          <span>{selectedWarehouse?.name || "Select warehouse"}</span>
                          <span className="warehouse-select-caret">⌄</span>
                        </button>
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
          <h5 className="mb-3">Shipment information</h5>
          <div style={{ maxWidth: 360 }}>
            <Input value={trackingNumber} placeholder="Tracking number" onChange={(event) => setTrackingNumber(event.target.value)} />
          </div>
          <div className="text-muted small mt-2">Optionally provide a tracking number for this fulfillment.</div>
          <label className="d-flex align-items-center gap-2 mt-3">
            <Input type="checkbox" checked={notifyCustomer} onChange={(event) => setNotifyCustomer(event.target.checked)} />
            Send fulfillment email to customer
          </label>
        </CardBody>
      </Card>

      <div className="fulfill-footer">
        <Button color="light" onClick={() => router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`)}>
          Back
        </Button>
        <Button color="primary" disabled={fulfillState.loading || !fulfillableLines.length} onClick={handleFulfill}>
          {fulfillState.loading ? "Fulfilling..." : "Fulfill"}
        </Button>
      </div>

      <Modal isOpen={!!activeWarehouseLine} toggle={closeWarehouseSelector} centered className="theme-modal theme-form saleor-warehouse-modal">
        <ModalHeader toggle={closeWarehouseSelector}>Change warehouse</ModalHeader>
        <ModalBody>
          <div className="warehouse-modal-subtitle">
            Choose warehouse from which you want to fulfill {activeWarehouseLine?.productName}
          </div>
          <Input
            className="warehouse-search"
            placeholder="Search warehouses"
            value={warehouseSearch}
            onChange={(event) => setWarehouseSearch(event.target.value)}
          />
          <div className="warehouse-list-title">WAREHOUSES A TO Z</div>
          <div className="warehouse-options">
            {filteredWarehouses.map((warehouse) => {
              const availableQuantity = getLineAvailableQuantityInWarehouse(activeWarehouseLine, warehouse.id);
              const isSelected = draftWarehouseId === warehouse.id;
              const isCurrent = getSelectedWarehouseId(activeWarehouseLine) === warehouse.id;

              return (
                <label className="warehouse-option" key={warehouse.id}>
                  <Input type="radio" checked={isSelected} onChange={() => setDraftWarehouseId(warehouse.id)} />
                  <span className="warehouse-option-content">
                    <span className="warehouse-option-name">{warehouse.name}</span>
                    <span className="warehouse-option-stock">{availableQuantity} available at this location</span>
                  </span>
                  {isCurrent ? <span className="warehouse-current">currently selected</span> : null}
                </label>
              );
            })}
            {!filteredWarehouses.length ? <div className="text-muted py-3">No warehouses found.</div> : null}
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="primary" disabled={!draftWarehouseId} onClick={selectWarehouse}>
            Select
          </Button>
        </ModalFooter>
      </Modal>

      <style jsx>{`
        .saleor-fulfill-page {
          background: #fff;
          margin: -24px;
          min-height: calc(100vh - 80px);
          padding: 18px;
          padding-bottom: 86px;
        }
        .fulfill-header {
          display: flex;
          align-items: center;
          gap: 12px;
          border-bottom: 1px solid #edf1f5;
          margin: -18px -18px 24px;
          padding: 14px 18px;
        }
        .fulfill-header h4 {
          font-size: 18px;
          margin: 0;
        }
        .fulfill-footer {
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
        .saleor-lines-table :global(th) {
          background: #f8fafc;
          color: #667085;
          font-size: 12px;
          font-weight: 600;
        }
        .saleor-lines-table :global(td),
        .saleor-lines-table :global(th) {
          border-color: #edf1f5;
          padding: 12px;
        }
        .warehouse-select-button {
          align-items: center;
          background: #fff;
          border: 1px solid #ddd;
          border-radius: 4px;
          color: #2b2b2b;
          display: flex;
          font-size: 13px;
          justify-content: space-between;
          min-height: 36px;
          padding: 6px 10px;
          text-align: left;
          width: 100%;
        }
        .warehouse-select-caret {
          color: #777;
          font-size: 16px;
          line-height: 1;
        }
        :global(.saleor-warehouse-modal .modal-dialog) {
          max-width: 520px;
        }
        :global(.saleor-warehouse-modal .modal-header) {
          border-bottom: 0;
          padding-bottom: 4px;
        }
        :global(.saleor-warehouse-modal .modal-footer) {
          border-top: 0;
        }
        .warehouse-modal-subtitle {
          color: #667085;
          font-size: 12px;
          line-height: 1.4;
          margin-bottom: 16px;
        }
        .warehouse-search {
          margin-bottom: 18px;
        }
        .warehouse-list-title {
          color: #333;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.04em;
          margin-bottom: 6px;
        }
        .warehouse-options {
          border-top: 1px solid #edf1f5;
        }
        .warehouse-option {
          align-items: center;
          border-bottom: 1px solid #edf1f5;
          cursor: pointer;
          display: flex;
          gap: 12px;
          margin: 0;
          min-height: 54px;
          padding: 10px 0;
        }
        .warehouse-option-content {
          display: flex;
          flex: 1;
          flex-direction: column;
          line-height: 1.25;
        }
        .warehouse-option-name {
          color: #2b2b2b;
          font-size: 13px;
          font-weight: 500;
        }
        .warehouse-option-stock {
          color: #667085;
          font-size: 12px;
        }
        .warehouse-current {
          color: #667085;
          font-size: 11px;
          white-space: nowrap;
        }
      `}</style>
    </div>
  );
};

export default OrderFulfillPage;
