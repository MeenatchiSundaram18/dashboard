"use client";

import { useContext, useMemo, useState } from "react";
import { Col, Container, Nav, NavItem, NavLink, Row, TabContent, TabPane } from "reactstrap";
import { RiFileTextLine, RiWalletLine } from "react-icons/ri";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import {
  SALES_PERIOD_KEYS,
  SALEOR_ORDERS_FIRST_MAX,
  buildOrdersWhere,
  formatSaleorMoney,
  getRevenueFromOrders,
} from "@/utils/sales/salesPeriodHelpers";
import { useDashboardOrdersWithLinesQuery } from "@/utils/graphql/generated/hooks";

const PERIOD_TABS = [
  { key: SALES_PERIOD_KEYS.today, labelKey: "Today" },
  { key: SALES_PERIOD_KEYS.week, labelKey: "LastWeek" },
  { key: SALES_PERIOD_KEYS.month, labelKey: "LastMonth" },
];

const SalesSummarySection = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const [activePeriod, setActivePeriod] = useState(SALES_PERIOD_KEYS.today);

  const todayWhere = useMemo(() => buildOrdersWhere(SALES_PERIOD_KEYS.today, null), []);
  const weekWhere = useMemo(() => buildOrdersWhere(SALES_PERIOD_KEYS.week, null), []);
  const monthWhere = useMemo(() => buildOrdersWhere(SALES_PERIOD_KEYS.month, null), []);

  const { data: todayData, loading: todayLoading } = useDashboardOrdersWithLinesQuery({
    variables: { first: SALEOR_ORDERS_FIRST_MAX, where: todayWhere },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const { data: weekData, loading: weekLoading } = useDashboardOrdersWithLinesQuery({
    variables: { first: SALEOR_ORDERS_FIRST_MAX, where: weekWhere },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const { data: monthData, loading: monthLoading } = useDashboardOrdersWithLinesQuery({
    variables: { first: SALEOR_ORDERS_FIRST_MAX, where: monthWhere },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const toOrders = (data) => data?.orders?.edges?.map((edge) => edge.node) || [];

  const periodStats = useMemo(
    () => ({
      [SALES_PERIOD_KEYS.today]: {
        revenue: getRevenueFromOrders(toOrders(todayData)),
        orders: todayData?.orders?.totalCount ?? 0,
        loading: todayLoading,
      },
      [SALES_PERIOD_KEYS.week]: {
        revenue: getRevenueFromOrders(toOrders(weekData)),
        orders: weekData?.orders?.totalCount ?? 0,
        loading: weekLoading,
      },
      [SALES_PERIOD_KEYS.month]: {
        revenue: getRevenueFromOrders(toOrders(monthData)),
        orders: monthData?.orders?.totalCount ?? 0,
        loading: monthLoading,
      },
    }),
    [todayData, weekData, monthData, todayLoading, weekLoading, monthLoading],
  );

  const activeStats = periodStats[activePeriod];

  return (
    <section className="dashboard-tiles sales-summary-section">
      <Container fluid className="p-sm-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h5 className="mb-0">{t("SalesSummary") || "Sales Summary"}</h5>
          <Nav pills className="sales-period-tabs">
            {PERIOD_TABS.map((tab) => (
              <NavItem key={tab.key}>
                <NavLink
                  className={activePeriod === tab.key ? "active" : ""}
                  onClick={() => setActivePeriod(tab.key)}
                  style={{ cursor: "pointer" }}
                >
                  {t(tab.labelKey) || tab.labelKey}
                </NavLink>
              </NavItem>
            ))}
          </Nav>
        </div>
        <TabContent activeTab={activePeriod}>
          {PERIOD_TABS.map((tab) => (
            <TabPane key={tab.key} tabId={tab.key}>
              {activePeriod === tab.key && (
                <Row className="g-3">
                  <Col xl={6} sm={6}>
                    <div className="card-tiles">
                      <div>
                        <h6>{t("TotalRevenue")}</h6>
                        <h3>
                          {activeStats?.loading
                            ? "…"
                            : formatSaleorMoney(activeStats?.revenue)}
                        </h3>
                      </div>
                      <div className="icon-box">
                        <RiWalletLine />
                      </div>
                    </div>
                  </Col>
                  <Col xl={6} sm={6}>
                    <div className="card-tiles">
                      <div>
                        <h6>{t("TotalOrders")}</h6>
                        <h3>{activeStats?.loading ? "…" : activeStats?.orders}</h3>
                      </div>
                      <div className="icon-box">
                        <RiFileTextLine />
                      </div>
                    </div>
                  </Col>
                </Row>
              )}
            </TabPane>
          ))}
        </TabContent>
      </Container>
      <style jsx>{`
        .sales-summary-section :global(.sales-period-tabs .nav-link) {
          border-radius: 999px;
          color: #4a5568;
          font-weight: 500;
          padding: 0.35rem 1rem;
        }
        .sales-summary-section :global(.sales-period-tabs .nav-link.active) {
          background: var(--theme-color, #0da487);
          color: #fff;
        }
      `}</style>
    </section>
  );
};

export default SalesSummarySection;
