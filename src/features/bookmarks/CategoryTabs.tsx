import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { KeyboardEvent } from 'react';
import { Menu } from '@/shared/components/Menu';
import { t } from '@/shared/i18n';
import type { Category, ID } from '@/types/models';

interface CategoryTabsProps {
  categories: Category[];
  activeId: ID;
  panelId: string;
  onSelect: (id: ID) => void;
  onMove: (id: ID, toIndex: number) => void;
  onCreate: () => void;
  onRename: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export const tabId = (id: ID) => `category-tab-${id}`;

/**
 * Abas de categoria. Teclado: setas/Home/End trocam de aba (padrão tablist);
 * a reordenação por teclado fica no menu ("Mover para a esquerda/direita"),
 * e com o mouse basta arrastar a pílula.
 */
export function CategoryTabs(props: CategoryTabsProps) {
  const { categories, activeId, onSelect, onMove } = props;
  // Só ponteiro: o teclado nas abas é reservado à navegação do tablist.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const activeIndex = categories.findIndex((c) => c.id === activeId);
  const active = categories[activeIndex];

  function focusTab(index: number) {
    const category = categories[index];
    if (!category) return;
    onSelect(category.id);
    document.getElementById(tabId(category.id))?.focus();
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = categories.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: activeIndex >= last ? 0 : activeIndex + 1,
      ArrowLeft: activeIndex <= 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    };
    const target = targets[event.key];
    if (target === undefined) return;
    event.preventDefault();
    focusTab(target);
  }

  function onDragEnd({ active: dragged, over }: DragEndEvent) {
    if (!over || dragged.id === over.id) return;
    const toIndex = categories.findIndex((c) => c.id === over.id);
    onMove(String(dragged.id), toIndex);
  }

  return (
    <div className="group/tabs flex flex-wrap items-center gap-1">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext
          items={categories.map((c) => c.id)}
          strategy={horizontalListSortingStrategy}
        >
          <div
            role="tablist"
            aria-label={t('categoriesLabel')}
            onKeyDown={onKeyDown}
            className="flex flex-wrap items-center gap-1"
          >
            {categories.map((category) => (
              <CategoryTab
                key={category.id}
                category={category}
                selected={category.id === activeId}
                panelId={props.panelId}
                onSelect={onSelect}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/tabs:opacity-100 focus-within:opacity-100">
        {active && (
          <Menu
            label={t('categoryMenu', active.name)}
            align="left"
            buttonClassName={iconButtonClass}
            items={[
              { label: t('renameCategory'), onSelect: () => props.onRename(active) },
              {
                label: t('moveCategoryLeft'),
                disabled: activeIndex <= 0,
                onSelect: () => onMove(active.id, activeIndex - 1),
              },
              {
                label: t('moveCategoryRight'),
                disabled: activeIndex >= categories.length - 1,
                onSelect: () => onMove(active.id, activeIndex + 1),
              },
              { label: t('deleteCategory'), danger: true, onSelect: () => props.onDelete(active) },
            ]}
          />
        )}
        <button
          type="button"
          onClick={props.onCreate}
          aria-label={t('addCategory')}
          title={t('addCategory')}
          className={iconButtonClass}
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

const iconButtonClass =
  'on-wallpaper grid size-8 place-items-center rounded-full hover:bg-on-wallpaper/15 aria-expanded:bg-on-wallpaper/15';

function CategoryTab({
  category,
  selected,
  panelId,
  onSelect,
}: {
  category: Category;
  selected: boolean;
  panelId: string;
  onSelect: (id: ID) => void;
}) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: category.id,
  });
  return (
    <button
      ref={setNodeRef}
      // Só o PointerSensor está ativo aqui, então `listeners` não captura teclas.
      {...listeners}
      type="button"
      role="tab"
      id={tabId(category.id)}
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(category.id)}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`on-wallpaper rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
        selected ? 'bg-on-wallpaper/22' : 'opacity-75 hover:bg-on-wallpaper/10 hover:opacity-100'
      } ${isDragging ? 'relative z-10 cursor-grabbing' : ''}`}
    >
      {category.name}
    </button>
  );
}

export function PlusIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
