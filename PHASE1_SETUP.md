# **Phase 1: Setup & Dependencies - Completed ✅**

## What's Been Configured

### 1. **Dependencies Installed**
- `@apollo/client` - Apollo GraphQL client
- `graphql` - GraphQL library
- `graphql-request` - Lightweight GraphQL client

### 2. **Configuration Files Created**

#### `.env.example`
Template for environment variables:
- `NEXT_PUBLIC_SALEOR_API_URL` - Your Saleor GraphQL endpoint
- `SALEOR_API_TOKEN` - API authentication token
- `NEXT_PUBLIC_APP_ENV` - Application environment

#### `src/config/saleor.config.js`
Central Saleor configuration with validation:
- API URL and timeout configuration
- Environment detection
- Config validation on startup

### 3. **GraphQL Client Setup**

#### `src/utils/graphql/client.js`
Apollo Client instance with:
- Error handling middleware
- Authentication headers (Bearer token)
- Cache configuration with type policies
- Dev tools support in development

#### `src/utils/graphql/request.js`
GraphQL request client for simple queries without Apollo:
- Alternative lightweight client using graphql-request
- Useful for server-side operations

### 4. **GraphQL Templates**

#### `src/utils/graphql/queries.js`
Pre-written queries for common operations:
- `GET_ME` - Get current user info
- `GET_PRODUCTS` - List products with pagination
- `GET_ORDERS` - List orders
- `GET_CATEGORIES` - List product categories
- `GET_DASHBOARD_DATA` - Dashboard statistics

#### `src/utils/graphql/mutations.js`
Pre-written mutations for:
- Product CRUD operations
- Order management
- Order fulfillment

### 5. **Custom Hooks** 

#### `src/utils/hooks/useGraphQL.js`
- `useGraphQLQuery()` - Wrapper for Apollo queries
- `useGraphQLMutation()` - Wrapper for Apollo mutations with error handling

### 6. **Provider Component**

#### `src/layout/ApolloClientProvider.jsx`
Wraps your app with Apollo Provider

---

## Next Steps

### ✅ **To Complete Setup:**

1. **Copy `.env.example` to `.env.local`:**
   ```bash
   cp .env.example .env.local
   ```

2. **Update `.env.local` with your Saleor credentials:**
   ```
   NEXT_PUBLIC_SALEOR_API_URL=https://your-saleor-instance.com/graphql/
   SALEOR_API_TOKEN=your_api_token_here
   ```

3. **Install dependencies:**
   ```bash
   pnpm install
   ```

4. **Wrap your root layout with ApolloProvider:**
   In `src/app/[lng]/layout.js`, import and use `ApolloClientProvider`

---

## 📋 Ready for Phase 2: Authentication & Authorization

Once you're ready, I can help you set up:
- Login/logout flows
- Token management
- Role-based access control
- Protected routes

Let me know when you want to proceed! 🚀
