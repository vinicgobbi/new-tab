import { MAX_ICON_CHARS } from '@/storage/bookmarks';

/** Arquivos maiores que isso são recusados antes de decodificar. */
const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** Tamanhos tentados, do mais nítido ao menor, até o resultado caber no limite. */
const EDGES = [64, 48, 32];

export class UnsupportedIconError extends Error {}

/**
 * Converte a imagem escolhida num ícone quadrado (fundo transparente, imagem inteira
 * centralizada) pequeno o bastante para sincronizar: data URL WebP de poucos KB.
 */
export async function processIconFile(file: Blob): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new UnsupportedIconError();
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UnsupportedIconError();
  }
  try {
    for (const edge of EDGES) {
      const data = encode(bitmap, edge);
      if (data.length <= MAX_ICON_CHARS) return data;
    }
  } finally {
    bitmap.close();
  }
  throw new UnsupportedIconError();
}

function encode(bitmap: ImageBitmap, edge: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = edge;
  canvas.height = edge;
  const context = canvas.getContext('2d');
  if (!context) throw new UnsupportedIconError();
  const scale = Math.min(edge / bitmap.width, edge / bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, (edge - width) / 2, (edge - height) / 2, width, height);
  // O navegador devolve PNG se não souber codificar WebP; o limite de tamanho vale igual.
  return canvas.toDataURL('image/webp', 0.85);
}
