"use client";

import { useContext, useMemo } from "react";
import { Table } from "reactstrap";
import { topStoreOption } from "../../../data/TabTitleListData";
import SearchableSelectInput from "../../inputFields/SearchableSelectInput";
import DashboardWrapper from "../DashboardWrapper";
import Avatar from "../../commonComponent/Avatar";
import { placeHolderImage } from "../../../data/CommonPath";
import NoDataFound from "../../commonComponent/NoDataFound";
import I18NextContext from "@/helper/i18NextContext";
import { useTranslation } from "@/app/i18n/client";
import {
  useDashboardOrdersWithLinesQuery,
  useReportTopSellingProductsQuery,
} from "@/utils/graphql/generated/hooks";
import SALEOR_CONFIG from "@/config/saleor.config";
import {
  SALEOR_ORDERS_FIRST_MAX,
  aggregateTopProductsFromOrders,
  buildOrdersWhere,
  formatSaleorMoney,
  getChannelSlugFromOrders,
  toReportingPeriod,
} from "@/utils/sales/salesPeriodHelpers";

const TopSellingProduct = ({ setFieldValue, values }) => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");

  const filterValue = values?.filter_by?.value || topStoreOption[0]?.value;
  const period = toReportingPeriod(filterValue);
  const ordersWhere = useMemo(() => buildOrdersWhere(filterValue, null), [filterValue]);

  const { data: ordersData, loading: ordersLoading } = useDashboardOrdersWithLinesQuery({
    variables: { first: SALEOR_ORDERS_FIRST_MAX, where: ordersWhere },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const orders = useMemo(
    () => ordersData?.orders?.edges?.map((edge) => edge.node) || [],
    [ordersData],
  );

  const channel =
    getChannelSlugFromOrders(orders) || SALEOR_CONFIG.defaultChannel;

  const { data: reportData, loading: reportLoading } = useReportTopSellingProductsQuery({
    skip: !channel,
    variables: { channel, period, first: 5 },
    fetchPolicy: "cache-and-network",
    pollInterval: 60000,
  });

  const reportProducts = useMemo(
    () => reportData?.reportProductSales?.edges?.map((edge) => edge.node) || [],
    [reportData],
  );

  const aggregatedProducts = useMemo(
    () => aggregateTopProductsFromOrders(orders, 5),
    [orders],
  );

  const products = reportProducts.length ? reportProducts : aggregatedProducts;
  const loading = ordersLoading || reportLoading;

  const onFilterChange = (name, value) => {
    setFieldValue("filter_by", value);
  };

  return (
    <DashboardWrapper
      classes={{
        title: "TopSellingProduct",
        headerRight: (
          <SearchableSelectInput
            nameList={[
              {
                name: "filter_by",
                notitle: "true",
                inputprops: {
                  name: "filter_by",
                  id: "filter_by",
                  options: topStoreOption || [],
                  value: values?.filter_by ? values?.filter_by?.name : "",
                },
                store: "obj",
                setvalue: onFilterChange,
              },
            ]}
          />
        ),
      }}
    >
      <div className="top-selling-table datatable-wrapper table-responsive">
        {loading && (
          <div className="table-loader">
            <span>{t("Pleasewait")}...</span>
          </div>
        )}
        <Table>
          <tbody>
            {products.map((variant) => {
              const thumbnail = {
                original_url: variant?.product?.thumbnail?.url,
                asset_url: variant?.product?.thumbnail?.url,
              };

              return (
                <tr key={variant.id}>
                  <td>
                    <div className="img-info">
                      <Avatar
                        data={thumbnail}
                        placeHolder={placeHolderImage}
                        name={variant?.product?.name || variant?.name}
                      />
                      <div>
                        <h6>{variant?.sku || "-"}</h6>
                        <h5>{variant?.product?.name || variant?.name}</h5>
                      </div>
                    </div>
                  </td>
                  <td>
                    <h6>{t("orders") || "Orders"}</h6>
                    <h5>{variant?.quantityOrdered ?? 0}</h5>
                  </td>
                  <td>
                    <h6>{t("amount") || "Amount"}</h6>
                    <h5>{formatSaleorMoney(variant?.revenue?.gross)}</h5>
                  </td>
                </tr>
              );
            })}
            {!loading && !products.length && (
              <tr>
                <td colSpan={3}>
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

export default TopSellingProduct;
