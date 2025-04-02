/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'https://fimsbackend.vercel.app/api/:path*',
      },
    ];
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://fimsbackend.vercel.app',
  },
  output: 'standalone',
  images: {
    domains: ['fimsbackend.vercel.app'],
  },
};

export default nextConfig;
