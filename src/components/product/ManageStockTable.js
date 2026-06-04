"use client";

import { useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Nav, NavItem, NavLink } from "reactstrap";
import { RiEyeLine } from "react-icons/ri";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import ReactDataTable from "@/components/commonComponent/ReactDataTable";
import { placeHolderImage } from "@/data/CommonPath";
import StockQuantityEditor from "@/components/product/stock/StockQuantityEditor";
import StockStatusBadge from "@/components/product/stock/StockStatusBadge";
import LowStockThresholdControl from "@/components/product/stock/LowStockThresholdControl";
import {
  useProductStockListQuery,
  useWarehouseListQuery,
  StockAvailability,
} from "@/utils/graphql/generated/hooks";
import {
  canInlineEditStock,
  flattenProductVariants,
  getProductDetailPath,
  isLowStockVariant,
  isZeroStockVariant,
} from "@/utils/stock/stockHelpers";
import { useLowStockThreshold } from "@/utils/stock/useLowStockThreshold";

const STOCK_TABS = [
  { id: "all", labelKey: "AllStocks" },
  { id: "zero", labelKey: "ZeroStockVariants" },
  { id: "low", labelKey: "LowStockVariants" },
];

const getVariantPredicate = (tab, threshold) => {
  if (tab === "zero") return isZeroStockVariant;
  if (tab === "low") return (variant) => isLowStockVariant(variant, threshold);
  return () => true;
};

const buildStockFilter = (tab, search, lowStockMax) => {
  const filter = {};
  if (search) filter.search = search;
  if (tab === "zero") filter.stockAvailability = StockAvailability.OutOfStock;
  if (tab === "low") {
    filter.stocks = { quantity: { gte: 1, lte: lowStockMax } };
  }
  return Object.keys(filter).length ? filter : undefined;
};

const ManageStockTable = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("zero");
  const [pageSize, setPageSize] = useState(25);
  const [paginationState, setPaginationState] = useState({ first: 25, after: null, last: null, before: null });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { threshold: lowStockThreshold } = useLowStockThreshold();

  const resetPagination = useCallback((size = pageSize) => {
    setPaginationState({ first: size, after: null, last: null, before: null });
    setPage(1);
  }, [pageSize]);

  const { data: warehouseData } = useWarehouseListQuery({
    variables: { first: 1 },
    fetchPolicy: "cache-first",
  });

  const defaultWarehouseId = warehouseData?.warehouses?.edges?.[0]?.node?.id;

  const { data, loading, refetch } = useProductStockListQuery({
    variables: {
      ...paginationState,
      filter: buildStockFilter(activeTab, search, lowStockThreshold),
    },
    fetchPolicy: "cache-and-network",
  });

  const products = useMemo(() => data?.products?.edges?.map((edge) => edge.node) || [], [data]);
  const pageInfo = data?.products?.pageInfo;
  const predicate = useMemo(
    () => getVariantPredicate(activeTab, lowStockThreshold),
    [activeTab, lowStockThreshold],
  );

  const rows = useMemo(() => flattenProductVariants(products, predicate), [products, predicate]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    resetPagination();
  };

  const handleNextPage = () => {
    if (!pageInfo?.hasNextPage) return;
    setPaginationState({ first: pageSize, after: pageInfo.endCursor, last: null, before: null });
    setPage((value) => value + 1);
  };

  const handlePreviousPage = () => {
    if (!pageInfo?.hasPreviousPage) return;
    setPaginationState({ first: null, after: null, last: pageSize, before: pageInfo.startCursor });
    setPage((value) => Math.max(1, value - 1));
  };

  const columns = useMemo(
    () => [
      {
        id: "image",
        header: t("Image"),
        cell: ({ row }) => (
          <img
            src={row.original.productThumbnail || placeHolderImage}
            alt={row.original.productName}
            width={44}
            height={44}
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
        id: "quantity",
        header: t("StockQuantity"),
        cell: ({ row }) =>
          canInlineEditStock(row.original) ? (
            <StockQuantityEditor
              row={row.original}
              defaultWarehouseId={defaultWarehouseId}
              onSaved={() => refetch()}
            />
          ) : (
            <span title={t("EditStockOnProductDetail")}>
              {row.original.quantity == null ? "—" : row.original.quantity}
            </span>
          ),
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
          const names = row.original.stocks?.map((stock) => stock.warehouse?.name).filter(Boolean);
          return names?.length ? names.join(", ") : "—";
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
    [defaultWarehouseId, i18Lang, lowStockThreshold, refetch, router, t],
  );

  return (
    <div className="manage-stock-page">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h4 className="mb-0">{t("ManageStocks")}</h4>
        <div className="d-flex flex-wrap align-items-center gap-3">
          <Nav pills className="stock-filter-tabs mb-0">
            {STOCK_TABS.map((tab) => (
              <NavItem key={tab.id}>
                <NavLink
                  className={activeTab === tab.id ? "active" : ""}
                  onClick={() => handleTabChange(tab.id)}
                  style={{ cursor: "pointer" }}
                >
                  {t(tab.labelKey)}
                </NavLink>
              </NavItem>
            ))}
          </Nav>
          <LowStockThresholdControl onChange={() => resetPagination()} />
        </div>
      </div>

      <ReactDataTable
        columns={columns}
        data={rows}
        loading={loading}
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          resetPagination(size);
        }}
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          resetPagination();
        }}
        searchPlaceholder={t("SearchProducts")}
        onRowClick={(row) => router.push(getProductDetailPath(i18Lang, row.productId))}
        pagination={{
          page,
          totalCount: data?.products?.totalCount,
          hasNextPage: Boolean(pageInfo?.hasNextPage),
          hasPreviousPage: Boolean(pageInfo?.hasPreviousPage),
          onNextPage: handleNextPage,
          onPreviousPage: handlePreviousPage,
        }}
      />

      <p className="small text-muted mt-2 mb-0">
        {t("StockPaginationNote")} · {rows.length} {t("Variant").toLowerCase()}s on this page
      </p>

      <style jsx>{`
        .manage-stock-page :global(.stock-filter-tabs .nav-link.active) {
          background: var(--theme-color, #0da487);
          color: #fff;
        }
        .manage-stock-page :global(.status-low_stock span) {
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

export default ManageStockTable;
