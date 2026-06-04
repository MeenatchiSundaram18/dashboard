"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Col, Input, Row, Table } from "reactstrap";
import { RiArrowLeftLine, RiSave3Line } from "react-icons/ri";
import Loader from "../../commonComponent/Loader";
import OrderFulfillmentPanel from "./OrderFulfillmentPanel";
import OrderInvoicePanel from "./OrderInvoicePanel";
import OrderRefundPanel from "./OrderRefundPanel";
import OrderShippingPanel from "./OrderShippingPanel";
import OrderTransactionPanel from "./OrderTransactionPanel";
import { formatMoney } from "./orderActionUtils";
import {
  useOrderDetailsQuery,
  useOrderLineUpdateMutation,
  useOrderNoteAddMutation,
  useOrderUpdateMutation,
  useUpdateOrderPickedLinesMutation,
} from "@/utils/graphql/generated/hooks";

const PICKED_LINES_METADATA_KEY = "fastkart_picked_lines";

const getAddressLines = (address) => {
  if (!address) return ["No address"];
  return [
    `${address.firstName || ""} ${address.lastName || ""}`.trim(),
    address.companyName,
    address.streetAddress1,
    address.streetAddress2,
    [address.city, address.cityArea, address.countryArea, address.postalCode].filter(Boolean).join(", "),
    address.country?.country,
    address.phone,
  ].filter(Boolean);
};

const StatusPill = ({ value }) => {
  if (!value) return null;
  return (
    <span className={`status-${value.toString().toLowerCase()} d-inline-flex`}>
      <span>{value.replace(/_/g, " ")}</span>
    </span>
  );
};

const parsePickedLineIds = (value) => {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
};

const OrderDetailsContain = ({ updateId }) => {
  const router = useRouter();
  const orderId = decodeURIComponent(updateId);
  const emailRef = useRef(null);
  const [note, setNote] = useState("");
  const [lineQuantities, setLineQuantities] = useState({});
  const [pickedLineOverrides, setPickedLineOverrides] = useState({});
  const [savingPickedLineId, setSavingPickedLineId] = useState("");
  const [message, setMessage] = useState("");
  const { data, loading, refetch } = useOrderDetailsQuery({
    variables: { id: orderId },
    fetchPolicy: "cache-and-network",
  });
  const [orderUpdate, orderUpdateState] = useOrderUpdateMutation();
  const [orderLineUpdate, orderLineUpdateState] = useOrderLineUpdateMutation();
  const [orderNoteAdd, orderNoteAddState] = useOrderNoteAddMutation();
  const [updatePickedLines] = useUpdateOrderPickedLinesMutation();

  const order = data?.order;
  const savedPickedLineIds = useMemo(() => parsePickedLineIds(order?.pickedLinesMetafield), [order?.pickedLinesMetafield]);
  const pickedLineIdSet = useMemo(() => {
    const nextPickedLineIds = new Set(savedPickedLineIds);

    Object.entries(pickedLineOverrides).forEach(([lineId, picked]) => {
      if (picked) {
        nextPickedLineIds.add(lineId);
      } else {
        nextPickedLineIds.delete(lineId);
      }
    });

    return nextPickedLineIds;
  }, [pickedLineOverrides, savedPickedLineIds]);

  const handleSave = async () => {
    setMessage("");
    const email = emailRef.current?.value || "";
    const updateResult = await orderUpdate({
      variables: {
        id: orderId,
        input: { userEmail: email || null },
      },
    });

    const updateErrors = updateResult.data?.orderUpdate?.errors || [];
    if (updateErrors.length) {
      setMessage(updateErrors[0]?.message || "Unable to update order");
      return;
    }

    const changedLines = Object.entries(lineQuantities);
    for (const [lineId, quantity] of changedLines) {
      const lineResult = await orderLineUpdate({
        variables: {
          id: lineId,
          input: { quantity: Number(quantity) },
        },
      });
      const lineErrors = lineResult.data?.orderLineUpdate?.errors || [];
      if (lineErrors.length) {
        setMessage(lineErrors[0]?.message || "Unable to update order line");
        return;
      }
    }

    setLineQuantities({});
    setMessage("Order updated successfully");
    await refetch();
  };

  const handleAddNote = async () => {
    if (!note.trim()) return;

    const result = await orderNoteAdd({
      variables: {
        order: orderId,
        input: { message: note },
      },
    });
    const errors = result.data?.orderNoteAdd?.errors || [];
    if (errors.length) {
      setMessage(errors[0]?.message || "Unable to add note");
      return;
    }

    setNote("");
    setMessage("Note added");
    await refetch();
  };

  const handlePickedChange = async (lineId, checked) => {
    setMessage("");
    setSavingPickedLineId(lineId);
    const previousValue = pickedLineIdSet.has(lineId);
    const nextPickedLineIds = new Set(pickedLineIdSet);

    if (checked) {
      nextPickedLineIds.add(lineId);
    } else {
      nextPickedLineIds.delete(lineId);
    }

    setPickedLineOverrides((current) => ({
      ...current,
      [lineId]: checked,
    }));

    const result = await updatePickedLines({
      variables: {
        id: orderId,
        input: [
          {
            key: PICKED_LINES_METADATA_KEY,
            value: JSON.stringify(Array.from(nextPickedLineIds)),
          },
        ],
      },
    });
    const errors = result.data?.updateMetadata?.errors || [];

    if (errors.length) {
      setPickedLineOverrides((current) => ({
        ...current,
        [lineId]: previousValue,
      }));
      setMessage(errors[0]?.message || "Unable to update picked status");
    } else {
      setMessage(checked ? "Product marked as picked" : "Product marked as not picked");
      await refetch();
    }

    setSavingPickedLineId("");
  };

  if (loading && !order) return <Loader />;
  if (!order) return <Card><CardBody>Order not found.</CardBody></Card>;

  return (
    <>
      <div className="saleor-order-shell">
        <div className="saleor-order-header">
          <Button color="light" size="sm" onClick={() => router.back()}>
            <RiArrowLeftLine />
          </Button>
          <h4>Order #{order.number}</h4>
          <StatusPill value={order.statusDisplay || order.status} />
          <span className="text-muted">{new Date(order.created).toLocaleString()}</span>
          <div className="ms-auto d-flex gap-2">
            <Button color="primary" size="sm" disabled={orderUpdateState.loading || orderLineUpdateState.loading} onClick={handleSave}>
              <RiSave3Line className="me-1" />
              Save
            </Button>
          </div>
        </div>

        {message ? <div className="alert alert-info py-2">{message}</div> : null}

        <Row>
          <Col xxl="9" lg="8">
            <Card className="mb-4">
              <CardBody>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0">Order lines</h5>
                  <StatusPill value={order.paymentStatusDisplay || order.paymentStatus} />
                </div>
                <div className="table-responsive">
                  <Table className="saleor-lines-table align-middle">
                    <thead>
                      <tr>
                        <th>Picked</th>
                        <th>SKU</th>
                        <th>Product</th>
                        <th>Variant</th>
                        <th>Quantity</th>
                        <th>Fulfilled</th>
                        <th>Price</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.lines.map((line) => (
                        <tr key={line.id}>
                          <td style={{ width: 80 }}>
                            <Input
                              aria-label={`Mark ${line.productName} as picked`}
                              type="checkbox"
                              checked={pickedLineIdSet.has(line.id)}
                              disabled={savingPickedLineId === line.id}
                              onChange={(event) => handlePickedChange(line.id, event.target.checked)}
                            />
                          </td>
                          <td>{line.productSku || "-"}</td>
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              {line.thumbnail?.url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={line.thumbnail.url} alt={line.thumbnail.alt || line.productName} width="32" height="32" />
                              ) : null}
                              <span>{line.productName}</span>
                            </div>
                          </td>
                          <td>{line.variantName || "-"}</td>
                          <td style={{ width: 120 }}>
                            <Input
                              type="number"
                              min="0"
                              defaultValue={line.quantity}
                              bsSize="sm"
                              onChange={(event) =>
                                setLineQuantities((current) => ({
                                  ...current,
                                  [line.id]: event.target.value,
                                }))
                              }
                            />
                          </td>
                          <td>{line.quantityFulfilled}</td>
                          <td>{formatMoney(line.unitPrice?.gross)}</td>
                          <td>{formatMoney(line.totalPrice?.gross)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>

            <OrderFulfillmentPanel order={order} refetch={refetch} setMessage={setMessage} />

            <OrderRefundPanel order={order} refetch={refetch} setMessage={setMessage} />

            <OrderTransactionPanel order={order} refetch={refetch} setMessage={setMessage} />

            <Card>
              <CardBody>
                <h5>Customer details</h5>
                <Row>
                  <Col md="6">
                    <label className="form-label">Customer email</label>
                    <Input innerRef={emailRef} defaultValue={order.userEmail || ""} bsSize="sm" />
                  </Col>
                  <Col md="6">
                    <label className="form-label">Shipping method</label>
                    <Input value={order.shippingMethodName || "No shipping method"} bsSize="sm" disabled />
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col xxl="3" lg="4">
            <Card className="mb-4">
              <CardBody>
                <h5>Summary</h5>
                <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(order.subtotal?.gross)}</strong></div>
                <div className="summary-row"><span>Shipping</span><strong>{formatMoney(order.shippingPrice?.gross)}</strong></div>
                <div className="summary-row"><span>Total</span><strong>{formatMoney(order.total?.gross)}</strong></div>
                <div className="summary-row"><span>Balance</span><strong>{formatMoney(order.totalBalance)}</strong></div>
                <hr />
                <div className="text-muted small">Sales channel</div>
                <div>{order.channel?.name || "-"}</div>
              </CardBody>
            </Card>

            <OrderInvoicePanel order={order} refetch={refetch} setMessage={setMessage} />

            <OrderShippingPanel order={order} refetch={refetch} setMessage={setMessage} />

            <Card className="mb-4">
              <CardBody>
                <h5>Shipping address</h5>
                {getAddressLines(order.shippingAddress).map((line) => <div key={line}>{line}</div>)}
                <hr />
                <h5>Billing address</h5>
                {getAddressLines(order.billingAddress).map((line) => <div key={line}>{line}</div>)}
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <h5>Notes</h5>
                <Input type="textarea" rows="3" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note..." />
                <Button className="mt-2" color="primary" size="sm" disabled={orderNoteAddState.loading || !note.trim()} onClick={handleAddNote}>
                  Add note
                </Button>
                <div className="mt-3 notes-list">
                  {order.events?.filter((event) => event.message).slice(0, 5).map((event) => (
                    <div key={event.id} className="note-item">
                      <div>{event.message}</div>
                      <small className="text-muted">{event.date ? new Date(event.date).toLocaleString() : ""}</small>
                    </div>
                  ))}
                  {!order.events?.some((event) => event.message) ? <div className="text-muted">No notes from customer</div> : null}
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </div>

      <style jsx>{`
        .saleor-order-shell {
          background: #f8fafc;
          margin: -24px;
          padding: 24px;
          min-height: calc(100vh - 80px);
        }
        .saleor-order-header {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #fff;
          border: 1px solid #edf1f5;
          border-radius: 8px;
          padding: 14px 18px;
          margin-bottom: 18px;
        }
        .saleor-order-header h4 {
          margin: 0;
          font-size: 18px;
        }
        .saleor-lines-table {
          font-size: 13px;
        }
        .saleor-lines-table :global(th) {
          background: #f4f7f9;
          color: #667085;
          font-weight: 600;
        }
        .saleor-lines-table :global(td),
        .saleor-lines-table :global(th) {
          border-color: #edf1f5;
          padding: 12px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 8px;
        }
        .note-item {
          border-top: 1px solid #edf1f5;
          padding: 10px 0;
        }
      `}</style>
    </>
  );
};

export default OrderDetailsContain;