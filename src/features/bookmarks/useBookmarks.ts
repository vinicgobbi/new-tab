import { useMemo, useSyncExternalStore } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { bookmarksStore } from '@/storage/bookmarks';
import { uiStateStore } from '@/storage/uiState';
import type { Bookmark, Category, ID } from '@/types/models';

export function useBookmarks() {
  return useSyncExternalStore(bookmarksStore.subscribe, bookmarksStore.getSnapshot);
}

/** Comparação de nomes como uma pessoa espera: sem diferenciar maiúsculas e acentos, e "2" antes de "10". */
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

function sortedBy<T>(items: T[], name: (item: T) => string): T[] {
  return items.toSorted((a, b) => collator.compare(name(a).trim(), name(b).trim()));
}

/**
 * Favoritos na ordem em que aparecem na tela: a salva (manual) ou, se as configurações
 * pedirem, alfabética. A ordem salva não muda, então desligar a opção a traz de volta.
 */
export function useDisplayedBookmarks() {
  const state = useBookmarks();
  const [{ sort }] = useSettings();
  return useMemo(() => {
    const categories: Category[] = sort.categories
      ? sortedBy(state.categories, (c) => c.name)
      : state.categories;
    const bookmarks: Record<ID, Bookmark[]> = sort.bookmarks
      ? Object.fromEntries(
          Object.entries(state.bookmarks).map(([id, list]) => [id, sortedBy(list, (b) => b.title)]),
        )
      : state.bookmarks;
    return { ...state, categories, bookmarks, sort };
  }, [state, sort]);
}

/** Categoria aberta: a última usada neste dispositivo, ou a primeira se ela não existir mais. */
export function useActiveCategory() {
  const { categories } = useDisplayedBookmarks();
  const { lastCategoryId } = useSyncExternalStore(uiStateStore.subscribe, uiStateStore.getSnapshot);
  const active = categories.find((c) => c.id === lastCategoryId) ?? categories[0] ?? null;
  const setActive = (id: string) => void uiStateStore.update({ lastCategoryId: id });
  return [active, setActive] as const;
}
