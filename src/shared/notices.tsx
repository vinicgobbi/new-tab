import { useEffect, useSyncExternalStore } from 'react';
import { StorageQuotaError } from '@/storage/syncStore';
import { t } from './i18n';

/** Avisos curtos (ex.: falha ao salvar), anunciados por leitores de tela. */
let current: string | null = null;
const listeners = new Set<() => void>();

export function notify(message: string): void {
  current = message;
  listeners.forEach((listener) => listener());
}

/** Converte erros de gravação em aviso legível. */
export function notifySaveError(error: unknown): void {
  console.warn(error);
  notify(error instanceof StorageQuotaError ? t('errorQuota') : t('errorSave'));
}

function dismiss(): void {
  current = null;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function Notices() {
  const message = useSyncExternalStore(subscribe, () => current);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
    >
      {message && (
        <p className="panel max-w-md px-4 py-2.5 text-sm motion-safe:animate-[panel-in_140ms_ease-out]">
          {message}
        </p>
      )}
    </div>
  );
}
