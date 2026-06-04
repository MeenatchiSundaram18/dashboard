import { INITIAL_LOW_STOCK_THRESHOLD } from "./stockConstants";

/** @deprecated Use useLowStockThreshold() — kept as fallback default only */
export const DEFAULT_LOW_STOCK_THRESHOLD = INITIAL_LOW_STOCK_THRESHOLD;

export const getVariantQuantity = (variant) => {
  if (variant?.quantityAvailable != null) return variant.quantityAvailable;
  if (!variant?.stocks?.length) return null;
  return variant.stocks.reduce((sum, stock) => sum + (stock?.quantity || 0), 0);
};

export const isZeroStockVariant = (variant) => {
  const quantity = getVariantQuantity(variant);
  if (quantity == null) return variant?.trackInventory !== false;
  return quantity <= 0;
};

export const isLowStockVariant = (variant, threshold = DEFAULT_LOW_STOCK_THRESHOLD) => {
  const quantity = getVariantQuantity(variant);
  if (quantity == null) return false;
  return quantity > 0 && quantity <= threshold;
};

export const flattenProductVariants = (products = [], predicate) => {
  return products.flatMap((product) =>
    (product?.variants || [])
      .filter(predicate)
      .map((variant) => ({
        id: `${product.id}-${variant.id}`,
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        productThumbnail: product.thumbnail?.url,
        variantId: variant.id,
        variantName: variant.name,
        sku: variant.sku,
        quantity: getVariantQuantity(variant),
        stocks: variant.stocks,
        trackInventory: variant.trackInventory,
      })),
  );
};

export const countVariants = (products = [], predicate) =>
  flattenProductVariants(products, predicate).length;

export const getStockStatusClass = (quantity, threshold = DEFAULT_LOW_STOCK_THRESHOLD) => {
  if (quantity == null) return "unknown";
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
};

export const getStockStatusLabel = (quantity, threshold = DEFAULT_LOW_STOCK_THRESHOLD) => {
  const status = getStockStatusClass(quantity, threshold);
  if (status === "out_of_stock") return "Out of stock";
  if (status === "low_stock") return "Low stock";
  if (status === "in_stock") return "In stock";
  return "—";
};

export const canInlineEditStock = (row) => (row?.stocks?.length ?? 0) <= 1;

export const buildStocksInput = (row, quantity) => {
  if (row?.stocks?.length === 1) {
    return [{ warehouse: row.stocks[0].warehouse.id, quantity }];
  }
  return [{ warehouse: row.warehouseId, quantity }];
};

export const getProductDetailPath = (i18Lang, productId) =>
  `/${i18Lang}/product/details/${encodeURIComponent(productId)}`;
