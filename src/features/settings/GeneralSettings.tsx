import { Fragment, useId, type ReactNode } from 'react';
import { EngineIcon } from '@/features/search/EngineIcon';
import { SEARCH_ENGINES, startsSecondaryGroup } from '@/features/search/engines';
import { Segmented } from '@/shared/components/Segmented';
import { Switch } from '@/shared/components/Switch';
import { t } from '@/shared/i18n';
import { notifySaveError } from '@/shared/notices';
import type { Settings } from '@/types/models';
import { useSettings } from './useSettings';

export function useUpdate() {
  const [settings, updateSettings] = useSettings();
  const update = (recipe: (current: Settings) => Settings) =>
    void updateSettings(recipe).catch(notifySaveError);
  return [settings, update] as const;
}

export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h3 id={headingId} className="text-base font-semibold">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function AppearanceSettings() {
  const [settings, update] = useUpdate();
  return (
    <SettingsSection title={t('settingsAppearance')}>
      <Segmented
        legend={t('themeLabel')}
        value={settings.theme}
        options={[
          { value: 'system', label: t('themeSystem') },
          { value: 'light', label: t('themeLight') },
          { value: 'dark', label: t('themeDark') },
        ]}
        onChange={(theme) => update((current) => ({ ...current, theme }))}
      />
      <p className="text-sm opacity-70">{t('themeHint')}</p>
    </SettingsSection>
  );
}

export function SearchSettings() {
  const [settings, update] = useUpdate();
  const name = useId();
  return (
    <SettingsSection title={t('settingsSearch')}>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-sm font-medium">{t('defaultEngine')}</legend>
        {SEARCH_ENGINES.map((engine, index) => (
          <Fragment key={engine.id}>
            {startsSecondaryGroup(index) && (
              <hr aria-hidden className="border-panel-border my-1.5" />
            )}
            <label className="hover:bg-panel-hover has-checked:bg-panel-hover has-focus-visible:outline-panel-text -mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-[0.9375rem] has-focus-visible:outline-2">
              <input
                type="radio"
                name={name}
                value={engine.id}
                checked={settings.searchEngine === engine.id}
                onChange={() => update((current) => ({ ...current, searchEngine: engine.id }))}
                className="sr-only"
              />
              <EngineIcon engine={engine} />
              <span className="flex-1">{engine.name}</span>
              {settings.searchEngine === engine.id && (
                <svg aria-hidden viewBox="0 0 16 16" className="text-accent size-4">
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
            </label>
          </Fragment>
        ))}
      </fieldset>
    </SettingsSection>
  );
}

export function SortSettings() {
  const [{ sort }, update] = useUpdate();
  const set = (key: keyof Settings['sort']) => (checked: boolean) =>
    update((current) => ({ ...current, sort: { ...current.sort, [key]: checked } }));

  return (
    <SettingsSection title={t('settingsSort')}>
      <Switch label={t('sortCategories')} checked={sort.categories} onChange={set('categories')} />
      <Switch label={t('sortBookmarks')} checked={sort.bookmarks} onChange={set('bookmarks')} />
      <p className="text-sm opacity-70">{t('sortHint')}</p>
    </SettingsSection>
  );
}

export function DisplaySettings() {
  const [settings, update] = useUpdate();
  const { visibility } = settings;
  const set = (key: keyof Settings['visibility']) => (checked: boolean) =>
    update((current) => ({ ...current, visibility: { ...current.visibility, [key]: checked } }));

  return (
    <SettingsSection title={t('settingsDisplay')}>
      <Switch label={t('showGreeting')} checked={visibility.greeting} onChange={set('greeting')} />
      <Switch label={t('showWeather')} checked={visibility.weather} onChange={set('weather')} />
      <Switch label={t('showSearch')} checked={visibility.search} onChange={set('search')} />
      <Switch
        label={t('showBookmarks')}
        checked={visibility.bookmarks}
        onChange={set('bookmarks')}
      />
      <Switch
        label={t('showCategoryTabs')}
        hint={t('showCategoryTabsHint')}
        checked={visibility.categoryTabs}
        disabled={!visibility.bookmarks}
        onChange={set('categoryTabs')}
      />
    </SettingsSection>
  );
}
