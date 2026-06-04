"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Nav, NavItem, NavLink, TabContent, TabPane } from "reactstrap";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import ReactDataTable from "@/components/commonComponent/ReactDataTable";
import StockStatusBadge from "@/components/product/stock/StockStatusBadge";
import LowStockThresholdControl from "@/components/product/stock/LowStockThresholdControl";
import { placeHolderImage } from "@/data/CommonPath";
import { useProductStockListQuery, StockAvailability } from "@/utils/graphql/generated/hooks";
import {
  flattenProductVariants,
  getProductDetailPath,
  isLowStockVariant,
  isZeroStockVariant,
} from "@/utils/stock/stockHelpers";
import { useLowStockThreshold } from "@/utils/stock/useLowStockThreshold";
import { RiEyeLine } from "react-icons/ri";
import { Button } from "reactstrap";

const DASHBOARD_PAGE_SIZE = 8;

const SaleorStockTables = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("zero");
  const { threshold: lowStockThreshold } = useLowStockThreshold();

  const zeroStockQuery = useProductStockListQuery({
    variables: {
      first: 50,
      filter: { stockAvailability: StockAvailability.OutOfStock },
    },
    fetchPolicy: "cache-and-network",
  });

  const lowStockQuery = useProductStockListQuery({
    variables: {
      first: 50,
      filter: {
        stocks: { quantity: { gte: 1, lte: lowStockThreshold } },
      },
    },
    fetchPolicy: "cache-and-network",
  });

  const zeroStockProducts = useMemo(
    () => zeroStockQuery.data?.products?.edges?.map((edge) => edge.node) || [],
    [zeroStockQuery.data],
  );

  const lowStockProducts = useMemo(
    () => lowStockQuery.data?.products?.edges?.map((edge) => edge.node) || [],
    [lowStockQuery.data],
  );

  const zeroStockRows = useMemo(
    () => flattenProductVariants(zeroStockProducts, isZeroStockVariant).slice(0, DASHBOARD_PAGE_SIZE),
    [zeroStockProducts],
  );

  const lowStockRows = useMemo(
    () =>
      flattenProductVariants(lowStockProducts, (variant) => isLowStockVariant(variant, lowStockThreshold)).slice(
        0,
        DASHBOARD_PAGE_SIZE,
      ),
    [lowStockProducts, lowStockThreshold],
  );

  const zeroVariantTotal = useMemo(
    () => flattenProductVariants(zeroStockProducts, isZeroStockVariant).length,
    [zeroStockProducts],
  );

  const lowVariantTotal = useMemo(
    () =>
      flattenProductVariants(lowStockProducts, (variant) => isLowStockVariant(variant, lowStockThreshold)).length,
    [lowStockProducts, lowStockThreshold],
  );

  const columns = useMemo(
    () => [
      {
        id: "image",
        header: t("Image"),
        cell: ({ row }) => (
          <img
            src={row.original.productThumbnail || placeHolderImage}
            alt={row.original.productName}
            width={40}
            height={40}
            style={{ objectFit: "cover", borderRadius: 4 }}
          />
        ),
      },
      {
        accessorKey: "productName",
        header: t("Product"),
        cell: ({ row }) => <span className="fw-semibold">{row.original.productName}</span>,
      },
      {
        accessorKey: "variantName",
        header: t("Variant"),
        cell: ({ row }) => row.original.variantName || "—",
      },
      {
        accessorKey: "sku",
        header: "SKU",
        cell: ({ row }) => row.original.sku || "—",
      },
      {
        accessorKey: "quantity",
        header: t("StockQuantity"),
        cell: ({ row }) => (row.original.quantity == null ? "—" : row.original.quantity),
      },
      {
        id: "status",
        header: t("Stock"),
        cell: ({ row }) => <StockStatusBadge quantity={row.original.quantity} threshold={lowStockThreshold} />,
      },
      {
        id: "warehouses",
        header: t("Warehouse"),
        cell: ({ row }) => {
          const warehouses = row.original.stocks?.map((stock) => stock.warehouse?.name).filter(Boolean);
          return warehouses?.length ? warehouses.join(", ") : "—";
        },
      },
      {
        id: "actions",
        header: t("Action"),
        cell: ({ row }) => (
          <Button
            color="link"
            className="p-0 text-primary"
            onClick={(event) => {
              event.stopPropagation();
              router.push(getProductDetailPath(i18Lang, row.original.productId));
            }}
          >
            <RiEyeLine />
          </Button>
        ),
      },
    ],
    [i18Lang, lowStockThreshold, router, t],
  );

  const activeRows = activeTab === "zero" ? zeroStockRows : lowStockRows;
  const activeLoading = activeTab === "zero" ? zeroStockQuery.loading : lowStockQuery.loading;

  return (
    <div className="saleor-stock-dashboard">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h5 className="mb-0">{t("ProductStockReport")}</h5>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <LowStockThresholdControl />
          <Nav pills className="stock-tabs mb-0">
          <NavItem>
            <NavLink
              className={activeTab === "zero" ? "active" : ""}
              onClick={() => setActiveTab("zero")}
              style={{ cursor: "pointer" }}
            >
              {t("ZeroStockVariants")} ({zeroVariantTotal})
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink
              className={activeTab === "low" ? "active" : ""}
              onClick={() => setActiveTab("low")}
              style={{ cursor: "pointer" }}
            >
              {t("LowStockVariants")} ≤{lowStockThreshold} ({lowVariantTotal})
            </NavLink>
          </NavItem>
        </Nav>
        </div>
      </div>

      <TabContent activeTab={activeTab}>
        <TabPane tabId="zero">
          <ReactDataTable
            columns={columns}
            data={activeTab === "zero" ? activeRows : []}
            loading={activeTab === "zero" && activeLoading}
            onRowClick={(row) => router.push(getProductDetailPath(i18Lang, row.productId))}
          />
        </TabPane>
        <TabPane tabId="low">
          <ReactDataTable
            columns={columns}
            data={activeTab === "low" ? activeRows : []}
            loading={activeTab === "low" && activeLoading}
            onRowClick={(row) => router.push(getProductDetailPath(i18Lang, row.productId))}
          />
        </TabPane>
      </TabContent>

      <style jsx>{`
        .saleor-stock-dashboard :global(.stock-tabs .nav-link) {
          font-size: 13px;
          padding: 6px 14px;
        }
        .saleor-stock-dashboard :global(.stock-tabs .nav-link.active) {
          background: var(--theme-color, #0da487);
          color: #fff;
        }
        .saleor-stock-dashboard :global(.status-low_stock span) {
          background: #fef0c7;
          color: #b54708;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
      `}</style>
    </div>
  );
};

export default SaleorStockTables;
