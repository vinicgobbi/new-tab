import type { Bookmark, BookmarkIcon, Category, ID } from '@/types/models';
import { readAllSync, watchSyncChanges, writeSyncEntries } from './syncStore';

/**
 * Layout no storage.sync:
 *   categories            -> Category[] (a ordem do array é a ordem das abas)
 *   bookmarks:<categoryId> -> Bookmark[] (a ordem do array é a ordem dos favoritos)
 *   icon:<bookmarkId>      -> data URL do ícone escolhido à mão
 * Uma chave por categoria (e por ícone) mantém cada item abaixo do limite de 8 KB do storage.sync.
 */
const CATEGORIES_KEY = 'categories';
const BOOKMARKS_PREFIX = 'bookmarks:';
const ICON_PREFIX = 'icon:';
/** Teto de um ícone manual (data URL): cabe com folga numa chave de 8 KB. */
export const MAX_ICON_CHARS = 7000;
const ICON_DATA_URL = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const MIRROR_KEY = 'newtab:bookmarks';

export interface BookmarksState {
  categories: Category[];
  bookmarks: Record<ID, Bookmark[]>;
  /** Imagens dos favoritos com `icon: 'custom'`, por id do favorito. */
  icons: Record<ID, string>;
}

const EMPTY: BookmarksState = { categories: [], bookmarks: {}, icons: {} };

type Listener = () => void;

let snapshot: BookmarksState = readMirror() ?? EMPTY;
let started = false;
const listeners = new Set<Listener>();
/** Fila de gravações: garante que cada diff seja calculado sobre o estado já gravado. */
let writeQueue: Promise<void> = Promise.resolve();

export const bookmarksStore = {
  getSnapshot: (): BookmarksState => snapshot,

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    start();
    return () => listeners.delete(listener);
  },

  /**
   * Aplica uma alteração de forma otimista e grava só as chaves que mudaram.
   * Se a gravação falhar (ex.: cota excedida), o estado anterior é restaurado e o erro repassado.
   */
  update(recipe: (current: BookmarksState) => BookmarksState): Promise<void> {
    const previous = snapshot;
    const next = recipe(previous);
    publish(next);
    const write = writeQueue.then(() => persistDiff(previous, next));
    writeQueue = write.catch(() => undefined);
    return write.catch((error: unknown) => {
      if (snapshot === next) publish(previous);
      throw error;
    });
  },

  /** Substitui todo o conteúdo (usado pelo import de backup). */
  replaceAll(next: BookmarksState): Promise<void> {
    return bookmarksStore.update(() => next);
  },
};

function start(): void {
  if (started) return;
  started = true;
  void readAllSync().then((all) => publish(fromStorage(all)));
  watchSyncChanges((changes) => {
    const relevant = Object.keys(changes).some(
      (key) =>
        key === CATEGORIES_KEY || key.startsWith(BOOKMARKS_PREFIX) || key.startsWith(ICON_PREFIX),
    );
    if (relevant) void readAllSync().then((all) => publish(fromStorage(all)));
  });
}

function publish(next: BookmarksState): void {
  if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
  snapshot = next;
  writeMirror(next);
  listeners.forEach((listener) => listener());
}

async function persistDiff(previous: BookmarksState, next: BookmarksState): Promise<void> {
  const before = toStorage(previous);
  const after = toStorage(next);
  const changed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(after)) {
    if (JSON.stringify(before[key]) !== JSON.stringify(value)) changed[key] = value;
  }
  const removed = Object.keys(before).filter((key) => !(key in after));
  await writeSyncEntries(changed, removed);
}

/**
 * Listas vazias não ocupam chave (o storage.sync limita a 512 itens). Só os ícones de
 * favoritos que existem e usam imagem são gravados: excluir o favorito apaga o ícone.
 */
function toStorage(state: BookmarksState): Record<string, unknown> {
  const entries: Record<string, unknown> = { [CATEGORIES_KEY]: state.categories };
  for (const category of state.categories) {
    const list = state.bookmarks[category.id];
    if (!list?.length) continue;
    entries[BOOKMARKS_PREFIX + category.id] = list;
    for (const bookmark of list) {
      const icon = state.icons[bookmark.id];
      if (bookmark.icon === 'custom' && icon) entries[ICON_PREFIX + bookmark.id] = icon;
    }
  }
  return entries;
}

function fromStorage(all: Record<string, unknown>): BookmarksState {
  return normalizeBookmarksState({
    categories: all[CATEGORIES_KEY],
    bookmarks: Object.fromEntries(
      Object.entries(all)
        .filter(([key]) => key.startsWith(BOOKMARKS_PREFIX))
        .map(([key, value]) => [key.slice(BOOKMARKS_PREFIX.length), value]),
    ),
    icons: Object.fromEntries(
      Object.entries(all)
        .filter(([key]) => key.startsWith(ICON_PREFIX))
        .map(([key, value]) => [key.slice(ICON_PREFIX.length), value]),
    ),
  });
}

function readMirror(): BookmarksState | null {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    return raw ? normalizeBookmarksState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeMirror(state: BookmarksState): void {
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(state));
  } catch {
    // Sem espaço: só perdemos a otimização da primeira renderização.
  }
}

// ---------------------------------------------------------------------------
// Normalização: descarta registros inválidos e favoritos de categorias inexistentes.

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

const toTimestamp = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : Date.now();

export function normalizeBookmarksState(raw: unknown): BookmarksState {
  if (!isRecord(raw)) return EMPTY;
  const seen = new Set<ID>();
  const categories: Category[] = (Array.isArray(raw.categories) ? raw.categories : [])
    .filter(isRecord)
    .filter((c) => isNonEmptyString(c.id) && isNonEmptyString(c.name) && !seen.has(c.id))
    .map((c) => {
      seen.add(c.id as string);
      return {
        id: c.id as string,
        name: (c.name as string).trim(),
        createdAt: toTimestamp(c.createdAt),
      };
    });

  const rawBookmarks = isRecord(raw.bookmarks) ? raw.bookmarks : {};
  const bookmarks: Record<ID, Bookmark[]> = {};
  for (const category of categories) {
    const list = rawBookmarks[category.id];
    if (!Array.isArray(list)) continue;
    bookmarks[category.id] = list
      .filter(isRecord)
      .filter((b) => isNonEmptyString(b.id) && isSafeUrl(b.url))
      .map((b) => ({
        id: b.id as string,
        categoryId: category.id,
        title: isNonEmptyString(b.title) ? b.title.trim() : hostnameOf(b.url as string),
        url: b.url as string,
        createdAt: toTimestamp(b.createdAt),
        ...(isBookmarkIcon(b.icon) && { icon: b.icon }),
      }));
  }

  // Só imagens válidas de favoritos que existem e pedem imagem.
  const rawIcons = isRecord(raw.icons) ? raw.icons : {};
  const icons: Record<ID, string> = {};
  for (const list of Object.values(bookmarks)) {
    for (const bookmark of list) {
      const icon = rawIcons[bookmark.id];
      if (bookmark.icon === 'custom' && isIconDataUrl(icon)) icons[bookmark.id] = icon;
    }
  }
  return { categories, bookmarks, icons };
}

const isBookmarkIcon = (value: unknown): value is BookmarkIcon =>
  value === 'letter' || value === 'custom';

export const isIconDataUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_ICON_CHARS && ICON_DATA_URL.test(value);

// ---------------------------------------------------------------------------
// URLs

/** Só http(s): evita `javascript:` e afins vindos de backups ou edição. */
export function isSafeUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Completa `exemplo.com` para `https://exemplo.com/`; devolve null se não for uma URL válida. */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  // `localhost:3000` e `javascript:...` não têm "//": recebem https:// e são validados como host.
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!isSafeUrl(candidate)) return null;
  const url = new URL(candidate);
  return url.hostname.includes('.') || url.hostname === 'localhost' ? url.href : null;
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
