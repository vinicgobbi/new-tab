import { useId, useState } from 'react';
import { SettingsSection, useUpdate } from '@/features/settings/GeneralSettings';
import { inputClass } from '@/shared/components/Dialog';
import { t } from '@/shared/i18n';
import { GREETING_NAME_MAX } from '@/storage/settings';
import type { WeatherCity } from '@/types/models';
import { searchCities } from './weather';

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'done'; results: WeatherCity[] };

/** Nome da saudação e cidade do clima. */
export function GreetingSettings() {
  const [settings, update] = useUpdate();
  const nameId = useId();
  const cityLabelId = useId();
  const statusId = useId();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ status: 'idle' });
  const city = settings.weather.city;

  async function runSearch() {
    if (!query.trim()) return;
    setSearch({ status: 'loading' });
    try {
      setSearch({ status: 'done', results: await searchCities(query) });
    } catch {
      setSearch({ status: 'error' });
    }
  }

  function choose(next: WeatherCity | null) {
    update((current) => ({ ...current, weather: { city: next } }));
    setQuery('');
    setSearch({ status: 'idle' });
  }

  return (
    <SettingsSection title={t('settingsGreeting')}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm font-medium">
          {t('greetingNameLabel')}
        </label>
        <input
          id={nameId}
          type="text"
          autoComplete="given-name"
          maxLength={GREETING_NAME_MAX}
          placeholder={t('greetingNamePlaceholder')}
          value={settings.greeting.name}
          onChange={(event) =>
            update((current) => ({ ...current, greeting: { name: event.target.value } }))
          }
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span id={cityLabelId} className="text-sm font-medium">
          {t('weatherCityLabel')}
        </span>
        {city && (
          <div className="border-panel-border flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
            <span className="min-w-0 text-[0.9375rem]">
              <span className="font-medium">{city.name}</span>
              {city.region && <span className="opacity-70"> · {city.region}</span>}
            </span>
            <button
              type="button"
              onClick={() => choose(null)}
              className="hover:bg-panel-hover shrink-0 rounded-md px-2 py-1 text-sm font-medium"
            >
              {t('weatherCityRemove')}
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            id="weather-city"
            type="search"
            autoComplete="address-level2"
            aria-labelledby={cityLabelId}
            aria-describedby={statusId}
            placeholder={t('weatherCityPlaceholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void runSearch();
              }
            }}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => void runSearch()}
            disabled={!query.trim() || search.status === 'loading'}
            className="bg-panel-text text-panel shrink-0 rounded-lg px-3.5 text-sm font-medium disabled:opacity-50"
          >
            {t('weatherCitySearch')}
          </button>
        </div>
        <p id={statusId} role="status" className="text-sm opacity-70 empty:hidden">
          {search.status === 'loading' && t('weatherCitySearching')}
          {search.status === 'error' && t('weatherCityError')}
          {search.status === 'done' && !search.results.length && t('weatherCityNotFound')}
        </p>
        {search.status === 'done' && search.results.length > 0 && (
          <ul aria-label={t('weatherCityResults')} className="flex flex-col">
            {search.results.map((result) => (
              <li key={`${result.latitude},${result.longitude}`}>
                <button
                  type="button"
                  onClick={() => choose(result)}
                  className="hover:bg-panel-hover -mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left text-[0.9375rem]"
                >
                  <span className="font-medium">{result.name}</span>
                  {result.region && <span className="opacity-70"> · {result.region}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm opacity-70">{t('weatherHint')}</p>
      </div>
    </SettingsSection>
  );
}
