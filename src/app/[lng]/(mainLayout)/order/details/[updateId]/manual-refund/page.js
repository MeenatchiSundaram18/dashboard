"use client";

import OrderManualRefundPage from "@/components/orders/details/OrderManualRefundPage";
import { useParams } from "next/navigation";

const ManualRefundOrder = () => {
  const params = useParams();
  return params?.updateId ? <OrderManualRefundPage updateId={params.updateId} /> : null;
};

export default ManualRefundOrder;
