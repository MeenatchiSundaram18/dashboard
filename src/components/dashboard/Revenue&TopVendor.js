"use client";

import { Col, Row } from "reactstrap";
import DashboardWrapper from "./DashboardWrapper";
import SaleorRevenueChart from "./SaleorRevenueChart";

const RevenueAndTopVendor = () => {
  return (
    <Row className="dashboard-form theme-form">
      <Col xs={12}>
        <DashboardWrapper classes={{ colProps: { sm: 12 }, title: "AverageRevenue" }}>
          <SaleorRevenueChart />
        </DashboardWrapper>
      </Col>
    </Row>
  );
};

export default RevenueAndTopVendor;
