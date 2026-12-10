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
    // Ler as respostas do serviço de favicons (ele não envia CORS): detectar o 404 "sem ícone"
    // e guardar uma cópia local, para as próximas abas abrirem sem requisição.
    host_permissions: ['https://icons.duckduckgo.com/*'],
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'newtab@vinicgobbi.dev.br',
          strict_min_version: '128.0',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
