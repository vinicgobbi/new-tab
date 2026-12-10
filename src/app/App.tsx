import { useEffect } from 'react';
import { Bookmarks } from '@/features/bookmarks/Bookmarks';
import { SearchBar } from '@/features/search/SearchBar';
import { SettingsPanel } from '@/features/settings/SettingsPanel';
import { useSettings } from '@/features/settings/useSettings';
import { Wallpaper } from '@/features/wallpaper/Wallpaper';
import { t } from '@/shared/i18n';
import { Notices } from '@/shared/notices';
import { writeBootCache } from '@/storage/bootCache';

export function App() {
  const [settings] = useSettings();

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    writeBootCache({ theme: settings.theme === 'system' ? undefined : settings.theme });
  }, [settings.theme]);

  return (
    <div className="relative min-h-dvh">
      <Wallpaper />
      <main className="page-enter mx-auto flex w-full max-w-[38rem] flex-col gap-14 px-6 pt-[30vh] pb-16">
        <h1 className="sr-only">{t('pageTitle')}</h1>
        {settings.visibility.search && <SearchBar />}
        {settings.visibility.bookmarks && <Bookmarks showTabs={settings.visibility.categoryTabs} />}
      </main>
      <SettingsPanel />
      <Notices />
    </div>
  );
}
