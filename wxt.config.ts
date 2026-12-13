import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

// O manifest é gerado a partir daqui; a versão vem do package.json,
// que é a fonte única controlada pelo Commitizen.
export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  // Força MV3 também no Firefox (o padrão do WXT para Firefox é MV2).
  manifestVersion: 3,
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: ({ browser }) => ({
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'pt_BR',
    // `storage`: libera storage.sync (configurações e favoritos) e storage.local (estado de UI).
    // A substituição da nova aba (chrome_url_overrides) e o IndexedDB não exigem permissão.
    permissions: ['storage'],
    // Ler as respostas dos serviços de favicons (eles não enviam CORS): detectar o 404 "sem
    // ícone" e guardar uma cópia local, para as próximas abas abrirem sem requisição.
    // Google (t0.gstatic.com) acerta subdomínios; DuckDuckGo fica de reserva.
    host_permissions: ['https://t0.gstatic.com/*', 'https://icons.duckduckgo.com/*'],
    ...(browser === 'firefox' && {
      // No Firefox a página inicial (botão Home, início do navegador e "Iniciar nova sessão"
      // da tela de restauração de sessão) é separada da nova aba; sem isto, ela volta a ser
      // a about:home. No Chrome a chave só vale em Windows/Mac e gera aviso extra, então fica
      // restrita ao Firefox.
      chrome_settings_overrides: { homepage: 'newtab.html' },
      browser_specific_settings: {
        gecko: {
          id: 'newtab@vinicgobbi.dev.br',
          // 140 é a primeira versão que entende data_collection_permissions (exigido pelo AMO).
          strict_min_version: '140.0',
          data_collection_permissions: { required: ['none'] },
        },
        // O AMO valida também o Android, onde a chave só existe a partir da 142. A nova aba
        // não funciona no Android (sem chrome_url_overrides); isto só alinha a versão mínima.
        gecko_android: { strict_min_version: '142.0' },
      },
    }),
  }),
});
