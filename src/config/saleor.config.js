/**
 * Saleor Configuration
 * This file contains all Saleor-related configuration
 */

export const SALEOR_CONFIG = {
  apiUrl: process.env.NEXT_PUBLIC_SALEOR_API_URL,
  apiToken: process.env.SALEOR_API_TOKEN,
  authTokenStorageKey: process.env.NEXT_PUBLIC_SALEOR_AUTH_TOKEN_KEY || 'uat',
  authAccountStorageKey: process.env.NEXT_PUBLIC_SALEOR_AUTH_ACCOUNT_KEY || 'account',
  forgotPasswordRedirectUrl: process.env.NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL || '',
  defaultChannel: process.env.NEXT_PUBLIC_SALEOR_CHANNEL || undefined,
  timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT) || 30000,
  environment: process.env.NEXT_PUBLIC_APP_ENV || 'development',
};

// Validate required configuration
export const validateSaleorConfig = () => {
  if (!SALEOR_CONFIG.apiUrl) {
    console.warn('⚠️  NEXT_PUBLIC_SALEOR_API_URL is not configured');
  }
  if (!SALEOR_CONFIG.apiToken) {
    console.warn('⚠️  SALEOR_API_TOKEN is not configured');
  }
  if (!SALEOR_CONFIG.forgotPasswordRedirectUrl) {
    console.warn('⚠️  NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL is not configured');
  }
};

export default SALEOR_CONFIG;
