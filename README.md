# Fastkart Admin (Saleor GraphQL Integrated)

Next.js admin dashboard with Saleor GraphQL integration for authentication and dashboard data migration.

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Configure environment variables (`.env.local`):

```env
NEXT_PUBLIC_SALEOR_API_URL=https://app.legitcms.co.uk/graphql/
NEXT_PUBLIC_SALEOR_AUTH_TOKEN_KEY=uat
NEXT_PUBLIC_SALEOR_AUTH_ACCOUNT_KEY=account
NEXT_PUBLIC_SALEOR_CHANNEL=default-channel
NEXT_PUBLIC_SALEOR_RESET_PASSWORD_URL=http://localhost:3000/en/auth/update-password
NEXT_PUBLIC_APP_ENV=development
NEXT_PUBLIC_API_TIMEOUT=30000
```

3. Start the app:

```bash
pnpm dev
```

## Available Scripts

- `pnpm dev` - Run development server
- `pnpm build` - Build production bundle
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm codegen` - Generate Apollo hooks/types from GraphQL schema
- `pnpm codegen:watch` - Run GraphQL codegen in watch mode

## Saleor Auth Flow

Configured auth screens:

- `auth/login` uses Saleor `tokenCreate`
- `auth/forgot-password` uses Saleor `requestPasswordReset`
- Auth token is stored in cookie (`uat` by default)
- Account data is stored in cookie/localStorage (`account`)
- Apollo client sends auth token in `Authorization: Bearer <token>`
- On HTTP 401, auth session is cleared automatically

## GraphQL Codegen

- Config file: `codegen.js`
- Documents location: `src/utils/graphql/documents/**/*.graphql`
- Generated output: `src/utils/graphql/generated/hooks.ts`

## Main Integration Files

- `src/config/saleor.config.js`
- `src/utils/graphql/client.js`
- `src/utils/auth/storage.js`
- `src/utils/hooks/auth/useSaleorAuth.js`
- `src/app/[lng]/(authLayout)/auth/login/page.js`
- `src/app/[lng]/(authLayout)/auth/forgot-password/page.js`

## Endpoint

GraphQL endpoint in use: [https://app.legitcms.co.uk/graphql/](https://app.legitcms.co.uk/graphql/)