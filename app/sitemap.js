import { listSuits } from '../lib/catalog.js';
import { SITE_URL } from '../lib/seo.js';

// Rebuilt hourly so new or hidden suits show up without a deploy.
export const revalidate = 3600;

export default async function sitemap() {
  const pages = [
    ['/', 1, 'weekly'], ['/suits', 0.9, 'daily'], ['/cara-sewa', 0.6, 'monthly'],
    ['/kontak', 0.5, 'monthly'], ['/syarat', 0.2, 'yearly'],
  ].map(([path, priority, changeFrequency]) => ({ url: `${SITE_URL}${path}`, priority, changeFrequency }));
  const suits = (await listSuits()).map((s) => ({ url: `${SITE_URL}/suits/${s.slug}`, priority: 0.8, changeFrequency: 'weekly' }));
  return [...pages, ...suits];
}
