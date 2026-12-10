/** Lado maior máximo guardado: cobre telas 4K sem guardar fotos de 40 MP. */
const MAX_EDGE = 3840;
const THUMB_EDGE = 48;
/** Arquivos maiores que isso são recusados antes de decodificar. */
export const MAX_UPLOAD_BYTES = 30 * 1024 * 1024;

export class UnsupportedImageError extends Error {}

export interface ProcessedImage {
  blob: Blob;
  thumbnail: string;
}

/** Reduz a imagem enviada para um tamanho razoável e gera a miniatura da primeira pintura. */
export async function processImage(file: Blob): Promise<ProcessedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UnsupportedImageError();
  }
  try {
    const blob =
      Math.max(bitmap.width, bitmap.height) > MAX_EDGE ? await encode(bitmap, MAX_EDGE, 0.9) : file;
    const thumbnail = await toDataUrl(await encode(bitmap, THUMB_EDGE, 0.7));
    return { blob, thumbnail };
  } finally {
    bitmap.close();
  }
}

async function encode(bitmap: ImageBitmap, maxEdge: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new UnsupportedImageError();
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  // WebP é bem menor que JPEG; o navegador devolve PNG se não souber codificar WebP.
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality),
  );
  if (!blob) throw new UnsupportedImageError();
  return blob;
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
