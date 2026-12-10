// @ts-check
// Roda antes de qualquer CSS/JS do app. Lê o espelho síncrono gravado por
// src/storage/bootCache.ts e aplica tema, fundo e escurecimento, evitando flash.
(function () {
  try {
    var raw = localStorage.getItem('newtab:boot');
    if (!raw) return;
    /** @type {{ theme?: 'light' | 'dark', background?: string, dim?: number }} */
    var boot = JSON.parse(raw);
    var root = document.documentElement;
    if (boot.theme) root.dataset.theme = boot.theme;
    if (boot.background) root.style.setProperty('--boot-background', boot.background);
    if (typeof boot.dim === 'number') root.style.setProperty('--boot-dim', String(boot.dim));
  } catch {
    // Cache corrompido: segue com o fundo padrão do CSS.
  }
})();
