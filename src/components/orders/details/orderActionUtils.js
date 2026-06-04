export const getActionError = (payload) => {
  const errors = payload?.errors || [];
  return errors[0]?.message || errors[0]?.code || "";
};

export const formatMoney = (money) => {
  if (!money?.currency) return "-";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: money.currency,
  }).format(money.amount || 0);
};

export const toPositiveNumber = (value) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : 0;
};

export const getOrderCurrency = (order) =>
  order?.total?.gross?.currency || order?.totalCharged?.currency || order?.totalBalance?.currency || "GBP";

export const getFirstWarehouse = (line) => line?.allocations?.[0]?.warehouse || null;

export const getWarehouseStock = (line, warehouseId) =>
  line?.variant?.stocks?.find((stock) => stock.warehouse.id === warehouseId) || null;

export const getAllocatedQuantityForLine = (line, warehouseId) =>
  line?.allocations?.find((allocation) => allocation.warehouse.id === warehouseId)?.quantity || 0;

export const getLineAvailableQuantityInWarehouse = (line, warehouseId) => {
  const stock = getWarehouseStock(line, warehouseId);
  if (!stock) return 0;

  return stock.quantity - stock.quantityAllocated + getAllocatedQuantityForLine(line, warehouseId);
};

export const getFulfillmentWarehouses = (line, warehouses = []) => {
  const stockWarehouses =
    line?.variant?.stocks?.map((stock) => ({
      id: stock.warehouse.id,
      name: stock.warehouse.name,
    })) || [];

  const allocationWarehouses =
    line?.allocations?.map((allocation) => ({
      id: allocation.warehouse.id,
      name: allocation.warehouse.name,
    })) || [];

  return [...warehouses, ...stockWarehouses, ...allocationWarehouses].filter(
    (warehouse, index, allWarehouses) => warehouse?.id && allWarehouses.findIndex((item) => item.id === warehouse.id) === index,
  );
};
