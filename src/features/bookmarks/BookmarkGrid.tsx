import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useRef, useState } from 'react';
import { Menu } from '@/shared/components/Menu';
import { t } from '@/shared/i18n';
import type { Bookmark, ID } from '@/types/models';
import { PlusIcon } from './CategoryTabs';
import { Favicon } from './Favicon';
import { animateLayoutChanges } from './sortable';

interface BookmarkGridProps {
  bookmarks: Bookmark[];
  /** Imagens dos ícones escolhidos à mão, por id. */
  icons: Record<ID, string>;
  /** Falso com a ordem alfabética ligada: os favoritos não podem ser arrastados. */
  reorderable: boolean;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onAdd: () => void;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
}

/**
 * Grade de favoritos. Mouse: arrastar reordena (clique simples abre o link).
 * Teclado: Espaço pega o favorito, setas movem, Espaço solta, Esc cancela; Enter abre o link.
 */
export function BookmarkGrid({
  bookmarks,
  icons,
  reorderable,
  onReorder,
  onAdd,
  onEdit,
  onDelete,
}: BookmarkGridProps) {
  const justDragged = useRef(false);
  // Favoritos que já existiam ao montar a grade não animam; os criados depois entram suaves.
  const [initialIds] = useState(() => new Set(bookmarks.map((b) => b.id)));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter fica livre para abrir o link.
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const titleOf = (id: string | number) => bookmarks.find((b) => b.id === id)?.title ?? '';
  const positionOf = (id: string | number) => String(bookmarks.findIndex((b) => b.id === id) + 1);
  const announcements: Announcements = {
    onDragStart: ({ active }) => t('dragPicked', titleOf(active.id)),
    onDragOver: ({ active, over }) =>
      over ? t('dragOver', [titleOf(active.id), positionOf(over.id)]) : undefined,
    onDragEnd: ({ active, over }) =>
      over ? t('dragDropped', [titleOf(active.id), positionOf(over.id)]) : undefined,
    onDragCancel: () => t('dragCancelled'),
  };

  function onDragEnd({ active, over }: DragEndEvent) {
    // O navegador dispara um clique no link ao soltar; ignoramos esse clique.
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
    if (!over || active.id === over.id) return;
    const from = bookmarks.findIndex((b) => b.id === active.id);
    const to = bookmarks.findIndex((b) => b.id === over.id);
    onReorder(from, to);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t('dragInstructions') },
      }}
    >
      <SortableContext items={bookmarks.map((b) => b.id)} strategy={rectSortingStrategy}>
        <ul
          onClickCapture={(event) => {
            if (justDragged.current) event.preventDefault();
          }}
          className="group/grid flex flex-wrap justify-center gap-x-2 gap-y-4"
        >
          {bookmarks.map((bookmark) => (
            <BookmarkTile
              key={bookmark.id}
              bookmark={bookmark}
              image={icons[bookmark.id] ?? null}
              fresh={!initialIds.has(bookmark.id)}
              reorderable={reorderable}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
          {/* Com favoritos, o "+" (só no hover) fica pendurado após o último sem
              ocupar espaço, para não descentralizar a grade. */}
          <li className={bookmarks.length ? 'relative -ms-2 w-0' : 'w-[5.75rem]'}>
            <button
              type="button"
              onClick={onAdd}
              className={`on-wallpaper flex w-[5.75rem] flex-col items-center gap-2 rounded-xl p-2 text-[0.8125rem] transition-opacity focus-visible:opacity-100 ${
                bookmarks.length
                  ? 'absolute top-0 left-2 opacity-0 group-hover/grid:opacity-100'
                  : 'opacity-90'
              }`}
            >
              <span
                aria-hidden
                className="grid size-13 place-items-center rounded-[1.1rem] border-[1.5px] border-dashed border-on-wallpaper/60"
              >
                <PlusIcon />
              </span>
              {t('addBookmark')}
            </button>
          </li>
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function BookmarkTile({
  bookmark,
  image,
  fresh,
  reorderable,
  onEdit,
  onDelete,
}: {
  bookmark: Bookmark;
  image: string | null;
  fresh: boolean;
  reorderable: boolean;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: bookmark.id,
    disabled: !reorderable,
    animateLayoutChanges,
    attributes: { roleDescription: t('sortableBookmark') },
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`group relative w-[5.75rem] ${isDragging ? 'z-10' : ''} ${fresh ? 'enter-pop' : ''}`}
    >
      <a
        ref={setActivatorNodeRef}
        href={bookmark.url}
        draggable={false}
        {...(reorderable && {
          ...listeners,
          'aria-roledescription': attributes['aria-roledescription'],
          'aria-describedby': attributes['aria-describedby'],
          'aria-pressed': attributes['aria-pressed'],
        })}
        className={`on-wallpaper flex flex-col items-center gap-2 rounded-xl p-2 text-[0.8125rem] leading-tight transition-transform duration-200 ease-soft ${
          isDragging ? 'scale-106 cursor-grabbing opacity-90' : ''
        }`}
      >
        <Favicon url={bookmark.url} title={bookmark.title} mode={bookmark.icon} image={image} />
        <span className="w-full truncate text-center">{bookmark.title}</span>
      </a>
      <div className="absolute top-0 right-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <Menu
          label={t('bookmarkMenu', bookmark.title)}
          buttonClassName="grid size-6 place-items-center rounded-full bg-panel text-panel-text shadow-sm"
          items={[
            { label: t('editBookmark'), onSelect: () => onEdit(bookmark) },
            { label: t('deleteBookmark'), danger: true, onSelect: () => onDelete(bookmark) },
          ]}
        />
      </div>
    </li>
  );
}
