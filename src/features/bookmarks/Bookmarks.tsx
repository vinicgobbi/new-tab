import { useId, useState } from 'react';
import { t } from '@/shared/i18n';
import { notifySaveError } from '@/shared/notices';
import type { Bookmark, Category } from '@/types/models';
import { deleteBookmark, moveCategory, reorderBookmark } from './actions';
import { BookmarkGrid } from './BookmarkGrid';
import { CategoryTabs, tabId } from './CategoryTabs';
import { BookmarkDialog, CategoryDialog, ConfirmDialog, DeleteCategoryDialog } from './dialogs';
import { useActiveCategory, useBookmarks } from './useBookmarks';

type DialogState =
  | { kind: 'addBookmark' }
  | { kind: 'editBookmark'; bookmark: Bookmark }
  | { kind: 'deleteBookmark'; bookmark: Bookmark }
  | { kind: 'addCategory' }
  | { kind: 'renameCategory'; category: Category }
  | { kind: 'deleteCategory'; category: Category }
  | null;

export function Bookmarks({ showTabs }: { showTabs: boolean }) {
  const { categories, bookmarks } = useBookmarks();
  const [active, setActive] = useActiveCategory();
  const [dialog, setDialog] = useState<DialogState>(null);
  const panelId = useId();
  const close = () => setDialog(null);
  const list = active ? (bookmarks[active.id] ?? []) : [];
  const withTabs = showTabs && categories.length > 0;

  return (
    <section aria-label={t('bookmarksLabel')} className="flex flex-col gap-5">
      {withTabs && active && (
        <CategoryTabs
          categories={categories}
          activeId={active.id}
          panelId={panelId}
          onSelect={setActive}
          onMove={(id, toIndex) => moveCategory(id, toIndex).catch(notifySaveError)}
          onCreate={() => setDialog({ kind: 'addCategory' })}
          onRename={(category) => setDialog({ kind: 'renameCategory', category })}
          onDelete={(category) => setDialog({ kind: 'deleteCategory', category })}
        />
      )}

      <div
        id={panelId}
        role={withTabs ? 'tabpanel' : undefined}
        aria-labelledby={withTabs && active ? tabId(active.id) : undefined}
      >
        <BookmarkGrid
          bookmarks={list}
          onReorder={(from, to) =>
            active && reorderBookmark(active.id, from, to).catch(notifySaveError)
          }
          onAdd={() => setDialog({ kind: 'addBookmark' })}
          onEdit={(bookmark) => setDialog({ kind: 'editBookmark', bookmark })}
          onDelete={(bookmark) => setDialog({ kind: 'deleteBookmark', bookmark })}
        />
      </div>

      {(dialog?.kind === 'addBookmark' || dialog?.kind === 'editBookmark') && (
        <BookmarkDialog
          categories={categories}
          defaultCategoryId={active?.id ?? null}
          bookmark={dialog.kind === 'editBookmark' ? dialog.bookmark : undefined}
          onClose={close}
          onSaved={setActive}
        />
      )}
      {dialog?.kind === 'deleteBookmark' && (
        <ConfirmDialog
          title={t('deleteBookmarkTitle', dialog.bookmark.title)}
          body={t('deleteBookmarkBody')}
          confirmLabel={t('deleteConfirm')}
          onConfirm={() => deleteBookmark(dialog.bookmark.id)}
          onClose={close}
        />
      )}
      {(dialog?.kind === 'addCategory' || dialog?.kind === 'renameCategory') && (
        <CategoryDialog
          category={dialog.kind === 'renameCategory' ? dialog.category : undefined}
          onClose={close}
          onCreated={setActive}
        />
      )}
      {dialog?.kind === 'deleteCategory' && (
        <DeleteCategoryDialog
          category={dialog.category}
          categories={categories}
          bookmarkCount={bookmarks[dialog.category.id]?.length ?? 0}
          onClose={close}
        />
      )}
    </section>
  );
}
