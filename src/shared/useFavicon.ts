import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getCachedFavicon, isFresh, setCachedFavicon } from '@/storage/faviconCache';

/** Serviço de favicons do DuckDuckGo (favoritos e motores): única requisição externa além da pesquisa. */
const faviconServiceUrl = (hostname: string) => `https://icons.duckduckgo.com/ip3/${hostname}.ico`;
const MAX_SIZE = 64;

/**
 * - `undefined`: ainda não se sabe (primeira busca em andamento);
 * - `null`: o serviço não tem ícone para o site (ou a busca falhou);
 * - string: data URL do ícone.
 */
type FaviconState = string | null | undefined;

const memory = new Map<string, FaviconState>();
const inflight = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function snapshot(hostname: string): FaviconState {
  if (memory.has(hostname)) return memory.get(hostname);
  return getCachedFavicon(hostname)?.data;
}

/** Busca (ou revalida) o ícone, deduplicando requisições do mesmo host. */
function ensure(hostname: string): void {
  const cached = getCachedFavicon(hostname);
  if ((cached && isFresh(cached)) || inflight.has(hostname)) return;
  inflight.add(hostname);
  fetchFavicon(hostname)
    .then((data) => {
      setCachedFavicon(hostname, data);
      memory.set(hostname, data);
    })
    .catch(() => {
      // Erro de rede (ex.: offline): não grava nada, para tentar de novo na próxima aba.
      if (!cached) memory.set(hostname, null);
    })
    .finally(() => {
      inflight.delete(hostname);
      notify();
    });
}

/**
 * A permissão de host para icons.duckduckgo.com permite ler a resposta (sem CORS):
 * assim distinguimos o 404 "sem ícone" do ícone real e guardamos uma cópia reduzida.
 */
async function fetchFavicon(hostname: string): Promise<string | null> {
  const response = await fetch(faviconServiceUrl(hostname), {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Favicon ${hostname}: HTTP ${response.status}`);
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
  let hostname = '';
  try {
    hostname = new URL(url).hostname;
  } catch {
    // URL inválida: sem ícone.
  }

  const subscribe = useCallback((listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);
  const state = useSyncExternalStore(subscribe, () => (hostname ? snapshot(hostname) : null));

  useEffect(() => {
    if (hostname) ensure(hostname);
  }, [hostname]);

  return state;
}
