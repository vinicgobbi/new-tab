import { useEffect, useState } from 'react';
import { BackupSettings } from '@/features/backup/BackupSettings';
import { GreetingSettings } from '@/features/greeting/GreetingSettings';
import { WallpaperSettings } from '@/features/wallpaper/WallpaperSettings';
import { Drawer } from '@/shared/components/Drawer';
import { t } from '@/shared/i18n';
import { Closing, usePresence } from '@/shared/presence';
import { FaviconAccessNotice } from './FaviconAccessNotice';
import {
  AppearanceSettings,
  DisplaySettings,
  SearchSettings,
  SortSettings,
} from './GeneralSettings';
import { OPEN_SETTINGS_EVENT } from './openSettings';

/** Engrenagem discreta no canto; abre o painel de configurações. */
export function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { value: shown, closing } = usePresence(open);

  // Outros pontos da página podem abrir o painel já no campo certo (ex.: "Definir cidade").
  useEffect(() => {
    const onOpen = (event: Event) => {
      setOpen(true);
      const focusId = (event as CustomEvent<string | undefined>).detail;
      if (!focusId) return;
      // Depois do showModal, que foca o primeiro botão do painel.
      window.setTimeout(() => {
        const field = document.getElementById(focusId);
        field?.scrollIntoView({ block: 'center' });
        field?.focus();
      }, 50);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, onOpen);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('settingsOpen')}
        title={t('settingsOpen')}
        className="on-wallpaper fixed right-4 bottom-4 grid size-10 place-items-center rounded-full opacity-55 transition-opacity hover:bg-on-wallpaper/12 hover:opacity-100 focus-visible:opacity-100"
      >
        <GearIcon />
      </button>
      {shown && (
        <Closing value={closing}>
          <Drawer title={t('settingsTitle')} onClose={() => setOpen(false)}>
            <div className="divide-panel-border flex flex-col divide-y [&>*]:py-6 [&>*:first-child]:pt-2">
              <FaviconAccessNotice />
              <AppearanceSettings />
              <GreetingSettings />
              <WallpaperSettings />
              <SearchSettings />
              <SortSettings />
              <DisplaySettings />
              <BackupSettings />
            </div>
          </Drawer>
        </Closing>
      )}
    </>
  );
}

function GearIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5 drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)]">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6V10L4.2 8.4l1.7-2.9 2.3.8 1.6-.9z"
      />
      <circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
