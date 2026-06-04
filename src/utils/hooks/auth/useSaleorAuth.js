"use client";

import { gql, useMutation } from "@apollo/client";
import { SALEOR_CONFIG } from "@/config/saleor.config";
import { setAuthSession } from "@/utils/auth/storage";

const TOKEN_CREATE = gql`
  mutation TokenCreate($email: String!, $password: String!) {
    tokenCreate(email: $email, password: $password) {
      token
      refreshToken
      csrfToken
      user {
        id
        email
        firstName
        lastName
        isStaff
        userPermissions {
          code
          name
        }
      }
      errors {
        field
        message
        code
      }
    }
  }
`;

const REQUEST_PASSWORD_RESET = gql`
  mutation RequestPasswordReset($email: String!, $redirectUrl: String!, $channel: String) {
    requestPasswordReset(email: $email, redirectUrl: $redirectUrl, channel: $channel) {
      errors {
        field
        message
        code
      }
    }
  }
`;

const mapFirstError = (errors = []) => {
  if (!errors.length) return "";
  return errors[0]?.message || errors[0]?.code || "Authentication failed";
};

export const useSaleorAuth = () => {
  const [tokenCreate, tokenState] = useMutation(TOKEN_CREATE);
  const [requestPasswordReset, forgotPasswordState] = useMutation(REQUEST_PASSWORD_RESET);

  const login = async ({ email, password }) => {
    const { data } = await tokenCreate({
      variables: { email, password },
    });

    const payload = data?.tokenCreate;
    const token = payload?.token;
    const user = payload?.user;
    const errors = payload?.errors || [];

    if (errors.length || !token) {
      return { ok: false, message: mapFirstError(errors) };
    }

    setAuthSession({ token, user });
    return { ok: true, data: payload };
  };

  const forgotPassword = async ({ email }) => {
    if (!SALEOR_CONFIG.forgotPasswordRedirectUrl) {
      return {
        ok: false,
        message: "Reset password URL is missing. Set NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL in .env.",
      };
    }

    const { data } = await requestPasswordReset({
      variables: {
        email,
        redirectUrl: SALEOR_CONFIG.forgotPasswordRedirectUrl,
        channel: SALEOR_CONFIG.defaultChannel,
      },
    });

    const errors = data?.requestPasswordReset?.errors || [];

    if (errors.length) {
      return { ok: false, message: mapFirstError(errors) };
    }

    return { ok: true };
  };

  return {
    login,
    forgotPassword,
    loginLoading: tokenState.loading,
    forgotPasswordLoading: forgotPasswordState.loading,
  };
};
