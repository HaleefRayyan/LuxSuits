import { JACKET_SIZES } from './options.js';

const TROUSERS = ['30', '32', '34', '36', '38'];

// Rough starting point; the final fit is checked at pickup. Returns
// { jacket, trousers } or null when the figures fall outside our range.
export function suggestSize({ height, weight, waist }) {
  if (!(height >= 145 && height <= 205 && weight >= 40 && weight <= 130)) return null;
  const chest = 54 + 0.6 * weight + (height - 170) * 0.05;
  const jacket = String(Math.round(chest / 4) * 2);
  if (!JACKET_SIZES.includes(jacket)) return null;
  const trousers = waist ? String(Math.ceil(waist / 2) * 2) : undefined;
  return { jacket, trousers: TROUSERS.includes(trousers) ? trousers : undefined };
}
