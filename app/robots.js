import { SITE_URL } from '../lib/seo.js';

// Checkout, the booking status page, the admin and the API stay out of search.
export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/sewa', '/cek-pesanan', '/api'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
