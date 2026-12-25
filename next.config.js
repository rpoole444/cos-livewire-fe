/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  images: {
    // Posters and profile art are stored on S3; do not consume the Vercel
    // image transformation quota on any page, including admin and about.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'alpinegg-posters.s3.us-east-2.amazonaws.com',
      },
    ],
  },
};

module.exports = nextConfig;
