/**
 * Motores de pesquisa disponíveis. Para adicionar um motor, basta incluir uma
 * entrada aqui: o id passa a fazer parte de `SearchEngineId` automaticamente.
 */
export const SEARCH_ENGINES = [
  // Principais: aparecem primeiro e separados dos demais nas listas.
  {
    id: 'google',
    site: 'https://www.google.com',
    name: 'Google',
    primary: true,
    icon: { glyph: 'G', color: '#4285f4' },
    urlTemplate: 'https://www.google.com/search?q={query}',
  },
  {
    id: 'duckduckgo',
    site: 'https://duckduckgo.com',
    name: 'DuckDuckGo',
    primary: true,
    icon: { glyph: 'D', color: '#de5833' },
    urlTemplate: 'https://duckduckgo.com/?q={query}',
  },
  {
    id: 'github',
    site: 'https://github.com',
    name: 'GitHub',
    primary: true,
    icon: { glyph: 'G', color: '#24292f' },
    urlTemplate: 'https://github.com/search?q={query}',
  },
  // Demais motores.
  {
    id: 'bing',
    site: 'https://www.bing.com',
    name: 'Bing',
    icon: { glyph: 'b', color: '#00809d' },
    urlTemplate: 'https://www.bing.com/search?q={query}',
  },
  {
    id: 'brave',
    site: 'https://search.brave.com',
    name: 'Brave Search',
    icon: { glyph: 'B', color: '#e2441d' },
    urlTemplate: 'https://search.brave.com/search?q={query}',
  },
  {
    id: 'ecosia',
    site: 'https://www.ecosia.org',
    name: 'Ecosia',
    icon: { glyph: 'E', color: '#2f8a4c' },
    urlTemplate: 'https://www.ecosia.org/search?q={query}',
  },
  {
    id: 'startpage',
    site: 'https://www.startpage.com',
    name: 'Startpage',
    icon: { glyph: 'S', color: '#5465e8' },
    urlTemplate: 'https://www.startpage.com/sp/search?query={query}',
  },
] as const satisfies readonly EngineConfig[];

interface EngineConfig {
  id: string;
  name: string;
  /** Motor principal: listado no topo, antes de um separador. */
  primary?: boolean;
  /** Endereço do site: de onde vem o ícone (mesmo serviço de favicons dos favoritos). */
  site: string;
  /** Monograma desenhado localmente: aparece enquanto o ícone carrega ou se ele faltar. */
  icon: { glyph: string; color: string };
  /** URL com o marcador `{query}`. */
  urlTemplate: string;
}

export type SearchEngineId = (typeof SEARCH_ENGINES)[number]['id'];
export type SearchEngine = (typeof SEARCH_ENGINES)[number];

export const DEFAULT_ENGINE_ID: SearchEngineId = 'duckduckgo';

export function isEngineId(value: unknown): value is SearchEngineId {
  return SEARCH_ENGINES.some((engine) => engine.id === value);
}

export function getEngine(id: SearchEngineId): SearchEngine {
  return SEARCH_ENGINES.find((engine) => engine.id === id) ?? SEARCH_ENGINES[0];
}

/** Verdadeiro para o primeiro motor não principal: é antes dele que vai o separador. */
export function startsSecondaryGroup(index: number): boolean {
  const engine: EngineConfig | undefined = SEARCH_ENGINES[index];
  const previous: EngineConfig | undefined = SEARCH_ENGINES[index - 1];
  return Boolean(engine && !engine.primary && previous?.primary);
}

export function buildSearchUrl(engine: SearchEngine, query: string): string {
  return engine.urlTemplate.replace('{query}', encodeURIComponent(query.trim()));
}
