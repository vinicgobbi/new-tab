import { browser } from 'wxt/browser';

/** Limite do storage.sync por item (chave + JSON), igual no Chrome e no Firefox. */
export const SYNC_QUOTA_BYTES_PER_ITEM = 8192;

/** Gravação recusada por exceder a cota do storage.sync (8 KB por chave, 100 KB no total). */
export class StorageQuotaError extends Error {
  constructor(
    readonly key: string,
    cause?: unknown,
  ) {
    super(`Cota do storage.sync excedida ao gravar "${key}".`, { cause });
    this.name = 'StorageQuotaError';
  }
}

const itemBytes = (key: string, value: unknown): number =>
  new TextEncoder().encode(key + JSON.stringify(value)).length;

export async function readSync(key: string): Promise<unknown> {
  const result = await browser.storage.sync.get(key);
  return result[key];
}

export async function readAllSync(): Promise<Record<string, unknown>> {
  return browser.storage.sync.get(null);
}

export async function writeSync(key: string, value: unknown): Promise<void> {
  await writeSyncEntries({ [key]: value });
}

/**
 * Grava várias chaves numa só chamada e remove as listadas em `remove`.
 * Confere o limite por item antes de gravar, para a mensagem de erro ser previsível.
 */
export async function writeSyncEntries(
  entries: Record<string, unknown>,
  remove: string[] = [],
): Promise<void> {
  for (const [key, value] of Object.entries(entries)) {
    if (itemBytes(key, value) > SYNC_QUOTA_BYTES_PER_ITEM) throw new StorageQuotaError(key);
  }
  try {
    if (Object.keys(entries).length) await browser.storage.sync.set(entries);
    if (remove.length) await browser.storage.sync.remove(remove);
  } catch (error) {
    // Chrome: "QUOTA_BYTES quota exceeded"; Firefox: "QuotaExceededError".
    if (error instanceof Error && /quota/i.test(error.message)) {
      throw new StorageQuotaError(Object.keys(entries).join(', '), error);
    }
    throw error;
  }
}

type SyncChanges = Record<string, { newValue?: unknown }>;

/** Observa mudanças no storage.sync, inclusive vindas de outras abas/dispositivos. */
export function watchSyncChanges(onChange: (changes: SyncChanges) => void): () => void {
  const listener = (changes: SyncChanges, areaName: string): void => {
    if (areaName === 'sync') onChange(changes);
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}

/** Observa mudanças de uma chave do storage.sync. */
export function watchSync(key: string, onChange: (newValue: unknown) => void): () => void {
  return watchSyncChanges((changes) => {
    const change = changes[key];
    if (change) onChange(change.newValue);
  });
}
