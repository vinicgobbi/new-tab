import type { WallpaperSource } from '@/types/models';

/** Cor de base de cada fonte: aparece enquanto uma imagem carrega ou se ela falhar. */
export function baseColor(source: WallpaperSource): string {
  switch (source.type) {
    case 'color':
      return source.color;
    case 'gradient':
      return source.from;
    default:
      return '#1e3b4d';
  }
}

/** Valor CSS de `background` para cor sólida e gradiente (imagens usam <img>). */
export function backgroundCss(source: WallpaperSource): string {
  if (source.type === 'gradient') {
    const stops = source.via
      ? `${source.from} 0%, ${source.via} 62%, ${source.to} 100%`
      : `${source.from}, ${source.to}`;
    return `linear-gradient(${source.angle}deg, ${stops})`;
  }
  return baseColor(source);
}

/** `url()` para CSS com aspas escapadas (a URL já foi validada como http(s) ou data:). */
export function cssUrl(url: string): string {
  return `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")`;
}
