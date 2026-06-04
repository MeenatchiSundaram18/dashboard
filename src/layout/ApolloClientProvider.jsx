/**
 * Apollo Provider Wrapper
 * Wraps the application with Apollo Client provider
 */

'use client';

import { ApolloProvider } from '@apollo/client';
import { ReactNode } from 'react';
import apolloClient from '@/utils/graphql/client';

export function ApolloClientProvider({ children }) {
  return (
    <ApolloProvider client={apolloClient}>
      {children}
    </ApolloProvider>
  );
}

export default ApolloClientProvider;
