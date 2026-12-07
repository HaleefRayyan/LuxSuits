import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Neon Object Storage, declared in neon.ts. The bucket is private: use it for
// files customers must not see publicly. Suit photos stay on Vercel Blob.
export const BUCKET = 'uploads';

let client;

// Server only. Credentials come from the AWS_* variables Neon provides.
function s3() {
  for (const name of ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_ENDPOINT_URL_S3', 'AWS_REGION']) {
    if (!process.env[name]) throw new Error(`${name} is not set`);
  }
  client ??= new S3Client({
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    region: process.env.AWS_REGION,
    forcePathStyle: true,
  });
  return client;
}

export function putFile(key, body, contentType) {
  return s3().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: body, ContentType: contentType }));
}

export async function readFile(key) {
  const result = await s3().send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
  return Buffer.from(await result.Body.transformToByteArray());
}

export function deleteFile(key) {
  return s3().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

// A temporary link to one private file.
export function fileUrl(key, expiresIn = 300) {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn });
}
