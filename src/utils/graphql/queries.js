/**
 * Common GraphQL Queries
 * Reusable GraphQL queries for Saleor Admin
 */

export const GET_ME = `
  query Me {
    me {
      id
      email
      firstName
      lastName
      userPermissions {
        code
        name
      }
    }
  }
`;

export const GET_PRODUCTS = `
  query GetProducts($first: Int!, $after: String, $filter: ProductFilterInput, $sortBy: ProductOrder) {
    products(first: $first, after: $after, filter: $filter, sortBy: $sortBy) {
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      edges {
        node {
          id
          name
          slug
          description
          pricing {
            priceRange {
              start {
                gross {
                  amount
                  currency
                }
              }
            }
          }
          variants {
            id
            name
            sku
          }
          images {
            id
            url
          }
        }
      }
    }
  }
`;

export const GET_ORDERS = `
  query GetOrders($first: Int!, $after: String, $filter: OrderFilterInput, $sortBy: OrderSortingInput) {
    orders(first: $first, after: $after, filter: $filter, sortBy: $sortBy) {
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      edges {
        node {
          id
          number
          userEmail
          created
          total {
            gross {
              amount
              currency
            }
          }
          status
          fulfillmentStatus
        }
      }
    }
  }
`;

export const GET_CATEGORIES = `
  query GetCategories($first: Int!, $after: String) {
    categories(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          name
          slug
          description
        }
      }
    }
  }
`;

export const GET_DASHBOARD_DATA = `
  query GetDashboardData {
    ordersTotal(period: TODAY) {
      gross {
        amount
        currency
      }
    }
    productsCount
    orders(first: 5, sortBy: {field: CREATED_AT, direction: DESC}) {
      totalCount
      edges {
        node {
          id
          number
          userEmail
          created
          status
        }
      }
    }
  }
`;

export default {
  GET_ME,
  GET_PRODUCTS,
  GET_ORDERS,
  GET_CATEGORIES,
  GET_DASHBOARD_DATA,
};
