import { useEffect } from 'react';
import { SearchBar } from '@/features/search/SearchBar';
import { useSettings } from '@/features/settings/useSettings';
import { t } from '@/shared/i18n';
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
      {/* Camada do wallpaper; recebe a fonte configurada na etapa de wallpaper. */}
      <div aria-hidden className="wallpaper fixed inset-0 -z-10" />
      <main className="mx-auto w-full max-w-[38rem] px-6 pt-[30vh]">
        <h1 className="sr-only">{t('pageTitle')}</h1>
        {settings.visibility.search && <SearchBar />}
      </main>
    </div>
  );
}
