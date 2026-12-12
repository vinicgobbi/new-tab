import { useEffect, useState } from 'react';
import { Button } from '@/shared/components/Dialog';
import {
  getFaviconAccess,
  onFaviconAccessChange,
  requestFaviconAccess,
  type FaviconAccess,
} from '@/shared/faviconAccess';
import { t } from '@/shared/i18n';

/**
 * Aviso no topo do painel quando falta permissão para algum serviço de ícones
 * (comum no Firefox depois de uma atualização que trouxe uma permissão nova).
 */
export function FaviconAccessNotice() {
  const [access, setAccess] = useState<FaviconAccess | null>(null);

  useEffect(() => {
    let active = true;
    void getFaviconAccess().then((value) => active && setAccess(value));
    const stop = onFaviconAccessChange((value) => active && setAccess(value));
    return () => {
      active = false;
      stop();
    };
  }, []);

  if (!access || (access.google && access.duckDuckGo)) return null;

  return (
    // Invólucro: o painel aplica o espaçamento entre seções nos filhos diretos.
    <div>
      <div role="status" className="bg-panel-hover flex flex-col gap-3 rounded-xl p-4">
        <p className="text-[0.9375rem] font-semibold">{t('faviconAccessTitle')}</p>
        <p className="text-sm opacity-80">{t('faviconAccessBody')}</p>
        <div>
          <Button variant="primary" onClick={() => void requestFaviconAccess()}>
            {t('faviconAccessGrant')}
          </Button>
        </div>
      </div>
    </div>
  );
}
