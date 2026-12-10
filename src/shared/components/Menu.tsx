import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { usePresence } from '@/shared/presence';

export interface MenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
}

interface MenuProps {
  /** Rótulo acessível do botão. */
  label: string;
  items: MenuItem[];
  buttonClassName?: string;
  align?: 'left' | 'right';
  children?: ReactNode;
}

/** Botão "⋯" que abre um menu (role=menu) com navegação por setas, Enter e Esc. */
export function Menu({ label, items, buttonClassName = '', align = 'right', children }: MenuProps) {
  const [open, setOpen] = useState(false);
  const { value: mounted, closing } = usePresence(open);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const enabled = items.map((item, index) => (item.disabled ? -1 : index)).filter((i) => i >= 0);

  useEffect(() => {
    if (open) itemRefs.current[active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    return () => document.removeEventListener('pointerdown', closeOnOutside);
  }, [open]);

  function openMenu() {
    setActive(enabled[0] ?? 0);
    setOpen(true);
  }

  function select(item: MenuItem) {
    setOpen(false);
    buttonRef.current?.focus();
    item.onSelect();
  }

  function onMenuKeyDown(event: KeyboardEvent) {
    const position = enabled.indexOf(active);
    const step = (delta: number) => enabled[(position + delta + enabled.length) % enabled.length];
    const moves: Record<string, number | undefined> = {
      ArrowDown: step(1),
      ArrowUp: step(-1),
      Home: enabled[0],
      End: enabled[enabled.length - 1],
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key] ?? active);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            openMenu();
          }
        }}
        className={buttonClassName}
      >
        {children ?? <DotsIcon />}
      </button>
      {mounted && (
        <div
          id={menuId}
          data-closing={closing || undefined}
          inert={closing}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKeyDown}
          className={`panel popover absolute top-full z-30 mt-1.5 w-48 py-1.5 ${
            align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'
          }`}
        >
          {items.map((item, index) => (
            <button
              key={item.label}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              type="button"
              role="menuitem"
              tabIndex={index === active ? 0 : -1}
              disabled={item.disabled}
              onPointerMove={() => !item.disabled && setActive(index)}
              onClick={() => select(item)}
              className={`mx-1.5 block w-[calc(100%-0.75rem)] rounded-lg px-2.5 py-1.5 text-left text-sm outline-none focus-visible:shadow-none disabled:opacity-40 ${
                index === active && open ? 'bg-panel-hover' : ''
              } ${item.danger ? 'text-danger' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DotsIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4">
      <circle cx="3" cy="8" r="1.4" fill="currentColor" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" />
      <circle cx="13" cy="8" r="1.4" fill="currentColor" />
    </svg>
  );
}
