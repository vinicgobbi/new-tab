// Baixa do AMO o .xpi assinado de uma versão que já foi enviada.
//
// Uso: node scripts/amo-signed-xpi.mjs <versão X.Y.Z> <arquivo de saída>
// Credenciais: WEB_EXT_API_KEY (JWT issuer) e WEB_EXT_API_SECRET (JWT secret), as mesmas do web-ext.
//
// Serve de reserva para o `web-ext sign`: quando a API do AMO falha enquanto ele espera a aprovação
// (ex.: 502 Bad Gateway), a versão já foi enviada e não pode ser reenviada, porque o AMO não aceita
// a mesma versão duas vezes. Este script espera a revisão terminar e baixa o arquivo assinado.
import { createHmac, randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const API = 'https://addons.mozilla.org/api/v5';
const POLL_MS = 15_000;
const TIMEOUT_MS = 30 * 60_000;

const [version, output] = process.argv.slice(2);
const issuer = process.env.WEB_EXT_API_KEY;
const secret = process.env.WEB_EXT_API_SECRET;

if (!/^\d+\.\d+\.\d+$/.test(version ?? '') || !output) {
  fail('Uso: node scripts/amo-signed-xpi.mjs <X.Y.Z> <arquivo de saída>');
}
if (!issuer || !secret) fail('Defina WEB_EXT_API_KEY e WEB_EXT_API_SECRET.');

// O id do complemento é fixo no wxt.config.ts (browser_specific_settings.gecko.id).
const GUID = 'newtab@vinicgobbi.dev.br';

const deadline = Date.now() + TIMEOUT_MS;
for (;;) {
  const detail = await getVersion();
  const status = detail.file?.status;
  if (status === 'public') {
    await download(detail.file.url);
    console.log(`Versão ${version} assinada salva em ${output}.`);
    break;
  }
  if (status === 'disabled') {
    fail(`A versão ${version} foi rejeitada ou desativada no AMO.`);
  }
  if (Date.now() > deadline) {
    fail(`A versão ${version} continua aguardando revisão (status: ${status}).`);
  }
  console.log(`Versão ${version} aguardando revisão (status: ${status}); nova consulta em 15 s.`);
  await sleep(POLL_MS);
}

async function getVersion() {
  const url = `${API}/addons/addon/${encodeURIComponent(GUID)}/versions/${version}/`;
  const response = await request(url);
  if (response.status === 404) {
    fail(`A versão ${version} não existe no AMO: o envio não chegou a acontecer.`);
  }
  if (!response.ok) fail(`Consulta da versão falhou: HTTP ${response.status}.`);
  return response.json();
}

async function download(url) {
  const response = await request(url);
  if (!response.ok) fail(`Download do .xpi falhou: HTTP ${response.status}.`);
  await writeFile(output, Buffer.from(await response.arrayBuffer()));
}

/** Requisição autenticada, com novas tentativas para erros passageiros do AMO (5xx e rede). */
async function request(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { Authorization: `JWT ${jwt()}` } });
      if (response.status < 500 || attempt === 5) return response;
      console.log(`AMO respondeu HTTP ${response.status}; tentativa ${attempt} de 5.`);
    } catch (error) {
      if (attempt === 5) throw error;
      console.log(`Erro de rede (${error.message}); tentativa ${attempt} de 5.`);
    }
    await sleep(attempt * 5_000);
  }
}

/** JWT HS256 exigido pela API do AMO: vale no máximo 5 minutos, então é gerado a cada pedido. */
function jwt() {
  const iat = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const body = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ iss: issuer, jti: randomUUID(), iat, exp: iat + 60 })}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}
