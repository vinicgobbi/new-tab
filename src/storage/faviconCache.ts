/**
 * Cache de favicons no localStorage. É síncrono de propósito: a nova aba já
 * pinta os ícones no primeiro quadro, sem esperar storage assíncrono nem rede.
 * Os ícones são guardados reduzidos (PNG de até 64 px), então ocupam poucos KB.
 * Chaves: origem + primeiro trecho do caminho (ver faviconKey).
 */
const CACHE_KEY = 'newtab:favicons:v2';
/** v1 guardava por domínio, só do DuckDuckGo (ícones errados em subdomínios): descartado. */
const LEGACY_KEYS = ['newtab:favicons'];
const HIT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface FaviconEntry {
  /** Data URL do ícone, ou null quando o serviço não tem ícone para o site. */
  data: string | null;
  fetchedAt: number;
  /**
   * false quando o Google não pôde ser consultado (sem permissão ou fora do ar) e o
   * ícone veio só do DuckDuckGo: com o Google disponível de novo, a entrada é refeita.
   * Ausente em entradas antigas = consultou o Google.
   */
  viaGoogle?: boolean;
}

let entries: Record<string, FaviconEntry> = load();

export function getCachedFavicon(key: string): FaviconEntry | undefined {
  return entries[key];
}

export function isFresh(entry: FaviconEntry): boolean {
  return Date.now() - entry.fetchedAt < (entry.data ? HIT_TTL_MS : MISS_TTL_MS);
}

export function setCachedFavicon(key: string, data: string | null, viaGoogle: boolean): void {
  entries = {
    ...entries,
    [key]: { data, fetchedAt: Date.now(), ...(!viaGoogle && { viaGoogle: false }) },
  };
  save();
}

function load(): Record<string, FaviconEntry> {
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    const raw: unknown = JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}');
    return typeof raw === 'object' && raw !== null ? (raw as Record<string, FaviconEntry>) : {};
  } catch {
    return {};
  }
}

function save(): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(entries));
  } catch {
    // Sem espaço: descarta a metade mais antiga e tenta uma vez mais.
    const sorted = Object.entries(entries).sort(([, a], [, b]) => b.fetchedAt - a.fetchedAt);
    entries = Object.fromEntries(sorted.slice(0, Math.ceil(sorted.length / 2)));
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(entries));
    } catch {
      // Segue só com o cache em memória nesta aba.
    }
  }
}
