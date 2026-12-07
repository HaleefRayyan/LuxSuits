// Uploads a public suit photo: npm run photo:upload -- path/to/photo.jpg suit-slug
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { put } from '@vercel/blob';

const [file, slug] = process.argv.slice(2);
if (!file || !/^[a-z0-9-]+$/.test(slug ?? '') || !/\.(jpe?g|png|webp|avif)$/i.test(file)) {
  console.error('Usage: npm run photo:upload -- <photo.jpg|png|webp|avif> <suit-slug>');
  process.exit(1);
}
const blob = await put(`suits/${slug}/${basename(file)}`, await readFile(file), {
  access: 'public',
  addRandomSuffix: true,
});
console.log(blob.url);
