import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

/** Duração das animações de saída (deve casar com as keyframes *-out do CSS). */
export const EXIT_MS = 150;

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Mantém um valor "presente" por `exitMs` depois que ele vira nulo, para que o
 * elemento possa animar a saída antes de desmontar. `value` é o último valor
 * não nulo; `closing` indica que a saída está em andamento. Valores comparados
 * por identidade: passe estados ou primitivos, não objetos recriados a cada render.
 */
export function usePresence<T>(
  current: T | null | undefined | false,
  exitMs = EXIT_MS,
): {
  value: T | null;
  closing: boolean;
} {
  const [last, setLast] = useState<T | null>(current || null);
  if (current && current !== last) setLast(current);
  const closing = !current && last !== null;

  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(() => setLast(null), prefersReducedMotion() ? 0 : exitMs);
    return () => window.clearTimeout(id);
  }, [closing, exitMs]);

  return { value: current || last, closing };
}

const ClosingContext = createContext(false);

/** Informa aos diálogos/gavetas abaixo que estão saindo (vira `data-closing`). */
export function Closing({ value, children }: { value: boolean; children: ReactNode }) {
  return <ClosingContext value={value}>{children}</ClosingContext>;
}

export function useClosing(): boolean {
  return useContext(ClosingContext);
}
