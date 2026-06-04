require("dotenv").config();

const endpoint = process.env.NEXT_PUBLIC_SALEOR_API_URL;

/** @type {import('@graphql-codegen/cli').CodegenConfig} */
const config = {
  schema: endpoint,
  documents: ["src/utils/graphql/documents/**/*.graphql"],
  ignoreNoDocuments: true,
  generates: {
    "src/utils/graphql/generated/hooks.ts": {
      plugins: ["typescript", "typescript-operations", "typescript-react-apollo"],
      config: {
        withHooks: true,
        withHOC: false,
        withComponent: false,
      },
    },
  },
};

module.exports = config;
