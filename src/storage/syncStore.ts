import { browser } from 'wxt/browser';

/** Gravação recusada por exceder a cota do storage.sync (8 KB por chave, 100 KB no total). */
export class StorageQuotaError extends Error {
  constructor(key: string, cause: unknown) {
    super(`Cota do storage.sync excedida ao gravar "${key}".`, { cause });
    this.name = 'StorageQuotaError';
  }
}

export async function readSync(key: string): Promise<unknown> {
  const result = await browser.storage.sync.get(key);
  return result[key];
}

export async function writeSync(key: string, value: unknown): Promise<void> {
  try {
    await browser.storage.sync.set({ [key]: value });
  } catch (error) {
    // Chrome: "QUOTA_BYTES_PER_ITEM quota exceeded"; Firefox: "QuotaExceededError".
    if (error instanceof Error && /quota/i.test(error.message)) {
      throw new StorageQuotaError(key, error);
    }
    throw error;
  }
}

/** Observa mudanças de uma chave do storage.sync, inclusive vindas de outras abas/dispositivos. */
export function watchSync(key: string, onChange: (newValue: unknown) => void): () => void {
  const listener = (changes: Record<string, { newValue?: unknown }>, areaName: string): void => {
    const change = changes[key];
    if (areaName === 'sync' && change) onChange(change.newValue);
  };
  browser.storage.onChanged.addListener(listener);
  return () => browser.storage.onChanged.removeListener(listener);
}
