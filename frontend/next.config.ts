/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactStrictMode: true,
  output: 'standalone',

  // Development optimizations
  devIndicators: {
    buildActivity: true,
    buildActivityPosition: 'bottom-right',
  },

  // Turbopack configuration (Next.js 16 default bundler)
  // Disabled in production builds due to timeout issues in Docker
  // If you need Webpack instead, opt out with the `--webpack` flag
  turbopack: {
    // Turbopack handles resolve.fallback automatically for browser builds
    // Web3 externals are handled via serverExternalPackages below
  },

  // Legacy webpack config for backward compatibility (if needed with --webpack flag)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  webpack: (config: any) => {
    // Ignore missing optional dependencies that are not needed in browser
    if (!config.resolve) config.resolve = {};
    if (!config.resolve.fallback) config.resolve.fallback = {};

    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: false,
      stream: false,
      http: false,
      https: false,
      zlib: false,
      path: false,
      os: false,
    };

    // Externalize problematic dependencies for Web3
    config.externals = config.externals || [];
    config.externals.push({
      'pino-pretty': 'pino-pretty',
      '@react-native-async-storage/async-storage': '@react-native-async-storage/async-storage',
      'utf-8-validate': 'utf-8-validate',
      'bufferutil': 'bufferutil',
      'encoding': 'encoding',
    });

    // Ignore specific module warnings for optional dependencies
    if (!config.ignoreWarnings) config.ignoreWarnings = [];
    config.ignoreWarnings.push(
      /Critical dependency: require function is used in a way in which dependencies cannot be statically extracted/,
      /Module not found: Can't resolve '@react-native-async-storage\/async-storage'/,
      /Module not found: Can't resolve 'pino-pretty'/,
      /Module not found: Can't resolve 'utf-8-validate'/,
      /Module not found: Can't resolve 'bufferutil'/,
      /Module not found: Can't resolve 'encoding'/,
    );

    // If Webpack builds are unstable in a given environment, consider setting:
    // config.optimization.minimize = false

    return config;
  },

  // Bundle optimization
  experimental: {
    // Optimize package imports for better tree shaking
    optimizePackageImports: ['framer-motion', 'react-icons', 'date-fns', 'lucide-react', 'recharts'],
    // Enable faster refresh
    webVitalsAttribution: ['CLS', 'LCP'],
  },

  // External packages configuration for server (both webpack and Turbopack)
  serverExternalPackages: [
    'pino-pretty',
    '@react-native-async-storage/async-storage',
    'utf-8-validate',
    'bufferutil',
    'encoding',
  ],

  images: {
    // Optimize all images, including remote ones
    domains: [],
    // Add any remote hostnames if needed
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        hostname: 'lh3.googleusercontent.com',
      },
      {
        hostname: 'avatars.githubusercontent.com',
      },
      {
        hostname: 'randomuser.me',
      },
      {
        hostname: 'cdn.sanity.io',
      },
      {
        hostname: 'res.cloudinary.com',
      },
      {
        hostname: 'ipfs.io', // IPFS gateway
      },
      {
        hostname: 'cyan-certain-crane-60.mypinata.cloud', // Pinata IPFS gateway
      },
      {
        hostname: 'gateway.pinata.cloud', // Pinata IPFS gateway (generic)
      },
      {
        hostname: 'www.gravatar.com',
      },
      {
        hostname: 'api.dicebear.com',
      },
    ],
    // Vercel Hobby includes built-in next/image optimization.
    unoptimized: false,
    // Increase image format options
    formats: ['image/webp']
  },

  // Help prevent hydration issues
  compiler: {
    // Remove console.logs in production
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Production-only optimizations (skip in dev)
  ...(process.env.NODE_ENV === 'production' && {
    compress: true,
    poweredByHeader: false,
  }),

  // Development-only optimizations
  ...(process.env.NODE_ENV === 'development' && {
    // Disable static optimization during dev for faster builds
    staticPageGenerationTimeout: 1000,
  }),

  // Apply baseline security headers across all routes
  async headers() {
    const isProduction = process.env.NODE_ENV === 'production';

    const scriptSrc = [
      "'self'",
      "'unsafe-inline'",
      "'wasm-unsafe-eval'",
      ...(isProduction ? [] : ["'unsafe-eval'"]),
      'https://accounts.google.com',
    ].join(' ');

    const contentSecurityPolicy = [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https: wss: http://localhost:* http://127.0.0.1:* ws://localhost:*",
      "media-src 'self' blob: data:",
      "worker-src 'self' blob:",
      "frame-src 'self' https://accounts.google.com https://verify.walletconnect.com https://verify.walletconnect.org",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; ');

    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(self), geolocation=(), payment=()',
      },
      {
        key: 'Cross-Origin-Opener-Policy',
        value: 'same-origin-allow-popups',
      },
      {
        key: 'Content-Security-Policy',
        value: contentSecurityPolicy,
      },
      ...(isProduction
        ? [
            {
              key: 'Strict-Transport-Security',
              value: 'max-age=63072000; includeSubDomains; preload',
            },
          ]
        : []),
    ];

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/',
        headers: [
          {
            key: 'Link',
            value: '</llms.txt>; rel="alternate"; type="text/markdown"',
          },
        ],
      },
      {
        source: '/llms.txt',
        headers: [
          {
            key: 'Content-Type',
            value: 'text/markdown; charset=utf-8',
          },
        ],
      },
      {
        source: '/llms-full.txt',
        headers: [
          {
            key: 'Content-Type',
            value: 'text/markdown; charset=utf-8',
          },
        ],
      },
    ];
  },

  // Proxy API requests to backend
  async rewrites() {
    // If a public API origin is configured, prefer direct calls to that origin
    // (split-subdomain deployment: aicare.* -> frontend, api.aicare.* -> backend).
    // In that setup, Next.js should not act as a proxy.
    const publicApiOrigin = process.env.NEXT_PUBLIC_API_URL;
    if (publicApiOrigin) {
      return [];
    }

    // INTERNAL_API_URL is set in docker-compose for container-to-container communication
    const backendUrl = process.env.INTERNAL_API_URL || process.env.BACKEND_URL || 'http://backend:22001';
    return [
      {
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
