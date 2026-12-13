# Nova aba

Extensão para Chrome e Firefox que substitui a página de nova aba por uma tela minimalista com
wallpaper, barra de pesquisa e favoritos organizados por categoria. Todos os dados ficam no
navegador: sem servidor, analytics ou rastreamento.

## Permissões

| Permissão                        | Motivo                                                                                                                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage`                        | Guardar configurações e favoritos (`storage.sync`) e o estado da interface (`storage.local`).                                                       |
| `https://t0.gstatic.com/*`       | Serviço de favicons do Google, o principal: olha a página, então acerta subdomínios e apps no mesmo domínio (Gmail, Drive, Documentos × Planilhas). |
| `https://icons.duckduckgo.com/*` | Serviço de favicons do DuckDuckGo, a reserva quando o Google não tem ícone.                                                                         |

As duas permissões de favicons servem para ler a resposta dos serviços, que não enviam cabeçalhos
CORS. Assim a extensão identifica quando um site não tem ícone e guarda uma cópia local reduzida,
evitando requisições a cada nova aba.

No Firefox, uma permissão de host nova que chega numa atualização não é concedida sozinha. Sem a
do Google, a extensão usa só o DuckDuckGo e mostra no painel de configurações o aviso **Ícones sem
permissão**, com o botão **Permitir acesso**. Também dá para conceder em `about:addons` → extensão
→ _Permissões_.

A substituição da nova aba (`chrome_url_overrides`) e o IndexedDB, usado para as imagens de
wallpaper enviadas, não exigem permissão.

No Firefox, a extensão também substitui a página inicial (`chrome_settings_overrides.homepage`),
que lá é separada da nova aba: ela aparece no botão Home, ao abrir o navegador e em _Iniciar nova
sessão_ na tela de restauração de sessão. Na primeira vez, o Firefox pergunta se a mudança deve
ser mantida. As únicas requisições externas são:

- os favicons dos favoritos e dos motores de pesquisa, só na primeira vez de cada site e depois a
  cada 30 dias. O serviço recebe a origem e o primeiro trecho do caminho
  (`https://docs.google.com/spreadsheets`), nunca o endereço completo. Favoritos com ícone
  escolhido à mão (imagem ou inicial) não fazem requisição;
- a pesquisa;
- o clima, se você definir uma cidade: a busca de cidade envia o nome digitado à Open-Meteo, e
  o clima envia só as coordenadas da cidade escolhida, a cada 30 minutos no máximo. A Open-Meteo
  libera CORS, então não precisa de permissão;
- o wallpaper por URL, se você escolher.

## Desenvolvimento

Requisitos: Node 24+ e pnpm (versão fixada em `packageManager` no `package.json`).

```sh
pnpm install
pnpm dev            # Chrome com recarga automática
pnpm dev:firefox    # Firefox com recarga automática
```

| Script                                                 | O que faz                                                             |
| ------------------------------------------------------ | --------------------------------------------------------------------- |
| `pnpm build` / `pnpm build:firefox` / `pnpm build:all` | Build de produção em `.output/<navegador>-mv3`                        |
| `pnpm zip:all`                                         | Gera em `.output/` os `.zip` de Chrome e Firefox e o de código-fonte  |
| `pnpm lint` · `pnpm compile` · `pnpm format:check`     | ESLint, type-check e Prettier                                         |
| `pnpm verify-version [vX.Y.Z]`                         | Confere se `package.json`, manifests gerados e tag têm a mesma versão |

### Carregar a extensão descompactada

- **Chrome:** `chrome://extensions` → ative o _Modo do desenvolvedor_ → _Carregar sem compactação_
  → selecione `.output/chrome-mv3`.
- **Firefox:** `about:debugging#/runtime/this-firefox` → _Carregar extensão temporária_ → selecione
  `.output/firefox-mv3/manifest.json`. A extensão temporária some quando o Firefox fecha.

## Branches e commits

- `development`: branch de trabalho; push e PR rodam o CI (lint, type-check e build dos dois
  navegadores).
- `main`: só código estável. **Todo push na `main` pode gerar uma release.**
- Os commits seguem [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/).
  O Commitizen calcula a versão a partir deles.

## Versionamento e release

A versão vive só no `package.json` (`version_provider = "npm"` no `.cz.toml`). O manifest é
gerado a partir dele pelo WXT, e o workflow confere que `package.json`, manifests e tag são iguais.
As versões são sempre numéricas (`X.Y.Z`), porque o Chrome rejeita sufixos.

A cada push na `main`, o workflow [`release.yml`](.github/workflows/release.yml):

1. ignora commits que começam com `bump:`, para não entrar em loop;
2. roda `cz bump --yes`. Se nenhum commit justificar uma versão nova (só `docs:`, `chore:` etc.),
   encerra sem erro e sem release;
3. faz o build e gera os `.zip` de Chrome, Firefox e código-fonte, e confere que o código-fonte
   reconstrói exatamente o pacote do Firefox (o AMO exige isso);
4. dá push do commit de bump e da tag `vX.Y.Z`;
5. cria a GitHub Release com o trecho do CHANGELOG e os três `.zip`, prontos para assinar
   (veja [Assinar e instalar](#assinar-e-instalar));
6. se os secrets do AMO existirem, assina o pacote do Firefox e anexa o `.xpi` à release.

Enquanto a versão estiver em `0.x`, `feat:` sobe o minor e `fix:` sobe o patch.

### Branch protection na `main`

O `GITHUB_TOKEN` padrão não consegue dar push numa branch protegida. Nesse caso:

1. Crie um _fine-grained personal access token_ com acesso só a este repositório e a permissão
   **Contents: Read and write**. Se a proteção exigir, libere esse usuário para fazer bypass.
2. Salve o token como secret `RELEASE_TOKEN` em _Settings → Secrets and variables → Actions_.

O workflow usa `RELEASE_TOKEN` quando ele existe e cai para o `GITHUB_TOKEN` quando não existe.
Um push feito com PAT dispara workflows, mas o commit `bump:` é ignorado pelo filtro do passo 1.

## Assinar e instalar

Cada release traz tudo o que as lojas pedem:

| Arquivo                            | Uso                                                            |
| ---------------------------------- | -------------------------------------------------------------- |
| `new-tab-X.Y.Z-chrome.zip`         | Pacote para a Chrome Web Store                                 |
| `new-tab-X.Y.Z-firefox.zip`        | Pacote para o AMO (addons.mozilla.org)                         |
| `new-tab-X.Y.Z-sources.zip`        | Código-fonte que o AMO pede, porque o código é empacotado      |
| `new-tab-X.Y.Z-firefox-signed.xpi` | Firefox já assinado (se a assinatura automática estiver ativa) |

### Firefox

O Firefox estável só instala de forma permanente extensões assinadas pela Mozilla.

#### Assinatura automática

Depois de cada release, o workflow [`sign-firefox.yml`](.github/workflows/sign-firefox.yml) envia
o pacote e o código-fonte ao AMO como **não listada** (só para você, fora da loja), espera a
revisão automática e anexa o `new-tab-X.Y.Z-firefox-signed.xpi` à release. Para ativar:

1. Em addons.mozilla.org, abra o _Developer Hub_ → _Ferramentas_ → _Gerenciar chaves de API_ e
   gere as credenciais.
2. Em _Settings → Secrets and variables → Actions_, salve o _JWT issuer_ como secret
   `AMO_JWT_ISSUER` e o _JWT secret_ como `AMO_JWT_SECRET`.

Sem esses secrets, o passo só avisa e não falha. Para assinar uma versão que já tem release (ou
repetir uma assinatura que falhou), use _Actions → Assinar Firefox → Run workflow_ com a versão
(`X.Y.Z`). O AMO não aceita a mesma versão duas vezes: se ela já foi enviada à mão, baixe o `.xpi`
pelo Developer Hub.

Para instalar, abra o `.xpi` no Firefox (`about:addons` → engrenagem → _Instalar de um arquivo_)
e, na primeira nova aba, escolha **Manter alterações**. Uma extensão não listada não se atualiza
sozinha: a cada versão, instale o `.xpi` novo. O ID fixo (`newtab@vinicgobbi.dev.br`) mantém os
dados.

#### Assinatura manual

1. Em addons.mozilla.org, abra o _Developer Hub_ → _Enviar um novo complemento_.
2. Escolha **Por conta própria** para assinar só para você (não listada), ou **Neste site** para
   publicar na loja.
3. Envie o `new-tab-X.Y.Z-firefox.zip`. Quando perguntarem se é preciso enviar código-fonte,
   responda **sim** e envie o `new-tab-X.Y.Z-sources.zip`.
4. Na versão não listada, a revisão é automática. Baixe o `.xpi` assinado e abra no Firefox
   (`about:addons` → engrenagem → _Instalar de um arquivo_).
5. Na primeira nova aba, escolha **Manter alterações** para que a extensão assuma a página.

No Developer Edition, Nightly e ESR também é possível instalar sem assinatura, com
`xpinstall.signatures.required = false` em `about:config`.

### Chrome

O Chrome não instala extensões de fora da Chrome Web Store de forma permanente (exceto por
política corporativa); o Google assina o pacote no envio.

1. Crie uma conta no _Chrome Web Store Developer Dashboard_ (há uma taxa única de registro).
2. _Novo item_ → envie o `new-tab-X.Y.Z-chrome.zip`.
3. Para uso próprio, defina a visibilidade como **Não listado** (só quem tem o link instala) ou
   **Particular**. Preencha a justificativa de cada permissão; os textos da seção
   [Permissões](#permissões) servem.

Sem a loja, o caminho é _Carregar sem compactação_ com o zip extraído (veja
[Carregar a extensão descompactada](#carregar-a-extensão-descompactada)).

### Build a partir do código-fonte (revisores do AMO)

Requisitos: Linux ou macOS, Node 24 e pnpm 12.26.0 (fixado em `packageManager`; com Corepack,
`corepack enable` instala a versão certa).

```sh
unzip new-tab-X.Y.Z-sources.zip -d new-tab && cd new-tab
pnpm install --frozen-lockfile
pnpm zip:firefox
```

O resultado fica em `.output/firefox-mv3/` (e zipado em `.output/new-tab-X.Y.Z-firefox.zip`),
idêntico ao pacote enviado. O código vem de `src/` e `public/`; o bundle é gerado por WXT/Vite,
sem ofuscação.
