"use client";

import { Col, Row } from "reactstrap";
import SaleorStockTables from "./SaleorStockTables";

const SaleorStockDashboard = () => {
  return (
    <Row className="theme-form dashboard-form">
      <Col xs={12}>
        <SaleorStockTables />
      </Col>
    </Row>
  );
};

export default SaleorStockDashboard;
