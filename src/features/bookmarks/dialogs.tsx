import { useState } from 'react';
import { Button, Dialog, Field, inputClass } from '@/shared/components/Dialog';
import { t } from '@/shared/i18n';
import { notifySaveError } from '@/shared/notices';
import { hostnameOf, normalizeUrl } from '@/storage/bookmarks';
import type { Bookmark, Category, ID } from '@/types/models';
import {
  createBookmark,
  deleteCategory,
  renameCategory,
  createCategory,
  updateBookmark,
} from './actions';

const CATEGORY_NAME_MAX = 40;

/** Executa a gravação; em caso de erro avisa e mantém o diálogo aberto. */
async function save(action: () => Promise<unknown>, onDone: () => void) {
  try {
    await action();
    onDone();
  } catch (error) {
    notifySaveError(error);
  }
}

// --- Favorito ---------------------------------------------------------------

interface BookmarkDialogProps {
  categories: Category[];
  defaultCategoryId: ID | null;
  /** Ausente: adicionar. Presente: editar. */
  bookmark?: Bookmark;
  onClose: () => void;
  onSaved: (categoryId: ID) => void;
}

export function BookmarkDialog({
  categories,
  defaultCategoryId,
  bookmark,
  onClose,
  onSaved,
}: BookmarkDialogProps) {
  const [title, setTitle] = useState(bookmark?.title ?? '');
  const [url, setUrl] = useState(bookmark?.url ?? '');
  const [categoryId, setCategoryId] = useState(bookmark?.categoryId ?? defaultCategoryId ?? '');
  const [urlError, setUrlError] = useState<string | null>(null);

  function submit() {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setUrlError(t('bookmarkUrlInvalid'));
      return;
    }
    const input = { title: title.trim() || hostnameOf(normalized), url: normalized };
    void save(async () => {
      if (bookmark) {
        await updateBookmark(bookmark.id, {
          ...input,
          categoryId: categoryId || bookmark.categoryId,
        });
      } else {
        onSaved(await createBookmark({ ...input, categoryId: categoryId || undefined }));
      }
    }, onClose);
  }

  return (
    <Dialog
      title={bookmark ? t('bookmarkDialogEditTitle') : t('bookmarkDialogAddTitle')}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button type="submit" variant="primary">
            {bookmark ? t('save') : t('add')}
          </Button>
        </>
      }
    >
      <Field label={t('bookmarkUrlLabel')} error={urlError}>
        {(field) => (
          <input
            {...field}
            autoFocus
            type="text"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            placeholder={t('bookmarkUrlPlaceholder')}
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setUrlError(null);
            }}
            className={inputClass}
          />
        )}
      </Field>
      <Field label={t('bookmarkTitleLabel')}>
        {(field) => (
          <input
            {...field}
            type="text"
            autoComplete="off"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClass}
          />
        )}
      </Field>
      {categories.length > 1 && (
        <Field label={t('bookmarkCategoryLabel')}>
          {(field) => (
            <select
              {...field}
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className={inputClass}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
    </Dialog>
  );
}

// --- Categoria --------------------------------------------------------------

interface CategoryDialogProps {
  /** Ausente: criar. Presente: renomear. */
  category?: Category;
  onClose: () => void;
  onCreated: (id: ID) => void;
}

export function CategoryDialog({ category, onClose, onCreated }: CategoryDialogProps) {
  const [name, setName] = useState(category?.name ?? '');
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!name.trim()) {
      setError(t('categoryNameRequired'));
      return;
    }
    void save(
      () => (category ? renameCategory(category.id, name) : createCategory(name).then(onCreated)),
      onClose,
    );
  }

  return (
    <Dialog
      title={category ? t('categoryDialogRenameTitle') : t('categoryDialogCreateTitle')}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button type="submit" variant="primary">
            {category ? t('save') : t('create')}
          </Button>
        </>
      }
    >
      <Field label={t('categoryNameLabel')} error={error}>
        {(field) => (
          <input
            {...field}
            autoFocus
            type="text"
            autoComplete="off"
            maxLength={CATEGORY_NAME_MAX}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
            className={inputClass}
          />
        )}
      </Field>
    </Dialog>
  );
}

// --- Excluir categoria ------------------------------------------------------

interface DeleteCategoryDialogProps {
  category: Category;
  categories: Category[];
  bookmarkCount: number;
  onClose: () => void;
}

export function DeleteCategoryDialog({
  category,
  categories,
  bookmarkCount,
  onClose,
}: DeleteCategoryDialogProps) {
  const others = categories.filter((c) => c.id !== category.id);
  const canMove = bookmarkCount > 0 && others.length > 0;
  const [mode, setMode] = useState<'move' | 'delete'>(canMove ? 'move' : 'delete');
  const [moveTo, setMoveTo] = useState(others[0]?.id ?? '');

  function submit() {
    void save(
      () => deleteCategory(category.id, mode === 'move' && canMove ? moveTo : undefined),
      onClose,
    );
  }

  return (
    <Dialog
      title={t('deleteCategoryTitle', category.name)}
      onClose={onClose}
      onSubmit={submit}
      actions={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button type="submit" variant="danger">
            {t('deleteCategoryConfirm')}
          </Button>
        </>
      }
    >
      {bookmarkCount === 0 ? (
        <p className="text-[0.9375rem]">{t('deleteCategoryEmpty')}</p>
      ) : (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-[0.9375rem]">
            {bookmarkCount === 1
              ? t('deleteCategoryHasOne')
              : t('deleteCategoryHasMany', String(bookmarkCount))}
          </legend>
          {canMove && (
            <label className="flex flex-wrap items-center gap-2 text-[0.9375rem]">
              <input
                type="radio"
                name="delete-mode"
                checked={mode === 'move'}
                onChange={() => setMode('move')}
                className="accent-panel-text"
              />
              {t('deleteCategoryMoveTo')}
              <select
                aria-label={t('bookmarkCategoryLabel')}
                value={moveTo}
                onChange={(event) => {
                  setMoveTo(event.target.value);
                  setMode('move');
                }}
                className={`${inputClass} w-auto flex-1 py-1.5`}
              >
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex items-center gap-2 text-[0.9375rem]">
            <input
              type="radio"
              name="delete-mode"
              checked={mode === 'delete'}
              onChange={() => setMode('delete')}
              className="accent-panel-text"
            />
            {t('deleteCategoryDeleteAll')}
          </label>
        </fieldset>
      )}
    </Dialog>
  );
}

// --- Confirmação genérica ---------------------------------------------------

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}) {
  return (
    <Dialog
      title={title}
      onClose={onClose}
      onSubmit={() => void save(onConfirm, onClose)}
      actions={
        <>
          <Button onClick={onClose}>{t('cancel')}</Button>
          <Button type="submit" variant="danger" autoFocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[0.9375rem]">{body}</p>
    </Dialog>
  );
}
