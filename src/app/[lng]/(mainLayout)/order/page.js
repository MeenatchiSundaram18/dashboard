'use client'
import React from "react";
import { Col } from "reactstrap";
import AllOrdersTable from "@/components/orders/AllOrdersTable";

const Order = () => {
  return (
    <Col sm="12">
      <AllOrdersTable />
    </Col>
  )
};

export default Order;
