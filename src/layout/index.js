'use client'
import React, { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Container } from "reactstrap";
import ConvertPermissionArr from "../utils/customFunctions/ConvertPermissionArr";
import Footer from "./footer";
import Header from "./header";
import Sidebar from "./sidebar";
import { replacePath } from "../utils/customFunctions/ReplacePath";
import I18NextContext from "@/helper/i18NextContext";
import { getAuthToken, getStoredAccount } from "@/utils/auth/storage";

const canAccessPath = (account, pathname) => {
  const routeSegment = replacePath(pathname?.split("/")?.[2]);
  if (!routeSegment) return true;
  if (account?.isSuperAdmin) return true;
  if (account?.isStaff && routeSegment === "dashboard") return true;

  const securePaths = ConvertPermissionArr(account?.permissions || []);
  return securePaths.some((item) => item?.name === routeSegment);
};

const Layout = (props) => {
  const { i18Lang, setI18Lang } = useContext(I18NextContext);
  useEffect(() => {
    if (i18Lang == "") {
      setI18Lang(props.lng);
    }
  }, [i18Lang, props.lng, setI18Lang]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mode, setMode] = useState(false);
  const [ltr, setLtr] = useState(true);
  const router = useRouter();
  const path = usePathname();
  const isClient = useSyncExternalStore(() => () => {}, () => true, () => false);
  const token = isClient ? getAuthToken() : "";
  const account = isClient ? getStoredAccount() : null;
  const isAuthorized = Boolean(token && canAccessPath(account, path));

  useEffect(() => {
    mode ? document.body.classList.add("dark-only") : document.body.classList.remove("dark-only");
  }, [mode, ltr]);

  useEffect(() => {
    if (!isClient) return;

    if (!token) {
      router.replace(`/${i18Lang || props.lng}/auth/login`);
      return;
    }

    if (!canAccessPath(account, path)) {
      router.replace(`/${i18Lang || props.lng}/403`);
    }
  }, [account, isClient, path, token, i18Lang, props.lng, router]);

  if (!isClient || !isAuthorized) {
    return null;
  }

  return (
    <>
      <div className="page-wrapper compact-wrapper" id="pageWrapper">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} setMode={setMode} setLtr={setLtr} settingData={'settingData'} />
        <div className="page-body-wrapper">
          <Sidebar setSidebarOpen={setSidebarOpen} sidebarOpen={sidebarOpen} />
          <div className="page-body">
            <Container fluid={true}>
              {props.children}
            </Container>
            <Footer />
          </div>
        </div>
      </div>
    </>
  );
};

export default Layout;
