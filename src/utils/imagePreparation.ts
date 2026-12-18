import type { UploadedImageAsset } from '../types/fashion';

export const CLOTHSY_MAX_BYTES = 4 * 1024 * 1024;
export const CLOTHSY_COMPRESS_THRESHOLD_BYTES = Math.floor(3.8 * 1024 * 1024);
export const CLOTHSY_NATIVE_MIME_TYPES = new Set(['image/jpeg', 'image/png']);

export interface PreparedClothsyImage {
  blob: Blob;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png';
}

export function shouldNormalizeImage(params: {
  mimeType: string;
  sizeBytes: number;
}): boolean {
  const mime = params.mimeType.toLowerCase();
  if (!CLOTHSY_NATIVE_MIME_TYPES.has(mime)) {
    return true;
  }
  return params.sizeBytes > CLOTHSY_COMPRESS_THRESHOLD_BYTES;
}

export function replaceFileExtension(fileName: string, nextExt: string): string {
  const cleaned = (fileName || 'image').trim() || 'image';
  const dotIndex = cleaned.lastIndexOf('.');
  const base = dotIndex > 0 ? cleaned.slice(0, dotIndex) : cleaned;
  return `${base}${nextExt}`;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxEdge: number
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxEdge, height: maxEdge };
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width, height };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2) {
    throw new Error('Invalid image preview data.');
  }
  const header = parts[0];
  const base64Data = parts[1];
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image for virtual try-on.'));
    };
    img.src = objectUrl;
  });
}

function renderCanvasJpeg(
  img: HTMLImageElement,
  width: number,
  height: number,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Browser canvas is unavailable to optimize this image.'));
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error('Could not encode image to JPEG.'));
          return;
        }
        resolve(result);
      },
      'image/jpeg',
      quality
    );
  });
}

export async function prepareImageForClothsy(
  asset: UploadedImageAsset
): Promise<PreparedClothsyImage> {
  let sourceBlob: Blob;
  if (asset.file) {
    sourceBlob = asset.file;
  } else if (asset.previewUrl.startsWith('data:')) {
    sourceBlob = dataUrlToBlob(asset.previewUrl);
  } else {
    const response = await fetch(asset.previewUrl);
    if (!response.ok) {
      throw new Error('Could not read the selected image.');
    }
    sourceBlob = await response.blob();
  }

  const effectiveMime = (sourceBlob.type || asset.mimeType || '').toLowerCase();
  if (!shouldNormalizeImage({ mimeType: effectiveMime, sizeBytes: sourceBlob.size })) {
    const safeMime = effectiveMime === 'image/png' ? 'image/png' : 'image/jpeg';
    return {
      blob: sourceBlob,
      fileName: asset.name || (safeMime === 'image/png' ? 'image.png' : 'image.jpg'),
      mimeType: safeMime,
    };
  }

  const image = await loadImageFromBlob(sourceBlob);
  const attempts: Array<{ maxEdge: number; quality: number }> = [
    { maxEdge: 1600, quality: 0.88 },
    { maxEdge: 1600, quality: 0.78 },
    { maxEdge: 1600, quality: 0.68 },
    { maxEdge: 1400, quality: 0.6 },
    { maxEdge: 1100, quality: 0.56 },
  ];

  let latestBlob: Blob | null = null;
  for (const attempt of attempts) {
    const dims = computeScaledDimensions(
      image.naturalWidth || image.width,
      image.naturalHeight || image.height,
      attempt.maxEdge
    );
    latestBlob = await renderCanvasJpeg(image, dims.width, dims.height, attempt.quality);
    if (latestBlob.size <= CLOTHSY_MAX_BYTES) {
      return {
        blob: latestBlob,
        fileName: replaceFileExtension(asset.name, '.jpg'),
        mimeType: 'image/jpeg',
      };
    }
  }

  throw new Error(
    'This image exceeds Clothsy AI’s 4 MB upload limit even after optimization. Please choose a smaller photo.'
  );
}
