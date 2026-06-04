"use client";

import { Col } from "reactstrap";
import { useParams } from "next/navigation";
import ProductStockDetailPage from "@/components/product/stock/ProductStockDetailPage";

const ProductStockDetails = () => {
  const params = useParams();
  const productId = params?.id ? decodeURIComponent(params.id) : null;

  return (
    <Col sm="12">
      {productId ? <ProductStockDetailPage productId={productId} /> : null}
    </Col>
  );
};

export default ProductStockDetails;
