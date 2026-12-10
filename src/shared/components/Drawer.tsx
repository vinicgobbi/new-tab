import { useEffect, useId, useRef, type ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { Notices } from '@/shared/notices';
import { useClosing } from '@/shared/presence';

interface DrawerProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Painel lateral modal (<dialog> nativo): foco preso, Esc fecha, foco volta ao botão
 * que abriu. O backdrop é leve para as mudanças no wallpaper aparecerem ao vivo.
 */
export function Drawer({ title, onClose, children }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const closing = useClosing();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => {
      dialog.close();
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      // Durante a animação de saída o diálogo continua aberto, mas não reage.
      data-closing={closing || undefined}
      inert={closing}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className="panel drawer m-0 ms-auto h-dvh max-h-none w-[min(23rem,100vw)] rounded-none rounded-s-2xl p-0"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 id={titleId} className="text-lg font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            title={t('close')}
            className="hover:bg-panel-hover -me-2 grid size-9 place-items-center rounded-full"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4">
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 pb-8">{children}</div>
      </div>
      <Notices />
    </dialog>
  );
}
