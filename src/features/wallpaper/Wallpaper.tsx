import { useEffect, useState } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { writeBootCache } from '@/storage/bootCache';
import { usePresence } from '@/shared/presence';
import { DEFAULT_SETTINGS } from '@/storage/settings';
import type { WallpaperSource } from '@/types/models';
import { useWallpaperImage, type WallpaperImage } from './useWallpaperImage';
import { backgroundCss, baseColor, cssUrl } from './wallpaperCss';

const FALLBACK_CSS = backgroundCss(DEFAULT_SETTINGS.wallpaper.source);
/** Duração das transições entre fundos (deve casar com --duration-wallpaper no CSS). */
const FADE_MS = 400;

/**
 * Camada de fundo. Ordem de pintura de uma imagem:
 * 1. antes do React: `html` com o fundo do boot cache (miniatura ou URL);
 * 2. React: a mesma miniatura enquanto a imagem completa decodifica;
 * 3. imagem completa entra com fade curto.
 * Trocas de fundo são em cross-fade: a camada nova aparece sobre a anterior, e uma
 * imagem removida some aos poucos revelando o fundo novo.
 * O escurecimento é o `body::before` (global.css), controlado por --boot-dim.
 */
export function Wallpaper() {
  const [settings] = useSettings();
  const { source, dim, blur } = settings.wallpaper;
  const image = useWallpaperImage(source);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const usable = image && failedSrc !== image.src ? image : null;
  const base = baseColor(source);
  const layer = layerBackground(source, image, usable, base);

  // Cross-fade: guarda a camada anterior enquanto a nova aparece por cima.
  const [layers, setLayers] = useState({ previous: null as string | null, current: layer, key: 0 });
  if (layer !== layers.current) {
    setLayers({ previous: layers.current, current: layer, key: layers.key + 1 });
  }
  const { value: imageSrc, closing: imageLeaving } = usePresence(usable?.src ?? null, FADE_MS);

  useEffect(() => {
    document.documentElement.style.setProperty('--boot-dim', String(dim));
  }, [dim]);

  useEffect(() => {
    if (image === undefined) return; // ainda lendo do IndexedDB: mantém o cache atual
    const background = usable
      ? `${cssUrl(usable.thumbnail ?? usable.src)} center/cover no-repeat, ${base}`
      : layer;
    writeBootCache({ background, dim });
  }, [image, usable, base, layer, dim]);

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden" style={{ background: base }}>
      <div
        className="absolute"
        style={{
          // O desfoque puxa as bordas para dentro; a camada sobra para fora da tela.
          inset: blur ? -blur * 3 : 0,
          filter: blur ? `blur(${blur}px)` : undefined,
        }}
      >
        {layers.previous !== null && (
          <div className="absolute inset-0" style={{ background: layers.previous }} />
        )}
        <div
          key={layers.key}
          className={`absolute inset-0 ${layers.key ? 'wallpaper-fade' : ''}`}
          style={{ background: layers.current }}
          onAnimationEnd={() => setLayers((state) => ({ ...state, previous: null }))}
        />
        {imageSrc && (
          <img
            key={imageSrc}
            src={imageSrc}
            alt=""
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoadedSrc(imageSrc)}
            onError={() => setFailedSrc(imageSrc)}
            className="absolute inset-0 size-full object-cover transition-opacity duration-(--duration-wallpaper) motion-reduce:transition-none"
            style={{ opacity: loadedSrc === imageSrc && !imageLeaving ? 1 : 0 }}
          />
        )}
      </div>
    </div>
  );
}

/** Fundo da camada sob a imagem (ou o fundo inteiro, para cor e gradiente). */
function layerBackground(
  source: WallpaperSource,
  image: WallpaperImage | null | undefined,
  usable: WallpaperImage | null,
  base: string,
): string {
  if (image === undefined) return 'var(--boot-background)';
  if (source.type !== 'url' && source.type !== 'upload') return backgroundCss(source);
  // Imagem ausente neste dispositivo (enviada em outro) ou URL quebrada: fundo padrão.
  if (!usable) return FALLBACK_CSS;
  return usable.thumbnail ? `${cssUrl(usable.thumbnail)} center/cover no-repeat, ${base}` : base;
}
