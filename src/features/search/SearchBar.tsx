import { useRef, useState, type FormEvent } from 'react';
import { useSettings } from '@/features/settings/useSettings';
import { t } from '@/shared/i18n';
import { EnginePicker } from './EnginePicker';
import { buildSearchUrl, getEngine, type SearchEngineId } from './engines';

export function SearchBar() {
  const [settings, updateSettings] = useSettings();
  const engine = getEngine(settings.searchEngine);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function search(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    window.location.assign(buildSearchUrl(engine, query));
  }

  function changeEngine(id: SearchEngineId) {
    void updateSettings((current) => ({ ...current, searchEngine: id }));
    inputRef.current?.focus();
  }

  return (
    <form
      role="search"
      onSubmit={search}
      className="on-wallpaper flex items-center gap-2 border-b-[1.5px] border-on-wallpaper/45 pb-1.5 transition-colors focus-within:border-on-wallpaper"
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
        placeholder={t('searchPlaceholder', engine.name)}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        className="search-input min-w-0 flex-1 bg-transparent py-1.5 text-[1.75rem] leading-tight font-normal tracking-[-0.01em] placeholder:text-on-wallpaper/75 focus:outline-none"
      />
    </form>
  );
}
