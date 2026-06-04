"use client";

import OrderRefundPage from "@/components/orders/details/OrderRefundPage";
import { useParams } from "next/navigation";

const RefundOrder = () => {
  const params = useParams();
  return params?.updateId ? <OrderRefundPage updateId={params.updateId} /> : null;
};

export default RefundOrder;
