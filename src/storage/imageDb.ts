/**
 * Imagens enviadas pelo usuário ficam no IndexedDB (o storage.local e o storage.sync
 * têm limites pequenos demais para fotos). Não sincronizam entre dispositivos.
 */
const DB_NAME = 'newtab';
const DB_VERSION = 1;
const STORE = 'images';

export interface StoredImage {
  id: string;
  blob: Blob;
  /** Miniatura minúscula (data URL) usada como prévia instantânea na primeira pintura. */
  thumbnail: string;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });
  return dbPromise;
}

async function run<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = operation(transaction.objectStore(STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function getImage(id: string): Promise<StoredImage | undefined> {
  return run('readonly', (store) => store.get(id) as IDBRequest<StoredImage | undefined>);
}

export async function putImage(image: StoredImage): Promise<void> {
  await run('readwrite', (store) => store.put(image));
}

/** Remove todas as imagens exceto a indicada (só guardamos o wallpaper em uso). */
export async function deleteImagesExcept(keepId: string | null): Promise<void> {
  const ids = await run('readonly', (store) => store.getAllKeys());
  const stale = ids.filter((id) => id !== keepId);
  if (!stale.length) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    stale.forEach((id) => transaction.objectStore(STORE).delete(id));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
