import { useSyncExternalStore } from 'react';
import { bookmarksStore } from '@/storage/bookmarks';
import { uiStateStore } from '@/storage/uiState';

export function useBookmarks() {
  return useSyncExternalStore(bookmarksStore.subscribe, bookmarksStore.getSnapshot);
}

/** Categoria aberta: a última usada neste dispositivo, ou a primeira se ela não existir mais. */
export function useActiveCategory() {
  const { categories } = useBookmarks();
  const { lastCategoryId } = useSyncExternalStore(uiStateStore.subscribe, uiStateStore.getSnapshot);
  const active = categories.find((c) => c.id === lastCategoryId) ?? categories[0] ?? null;
  const setActive = (id: string) => void uiStateStore.update({ lastCategoryId: id });
  return [active, setActive] as const;
}
