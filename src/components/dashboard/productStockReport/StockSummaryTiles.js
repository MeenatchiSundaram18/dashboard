"use client";

import { useContext, useMemo } from "react";
import { Col, Container, Row } from "reactstrap";
import { FiAlertTriangle, FiPackage } from "react-icons/fi";
import { RiStockLine } from "react-icons/ri";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import LowStockThresholdControl from "@/components/product/stock/LowStockThresholdControl";
import { useStockSummaryCountsQuery } from "@/utils/graphql/generated/hooks";
import { useLowStockThreshold } from "@/utils/stock/useLowStockThreshold";

const StockSummaryTiles = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const { threshold: lowStockThreshold } = useLowStockThreshold();

  const { data, loading } = useStockSummaryCountsQuery({
    variables: { lowStockMax: lowStockThreshold },
    fetchPolicy: "cache-and-network",
  });

  const tiles = useMemo(
    () => [
      {
        label: t("OutOfStockProducts"),
        value: data?.outOfStockProducts?.totalCount ?? 0,
        icon: <FiAlertTriangle />,
        className: "stock-tile-danger",
      },
      {
        label: `${t("LowStockProducts")} (≤${lowStockThreshold})`,
        value: data?.lowStockProducts?.totalCount ?? 0,
        icon: <RiStockLine />,
        className: "stock-tile-warning",
      },
      {
        label: t("InStockProducts"),
        value: data?.inStockProducts?.totalCount ?? 0,
        icon: <FiPackage />,
        className: "stock-tile-success",
      },
    ],
    [data, lowStockThreshold, t],
  );

  return (
    <section className="dashboard-tiles stock-summary-tiles">
      <Container fluid className="p-sm-0">
        <div className="d-flex flex-wrap align-items-center justify-content-end mb-3">
          <LowStockThresholdControl />
        </div>
        <Row className="g-3">
          {tiles.map((tile) => (
            <Col xl={4} sm={6} key={tile.label}>
              <div className={`card-tiles ${tile.className}`}>
                <div>
                  <h6>{tile.label}</h6>
                  <h3>{loading ? "…" : tile.value}</h3>
                </div>
                <div className="icon-box">{tile.icon}</div>
              </div>
            </Col>
          ))}
        </Row>
      </Container>
      <style jsx>{`
        .stock-summary-tiles :global(.stock-tile-danger .icon-box) {
          background: #fee4e2;
          color: #d92d20;
        }
        .stock-summary-tiles :global(.stock-tile-warning .icon-box) {
          background: #fef0c7;
          color: #dc6803;
        }
        .stock-summary-tiles :global(.stock-tile-success .icon-box) {
          background: #d1fadf;
          color: #039855;
        }
      `}</style>
    </section>
  );
};

export default StockSummaryTiles;
