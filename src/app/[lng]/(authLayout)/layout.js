"use client";
import React, { useContext, useEffect } from "react";
import { use } from "react";
import I18NextContext from "@/helper/i18NextContext";
import { Col, Container, Row } from "reactstrap";
import { useRouter } from "next/navigation";
import { getAuthToken } from "@/utils/auth/storage";

const AuthLayout = ({ children, params }) => {
  const { i18Lang, setI18Lang } = useContext(I18NextContext);
  const { lng } = use(params);
  const router = useRouter();

  useEffect(() => {
    if (i18Lang === "") {
      setI18Lang(lng);
    }
  }, [i18Lang, lng, setI18Lang]);

  useEffect(() => {
    if (getAuthToken()) {
      router.replace(`/${lng}/dashboard`);
    }
  }, [lng, i18Lang, setI18Lang, router]);

  return (
    <section className="log-in-section section-b-space d-flex align-items-center" style={{ minHeight: "100vh" }}>
      <Container className="w-100">
        <Row className="justify-content-center">
          <Col xxl="10" xl="11" lg="11" md="12">
            {children}
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default AuthLayout;
