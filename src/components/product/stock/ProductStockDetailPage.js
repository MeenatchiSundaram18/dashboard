"use client";

import { useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Col, Input, Row, Table } from "reactstrap";
import { RiArrowLeftLine, RiCheckLine } from "react-icons/ri";
import { useTranslation } from "@/app/i18n/client";
import I18NextContext from "@/helper/i18NextContext";
import Loader from "@/components/commonComponent/Loader";
import { placeHolderImage } from "@/data/CommonPath";
import StockStatusBadge from "@/components/product/stock/StockStatusBadge";
import LowStockThresholdControl from "@/components/product/stock/LowStockThresholdControl";
import {
  useProductStockDetailQuery,
  useProductVariantStocksCreateMutation,
  useProductVariantStocksUpdateMutation,
  useWarehouseListQuery,
} from "@/utils/graphql/generated/hooks";
import { ToastNotification } from "@/utils/customFunctions/ToastNotification";
import { getVariantQuantity, isLowStockVariant, isZeroStockVariant } from "@/utils/stock/stockHelpers";
import { useLowStockThreshold } from "@/utils/stock/useLowStockThreshold";

const ProductStockDetailPage = ({ productId }) => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const router = useRouter();
  const { threshold: lowStockThreshold } = useLowStockThreshold();

  const { data, loading, refetch } = useProductStockDetailQuery({
    variables: { id: productId },
    fetchPolicy: "cache-and-network",
  });

  const { data: warehouseData } = useWarehouseListQuery({ variables: { first: 100 } });
  const warehouses = useMemo(
    () => warehouseData?.warehouses?.edges?.map((edge) => edge.node) || [],
    [warehouseData],
  );

  const [updateStock, { loading: updating }] = useProductVariantStocksUpdateMutation();
  const [createStock, { loading: creating }] = useProductVariantStocksCreateMutation();
  const [draftQuantities, setDraftQuantities] = useState({});

  const product = data?.product;

  const getDraftKey = (variantId, warehouseId) => `${variantId}-${warehouseId || "default"}`;

  const getDraftValue = (variant, stock) => {
    const key = getDraftKey(variant.id, stock?.warehouse?.id);
    if (draftQuantities[key] != null) return draftQuantities[key];
    if (stock) return stock.quantity;
    return getVariantQuantity(variant) ?? 0;
  };

  const handleQuantityChange = (variantId, warehouseId, value) => {
    setDraftQuantities((current) => ({
      ...current,
      [getDraftKey(variantId, warehouseId)]: value,
    }));
  };

  const handleSaveVariant = async (variant) => {
    const stocks = variant.stocks?.length
      ? variant.stocks.map((stock) => ({
          warehouse: stock.warehouse.id,
          quantity: Math.max(0, Number.parseInt(getDraftValue(variant, stock), 10) || 0),
        }))
      : [
          {
            warehouse: warehouses[0]?.id,
            quantity: Math.max(
              0,
              Number.parseInt(getDraftValue(variant, null), 10) || 0,
            ),
          },
        ];

    if (!stocks[0]?.warehouse) {
      ToastNotification("error", "No warehouse available.");
      return;
    }

    try {
      const hasExisting = variant.stocks?.length > 0;
      const response = hasExisting
        ? await updateStock({ variables: { variantId: variant.id, stocks } })
        : await createStock({ variables: { variantId: variant.id, stocks } });

      const errors = hasExisting
        ? response.data?.productVariantStocksUpdate?.errors
        : response.data?.productVariantStocksCreate?.errors;

      if (errors?.length) {
        ToastNotification("error", errors[0]?.message || "Failed to update stock.");
        return;
      }

      ToastNotification("success", "Stock updated.");
      setDraftQuantities({});
      refetch();
    } catch {
      ToastNotification("error", "Failed to update stock.");
    }
  };

  if (loading && !product) return <Loader />;

  if (!product) {
    return (
      <Card>
        <CardBody>
          <p className="mb-3">{t("ProductNotFound")}</p>
          <Button color="primary" onClick={() => router.push(`/${i18Lang}/product/stock`)}>
            {t("BackToManageStocks")}
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="product-stock-detail">
      <Button color="link" className="ps-0 mb-3" onClick={() => router.push(`/${i18Lang}/product/stock`)}>
        <RiArrowLeftLine className="me-1" />
        {t("BackToManageStocks")}
      </Button>

      <Card className="mb-4">
        <CardBody>
          <Row className="align-items-center g-3">
            <Col xs="auto">
              <img
                src={product.thumbnail?.url || placeHolderImage}
                alt={product.name}
                width={96}
                height={96}
                style={{ objectFit: "cover", borderRadius: 8 }}
              />
            </Col>
            <Col>
              <h4 className="mb-1">{product.name}</h4>
              <p className="text-muted mb-0">{product.slug}</p>
            </Col>
          </Row>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h5 className="mb-3">{t("VariantStockLevels")}</h5>
          <div className="table-responsive">
            <Table className="theme-table align-middle">
              <thead>
                <tr>
                  <th>{t("Variant")}</th>
                  <th>SKU</th>
                  <th>{t("Stock")}</th>
                  <th>{t("Warehouse")}</th>
                  <th>{t("StockQuantity")}</th>
                  <th>{t("Action")}</th>
                </tr>
              </thead>
              <tbody>
                {product.variants?.length ? (
                  product.variants.map((variant) => {
                    const quantity = getVariantQuantity(variant);
                    const isZero = isZeroStockVariant(variant);
                    const isLow = isLowStockVariant(variant, lowStockThreshold);

                    if (variant.stocks?.length) {
                      return variant.stocks.map((stock, index) => (
                        <tr
                          key={`${variant.id}-${stock.warehouse.id}`}
                          className={isZero ? "table-danger" : isLow ? "table-warning" : ""}
                        >
                          {index === 0 && (
                            <>
                              <td rowSpan={variant.stocks.length}>{variant.name}</td>
                              <td rowSpan={variant.stocks.length}>{variant.sku || "—"}</td>
                              <td rowSpan={variant.stocks.length}>
                                <StockStatusBadge quantity={quantity} threshold={lowStockThreshold} />
                              </td>
                            </>
                          )}
                          <td>{stock.warehouse.name}</td>
                          <td>
                            <Input
                              bsSize="sm"
                              type="number"
                              min={0}
                              value={getDraftValue(variant, stock)}
                              onChange={(event) =>
                                handleQuantityChange(variant.id, stock.warehouse.id, event.target.value)
                              }
                              style={{ maxWidth: 120 }}
                            />
                          </td>
                          {index === 0 && (
                            <td rowSpan={variant.stocks.length}>
                              <Button
                                size="sm"
                                color="primary"
                                disabled={updating || creating}
                                onClick={() => handleSaveVariant(variant)}
                              >
                                <RiCheckLine className="me-1" />
                                {t("Save")}
                              </Button>
                            </td>
                          )}
                        </tr>
                      ));
                    }

                    return (
                      <tr key={variant.id} className={isZero ? "table-danger" : isLow ? "table-warning" : ""}>
                        <td>{variant.name}</td>
                        <td>{variant.sku || "—"}</td>
                        <td>
                          <StockStatusBadge quantity={quantity} threshold={lowStockThreshold} />
                        </td>
                        <td>
                          {warehouses[0]?.name || "—"}
                          {!warehouses.length && (
                            <span className="small text-danger d-block">{t("NoWarehouseConfigured")}</span>
                          )}
                        </td>
                        <td>
                          <Input
                            bsSize="sm"
                            type="number"
                            min={0}
                            value={getDraftValue(variant, null)}
                            onChange={(event) => handleQuantityChange(variant.id, null, event.target.value)}
                            style={{ maxWidth: 120 }}
                          />
                        </td>
                        <td>
                          <Button
                            size="sm"
                            color="primary"
                            disabled={updating || creating || !warehouses.length}
                            onClick={() => handleSaveVariant(variant)}
                          >
                            <RiCheckLine className="me-1" />
                            {t("Save")}
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-4">
                      {t("NoVariantsFound")}
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
            <p className="small text-muted mb-0">
              {t("LowStockHighlightNote")} (≤{lowStockThreshold})
            </p>
            <LowStockThresholdControl />
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default ProductStockDetailPage;
