export interface CompressedPhotoResult {
  dataUrl: string;
  originalKb: number;
  compressedKb: number;
}

/**
 * Compresses an image file client-side before upload to minimize bandwidth and storage.
 * Keeps aspect ratio and encodes as clean JPEG at max 1080px.
 */
export async function compressGarmentPhoto(
  file: File,
  opts: { maxSize?: number; quality?: number } = {},
): Promise<CompressedPhotoResult> {
  const maxSize = opts.maxSize ?? 1080;
  const quality = opts.quality ?? 0.82;
  const originalKb = Math.max(1, Math.round(file.size / 1024));

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) {
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, originalKb, compressedKb: originalKb };
  }

  const { width, height } = bitmap;
  const scale = Math.min(1, maxSize / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, originalKb, compressedKb: originalKb };
  }

  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const compressedKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
  return { dataUrl, originalKb, compressedKb };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });
}
