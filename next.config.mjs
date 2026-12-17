export default {
  serverExternalPackages: ['@electric-sql/pglite'],
  // The suit preview images read photos from public/ and fonts from assets/.
  outputFileTracingIncludes: {
    '/**/opengraph-image*': ['./assets/fonts/**/*', './public/photos/suits/**/*'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
  },
};
