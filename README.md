# Nova aba

Uma página de nova aba minimalista para Chrome e Firefox, com wallpaper, barra de pesquisa,
favoritos organizados por categoria e boas-vindas com o clima da sua cidade.

Tudo fica no seu navegador: não há servidor, conta, analytics ou rastreamento.

![Nova aba com saudação, clima, barra de pesquisa e favoritos da categoria Trabalho](docs/screenshots/newtab.png)

<table>
  <tr>
    <td><img src="docs/screenshots/search-engines.png" alt="Seletor de motores de pesquisa aberto"></td>
    <td><img src="docs/screenshots/settings.png" alt="Painel de configurações com aparência, clima e fundo"></td>
  </tr>
</table>

## Recursos

- **Pesquisa:** Google, DuckDuckGo, GitHub, Bing, Brave Search, Ecosia e Startpage, com troca
  rápida de motor e motor padrão configurável. Pressione <kbd>/</kbd> em qualquer lugar da página
  para começar a digitar.
- **Favoritos por categoria:** crie categorias em abas, arraste para reordenar (também pelo
  teclado) ou deixe tudo em ordem alfabética. O ícone de cada favorito pode ser automático, uma
  imagem sua ou a inicial do site.
- **Wallpaper:** gradientes e cores prontos ou personalizados, uma imagem enviada do computador
  ou um endereço de imagem, com controles de escurecer e desfocar.
- **Boas-vindas e clima:** saudação conforme a hora do dia, com seu nome, e o tempo agora na
  cidade escolhida.
- **Tema** claro, escuro ou do sistema para painéis e menus.
- **Tela do seu jeito:** mostre ou esconda a pesquisa, os favoritos, as abas de categorias, as
  boas-vindas e o clima.
- **Sincronização:** favoritos e configurações acompanham sua conta do navegador
  (`storage.sync`).
- **Backup:** exporte e importe favoritos e configurações num arquivo JSON.

A interface está em português do Brasil.

## Instalação

A extensão ainda não está na Chrome Web Store nem no addons.mozilla.org. Os pacotes de cada
versão ficam na página de [Releases](https://github.com/vinicgobbi/new-tab/releases).

### Firefox

1. Baixe o `new-tab-X.Y.Z-firefox-signed.xpi` da release mais recente.
2. Abra `about:addons`, clique na engrenagem e escolha _Instalar complemento de um arquivo_.
3. Na primeira nova aba, escolha **Manter alterações**.

Requer Firefox 140 ou mais recente. A versão instalada pelo `.xpi` não se atualiza sozinha: para
atualizar, instale o `.xpi` da versão nova. Seus dados continuam lá.

No Firefox, a extensão também assume a **página inicial**, que lá é separada da nova aba. Assim,
ela aparece no botão Home, ao abrir o navegador e em _Iniciar nova sessão_ na tela de restauração
de sessão.

### Chrome e navegadores baseados em Chromium

1. Baixe o `new-tab-X.Y.Z-chrome.zip` da release mais recente e extraia numa pasta que você vai
   manter.
2. Abra `chrome://extensions` e ative o _Modo do desenvolvedor_.
3. Clique em _Carregar sem compactação_ e selecione a pasta extraída.

## Privacidade

A extensão não tem servidor próprio e não coleta dados. Favoritos e configurações ficam no
armazenamento do navegador. A imagem de wallpaper enviada fica só no navegador onde você a
escolheu, e não é sincronizada.

As únicas requisições externas são:

- **Ícones dos sites**, pedidos aos serviços de favicons do Google e do DuckDuckGo só na primeira
  vez de cada site, e depois a cada 30 dias. O serviço recebe a origem e o primeiro trecho do
  caminho (por exemplo, `https://docs.google.com/spreadsheets`), nunca o endereço completo.
  Favoritos com ícone escolhido à mão não fazem requisição.
- **A pesquisa**, enviada ao motor que você escolher.
- **O clima**, se você definir uma cidade. A busca envia à [Open-Meteo](https://open-meteo.com)
  o nome digitado. Depois, o clima é pedido com as coordenadas da cidade escolhida, no máximo a
  cada 30 minutos.
- **O wallpaper por URL**, se você usar essa opção.

### Permissões

| Permissão                        | Para quê                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `storage`                        | Guardar favoritos e configurações (sincronizados) e o estado da interface (local).      |
| `https://t0.gstatic.com/*`       | Serviço de favicons do Google, o principal. Acerta subdomínios e apps no mesmo domínio. |
| `https://icons.duckduckgo.com/*` | Serviço de favicons do DuckDuckGo, usado quando o Google não tem o ícone.               |

Os serviços de favicons não enviam cabeçalhos CORS. Sem as permissões de host, a extensão não
conseguiria saber se um site tem ícone nem guardar uma cópia local para as próximas abas.

No Firefox, uma permissão nova que chega numa atualização não é concedida sozinha. Se faltar
alguma, o painel de configurações mostra o aviso **Ícones sem permissão**, com o botão **Permitir
acesso**. A permissão também pode ser concedida em `about:addons`, na aba _Permissões_ da
extensão.

## Build a partir do código-fonte

Requisitos: Linux ou macOS, Node 24 e pnpm 12.26.0. A versão do pnpm está fixada em
`packageManager` no `package.json`; com Corepack, `corepack enable` instala a versão certa.

```sh
pnpm install --frozen-lockfile
pnpm zip:firefox   # ou pnpm zip, para o Chrome
```

O pacote fica em `.output/firefox-mv3/` e, zipado, em `.output/new-tab-X.Y.Z-firefox.zip`. Ele é
idêntico ao publicado na release. O código vem de `src/` e `public/`, e o bundle é gerado por
[WXT](https://wxt.dev) e Vite, sem ofuscação.

## Contribuindo

Issues e pull requests são bem-vindos. O [CONTRIBUTING.md](CONTRIBUTING.md) explica como rodar o
projeto, o padrão de commits e como funcionam as releases.

## Licença

[MIT](LICENSE)
