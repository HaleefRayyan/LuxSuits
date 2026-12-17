// Rules for customer date-change and cancellation requests. Pure, so the status
// page, the admin pages and the tests share them.
import { addDays, daysBetween } from './dates.js';

// Free date change, and a full rental refund, up to this many days before the event.
export const FREE_DAYS = 7;

export const REQUEST_KIND = { date: 'Ganti tanggal', cancel: 'Pembatalan' };

export function freeUntil(eventDate) {
  return addDays(eventDate, -FREE_DAYS);
}

export function isFree(eventDate, today) {
  return daysBetween(today, eventDate) >= FREE_DAYS;
}

// What a cancellation pays back. The deposit and delivery fees always come
// back in full; the rental fully when early, half (rounded to Rp 1.000) after.
export function cancellationRefund({ rental_total, deposit_total, fees = 0, event_date }, today) {
  const early = isFree(event_date, today);
  const rental = early ? rental_total : Math.round(rental_total / 2 / 1000) * 1000;
  return { early, rental, kept: rental_total - rental, fees, deposit: deposit_total, total: rental + fees + deposit_total };
}
