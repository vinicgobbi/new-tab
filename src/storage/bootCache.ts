/**
 * Espelho síncrono (localStorage) do mínimo necessário para a primeira pintura.
 * É lido por public/boot.js antes do React montar; storage.sync é assíncrono
 * e chegaria tarde demais para evitar o flash.
 */
export const BOOT_CACHE_KEY = 'newtab:boot';

export interface BootCache {
  theme?: 'light' | 'dark';
  /** Valor CSS de `background` (cor sólida ou gradiente). */
  background?: string;
}

/** Mescla os campos informados com o cache atual; `undefined` remove o campo. */
export function writeBootCache(patch: BootCache): void {
  try {
    const current = JSON.parse(localStorage.getItem(BOOT_CACHE_KEY) ?? '{}') as BootCache;
    localStorage.setItem(BOOT_CACHE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // Sem espaço ou localStorage indisponível: só perdemos a otimização.
  }
}
