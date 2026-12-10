// Garante que package.json, manifests gerados e (opcionalmente) a tag tenham a mesma versão.
// Uso: node scripts/verify-version.mjs [vX.Y.Z]
import { readFileSync, existsSync } from 'node:fs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const expected = readJson('package.json').version;
const tag = process.argv[2];
const errors = [];

if (!/^\d+\.\d+\.\d+$/.test(expected)) {
  errors.push(`package.json: versão "${expected}" não é numérica (X.Y.Z); o Chrome a rejeitaria.`);
}
if (tag && tag !== `v${expected}`) {
  errors.push(`tag "${tag}" difere de package.json (v${expected}).`);
}

for (const target of ['chrome-mv3', 'firefox-mv3']) {
  const path = `.output/${target}/manifest.json`;
  if (!existsSync(path)) {
    errors.push(`${path} não encontrado; rode o build antes.`);
    continue;
  }
  const { version } = readJson(path);
  if (version !== expected) errors.push(`${path}: versão ${version}, esperado ${expected}.`);
}

if (errors.length) {
  console.error(errors.map((e) => `✖ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✔ Versão ${expected} consistente${tag ? ` com a tag ${tag}` : ''}.`);
