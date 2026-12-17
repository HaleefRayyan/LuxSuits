// Page metadata for search and link previews, and the shop's details for
// search engines.
import { SHOP } from './options.js';

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = host ? `https://${host}` : 'http://localhost:3000';
export const SITE_NAME = 'LuxSuits';

// Title, description, canonical path and Open Graph text for a page. A page's
// openGraph replaces its parent's whole, so the site image is named here.
// Pages with their own opengraph-image.js (suits) pass siteImage: false, or
// the named image would win over theirs.
export function pageMeta({ title, description, path, ogTitle = title && `${title} | ${SITE_NAME}`, siteImage = true }) {
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: path },
    openGraph: {
      title: ogTitle ?? SITE_NAME, description, url: path,
      siteName: SITE_NAME, locale: 'id_ID', type: 'website',
      ...(siteImage && { images: [{ url: '/opengraph-image', type: 'image/jpeg', width: 1200, height: 630, alt: 'LuxSuits: sewa jas untuk wisuda dan acara' }] }),
    },
  };
}

// 'a, b dan c'
export function listText(items) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} dan ${items.at(-1)}`;
}

// Cuts text at a word boundary so it fits a search result snippet.
export function snippet(text, max = 160) {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

export function shopJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: SITE_NAME,
    description: 'Sewa jas dan tuksedo untuk wisuda, pesta, dan acara formal.',
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image`,
    telephone: `+${SHOP.whatsapp}`,
    address: { '@type': 'PostalAddress', streetAddress: SHOP.address, addressLocality: SHOP.city, addressCountry: 'ID' },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: SHOP.openingHours.days, opens: SHOP.openingHours.opens, closes: SHOP.openingHours.closes }],
  };
}
