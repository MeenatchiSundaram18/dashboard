/**
 * GraphQL Request Client
 * Lightweight GraphQL client for simple queries/mutations
 */

import { GraphQLClient } from 'graphql-request';
import { SALEOR_CONFIG } from '@/config/saleor.config';

export const gqlClient = new GraphQLClient(SALEOR_CONFIG.apiUrl, {
  headers: {
    'Authorization': SALEOR_CONFIG.apiToken ? `Bearer ${SALEOR_CONFIG.apiToken}` : '',
    'Content-Type': 'application/json',
  },
  timeout: SALEOR_CONFIG.timeout,
});

/**
 * Execute a GraphQL request
 * @param {*} query - GraphQL query or mutation string
 * @param {*} variables - Query variables
 * @returns Promise with query result
 */
export const executeGraphQL = async (query, variables = {}) => {
  try {
    const result = await gqlClient.request(query, variables);
    return result;
  } catch (error) {
    console.error('GraphQL Request Error:', error);
    throw error;
  }
};

export default gqlClient;
