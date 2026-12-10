import { useFavicon } from '@/shared/useFavicon';
import type { SearchEngine } from './engines';

interface EngineIconProps {
  engine: SearchEngine;
  className?: string;
}

/**
 * Ícone do motor (favicon do site, em cache local). Enquanto ele carrega, ou se
 * faltar (offline na primeira vez), mostra o monograma colorido desenhado localmente.
 */
export function EngineIcon({ engine, className = '' }: EngineIconProps) {
  const favicon = useFavicon(engine.site);

  if (favicon) {
    return (
      <img
        aria-hidden
        alt=""
        src={favicon}
        draggable={false}
        className={`size-6 shrink-0 rounded-md object-contain ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={`inline-grid size-6 shrink-0 place-items-center rounded-full text-[0.8125rem] leading-none font-semibold text-white ${className}`}
      style={{ backgroundColor: engine.icon.color }}
    >
      {engine.icon.glyph}
    </span>
  );
}
