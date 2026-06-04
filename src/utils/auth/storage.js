import Cookies from "js-cookie";
import { SALEOR_CONFIG } from "@/config/saleor.config";

const cookieOptions = {
  expires: 7,
  sameSite: "Lax",
};

const saleorPermissionMap = {
  HANDLE_CHECKOUTS: ["checkout.index", "checkout.create"],
  HANDLE_PAYMENTS: ["order.index", "order.details"],
  HANDLE_TAXES: ["tax.index"],
  MANAGE_CHECKOUTS: ["checkout.index", "checkout.create"],
  MANAGE_CHANNELS: ["store.index", "store.create"],
  MANAGE_GIFT_CARD: ["coupon.index"],
  MANAGE_MENUS: ["theme.index", "setting.index"],
  MANAGE_ORDERS: ["order.index", "order.create", "order.details"],
  MANAGE_ORDERS_IMPORT: ["order.index", "order.create"],
  MANAGE_PRODUCTS: ["product.index", "product.create", "attribute.index", "attribute.create", "category.index", "tag.index", "tag.create"],
  MANAGE_PRODUCT_TYPES_AND_ATTRIBUTES: ["attribute.index", "attribute.create"],
  MANAGE_USERS: ["user.index", "user.create", "role.index"],
  MANAGE_STAFF: ["user.index", "user.create", "role.index"],
  MANAGE_SETTINGS: ["setting.index", "currency.index", "shipping.index", "tax.index", "store.index"],
  MANAGE_SHIPPING: ["shipping.index", "shipping.create"],
  MANAGE_TAXES: ["tax.index"],
  MANAGE_DISCOUNTS: ["coupon.index"],
  MANAGE_PAGES: ["page.index", "blog.index", "category.index", "tag.index"],
  MANAGE_PAGE_TYPES_AND_ATTRIBUTES: ["page.index", "attribute.index", "attribute.create"],
};

const normalizePermission = (permission) => {
  if (!permission) return [];

  if (permission.code) {
    const mappedPermissions = saleorPermissionMap[permission.code] || [];

    return mappedPermissions.map((name) => ({
      id: `${permission.code}-${name}`,
      name,
      saleorCode: permission.code,
    }));
  }

  if (permission.name?.match(/^[a-z_]+\.[a-z_]+$/i)) return [permission];

  return [];
};

const normalizeSaleorPermissions = (permissions = []) => {
  const mapped = permissions.flatMap(normalizePermission);

  return mapped.length ? mapped : permissions;
};

const normalizeAccount = (account) => {
  if (!account) return null;

  const sourcePermissions = account.user?.userPermissions || account.permissions || [];
  const permissions = normalizeSaleorPermissions(sourcePermissions);

  return {
    ...account,
    permissions,
    isStaff: Boolean(account.isStaff || account.user?.isStaff),
    isSuperAdmin: Boolean((account.isStaff || account.user?.isStaff) && !permissions.length),
  };
};

export const getAuthToken = () => {
  if (typeof window === "undefined") return "";
  return Cookies.get(SALEOR_CONFIG.authTokenStorageKey) || "";
};

export const getStoredAccount = () => {
  if (typeof window === "undefined") return null;

  const rawAccount = localStorage.getItem(SALEOR_CONFIG.authAccountStorageKey);
  if (!rawAccount) return null;

  try {
    const account = normalizeAccount(JSON.parse(rawAccount));
    localStorage.setItem(SALEOR_CONFIG.authAccountStorageKey, JSON.stringify(account));
    return account;
  } catch (error) {
    console.error("Unable to parse stored account", error);
    return null;
  }
};

export const setAuthSession = ({ token, user }) => {
  if (typeof window === "undefined") return;

  if (token) {
    Cookies.set(SALEOR_CONFIG.authTokenStorageKey, token, cookieOptions);
  }

  if (user) {
    const permissions = normalizeSaleorPermissions(user.userPermissions || []);
    const accountData = {
      id: user.id,
      email: user.email,
      name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
      permissions,
      isStaff: Boolean(user.isStaff),
      isSuperAdmin: Boolean(user.isStaff && !permissions.length),
      user,
    };

    Cookies.set("account", JSON.stringify(accountData), cookieOptions);
    localStorage.setItem(SALEOR_CONFIG.authAccountStorageKey, JSON.stringify(accountData));
  }
};

export const clearAuthSession = () => {
  if (typeof window === "undefined") return;
  Cookies.remove(SALEOR_CONFIG.authTokenStorageKey);
  Cookies.remove("account");
  localStorage.removeItem(SALEOR_CONFIG.authAccountStorageKey);
  localStorage.removeItem("role");
};
