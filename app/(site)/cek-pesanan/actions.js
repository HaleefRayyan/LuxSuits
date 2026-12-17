'use server';

import { freeDates } from '../../../lib/admin.js';
import { addDays, daysBetween, earliestEvent, parseEventDate, today } from '../../../lib/dates.js';
import { findBooking } from '../../../lib/lookup.js';
import { cancellationRefund, isFree } from '../../../lib/requests.js';

const MISMATCH = 'Kode pesanan atau nomor WhatsApp tidak cocok. Periksa lagi, atau tanyakan lewat WhatsApp.';
const clip = (value, length) => String(value ?? '').slice(0, length);

export async function lookUpBooking(previous, formData) {
  const code = clip(formData.get('code'), 20);
  const phone = clip(formData.get('phone'), 30);
  const values = { code, phone };
  if (!code.trim() || !phone.trim()) return { values, error: 'Isi kode pesanan dan nomor WhatsApp.' };
  const now = today();
  const booking = await findBooking(code, phone, now);
  return booking ? { values, booking, today: now } : { values, error: MISMATCH };
}

// The booking, if the code and number match and it can still be changed.
async function changeable(code, phone, now) {
  const booking = await findBooking(clip(code, 20), clip(phone, 30), now);
  if (!booking) return { error: MISMATCH };
  if (booking.state !== 'confirmed') return { error: 'Pesanan ini tidak bisa diubah lagi.' };
  if (booking.request) return { error: 'Permintaan sebelumnya masih menunggu konfirmasi toko.' };
  return { booking };
}

// Whether the customer's sizes are free on a new event date, and if not the
// nearest dates that are (up to three, within two weeks either side).
export async function checkNewDate({ code, phone, date }) {
  const now = today();
  const { booking, error } = await changeable(code, phone, now);
  if (error) return { error };
  if (!isFree(booking.event_date, now)) return { error: 'Batas ganti tanggal gratis sudah lewat.' };
  const earliest = earliestEvent();
  const parsed = parseEventDate(date, earliest);
  if (parsed.error) return { error: parsed.error };
  if (parsed.date === booking.event_date) return { error: 'Itu tanggal acara Anda sekarang. Pilih tanggal lain.' };
  const from = [addDays(parsed.date, -14), earliest].sort().at(-1);
  const free = (await freeDates(booking.id, from, addDays(parsed.date, 14))).filter((d) => d !== booking.event_date);
  if (free.includes(parsed.date)) return { date: parsed.date, available: true };
  const nearest = free
    .sort((a, b) => Math.abs(daysBetween(parsed.date, a)) - Math.abs(daysBetween(parsed.date, b)) || a.localeCompare(b))
    .slice(0, 3).sort();
  return { date: parsed.date, available: false, nearest };
}

// Records a date-change or cancellation request for the shop to approve.
// Frontend stage: checks everything, then answers as if it were saved.
export async function sendRequest({ code, phone, kind, date, reason }) {
  const now = today();
  const { booking, error } = await changeable(code, phone, now);
  if (error) return { error };
  const request = { kind, reason: clip(reason, 500).trim(), created_at: new Date().toISOString() };
  if (kind === 'date') {
    const check = await checkNewDate({ code, phone, date });
    if (check.error) return { error: check.error };
    if (!check.available) return { error: 'Ukuran Anda tidak tersedia pada tanggal itu. Pilih tanggal lain.' };
    request.new_event_date = check.date;
  } else if (kind === 'cancel') {
    request.refund_amount = cancellationRefund(booking, now).total;
  } else {
    return { error: 'Permintaan tidak dikenal.' };
  }
  return { request };
}
