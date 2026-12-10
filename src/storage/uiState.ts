import { browser } from 'wxt/browser';
import type { UiState } from '@/types/models';

/** Estado de interface deste dispositivo: fica no storage.local e não sincroniza. */
const LOCAL_KEY = 'ui';
const MIRROR_KEY = 'newtab:ui';

const DEFAULT_UI_STATE: UiState = { lastCategoryId: null };

type Listener = () => void;

let snapshot: UiState = readMirror() ?? DEFAULT_UI_STATE;
let started = false;
const listeners = new Set<Listener>();

export const uiStateStore = {
  getSnapshot: (): UiState => snapshot,

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    if (!started) {
      started = true;
      void browser.storage.local.get(LOCAL_KEY).then((result) => {
        if (result[LOCAL_KEY] !== undefined) publish(normalize(result[LOCAL_KEY]));
      });
    }
    return () => listeners.delete(listener);
  },

  async update(patch: Partial<UiState>): Promise<void> {
    const next = { ...snapshot, ...patch };
    publish(next);
    await browser.storage.local.set({ [LOCAL_KEY]: next });
  },
};

function publish(next: UiState): void {
  if (JSON.stringify(next) === JSON.stringify(snapshot)) return;
  snapshot = next;
  try {
    localStorage.setItem(MIRROR_KEY, JSON.stringify(next));
  } catch {
    // Só perdemos a otimização da primeira renderização.
  }
  listeners.forEach((listener) => listener());
}

function readMirror(): UiState | null {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function normalize(raw: unknown): UiState {
  const value = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    lastCategoryId: typeof value.lastCategoryId === 'string' ? value.lastCategoryId : null,
  };
}
