import { SHOP } from './options.js';

// Checks customer details. Returns { field: message }, empty when valid.
export function validateDetails({ name, phone, email }) {
  const errors = {};
  if (!name?.trim()) errors.name = 'Isi nama lengkap Anda.';
  if (!/^(\+?62|0)8\d{7,11}$/.test((phone ?? '').replace(/[\s-]/g, ''))) {
    errors.phone = 'Isi nomor WhatsApp, misalnya 0812 3456 7890.';
  }
  if (!/^\S+@\S+\.\S+$/.test(email ?? '')) errors.email = 'Isi email, misalnya nama@email.com.';
  return errors;
}

export function validateDelivery({ method, area, address }) {
  if (method !== 'delivery') return {};
  const errors = {};
  if (area !== 'in') errors.area = `Kami baru mengantar di ${SHOP.city}. Pilih ambil sendiri untuk melanjutkan.`;
  if (!address?.trim()) errors.address = 'Isi alamat pengantaran lengkap.';
  return errors;
}

export function priceLines(suit, { method, collection }) {
  const lines = [['Sewa', suit.rental_price]];
  if (method === 'delivery') {
    lines.push(['Antar', SHOP.deliveryFee]);
    if (collection) lines.push(['Jemput kembali', SHOP.collectionFee]);
  }
  lines.push(['Deposit (dikembalikan)', suit.deposit]);
  return { lines, total: lines.reduce((sum, [, amount]) => sum + amount, 0) };
}
