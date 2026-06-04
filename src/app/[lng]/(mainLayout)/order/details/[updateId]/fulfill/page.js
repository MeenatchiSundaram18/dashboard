"use client";

import OrderFulfillPage from "@/components/orders/details/OrderFulfillPage";
import { useParams } from "next/navigation";

const FulfillOrder = () => {
  const params = useParams();
  return params?.updateId ? <OrderFulfillPage updateId={params.updateId} /> : null;
};

export default FulfillOrder;
