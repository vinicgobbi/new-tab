import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { t } from '@/shared/i18n';
import { usePresence } from '@/shared/presence';
import { EngineIcon } from './EngineIcon';
import { SEARCH_ENGINES, getEngine, startsSecondaryGroup, type SearchEngineId } from './engines';

interface EnginePickerProps {
  value: SearchEngineId;
  onChange: (id: SearchEngineId) => void;
}

/** Botão com o monograma do motor atual que abre uma lista (listbox) para trocar de motor. */
export function EnginePicker({ value, onChange }: EnginePickerProps) {
  const current = getEngine(value);
  const currentIndex = SEARCH_ENGINES.findIndex((engine) => engine.id === value);
  const [open, setOpen] = useState(false);
  const { value: mounted, closing } = usePresence(open);
  const [activeIndex, setActiveIndex] = useState(currentIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const optionId = (index: number) => `${listId}-${index}`;
  // O monograma "salta" ao trocar de motor (não na abertura da página).
  const [shownEngine, setShownEngine] = useState({ id: value, changed: false });
  if (shownEngine.id !== value) setShownEngine({ id: value, changed: true });

  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    return () => document.removeEventListener('pointerdown', closeOnOutside);
  }, [open]);

  function openList() {
    setActiveIndex(currentIndex);
    setOpen(true);
  }

  function close({ restoreFocus }: { restoreFocus: boolean }) {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const engine = SEARCH_ENGINES[index];
    setOpen(false);
    if (engine) onChange(engine.id);
  }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openList();
    }
  }

  function onListKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const last = SEARCH_ENGINES.length - 1;
    const moves: Record<string, () => number> = {
      ArrowDown: () => (activeIndex >= last ? 0 : activeIndex + 1),
      ArrowUp: () => (activeIndex <= 0 ? last : activeIndex - 1),
      Home: () => 0,
      End: () => last,
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setActiveIndex(move());
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close({ restoreFocus: true });
    } else if (event.key === 'Tab') {
      close({ restoreFocus: false });
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={t('enginePickerLabel', current.name)}
        title={current.name}
        onClick={() => (open ? close({ restoreFocus: false }) : openList())}
        onKeyDown={onButtonKeyDown}
        className="hover:bg-on-wallpaper/12 aria-expanded:bg-on-wallpaper/12 flex h-10 shrink-0 items-center gap-1 rounded-full ps-2 pe-1.5 transition-colors"
      >
        <EngineIcon
          key={current.id}
          engine={current}
          className={shownEngine.changed ? 'enter-pop' : ''}
        />
        <svg
          aria-hidden
          viewBox="0 0 12 12"
          className="size-3 opacity-70 transition-transform duration-200 in-aria-expanded:rotate-180"
        >
          <path
            d="M3 4.5 6 7.5 9 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {mounted && (
        <ul
          ref={listRef}
          data-closing={closing || undefined}
          inert={closing}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label={t('engineListLabel')}
          aria-activedescendant={optionId(activeIndex)}
          onKeyDown={onListKeyDown}
          className="panel popover absolute top-full left-0 z-20 mt-3 w-56 origin-top-left py-1.5 outline-none"
        >
          {SEARCH_ENGINES.map((engine, index) => {
            const selected = engine.id === value;
            return (
              <Fragment key={engine.id}>
                {startsSecondaryGroup(index) && (
                  <li role="presentation" className="bg-panel-border mx-3 my-1.5 h-px" />
                )}
                <li
                  id={optionId(index)}
                  role="option"
                  aria-selected={selected}
                  onPointerMove={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={`mx-1.5 flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-[0.9375rem] ${
                    index === activeIndex ? 'bg-panel-hover' : ''
                  }`}
                >
                  <EngineIcon engine={engine} />
                  <span className="flex-1">{engine.name}</span>
                  {selected && (
                    <svg aria-hidden viewBox="0 0 16 16" className="size-4 text-accent">
                      <path
                        d="M3 8.5l3 3 7-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}
    </div>
  );
}
