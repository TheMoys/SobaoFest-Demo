import { randomUUID } from 'node:crypto';
import { getStorage } from 'firebase-admin/storage';

function extensionFromMimeType(mimeType: string): string {
  const normalized = mimeType.toLowerCase().split(';')[0].trim();
  if (normalized === 'image/jpeg' || normalized === 'image/jpg') return 'jpg';
  if (normalized === 'image/webp') return 'webp';
  if (normalized === 'image/svg+xml') return 'svg';
  return 'png';
}

export async function uploadSubmissionImage(params: {
  roundId: string;
  sessionId: string;
  buffer: Buffer;
  mimeType: string;
}): Promise<string> {
  const { roundId, sessionId, buffer, mimeType } = params;
  const bucket = getStorage().bucket();
  const ext = extensionFromMimeType(mimeType);
  const filePath = `submissions/${roundId}/${sessionId}.${ext}`;
  const downloadToken = randomUUID();

  await bucket.file(filePath).save(buffer, {
    resumable: false,
    contentType: mimeType,
    metadata: {
      cacheControl: 'public, max-age=86400',
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
      },
    },
  });

  const encodedPath = encodeURIComponent(filePath);
  const emulatorHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
  if (emulatorHost) {
    return `http://${emulatorHost}/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${downloadToken}`;
  }

  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${downloadToken}`;
}
