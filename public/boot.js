// @ts-check
// Roda antes de qualquer CSS/JS do app. Lê o espelho síncrono gravado por
// src/storage/bootCache.ts e aplica tema e cor de fundo, evitando flash.
(function () {
  try {
    var raw = localStorage.getItem('newtab:boot');
    if (!raw) return;
    /** @type {{ theme?: 'light' | 'dark', background?: string }} */
    var boot = JSON.parse(raw);
    var root = document.documentElement;
    if (boot.theme) root.dataset.theme = boot.theme;
    if (boot.background) root.style.setProperty('--boot-background', boot.background);
  } catch {
    // Cache corrompido: segue com o fundo padrão do CSS.
  }
})();
