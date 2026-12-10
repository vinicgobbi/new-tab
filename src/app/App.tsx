import { t } from '@/shared/i18n';

export function App() {
  return (
    <div className="relative grid min-h-dvh place-items-center">
      {/* Camada do wallpaper; recebe a fonte configurada na etapa de wallpaper. */}
      <div aria-hidden className="wallpaper fixed inset-0 -z-10" />
      <main className="w-full max-w-2xl px-6">
        <h1 className="sr-only">{t('pageTitle')}</h1>
      </main>
    </div>
  );
}
