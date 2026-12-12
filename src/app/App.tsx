import { useEffect } from 'react';
import { Bookmarks } from '@/features/bookmarks/Bookmarks';
import { Greeting } from '@/features/greeting/Greeting';
import { SearchBar } from '@/features/search/SearchBar';
import { SettingsPanel } from '@/features/settings/SettingsPanel';
import { useSettings } from '@/features/settings/useSettings';
import { Wallpaper } from '@/features/wallpaper/Wallpaper';
import { t } from '@/shared/i18n';
import { Notices } from '@/shared/notices';
import { writeBootCache } from '@/storage/bootCache';

export function App() {
  const [settings] = useSettings();
  const { visibility } = settings;
  const withGreeting = visibility.greeting || visibility.weather;

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    writeBootCache({ theme: settings.theme === 'system' ? undefined : settings.theme });
  }, [settings.theme]);

  return (
    <div className="relative min-h-dvh">
      <Wallpaper />
      <main
        className={`page-enter mx-auto flex w-full max-w-[38rem] flex-col gap-14 px-6 pb-16 ${
          // Com a saudação, o bloco começa mais acima para a pesquisa ficar quase no mesmo lugar.
          withGreeting ? 'pt-[22vh]' : 'pt-[30vh]'
        }`}
      >
        <h1 className="sr-only">{t('pageTitle')}</h1>
        {(withGreeting || visibility.search) && (
          <div className="flex flex-col gap-7">
            {withGreeting && <Greeting />}
            {visibility.search && <SearchBar />}
          </div>
        )}
        {visibility.bookmarks && <Bookmarks showTabs={visibility.categoryTabs} />}
      </main>
      <SettingsPanel />
      <Notices />
    </div>
  );
}
