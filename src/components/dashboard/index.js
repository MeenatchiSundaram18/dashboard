import ProductStockReportTable from "./productStockReport/ProductStockReportTable"
import RecentOrderTable from "./recentOrders/RecentOrderTable"
import RevenueAndTopVendor from "./Revenue&TopVendor"
import StockSummaryTiles from "./productStockReport/StockSummaryTiles"
import SalesSummarySection from "./SalesSummarySection"
import TopDashSection from "./TopDashSection"

const MainDashboard = () => {
    return (
        <>
            <TopDashSection />
            <SalesSummarySection />
            <StockSummaryTiles />
            <section>
                <RevenueAndTopVendor />
                <RecentOrderTable />
                <ProductStockReportTable />
            </section>
        </>
    )
}

export default MainDashboard