import { DEFAULT_ENGINE_ID, isEngineId } from '@/features/search/engines';
import type { Settings, WallpaperSettings, WallpaperSource, WeatherCity } from '@/types/models';
import { readSync, watchSync, writeSync } from './syncStore';

const SYNC_KEY = 'settings';
/** Espelho síncrono para a primeira renderização já sair com as configurações certas. */
const MIRROR_KEY = 'newtab:settings';

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  theme: 'system',
  searchEngine: DEFAULT_ENGINE_ID,
  wallpaper: {
    source: { type: 'gradient', from: '#1e3b4d', via: '#56705f', to: '#c9a36b', angle: 172 },
    dim: 0.15,
    blur: 0,
  },
  greeting: { name: '' },
  weather: { city: null },
  sort: { categories: false, bookmarks: false },
  visibility: { search: true, bookmarks: true, categoryTabs: true, greeting: true, weather: true },
};

export const GREETING_NAME_MAX = 40;

type Listener = () => void;

let snapshot: Settings = readMirror() ?? DEFAULT_SETTINGS;
let started = false;
const listeners = new Set<Listener>();

/** Store de configurações no formato esperado por `useSyncExternalStore`. */
export const settingsStore = {
  getSnapshot: (): Settings => snapshot,

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    start();
    return () => listeners.delete(listener);
  },

  /**
   * Aplica na hora (interface e espelho local) e grava no storage.sync com debounce:
   * sliders disparam muitas mudanças e o storage.sync limita gravações por minuto.
   */
  update(recipe: (current: Settings) => Settings): Promise<void> {
    publish(recipe(snapshot));
    return scheduleWrite();
  },
};

const WRITE_DELAY_MS = 400;
let writeTimer: ReturnType<typeof setTimeout> | undefined;
let pendingWrite: {
  promise: Promise<void>;
  resolve: () => void;
  reject: (e: unknown) => void;
} | null = null;

function scheduleWrite(): Promise<void> {
  if (!pendingWrite) {
    let resolve!: () => void;
    let reject!: (e: unknown) => void;
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    pendingWrite = { promise, resolve, reject };
  }
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flushWrite, WRITE_DELAY_MS);
  return pendingWrite.promise;
}

function flushWrite(): void {
  clearTimeout(writeTimer);
  const current = pendingWrite;
  if (!current) return;
  pendingWrite = null;
  writeSync(SYNC_KEY, snapshot).then(current.resolve, current.reject);
}

// Fechar a aba com uma gravação pendente: grava na hora.
addEventListener('pagehide', flushWrite);

function start(): void {
  if (started) return;
  started = true;
  void readSync(SYNC_KEY).then((raw) => {
    if (raw !== undefined) publish(normalizeSettings(raw));
  });
  watchSync(SYNC_KEY, (raw) => publish(normalizeSettings(raw)));
}

function publish(next: Settings): void {
  if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
  snapshot = next;
  writeMirror(next);
  listeners.forEach((listener) => listener());
}

function readMirror(): Settings | null {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    return raw ? normalizeSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeMirror(settings: Settings): void {
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(settings));
  } catch {
    // Sem espaço: só perdemos a otimização da primeira renderização.
  }
}

// ---------------------------------------------------------------------------
// Normalização: dados vindos do storage (ou de um backup) não são confiáveis.
// Campos inválidos caem no padrão em vez de quebrar a página.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const clamp = (value: unknown, min: number, max: number, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

const isString = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** Só #rrggbb: o valor vai para dentro de CSS, então nada de texto livre. */
export const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);

const isHttpUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

function normalizeWallpaperSource(raw: unknown): WallpaperSource {
  const fallback = DEFAULT_SETTINGS.wallpaper.source;
  if (!isRecord(raw)) return fallback;
  switch (raw.type) {
    case 'color':
      return isHexColor(raw.color) ? { type: 'color', color: raw.color } : fallback;
    case 'gradient':
      return isHexColor(raw.from) && isHexColor(raw.to)
        ? {
            type: 'gradient',
            from: raw.from,
            ...(isHexColor(raw.via) && { via: raw.via }),
            to: raw.to,
            angle: clamp(raw.angle, 0, 360, 180),
          }
        : fallback;
    case 'url':
      return isHttpUrl(raw.url) ? { type: 'url', url: raw.url } : fallback;
    case 'upload':
      return isString(raw.imageId) ? { type: 'upload', imageId: raw.imageId } : fallback;
    default:
      return fallback;
  }
}

function normalizeWallpaper(raw: unknown): WallpaperSettings {
  const fallback = DEFAULT_SETTINGS.wallpaper;
  if (!isRecord(raw)) return fallback;
  return {
    source: normalizeWallpaperSource(raw.source),
    dim: clamp(raw.dim, 0, 0.8, fallback.dim),
    blur: clamp(raw.blur, 0, 20, fallback.blur),
  };
}

export function normalizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULT_SETTINGS;
  const visibility = isRecord(raw.visibility) ? raw.visibility : {};
  const pickBool = (key: keyof Settings['visibility']): boolean =>
    typeof visibility[key] === 'boolean' ? visibility[key] : DEFAULT_SETTINGS.visibility[key];

  return {
    schemaVersion: 1,
    theme: raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : 'system',
    searchEngine: isEngineId(raw.searchEngine) ? raw.searchEngine : DEFAULT_SETTINGS.searchEngine,
    wallpaper: normalizeWallpaper(raw.wallpaper),
    greeting: { name: normalizeName(isRecord(raw.greeting) ? raw.greeting.name : undefined) },
    weather: { city: normalizeCity(isRecord(raw.weather) ? raw.weather.city : undefined) },
    sort: normalizeSort(raw.sort),
    visibility: {
      search: pickBool('search'),
      bookmarks: pickBool('bookmarks'),
      categoryTabs: pickBool('categoryTabs'),
      greeting: pickBool('greeting'),
      weather: pickBool('weather'),
    },
  };
}

function normalizeSort(raw: unknown): Settings['sort'] {
  const sort = isRecord(raw) ? raw : {};
  return {
    categories: sort.categories === true,
    bookmarks: sort.bookmarks === true,
  };
}

function normalizeName(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().slice(0, GREETING_NAME_MAX) : '';
}

const inRange = (value: unknown, limit: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit;

export function normalizeCity(raw: unknown): WeatherCity | null {
  if (!isRecord(raw) || !isString(raw.name)) return null;
  if (!inRange(raw.latitude, 90) || !inRange(raw.longitude, 180)) return null;
  return {
    name: raw.name.slice(0, 80),
    region: typeof raw.region === 'string' ? raw.region.slice(0, 120) : '',
    latitude: raw.latitude,
    longitude: raw.longitude,
  };
}
