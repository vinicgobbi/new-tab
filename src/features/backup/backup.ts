import { browser } from 'wxt/browser';
import { bookmarksStore, normalizeBookmarksState, type BookmarksState } from '@/storage/bookmarks';
import { normalizeSettings, settingsStore } from '@/storage/settings';
import type { BackupFile, Bookmark, Settings } from '@/types/models';

const FORMAT = 'new-tab-backup';
const SCHEMA_VERSION = 1;
/** Um backup de favoritos tem poucos KB; isso só evita ler arquivos absurdos. */
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export type BackupErrorCode = 'invalidJson' | 'notBackup' | 'newerVersion' | 'tooLarge';

export class BackupError extends Error {
  constructor(readonly code: BackupErrorCode) {
    super(code);
    this.name = 'BackupError';
  }
}

export interface ParsedBackup {
  settings: Settings;
  state: BookmarksState;
  exportedAt: string | null;
  counts: { categories: number; bookmarks: number };
}

// --- Exportar ---------------------------------------------------------------

export function createBackup(): BackupFile {
  const { categories, bookmarks, icons } = bookmarksStore.getSnapshot();
  const list = categories.flatMap((category) => bookmarks[category.id] ?? []);
  return {
    format: FORMAT,
    schemaVersion: SCHEMA_VERSION,
    appVersion: browser.runtime.getManifest().version,
    exportedAt: new Date().toISOString(),
    settings: settingsStore.getSnapshot(),
    categories,
    // Lista plana na ordem das categorias e, dentro delas, na ordem dos favoritos.
    bookmarks: list,
    icons: Object.fromEntries(
      list.flatMap((b) => {
        const icon = icons[b.id];
        return b.icon === 'custom' && icon ? [[b.id, icon] as const] : [];
      }),
    ),
  };
}

export function downloadBackup(): void {
  const backup = createBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nova-aba-backup-${backup.exportedAt.slice(0, 10)}.json`;
  link.click();
  // O download já começou; liberar a URL logo em seguida é seguro.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// --- Importar ---------------------------------------------------------------

export async function readBackupFile(file: File): Promise<ParsedBackup> {
  if (file.size > MAX_BACKUP_BYTES) throw new BackupError('tooLarge');
  return parseBackup(await file.text());
}

export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('invalidJson');
  }
  if (typeof raw !== 'object' || raw === null || (raw as { format?: unknown }).format !== FORMAT) {
    throw new BackupError('notBackup');
  }
  const backup = raw as Partial<Record<keyof BackupFile, unknown>>;
  if (typeof backup.schemaVersion !== 'number' || backup.schemaVersion > SCHEMA_VERSION) {
    throw new BackupError('newerVersion');
  }

  // Reagrupa a lista plana por categoria; a normalização descarta o que for inválido.
  const grouped: Record<string, unknown[]> = {};
  for (const item of Array.isArray(backup.bookmarks) ? backup.bookmarks : []) {
    const categoryId = (item as Partial<Bookmark> | null)?.categoryId;
    if (typeof categoryId === 'string') (grouped[categoryId] ??= []).push(item);
  }
  const state = normalizeBookmarksState({
    categories: backup.categories,
    bookmarks: grouped,
    // Backups antigos não têm ícones: os favoritos voltam no automático.
    icons: backup.icons,
  });

  return {
    settings: normalizeSettings(backup.settings),
    state,
    exportedAt: typeof backup.exportedAt === 'string' ? backup.exportedAt : null,
    counts: {
      categories: state.categories.length,
      bookmarks: Object.values(state.bookmarks).reduce((sum, list) => sum + list.length, 0),
    },
  };
}

/** Substitui favoritos e configurações. Em erro (ex.: cota), o store desfaz a mudança. */
export async function applyBackup({ settings, state }: ParsedBackup): Promise<void> {
  await bookmarksStore.replaceAll(state);
  await settingsStore.update(() => settings);
}
