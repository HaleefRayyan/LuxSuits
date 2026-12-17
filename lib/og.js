// Shared pieces for the generated link preview images (opengraph-image.js).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const OG_SIZE = { width: 1200, height: 630 };
export const BLACK = '#0b0b0b';
export const GOLD = '#c8a24a';

export async function ogFonts() {
  const font = (file) => readFile(join(process.cwd(), 'assets/fonts', file));
  const [display, regular, bold] = await Promise.all([
    font('BodoniModa-ExtraBold.ttf'), font('HankenGrotesk-Regular.ttf'), font('HankenGrotesk-Bold.ttf'),
  ]);
  return [
    { name: 'Bodoni', data: display, weight: 800, style: 'normal' },
    { name: 'Hanken', data: regular, weight: 400, style: 'normal' },
    { name: 'Hanken', data: bold, weight: 700, style: 'normal' },
  ];
}

// A photo as a data URL: '/photos/…' from public/, anything else fetched
// (Vercel Blob). Null when it cannot be read, so the image still renders.
export async function ogPhoto(url) {
  if (!url) return null;
  try {
    if (url.startsWith('/')) {
      const data = await readFile(join(process.cwd(), 'public', url));
      return `data:image/jpeg;base64,${data.toString('base64')}`;
    }
    const response = await fetch(url);
    if (!response.ok) return null;
    const type = response.headers.get('content-type') ?? 'image/jpeg';
    return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString('base64')}`;
  } catch {
    return null;
  }
}

// ImageResponse only makes PNG, which is heavy for photos; WhatsApp drops
// preview images much over 300 KB. Re-encode as JPEG, keeping the headers.
export async function asJpeg(response) {
  const { default: sharp } = await import('sharp');
  const png = Buffer.from(await response.arrayBuffer());
  const jpeg = await sharp(png).flatten({ background: BLACK }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const headers = new Headers(response.headers);
  headers.set('content-type', 'image/jpeg');
  headers.delete('content-length');
  return new Response(jpeg, { status: response.status, headers });
}

export function OgLogo({ size }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', fontFamily: 'Bodoni', fontWeight: 800, fontSize: size, letterSpacing: size * 0.02, lineHeight: 1 }}>
      LUX
      <div style={{ width: Math.max(2, size / 16), height: size * 1.1, margin: `0 ${size * 0.22}px`, background: GOLD }} />
      SUITS
    </div>
  );
}
