/**
 * Cache de favicons no localStorage. É síncrono de propósito: a nova aba já
 * pinta os ícones no primeiro quadro, sem esperar storage assíncrono nem rede.
 * Os ícones são guardados reduzidos (PNG de até 64 px), então ocupam poucos KB.
 */
const CACHE_KEY = 'newtab:favicons';
const HIT_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface FaviconEntry {
  /** Data URL do ícone, ou null quando o serviço não tem ícone para o site. */
  data: string | null;
  fetchedAt: number;
}

let entries: Record<string, FaviconEntry> = load();

export function getCachedFavicon(hostname: string): FaviconEntry | undefined {
  return entries[hostname];
}

export function isFresh(entry: FaviconEntry): boolean {
  return Date.now() - entry.fetchedAt < (entry.data ? HIT_TTL_MS : MISS_TTL_MS);
}

export function setCachedFavicon(hostname: string, data: string | null): void {
  entries = { ...entries, [hostname]: { data, fetchedAt: Date.now() } };
  save();
}

function load(): Record<string, FaviconEntry> {
  try {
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
