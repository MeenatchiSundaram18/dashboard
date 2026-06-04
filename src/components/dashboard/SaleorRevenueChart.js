"use client";

import dynamic from "next/dynamic";
import { useContext, useMemo } from "react";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import { useDashboardOrdersWithLinesQuery } from "@/utils/graphql/generated/hooks";
import {
  SALEOR_ORDERS_FIRST_MAX,
  buildChartOrdersWhere,
  buildDailyRevenueSeries,
} from "@/utils/sales/salesPeriodHelpers";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

const CHART_DAYS = 30;

const SaleorRevenueChart = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");

  const chartWhere = useMemo(() => buildChartOrdersWhere(CHART_DAYS), []);

  const { data, loading } = useDashboardOrdersWithLinesQuery({
    variables: { first: SALEOR_ORDERS_FIRST_MAX, where: chartWhere },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const orders = useMemo(
    () => data?.orders?.edges?.map((edge) => edge.node) || [],
    [data],
  );

  const chartData = useMemo(
    () => buildDailyRevenueSeries(orders, CHART_DAYS),
    [orders],
  );

  const formatChartValue = (value) => {
    if (chartData.currency) {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: chartData.currency,
        maximumFractionDigits: 0,
      }).format(value);
    }
    return value.toFixed(0);
  };

  const options = useMemo(
    () => ({
      chart: {
        height: 350,
        type: "line",
        toolbar: { show: false },
        zoom: { enabled: false },
      },
      dataLabels: { enabled: false },
      stroke: { curve: "smooth", width: 3 },
      colors: ["#0da487"],
      grid: {
        xaxis: { lines: { show: true } },
        yaxis: { lines: { show: false } },
      },
      legend: { show: false },
      xaxis: {
        categories: chartData.labels,
        axisTicks: { show: false },
      },
      yaxis: {
        labels: { formatter: (value) => formatChartValue(value) },
      },
      tooltip: {
        y: { formatter: (value) => formatChartValue(value) },
      },
    }),
    [chartData.labels, chartData.currency],
  );

  const series = useMemo(
    () => [{ name: t("TotalRevenue") || "Revenue", data: chartData.revenues }],
    [chartData.revenues, t],
  );

  if (loading && !orders.length) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ height: 350 }}>
        <span className="text-muted">{t("Pleasewait")}...</span>
      </div>
    );
  }

  return (
    <ReactApexChart
      options={options}
      series={series}
      type="line"
      height={350}
    />
  );
};

export default SaleorRevenueChart;
