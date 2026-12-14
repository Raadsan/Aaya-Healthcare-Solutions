import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/eccommerce/:path*", destination: "/ecommerce/:path*", permanent: false },
      { source: "/config", destination: "/auth/users", permanent: false },
      { source: "/config/:path*", destination: "/auth/:path*", permanent: false },
      { source: "/users", destination: "/auth/users", permanent: false },
      { source: "/users/:path*", destination: "/auth/users", permanent: false },
      { source: "/roles", destination: "/auth/roles", permanent: false },
      { source: "/roles/:path*", destination: "/auth/roles", permanent: false },
      { source: "/menus", destination: "/auth/menus", permanent: false },
      { source: "/menus/:path*", destination: "/auth/menus", permanent: false },
      { source: "/role-permissions", destination: "/auth/role-permissions", permanent: false },
      { source: "/role-permissions/:path*", destination: "/auth/role-permissions", permanent: false },
      { source: "/customers", destination: "/auth/customers", permanent: false },
      { source: "/customers/:path*", destination: "/auth/customers", permanent: false },
      { source: "/categories", destination: "/ecommerce/categories", permanent: false },
      { source: "/categories/:path*", destination: "/ecommerce/categories/:path*", permanent: false },
      { source: "/products", destination: "/ecommerce/products", permanent: false },
      { source: "/products/:path*", destination: "/ecommerce/products/:path*", permanent: false },
      { source: "/orders", destination: "/ecommerce/orders", permanent: false },
      { source: "/orders/:path*", destination: "/ecommerce/orders/:path*", permanent: false },
      { source: "/reviews", destination: "/ecommerce/reviews", permanent: false },
      { source: "/advertisements", destination: "/ecommerce/advertisements", permanent: false },
      { source: "/customer-requests", destination: "/ecommerce/customer-requests", permanent: false },
      { source: "/deliveries", destination: "/ecommerce/deliveries", permanent: false },
      { source: "/deliveries/:path*", destination: "/ecommerce/deliveries/:path*", permanent: false },
      { source: "/reports", destination: "/ecommerce/reports", permanent: false },
      { source: "/reports/:path*", destination: "/ecommerce/reports/:path*", permanent: false },
      { source: "/notifications", destination: "/ecommerce/notifications", permanent: false },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
