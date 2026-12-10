import { useEffect, useId, useSyncExternalStore } from 'react';
import { StorageQuotaError } from '@/storage/syncStore';
import { t } from './i18n';

/**
 * Avisos curtos (ex.: falha ao salvar), anunciados por leitores de tela.
 *
 * Diálogos modais deixam o resto da página inerte e ficam acima de tudo, então um aviso
 * renderizado só no App ficaria escondido e mudo. Por isso cada modal monta seu próprio
 * <Notices />, e apenas o último montado (o do topo) exibe a mensagem.
 */
let message: string | null = null;
let outlets: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function notify(text: string): void {
  message = text;
  emit();
}

/** Converte erros de gravação em aviso legível. */
export function notifySaveError(error: unknown): void {
  console.warn(error);
  notify(error instanceof StorageQuotaError ? t('errorQuota') : t('errorSave'));
}

function dismiss(): void {
  message = null;
  emit();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function Notices() {
  const id = useId();
  const current = useSyncExternalStore(subscribe, () => message);
  const isTop = useSyncExternalStore(subscribe, () => outlets[outlets.length - 1] === id);

  useEffect(() => {
    outlets = [...outlets, id];
    emit();
    return () => {
      outlets = outlets.filter((outlet) => outlet !== id);
      emit();
    };
  }, [id]);

  useEffect(() => {
    if (!current || !isTop) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [current, isTop]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
    >
      {isTop && current && (
        <p className="panel pointer-events-auto max-w-md px-4 py-2.5 text-sm motion-safe:animate-[panel-in_140ms_ease-out]">
          {current}
        </p>
      )}
    </div>
  );
}
