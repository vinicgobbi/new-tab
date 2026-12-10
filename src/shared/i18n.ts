import { browser } from 'wxt/browser';
import type messages from '../../public/_locales/pt_BR/messages.json';

export type MessageKey = keyof typeof messages;

/** Texto traduzido de `_locales/<idioma>/messages.json`. */
export function t(key: MessageKey, substitutions?: string | string[]): string {
  return browser.i18n.getMessage(key, substitutions);
}

/** Data e hora no idioma da interface da extensão (o mesmo dos textos). */
export function formatDateTime(date: Date): string {
  return date.toLocaleString(browser.i18n.getUILanguage(), {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
