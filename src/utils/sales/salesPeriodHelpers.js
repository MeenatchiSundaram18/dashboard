import {
  endOfDay,
  format,
  startOfDay,
  startOfMonth,
  startOfYear,
  subDays,
} from "date-fns";
import SALEOR_CONFIG from "@/config/saleor.config";

/** Saleor enforces a maximum of 100 records per `orders` connection request. */
export const SALEOR_ORDERS_FIRST_MAX = 100;

export const SALES_PERIOD_KEYS = {
  today: "today",
  week: "last_week",
  month: "last_month",
};

/** Maps dashboard filter values to Saleor ReportingPeriod (week/year use closest available period). */
export const toReportingPeriod = (filterValue) => {
  if (filterValue === SALES_PERIOD_KEYS.today || filterValue === SALES_PERIOD_KEYS.week) {
    return "TODAY";
  }
  return "THIS_MONTH";
};

export const getPeriodDateRange = (filterValue) => {
  const now = new Date();

  switch (filterValue) {
    case SALES_PERIOD_KEYS.today:
      return { gte: startOfDay(now).toISOString(), lte: now.toISOString() };
    case SALES_PERIOD_KEYS.week:
      return { gte: subDays(startOfDay(now), 6).toISOString(), lte: now.toISOString() };
    case SALES_PERIOD_KEYS.month:
      return { gte: startOfMonth(now).toISOString(), lte: now.toISOString() };
    default:
      return { gte: startOfYear(now).toISOString(), lte: now.toISOString() };
  }
};

/** Last N days for revenue chart. */
export const getChartDateRange = (days = 30) => {
  const now = new Date();
  return {
    gte: subDays(startOfDay(now), days - 1).toISOString(),
    lte: now.toISOString(),
  };
};

export const buildOrdersWhere = (filterValue, channelId) => {
  const where = {
    createdAt: getPeriodDateRange(filterValue),
  };

  if (channelId) {
    where.channelId = { eq: channelId };
  }

  return where;
};

export const buildChartOrdersWhere = (days = 30) => ({
  createdAt: getChartDateRange(days),
});

export const sumOrderRevenue = (orders = []) =>
  orders.reduce((sum, order) => sum + (order?.total?.gross?.amount || 0), 0);

export const getRevenueFromOrders = (orders = []) => {
  const amount = sumOrderRevenue(orders);
  const currency = orders.find((o) => o?.total?.gross?.currency)?.total?.gross?.currency;

  return { amount, currency };
};

export const getChannelSlugFromOrders = (orders = []) =>
  orders.find((o) => o?.channel?.slug)?.channel?.slug || SALEOR_CONFIG.defaultChannel;

export const aggregateTopProductsFromOrders = (orders = [], limit = 5) => {
  const variantMap = new Map();

  orders.forEach((order) => {
    (order?.lines || []).forEach((line) => {
      const variantId = line?.variant?.id || `${line?.productSku}-${line?.variantName}`;
      const currency =
        line?.totalPrice?.gross?.currency || order?.total?.gross?.currency || "GBP";

      if (!variantMap.has(variantId)) {
        variantMap.set(variantId, {
          id: variantId,
          name: line?.variant?.name || line?.variantName || line?.productName,
          sku: line?.variant?.sku || line?.productSku,
          product: line?.variant?.product || {
            name: line?.productName,
            thumbnail: null,
          },
          quantityOrdered: 0,
          revenue: { gross: { amount: 0, currency } },
        });
      }

      const entry = variantMap.get(variantId);
      entry.quantityOrdered += line?.quantity || 0;
      entry.revenue.gross.amount += line?.totalPrice?.gross?.amount || 0;
    });
  });

  return Array.from(variantMap.values())
    .sort((a, b) => b.quantityOrdered - a.quantityOrdered)
    .slice(0, limit);
};

export const buildDailyRevenueSeries = (orders = [], days = 30) => {
  const now = new Date();
  const currency = orders.find((o) => o?.total?.gross?.currency)?.total?.gross?.currency;
  const labels = [];
  const revenues = [];

  for (let i = days - 1; i >= 0; i -= 1) {
    const day = subDays(startOfDay(now), i);
    const rangeStart = startOfDay(day);
    const rangeEnd = i === 0 ? now : endOfDay(day);

    labels.push(format(day, "MMM d"));
    revenues.push(
      orders.reduce((sum, order) => {
        const created = new Date(order.created);
        if (created >= rangeStart && created <= rangeEnd) {
          return sum + (order?.total?.gross?.amount || 0);
        }
        return sum;
      }, 0),
    );
  }

  return { labels, revenues, currency };
};

export const formatSaleorMoney = (money, convertCurrency) => {
  if (!money || (money.amount == null && !money.currency)) return "-";

  const amount = money.amount ?? 0;

  if (money.currency) {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: money.currency,
    }).format(amount);
  }

  if (typeof convertCurrency === "function") {
    return convertCurrency(amount);
  }

  return amount.toFixed(2);
};
