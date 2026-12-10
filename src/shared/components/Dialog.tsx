import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { Notices } from '@/shared/notices';
import { useClosing } from '@/shared/presence';

interface DialogProps {
  title: string;
  onClose: () => void;
  /** Se informado, o conteúdo vira um formulário e Enter envia. */
  onSubmit?: () => void;
  children: ReactNode;
  actions: ReactNode;
}

/**
 * Diálogo modal com o elemento <dialog> nativo: foco preso, Esc fecha e o foco
 * volta ao elemento que abriu, iguais no Chrome e no Firefox.
 */
export function Dialog({ title, onClose, onSubmit, children, actions }: DialogProps) {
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

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit?.();
  }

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
        // Clique no backdrop (fora da caixa) fecha.
        if (event.target === ref.current) onClose();
      }}
      className="panel dialog m-auto w-[min(26rem,calc(100vw-2rem))] p-0"
    >
      <form onSubmit={submit} className="flex flex-col gap-5 p-6">
        <h2 id={titleId} className="text-lg font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        <div className="flex flex-col gap-4">{children}</div>
        <div className="flex justify-end gap-2">{actions}</div>
      </form>
      <Notices />
    </dialog>
  );
}

interface FieldProps {
  label: string;
  error?: string | null;
  children: (props: {
    id: string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
  }) => ReactNode;
}

/** Rótulo + controle + mensagem de erro ligada por aria-describedby. */
export function Field({ label, error, children }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && (
        <p id={errorId} className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger';

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-panel-text text-panel hover:opacity-90',
  secondary: 'hover:bg-panel-hover',
  // Texto na cor do painel: contraste bom tanto no vermelho escuro (claro) quanto no claro (escuro).
  danger: 'bg-danger text-panel hover:opacity-90',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-[background-color,opacity] ${buttonStyles[variant]} ${className}`}
    />
  );
}

export const inputClass =
  'w-full rounded-lg border border-panel-border bg-transparent px-3 py-2 text-[0.9375rem] outline-none focus-visible:border-panel-text focus-visible:shadow-none aria-invalid:border-danger';
