"use client";

import { Button, Card, CardBody, Table } from "reactstrap";
import { useInvoiceEmailSendMutation, useInvoiceRequestMutation } from "@/utils/graphql/generated/hooks";
import { getActionError } from "./orderActionUtils";

const OrderInvoicePanel = ({ order, refetch, setMessage }) => {
  const [invoiceRequest, requestState] = useInvoiceRequestMutation();
  const [invoiceEmailSend, sendState] = useInvoiceEmailSendMutation();

  const handleGenerateInvoice = async () => {
    const result = await invoiceRequest({ variables: { orderId: order.id } });
    const error = getActionError(result.data?.invoiceRequest);
    if (error) {
      setMessage(error);
      return;
    }
    setMessage("Invoice requested.");
    await refetch();
  };

  const handleSendInvoice = async (invoice) => {
    const result = await invoiceEmailSend({ variables: { id: invoice.id } });
    const error = getActionError(result.data?.invoiceSendNotification);
    if (error) {
      setMessage(error);
      return;
    }
    setMessage("Invoice email sent.");
    await refetch();
  };

  return (
    <Card className="mb-4">
      <CardBody>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">Invoices</h5>
          <Button color="primary" size="sm" disabled={requestState.loading} onClick={handleGenerateInvoice}>
            Generate
          </Button>
        </div>
        {order.invoices?.length ? (
          <Table className="saleor-lines-table align-middle">
            <thead>
              <tr>
                <th>Number</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {order.invoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>{invoice.number || invoice.id}</td>
                  <td>{invoice.status}</td>
                  <td>{invoice.createdAt ? new Date(invoice.createdAt).toLocaleString() : "-"}</td>
                  <td>
                    <div className="d-flex gap-2">
                      {invoice.url ? (
                        <a className="btn btn-sm btn-light" href={invoice.url} target="_blank" rel="noreferrer">
                          View
                        </a>
                      ) : null}
                      <Button size="sm" color="light" disabled={sendState.loading} onClick={() => handleSendInvoice(invoice)}>
                        Send
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <div className="text-muted">No invoices to be shown.</div>
        )}
      </CardBody>
    </Card>
  );
};

export default OrderInvoicePanel;
