import { browser } from 'wxt/browser';

/*
 * Permissões de host dos serviços de favicons. No Firefox (MV3), uma permissão de host
 * nova trazida por uma atualização não é concedida sozinha: sem ela, a requisição falha
 * por CORS. Por isso a extensão confere antes de usar cada serviço e oferece um botão
 * para pedir o acesso.
 */
export const GOOGLE_ORIGIN = 'https://t0.gstatic.com/*';
export const DUCKDUCKGO_ORIGIN = 'https://icons.duckduckgo.com/*';

export interface FaviconAccess {
  google: boolean;
  duckDuckGo: boolean;
}

let current: Promise<FaviconAccess> | null = null;
const listeners = new Set<(access: FaviconAccess) => void>();

const contains = (origin: string): Promise<boolean> =>
  browser.permissions.contains({ origins: [origin] }).catch(() => false);

export function getFaviconAccess(): Promise<FaviconAccess> {
  current ??= Promise.all([contains(GOOGLE_ORIGIN), contains(DUCKDUCKGO_ORIGIN)]).then(
    ([google, duckDuckGo]) => ({ google, duckDuckGo }),
  );
  return current;
}

/** Precisa ser chamado direto num clique (o navegador exige gesto do usuário). */
export function requestFaviconAccess(): Promise<boolean> {
  return browser.permissions.request({ origins: [GOOGLE_ORIGIN, DUCKDUCKGO_ORIGIN] });
}

export function onFaviconAccessChange(listener: (access: FaviconAccess) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Concedida ou revogada (pelo botão ou em about:addons / chrome://extensions): recalcula.
const refresh = () => {
  current = null;
  void getFaviconAccess().then((access) => listeners.forEach((listener) => listener(access)));
};
browser.permissions.onAdded.addListener(refresh);
browser.permissions.onRemoved.addListener(refresh);
