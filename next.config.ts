import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Notas largas: el HTML de una nota puede superar el límite por defecto de 1 MB.
  experimental: {
    serverActions: { bodySizeLimit: "3mb" },
  },
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
};

export default nextConfig;
