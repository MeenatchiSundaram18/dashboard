"use client";

import { useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Table } from "reactstrap";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import DashboardWrapper from "../DashboardWrapper";
import NoDataFound from "../../commonComponent/NoDataFound";
import { useDashboardRecentOrdersQuery } from "@/utils/graphql/generated/hooks";
import { formatSaleorMoney } from "@/utils/sales/salesPeriodHelpers";

const getCustomerName = (order) => {
  const firstName = order?.billingAddress?.firstName || "";
  const lastName = order?.billingAddress?.lastName || "";
  const fullName = `${firstName} ${lastName}`.trim();
  return fullName || order?.userEmail || "-";
};

const getPaymentTag = (status) => {
  if (!status) return "-";
  return (
    <div className={`status-${status.toString().toLowerCase()} d-inline-flex`}>
      <span>{status.replace(/_/g, " ")}</span>
    </div>
  );
};

const DashboardRecentOrders = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const router = useRouter();

  const { data, loading } = useDashboardRecentOrdersQuery({
    variables: {
      first: 7,
      sortBy: { field: "CREATED_AT", direction: "DESC" },
    },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const orders = useMemo(
    () => data?.orders?.edges?.map((edge) => edge.node) || [],
    [data],
  );

  const redirectToOrder = (orderId) => {
    router.push(`/${i18Lang}/order/details/${encodeURIComponent(orderId)}`);
  };

  return (
    <DashboardWrapper classes={{ title: "RecentOrders", colProps: { sm: 12 } }}>
      <div className="datatable-wrapper table-responsive">
        {loading && (
          <div className="table-loader">
            <span>{t("Pleasewait")}...</span>
          </div>
        )}
        <Table className="theme-table all-package datatable-wrapper">
          <thead>
            <tr>
              <th>{t("Number")}</th>
              <th>{t("Date")}</th>
              <th>{t("Name")}</th>
              <th>{t("Amount")}</th>
              <th>{t("Payment")}</th>
              <th>{t("Action")}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <span className="fw-bolder">#{order.number}</span>
                </td>
                <td>{new Date(order.created).toLocaleString()}</td>
                <td className="text-capitalize">{getCustomerName(order)}</td>
                <td>{formatSaleorMoney(order.total?.gross, null)}</td>
                <td>{getPaymentTag(order.paymentStatus)}</td>
                <td>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => redirectToOrder(order.id)}
                  >
                    {t("View")}
                  </button>
                </td>
              </tr>
            ))}
            {!loading && !orders.length && (
              <tr>
                <td colSpan={6}>
                  <NoDataFound noImage />
                </td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>
    </DashboardWrapper>
  );
};

export default DashboardRecentOrders;
