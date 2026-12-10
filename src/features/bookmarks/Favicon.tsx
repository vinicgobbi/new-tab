import { useState } from 'react';
import { hostnameOf } from '@/storage/bookmarks';

/** Serviço de favicons do DuckDuckGo: única requisição externa além da pesquisa. */
export function faviconUrl(url: string): string | null {
  try {
    return `https://icons.duckduckgo.com/ip3/${new URL(url).hostname}.ico`;
  } catch {
    return null;
  }
}

/**
 * Favicon sobre uma placa clara; se a imagem falhar (ex.: offline), mostra a inicial do site.
 * Obs.: quando o DDG não tem o ícone, ele responde 404 com um ícone genérico, que o
 * navegador exibe normalmente (sem disparar onError).
 */
export function Favicon({ url, title }: { url: string; title: string }) {
  const src = faviconUrl(url);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = (title || hostnameOf(url)).trim().charAt(0).toUpperCase();

  return (
    <span
      aria-hidden
      className="grid size-13 place-items-center rounded-[1.1rem] bg-[#f4f6f2]/92 shadow-[0_6px_18px_-8px_rgb(0_0_0/0.55)] transition-transform duration-150 group-hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt=""
          width={26}
          height={26}
          draggable={false}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailedSrc(src)}
          className="size-6.5 rounded-sm"
        />
      ) : (
        <span className="text-xl font-semibold text-dusk-petrol">{initial}</span>
      )}
    </span>
  );
}
