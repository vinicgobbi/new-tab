import { useEffect, useState } from 'react';
import { getImage } from '@/storage/imageDb';
import type { WallpaperSource } from '@/types/models';

export interface WallpaperImage {
  src: string;
  /** Miniatura para a primeira pintura (só imagens enviadas). */
  thumbnail: string | null;
}

/**
 * Resolve a imagem da fonte atual:
 * - `null`: a fonte não é imagem, ou a imagem enviada não existe neste dispositivo;
 * - `undefined`: ainda lendo do IndexedDB.
 */
export function useWallpaperImage(source: WallpaperSource): WallpaperImage | null | undefined {
  const imageId = source.type === 'upload' ? source.imageId : null;
  const [upload, setUpload] = useState<{ id: string; image: WallpaperImage | null }>();

  useEffect(() => {
    if (!imageId) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    getImage(imageId)
      .then((stored) => {
        if (cancelled) return;
        if (stored) objectUrl = URL.createObjectURL(stored.blob);
        setUpload({
          id: imageId,
          image: stored && objectUrl ? { src: objectUrl, thumbnail: stored.thumbnail } : null,
        });
      })
      .catch(() => !cancelled && setUpload({ id: imageId, image: null }));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageId]);

  if (source.type === 'url') return { src: source.url, thumbnail: null };
  if (!imageId) return null;
  return upload?.id === imageId ? upload.image : undefined;
}
