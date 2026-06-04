"use client"
import React, { useContext } from "react";
import { Col, Row } from "reactstrap";
import { Field, Form, Formik } from "formik";
import Link from "next/link";
import LoginBoxWrapper from "@/utils/hoc/LoginBoxWrapper";
import { LogInSchema } from "@/utils/hooks/auth/useLogin";
import Btn from "@/elements/buttons/Btn";
import I18NextContext from "@/helper/i18NextContext";
import { useTranslation } from "@/app/i18n/client";
import { ReactstrapInput } from "@/components/reactstrapFormik";
import { useRouter } from "next/navigation";
import { useSaleorAuth } from "@/utils/hooks/auth/useSaleorAuth";
import ShowBox from "@/elements/alerts&Modals/ShowBox";

const Login = () => {
  const { i18Lang } = useContext(I18NextContext);
  const { t } = useTranslation(i18Lang, "common");
  const router = useRouter();
  const { login, loginLoading } = useSaleorAuth();
  const [showBoxMessage, setShowBoxMessage] = React.useState("");

  return (
    <div className="pro-login-page">
      <ShowBox showBoxMessage={showBoxMessage} />
      <LoginBoxWrapper>
        <div className="login-card-wrap">
          <div className="login-card-pro">
            <div className="top-mark" />
            <div className="login-head">
              <p className="overline">Vaalai Dashboard</p>
              <h2>{t("Log In Your Account")}</h2>
              <p className="desc">Sign in to manage orders, products, inventory, and business insights.</p>
            </div>

            <Formik
              initialValues={{
                email: "admin@example.com",
                password: "123456789",
              }}
              validationSchema={LogInSchema}
              onSubmit={async (values) => {
                const result = await login(values);
                if (result.ok) {
                  router.push(`/${i18Lang}/dashboard`);
                  return;
                }
                setShowBoxMessage(result.message || "Unable to login");
              }}
            >
              {() => (
                <Form>
                  <Row className="g-3">
                    <Col sm="12">
                      <Field
                        name="email"
                        type="email"
                        component={ReactstrapInput}
                        className="form-control"
                        id="email"
                        placeholder="Email Address"
                        label="EmailAddress"
                      />
                    </Col>

                    <Col sm="12">
                      <Field
                        name="password"
                        component={ReactstrapInput}
                        type="password"
                        className="form-control"
                        id="password"
                        placeholder="Password"
                        label="Password"
                      />
                    </Col>

                    <Col sm="12" className="d-flex justify-content-end">
                      <Link href={`/${i18Lang}/auth/forgot-password`} className="forgot-password">
                        {t("ForgotPassword")}?
                      </Link>
                    </Col>

                    <Col sm="12">
                      <Btn
                        title={loginLoading ? "Loading..." : "Login"}
                        className="btn w-100 justify-content-center login-btn-pro"
                        type="submit"
                        color="false"
                        disabled={loginLoading}
                      />
                    </Col>

                    <Col sm="12" className="text-center">
                      <div className="sign-up-box mt-2">
                        <h4>{"Don't Have Account?"}</h4>
                        <Link href={`/${i18Lang}/auth/register`}>{"Sign Up"}</Link>
                      </div>
                    </Col>
                  </Row>
                </Form>
              )}
            </Formik>
          </div>
        </div>
      </LoginBoxWrapper>

      <style jsx>{`
        .pro-login-page {
          width: 100%;
          position: relative;
          z-index: 1;
        }

        :global(.log-in-section) {
          position: relative;
          overflow: hidden;
          background: linear-gradient(130deg, #eef3f9 0%, #f8fbff 100%);
        }

        :global(.log-in-section::before) {
          content: "";
          position: absolute;
          inset: 0;
          background-image: linear-gradient(rgba(255, 255, 255, 0.64), rgba(255, 255, 255, 0.64));
          background-position: center;
          background-repeat: no-repeat;
          background-size: cover;
          pointer-events: none;
        }

        :global(.log-in-box) {
          background: transparent !important;
          padding: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
        }

        .login-card-wrap {
          max-width: 520px;
          margin: 0 auto;
          position: relative;
        }

        .login-card-pro {
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(148, 163, 184, 0.3);
          border-radius: 20px;
          box-shadow: 0 25px 55px rgba(15, 23, 42, 0.18);
          padding: 32px 30px;
          position: relative;
        }

        .top-mark {
          width: 44px;
          height: 5px;
          border-radius: 999px;
          background: linear-gradient(90deg, #0f766e 0%, #2563eb 100%);
          margin-bottom: 18px;
        }

        .login-head {
          margin-bottom: 18px;
        }

        .overline {
          margin: 0 0 6px;
          color: #2563eb;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .login-head h2 {
          margin: 0;
          color: #0f172a;
          font-size: 1.9rem;
          font-weight: 700;
          line-height: 1.25;
        }

        .desc {
          margin: 9px 0 0;
          color: #64748b;
          font-size: 0.95rem;
          line-height: 1.6;
        }

        :global(.login-card-pro .form-control) {
          height: 52px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          box-shadow: none;
          padding-left: 14px;
        }

        :global(.login-card-pro .form-control:focus) {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.13);
        }

        :global(.login-card-pro .forgot-password) {
          color: #2563eb;
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 600;
        }

        :global(.login-card-pro .forgot-password:hover) {
          color: #1d4ed8;
        }

        :global(.login-btn-pro) {
          height: 50px;
          border: 0;
          border-radius: 12px;
          background: linear-gradient(90deg, #0f766e 0%, #0e9f8b 100%);
          color: #ffffff;
          font-size: 0.96rem;
          font-weight: 700;
        }

        @media (max-width: 575.98px) {
          .login-card-pro {
            border-radius: 16px;
            padding: 24px 18px;
          }

          .login-head h2 {
            font-size: 1.6rem;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;
