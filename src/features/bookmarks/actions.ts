import { arrayMove } from '@dnd-kit/sortable';
import { t } from '@/shared/i18n';
import { bookmarksStore, type BookmarksState } from '@/storage/bookmarks';
import type { Bookmark, Category, ID } from '@/types/models';

const newId = (): ID => crypto.randomUUID();
const update = bookmarksStore.update;

export interface BookmarkInput {
  title: string;
  url: string;
  /** Ausente quando ainda não existe nenhuma categoria. */
  categoryId?: ID;
}

// --- Categorias -------------------------------------------------------------

export async function createCategory(name: string): Promise<ID> {
  const category: Category = { id: newId(), name: name.trim(), createdAt: Date.now() };
  await update((state) => ({ ...state, categories: [...state.categories, category] }));
  return category.id;
}

export function renameCategory(id: ID, name: string): Promise<void> {
  return update((state) => ({
    ...state,
    categories: state.categories.map((c) => (c.id === id ? { ...c, name: name.trim() } : c)),
  }));
}

export function moveCategory(id: ID, toIndex: number): Promise<void> {
  return update((state) => {
    const from = state.categories.findIndex((c) => c.id === id);
    if (from < 0 || toIndex < 0 || toIndex >= state.categories.length) return state;
    return { ...state, categories: arrayMove(state.categories, from, toIndex) };
  });
}

/** Exclui a categoria; com `moveTo`, os favoritos dela vão para o fim da categoria de destino. */
export function deleteCategory(id: ID, moveTo?: ID): Promise<void> {
  return update((state) => {
    const { [id]: removed = [], ...bookmarks } = state.bookmarks;
    if (moveTo && moveTo !== id) {
      bookmarks[moveTo] = [
        ...(bookmarks[moveTo] ?? []),
        ...removed.map((b) => ({ ...b, categoryId: moveTo })),
      ];
    }
    return { categories: state.categories.filter((c) => c.id !== id), bookmarks };
  });
}

// --- Favoritos --------------------------------------------------------------

/** Cria o favorito; se não houver categoria, cria a padrão na mesma gravação. Devolve a categoria usada. */
export async function createBookmark(input: BookmarkInput): Promise<ID> {
  let categoryId = input.categoryId;
  await update((state) => {
    let categories = state.categories;
    if (!categoryId || !categories.some((c) => c.id === categoryId)) {
      const fallback = categories[0] ?? {
        id: newId(),
        name: t('defaultCategoryName'),
        createdAt: Date.now(),
      };
      if (!categories.length) categories = [fallback];
      categoryId = fallback.id;
    }
    const bookmark: Bookmark = {
      id: newId(),
      categoryId,
      title: input.title.trim(),
      url: input.url,
      createdAt: Date.now(),
    };
    return {
      categories,
      bookmarks: {
        ...state.bookmarks,
        [categoryId]: [...(state.bookmarks[categoryId] ?? []), bookmark],
      },
    };
  });
  return categoryId!;
}

export function updateBookmark(id: ID, input: Required<BookmarkInput>): Promise<void> {
  return update((state) => {
    const found = findBookmark(state, id);
    if (!found) return state;
    const edited: Bookmark = {
      ...found,
      title: input.title.trim(),
      url: input.url,
      categoryId: input.categoryId,
    };
    const bookmarks = { ...state.bookmarks };
    if (found.categoryId === input.categoryId) {
      bookmarks[found.categoryId] = (bookmarks[found.categoryId] ?? []).map((b) =>
        b.id === id ? edited : b,
      );
    } else {
      bookmarks[found.categoryId] = (bookmarks[found.categoryId] ?? []).filter((b) => b.id !== id);
      bookmarks[input.categoryId] = [...(bookmarks[input.categoryId] ?? []), edited];
    }
    return { ...state, bookmarks };
  });
}

export function deleteBookmark(id: ID): Promise<void> {
  return update((state) => {
    const found = findBookmark(state, id);
    if (!found) return state;
    return {
      ...state,
      bookmarks: {
        ...state.bookmarks,
        [found.categoryId]: (state.bookmarks[found.categoryId] ?? []).filter((b) => b.id !== id),
      },
    };
  });
}

export function reorderBookmark(categoryId: ID, fromIndex: number, toIndex: number): Promise<void> {
  return update((state) => ({
    ...state,
    bookmarks: {
      ...state.bookmarks,
      [categoryId]: arrayMove(state.bookmarks[categoryId] ?? [], fromIndex, toIndex),
    },
  }));
}

function findBookmark(state: BookmarksState, id: ID): Bookmark | undefined {
  for (const list of Object.values(state.bookmarks)) {
    const found = list.find((b) => b.id === id);
    if (found) return found;
  }
  return undefined;
}
