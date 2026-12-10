import type { SearchEngine } from './engines';

interface EngineIconProps {
  engine: SearchEngine;
  className?: string;
}

/** Monograma do motor, desenhado localmente. */
export function EngineIcon({ engine, className = '' }: EngineIconProps) {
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
