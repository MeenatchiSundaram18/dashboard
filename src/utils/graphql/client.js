/**
 * GraphQL Client Setup
 * Apollo Client configuration for Saleor API communication
 */

import { ApolloClient, InMemoryCache, HttpLink, ApolloLink } from '@apollo/client';
import { onError } from '@apollo/client/link/error';
import { SALEOR_CONFIG } from '@/config/saleor.config';
import { clearAuthSession, getAuthToken } from '@/utils/auth/storage';

// Error handling middleware
const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
  if (graphQLErrors) {
    graphQLErrors.forEach(({ message, locations, path }) => {
      console.error(`[GraphQL error]: ${message}`, {
        path,
        locations,
        operation: operation.operationName,
      });
    });
  }

  if (networkError) {
    console.error(`[Network error]: ${networkError.message}`, networkError);
    
    // Handle token expiration
    if (networkError.statusCode === 401) {
      clearAuthSession();
      console.warn('Bearer token expired. Please re-authenticate.');
    }
  }

  return forward(operation);
});

// HTTP Link with authentication headers
const httpLink = new HttpLink({
  uri: SALEOR_CONFIG.apiUrl,
  credentials: 'include',
  timeout: SALEOR_CONFIG.timeout,
});

// Auth Link to add token to requests
const authLink = new ApolloLink((operation, forward) => {
  const authToken = getAuthToken();

  operation.setContext({
    headers: {
      Authorization: authToken ? `Bearer ${authToken}` : SALEOR_CONFIG.apiToken ? `Bearer ${SALEOR_CONFIG.apiToken}` : '',
      'Content-Type': 'application/json',
    },
  });

  return forward(operation);
});

// Apollo Client instance
export const apolloClient = new ApolloClient({
  ssrMode: typeof window === 'undefined',
  link: ApolloLink.from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          products: {
            keyArgs: ['first', 'after', 'filter', 'sortBy'],
            merge(existing = [], incoming) {
              return incoming;
            },
          },
          orders: {
            keyArgs: ['first', 'after', 'filter', 'sortBy'],
            merge(existing = [], incoming) {
              return incoming;
            },
          },
        },
      },
    },
  }),
  connectToDevTools: SALEOR_CONFIG.environment === 'development',
});

export default apolloClient;
