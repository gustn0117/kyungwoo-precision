/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    // 이미지 최적화 서버 처리를 끈다 (Next 14용 보안 패치가 없는 이미지 처리 취약점 대응)
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'api.hsweb.pics' },
    ],
  },
  reactStrictMode: true,
};

export default nextConfig;
