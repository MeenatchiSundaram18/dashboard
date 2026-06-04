const path = require("path");
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  env: {
    API_PROD_URL: process.env.API_PROD_URL || "http://localhost:3000/api/",
  },
  redirects: async () => {
    return [
      {
        source: "/",
        destination: "/en/dashboard",
        permanent: true,
      },
      {
        source: "/en",
        destination: "/en/dashboard",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "https",
        hostname: "cdn.legitcms.co.uk",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "app.legitcms.co.uk",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "cdn.vaalai.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "app.vaalai.com",
        pathname: "/**",
      },
    ],
  },
  turbopack: {
    resolveAlias: {
      "jodit/es5/jodit.min.css": "./src/assets/css/jodit-fixed.css",
      "jodit/es2021/jodit.min.css": "./src/assets/css/jodit-fixed.css",
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "jodit/es5/jodit.min.css": path.resolve(
        __dirname,
        "src/assets/css/jodit-fixed.css"
      ),
      "jodit/es2021/jodit.min.css": path.resolve(
        __dirname,
        "src/assets/css/jodit-fixed.css"
      ),
    };
    return config;
  },
};

module.exports = nextConfig;
