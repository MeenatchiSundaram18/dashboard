import { Col, Row } from "reactstrap"
import { Form, Formik } from "formik"
import { topStoreOption } from "../../../data/TabTitleListData"
import TopSellingProduct from "./TopSellingProduct"
import DashboardRecentOrders from "./DashboardRecentOrders"

const RecentOrderTable = () => {
    return (
        <Row className="theme-form dashboard-form">
            <Col xl={5} md={6} className="">
                <Formik initialValues={{ filter_by: topStoreOption[0] }}>
                    {({ values, setFieldValue }) => (
                        <Form>
                            <TopSellingProduct values={values} setFieldValue={setFieldValue} />
                        </Form>
                    )}
                </Formik>
            </Col>
            <Col xl={7} md={6}>
                <DashboardRecentOrders />
            </Col>
        </Row>
    )
}

export default RecentOrderTable