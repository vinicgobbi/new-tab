import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { t } from '@/shared/i18n';
import { EnginePicker } from './EnginePicker';
import { buildSearchUrl, getEngine, type SearchEngineId } from './engines';

/** Onde "/" é texto (ou navegação de um menu aberto), não o atalho da pesquisa. */
const TYPING_TARGETS =
  'input, textarea, select, [contenteditable="true"], [role="listbox"], [role="menu"]';

export function SearchBar() {
  const [settings, updateSettings] = useSettings();
  const engine = getEngine(settings.searchEngine);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Atalho "/": volta o foco para a pesquisa de qualquer ponto da página.
  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
      if ((event.target as Element | null)?.closest?.(TYPING_TARGETS)) return;
      event.preventDefault();
      inputRef.current?.focus();
      inputRef.current?.select();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function search(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) {
      inputRef.current?.focus();
      return;
    }
    window.location.assign(buildSearchUrl(engine, query));
  }

  function clear() {
    setQuery('');
    inputRef.current?.focus();
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Esc limpa (o Chrome já faria isso num type=search; o Firefox não).
    if (event.key === 'Escape' && query) {
      event.preventDefault();
      setQuery('');
    }
  }

  function changeEngine(id: SearchEngineId) {
    void updateSettings((current) => ({ ...current, searchEngine: id }));
    inputRef.current?.focus();
  }

  return (
    <form
      role="search"
      onSubmit={search}
      className="search-glass group/search on-wallpaper relative z-10 flex h-14 items-center gap-1 rounded-full px-2"
    >
      <EnginePicker value={engine.id} onChange={changeEngine} />
      <label htmlFor="search-input" className="sr-only">
        {t('searchLabel')}
      </label>
      <input
        ref={inputRef}
        id="search-input"
        type="search"
        // Mantido por decisão de projeto: Chrome e Firefox costumam dar o foco à barra
        // de endereços na nova aba; ele vale quando a página recebe o foco.
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={onInputKeyDown}
        placeholder={t('searchPlaceholder', engine.name)}
        aria-keyshortcuts="/"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="search-input min-w-0 flex-1 bg-transparent px-1.5 text-[1.1875rem] leading-normal placeholder:text-on-wallpaper/70 focus:outline-none"
      />
      {query ? (
        <button
          type="button"
          onClick={clear}
          aria-label={t('searchClear')}
          title={t('searchClear')}
          className={`enter-pop ${iconButtonClass}`}
        >
          <ClearIcon />
        </button>
      ) : (
        // Dica do atalho: some quando a pesquisa já tem o foco.
        <kbd
          aria-hidden
          title={t('searchShortcutHint')}
          className="grid size-6 place-items-center rounded-md border border-on-wallpaper/30 font-sans text-[0.8125rem] text-on-wallpaper/70 transition-opacity group-focus-within/search:opacity-0"
        >
          /
        </kbd>
      )}
      <button
        type="submit"
        aria-label={t('searchSubmit')}
        title={t('searchSubmit')}
        className={iconButtonClass}
      >
        <SearchIcon />
      </button>
    </form>
  );
}

const iconButtonClass =
  'grid size-10 shrink-0 place-items-center rounded-full text-on-wallpaper/80 transition-colors hover:bg-on-wallpaper/12 hover:text-on-wallpaper';

function SearchIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5">
      <circle cx="8.75" cy="8.75" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path
        d="M12.75 12.75 16.5 16.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-4">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}
