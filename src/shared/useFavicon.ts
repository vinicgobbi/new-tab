import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getCachedFavicon, isFresh, setCachedFavicon } from '@/storage/faviconCache';
import { getFaviconAccess, onFaviconAccessChange } from './faviconAccess';

/*
 * Serviços de favicons (únicas requisições externas além da pesquisa):
 * 1. Google: olha a página, então acerta subdomínios e apps no mesmo domínio
 *    (Gmail, Drive, Documentos × Planilhas). Recebe só origem + primeiro trecho do caminho.
 * 2. DuckDuckGo: reserva quando o Google não tem ícone, não tem permissão ou falha;
 *    olha só o domínio.
 */
const googleFaviconUrl = (page: string) =>
  `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&size=64&url=${encodeURIComponent(page)}`;
const duckDuckGoFaviconUrl = (hostname: string) =>
  `https://icons.duckduckgo.com/ip3/${hostname}.ico`;
const MAX_SIZE = 64;

/**
 * Chave do cache e página consultada: origem + primeiro trecho do caminho
 * (`https://docs.google.com/spreadsheets`). Nunca o endereço completo, que pode ter
 * IDs de documentos ou outros dados pessoais.
 */
export function faviconKey(url: string): string | null {
  try {
    const { origin, pathname, protocol } = new URL(url);
    if (protocol !== 'http:' && protocol !== 'https:') return null;
    const segment = pathname.split('/')[1];
    return segment ? `${origin}/${segment}` : origin;
  } catch {
    return null;
  }
}

/**
 * - `undefined`: ainda não se sabe (primeira busca em andamento);
 * - `null`: o serviço não tem ícone para o site (ou a busca falhou);
 * - string: data URL do ícone.
 */
type FaviconState = string | null | undefined;

const memory = new Map<string, FaviconState>();
const inflight = new Set<string>();
/** Chaves pedidas nesta aba: reavaliadas quando as permissões mudam. */
const requested = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function snapshot(key: string): FaviconState {
  if (memory.has(key)) return memory.get(key);
  return getCachedFavicon(key)?.data;
}

/** Busca (ou revalida) o ícone, deduplicando requisições da mesma chave. */
function ensure(key: string): void {
  requested.add(key);
  if (inflight.has(key)) return;
  inflight.add(key);
  void refresh(key).finally(() => {
    inflight.delete(key);
    notify();
  });
}

async function refresh(key: string): Promise<void> {
  const access = await getFaviconAccess();
  const cached = getCachedFavicon(key);
  // Ícone que veio só do DuckDuckGo por falta do Google: refaz quando o Google voltar.
  const missedGoogle = cached?.viaGoogle === false && access.google;
  if (cached && isFresh(cached) && !missedGoogle) return;
  try {
    const result = await fetchFavicon(key, access);
    setCachedFavicon(key, result.data, result.viaGoogle);
    memory.set(key, result.data);
  } catch {
    // Erro de rede (ex.: offline): não grava nada, para tentar de novo na próxima aba.
    if (!cached) memory.set(key, null);
  }
}

/**
 * Google primeiro (se houver permissão e ele responder); se ele não tiver ícone ou
 * falhar, o DuckDuckGo. Erro só quando nenhum serviço pôde ser consultado.
 */
async function fetchFavicon(
  key: string,
  access: { google: boolean; duckDuckGo: boolean },
): Promise<{ data: string | null; viaGoogle: boolean }> {
  let viaGoogle = false;
  if (access.google) {
    try {
      const data = await fetchIcon(googleFaviconUrl(`${key}/`));
      if (data) return { data, viaGoogle: true };
      viaGoogle = true; // o Google respondeu: não tem ícone para o site
    } catch {
      // Google fora do ar ou bloqueado: segue para o DuckDuckGo.
    }
  }
  if (access.duckDuckGo) {
    return { data: await fetchIcon(duckDuckGoFaviconUrl(new URL(key).hostname)), viaGoogle };
  }
  if (viaGoogle) return { data: null, viaGoogle };
  throw new Error('Nenhum serviço de favicons disponível');
}

// Permissão concedida (ou revogada): reavalia os ícones já pedidos nesta aba.
onFaviconAccessChange(() => {
  for (const key of requested) {
    if (memory.get(key) === null) memory.delete(key);
    ensure(key);
  }
});

/**
 * As permissões de host dos dois serviços permitem ler a resposta (eles não enviam CORS):
 * assim distinguimos o 404 "sem ícone" (que vem com uma imagem genérica) do ícone real
 * e guardamos uma cópia reduzida.
 */
async function fetchIcon(serviceUrl: string): Promise<string | null> {
  const response = await fetch(serviceUrl, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Favicon: HTTP ${response.status}`);
  return toSmallDataUrl(await response.blob());
}

async function toSmallDataUrl(blob: Blob): Promise<string> {
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, MAX_SIZE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D indisponível');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL('image/png');
  } catch {
    // Formato que o navegador não decodifica em bitmap: guarda o original.
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }
}

export function useFavicon(url: string): FaviconState {
  const key = faviconKey(url);

  const subscribe = useCallback((listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  const state = useSyncExternalStore(subscribe, () => (key ? snapshot(key) : null));

  useEffect(() => {
    if (key) ensure(key);
  }, [key]);

  return state;
}
