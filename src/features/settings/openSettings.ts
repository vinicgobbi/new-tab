/** Pede para abrir o painel de configurações e focar um campo (pelo id), de qualquer lugar. */
export const OPEN_SETTINGS_EVENT = 'newtab:open-settings';

export function openSettings(focusId?: string): void {
  window.dispatchEvent(new CustomEvent(OPEN_SETTINGS_EVENT, { detail: focusId }));
}
