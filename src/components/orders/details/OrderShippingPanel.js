"use client";

import { useState } from "react";
import { Button, Card, CardBody, Input } from "reactstrap";
import { useOrderUpdateShippingMutation } from "@/utils/graphql/generated/hooks";
import { formatMoney, getActionError } from "./orderActionUtils";

const OrderShippingPanel = ({ order, refetch, setMessage }) => {
  const currentMethod = order.shippingMethods?.find((method) => method.name === order.shippingMethodName);
  const [shippingMethod, setShippingMethod] = useState(currentMethod?.id || "");
  const [updateShipping, updateState] = useOrderUpdateShippingMutation();

  const handleUpdateShipping = async () => {
    const result = await updateShipping({
      variables: {
        id: order.id,
        input: { shippingMethod: shippingMethod || null },
      },
    });
    const error = getActionError(result.data?.orderUpdateShipping);
    if (error) {
      setMessage(error);
      return;
    }
    setMessage("Shipping method updated.");
    await refetch();
  };

  return (
    <Card className="mb-4">
      <CardBody>
        <h5>Shipping method</h5>
        <div className="d-flex gap-2">
          <Input type="select" value={shippingMethod} disabled={!order.shippingMethods?.length} onChange={(event) => setShippingMethod(event.target.value)}>
            <option value="">No shipping method</option>
            {order.shippingMethods?.map((method) => (
              <option key={method.id} value={method.id}>
                {method.name} ({formatMoney(method.price)})
              </option>
            ))}
          </Input>
          <Button color="primary" disabled={updateState.loading || !order.shippingMethods?.length} onClick={handleUpdateShipping}>
            Update
          </Button>
        </div>
      </CardBody>
    </Card>
  );
};

export default OrderShippingPanel;
