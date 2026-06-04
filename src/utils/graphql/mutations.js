/**
 * Common GraphQL Mutations
 * Reusable GraphQL mutations for Saleor Admin
 */

export const CREATE_PRODUCT = `
  mutation CreateProduct($input: ProductInput!) {
    productCreate(input: $input) {
      product {
        id
        name
        slug
      }
      errors {
        field
        message
      }
    }
  }
`;

export const UPDATE_PRODUCT = `
  mutation UpdateProduct($id: ID!, $input: ProductInput!) {
    productUpdate(id: $id, input: $input) {
      product {
        id
        name
        description
      }
      errors {
        field
        message
      }
    }
  }
`;

export const DELETE_PRODUCT = `
  mutation DeleteProduct($id: ID!) {
    productDelete(id: $id) {
      product {
        id
      }
      errors {
        field
        message
      }
    }
  }
`;

export const CREATE_ORDER = `
  mutation CreateOrder($input: DraftOrderInput!) {
    draftOrderCreate(input: $input) {
      order {
        id
        number
      }
      errors {
        field
        message
      }
    }
  }
`;

export const UPDATE_ORDER = `
  mutation UpdateOrder($id: ID!, $input: OrderInput!) {
    orderUpdate(id: $id, input: $input) {
      order {
        id
        number
        status
      }
      errors {
        field
        message
      }
    }
  }
`;

export const CONFIRM_ORDER = `
  mutation ConfirmOrder($id: ID!) {
    orderConfirm(id: $id) {
      order {
        id
        isPaid
      }
      errors {
        field
        message
      }
    }
  }
`;

export const FULFILL_ORDER = `
  mutation FulfillOrder($id: ID!, $input: FulfillmentFulfillLineInput!) {
    orderFulfill(order: $id, input: $input) {
      fulfillment {
        id
        status
      }
      order {
        id
        fulfillmentStatus
      }
      errors {
        field
        message
      }
    }
  }
`;

export default {
  CREATE_PRODUCT,
  UPDATE_PRODUCT,
  DELETE_PRODUCT,
  CREATE_ORDER,
  UPDATE_ORDER,
  CONFIRM_ORDER,
  FULFILL_ORDER,
};
