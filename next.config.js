/** @type {import('next').NextConfig} */
const nextConfig = {
  // ネイティブ依存（.node）をサーバーバンドルに含めず、実行時にrequireさせる
  experimental: {
    serverComponentsExternalPackages: ["@napi-rs/canvas", "pdfjs-dist"],
  },
  webpack: (config, { isServer }) => {
    // pdfjs-dist の server-side rendering で canvas を解決するための安全策
    if (!isServer) {
      config.resolve.fallback = {
        ...(config.resolve.fallback || {}),
        canvas: false,
        fs: false,
        path: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
