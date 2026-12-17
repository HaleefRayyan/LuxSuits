'use server';

import { findBooking } from '../../../lib/lookup.js';
import { today } from '../../../lib/dates.js';

const MISMATCH = 'Kode pesanan atau nomor WhatsApp tidak cocok. Periksa lagi, atau tanyakan lewat WhatsApp.';

export async function lookUpBooking(previous, formData) {
  const code = String(formData.get('code') ?? '').slice(0, 20);
  const phone = String(formData.get('phone') ?? '').slice(0, 30);
  const values = { code, phone };
  if (!code.trim() || !phone.trim()) return { values, error: 'Isi kode pesanan dan nomor WhatsApp.' };
  const now = today();
  const booking = await findBooking(code, phone, now);
  return booking ? { values, booking, today: now } : { values, error: MISMATCH };
}
