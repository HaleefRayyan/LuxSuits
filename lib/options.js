// Shared by server and browser code: no database imports here.
export const OCCASIONS = { wisuda: 'Wisuda', pesta: 'Pesta', formal: 'Acara formal' };
export const JACKET_SIZES = ['46', '48', '50', '52', '54'];
export const COLORS = ['Biru', 'Hitam', 'Abu-abu', 'Putih', 'Cokelat'];

export const SHOP = {
  whatsapp: '6280000000000',
  city: 'Jakarta',
  address: 'Jl. Contoh No. 1, Jakarta',
  hours: 'Senin sampai Sabtu, 10.00–19.00 WIB',
  // The same hours for search engines (lib/seo.js); keep the two in step.
  openingHours: { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], opens: '10:00', closes: '19:00' },
  deliveryFee: 35000,
  collectionFee: 35000,
  holdMinutes: 45,
};

export function whatsappUrl(text) {
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function formatPrice(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
  }).format(amount);
}

// Reads catalog filters from URL parameters, ignoring unknown values.
export function readFilters(params) {
  const pick = (value, allowed) => (allowed.includes(value) ? value : undefined);
  return {
    size: pick(params.size, JACKET_SIZES),
    occasion: pick(params.occasion, Object.keys(OCCASIONS)),
    color: pick(params.color, COLORS),
    view: pick(params.view, ['rak', 'semua']),
  };
}

// '?a=1' from an object, skipping empty values; '' when nothing is left.
export function toQuery(values) {
  const query = new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
  return query ? `?${query}` : '';
}
