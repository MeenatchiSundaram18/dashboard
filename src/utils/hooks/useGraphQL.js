/**
 * Custom GraphQL Hooks
 * Reusable hooks for Apollo Client queries and mutations
 */

import { useQuery, useMutation } from '@apollo/client';
import { useCallback } from 'react';
import { toast } from 'react-toastify';

/**
 * Custom hook for GraphQL queries
 * @param {*} query - GraphQL query
 * @param {*} variables - Query variables
 * @param {*} options - Apollo useQuery options
 */
export const useGraphQLQuery = (query, variables = {}, options = {}) => {
  const { data, loading, error, refetch } = useQuery(query, {
    variables,
    ...options,
  });

  return {
    data,
    loading,
    error,
    refetch,
  };
};

/**
 * Custom hook for GraphQL mutations
 * @param {*} mutation - GraphQL mutation
 * @param {*} options - Apollo useMutation options
 */
export const useGraphQLMutation = (mutation, options = {}) => {
  const [mutate, { loading, error }] = useMutation(mutation, {
    ...options,
  });

  const execute = useCallback(
    async (variables) => {
      try {
        const result = await mutate({
          variables,
        });
        return result;
      } catch (err) {
        console.error('Mutation error:', err);
        toast.error(err.message || 'An error occurred');
        throw err;
      }
    },
    [mutate]
  );

  return {
    execute,
    loading,
    error,
  };
};

export default {
  useGraphQLQuery,
  useGraphQLMutation,
};
