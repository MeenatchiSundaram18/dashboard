import { getStockStatusClass, getStockStatusLabel } from "@/utils/stock/stockHelpers";
import { INITIAL_LOW_STOCK_THRESHOLD } from "@/utils/stock/stockConstants";

const StockStatusBadge = ({ quantity, threshold = INITIAL_LOW_STOCK_THRESHOLD }) => {
  const statusClass = getStockStatusClass(quantity, threshold);
  if (statusClass === "unknown") return <span className="text-muted">—</span>;

  return (
    <div className={`status-${statusClass} d-inline-flex`}>
      <span>{getStockStatusLabel(quantity, threshold)}</span>
    </div>
  );
};

export default StockStatusBadge;
