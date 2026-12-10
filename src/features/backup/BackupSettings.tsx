import { useId, useState, type ChangeEvent } from 'react';
import { SettingsSection } from '@/features/settings/GeneralSettings';
import { Button, Dialog } from '@/shared/components/Dialog';
import { Closing, usePresence } from '@/shared/presence';
import { formatDateTime, t, type MessageKey } from '@/shared/i18n';
import { notify, notifySaveError } from '@/shared/notices';
import {
  BackupError,
  applyBackup,
  downloadBackup,
  readBackupFile,
  type ParsedBackup,
} from './backup';

const ERROR_MESSAGES: Record<BackupError['code'], MessageKey> = {
  invalidJson: 'importInvalidJson',
  notBackup: 'importNotBackup',
  newerVersion: 'importNewerVersion',
  tooLarge: 'importTooLarge',
};

export function BackupSettings() {
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { value: shown, closing } = usePresence(pending);
  const inputId = useId();
  const statusId = useId();

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setError(null);
      setPending(await readBackupFile(file));
    } catch (cause) {
      setError(t(cause instanceof BackupError ? ERROR_MESSAGES[cause.code] : 'importInvalidJson'));
    }
  }

  async function confirmImport() {
    if (!pending) return;
    try {
      await applyBackup(pending);
      setPending(null);
      notify(t('importDone'));
    } catch (cause) {
      notifySaveError(cause);
    }
  }

  return (
    <SettingsSection title={t('settingsBackup')}>
      <p className="text-sm opacity-70">{t('backupHint')}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={downloadBackup}>
          {t('exportBackup')}
        </Button>
        <input
          id={inputId}
          type="file"
          accept="application/json,.json"
          onChange={onFile}
          aria-describedby={statusId}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className="hover:bg-panel-hover border-panel-border peer-focus-visible:outline-panel-text cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
        >
          {t('importBackup')}
        </label>
      </div>
      <p id={statusId} role="status" className="text-danger text-sm empty:hidden">
        {error}
      </p>

      {shown && (
        <Closing value={closing}>
          <Dialog
            title={t('importConfirmTitle')}
            onClose={() => setPending(null)}
            onSubmit={() => void confirmImport()}
            actions={
              <>
                <Button onClick={() => setPending(null)}>{t('cancel')}</Button>
                <Button type="submit" variant="danger" autoFocus>
                  {t('importConfirm')}
                </Button>
              </>
            }
          >
            <p className="text-[0.9375rem]">
              {t('importSummary', [
                String(shown.counts.categories),
                String(shown.counts.bookmarks),
              ])}
              {shown.exportedAt && (
                <> {t('importExportedAt', formatDateTime(new Date(shown.exportedAt)))}</>
              )}
            </p>
            <p className="text-[0.9375rem]">{t('importWarning')}</p>
          </Dialog>
        </Closing>
      )}
    </SettingsSection>
  );
}
