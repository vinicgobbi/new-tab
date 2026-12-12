import type { MessageKey } from '@/shared/i18n';
import type { WeatherCity } from '@/types/models';

/*
 * Clima pela Open-Meteo (open-meteo.com): API aberta, sem chave nem cadastro, que
 * responde com CORS liberado, então não exige permissão de host. Só as coordenadas
 * da cidade escolhida (e, na busca, o nome digitado) saem do navegador.
 */
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_KEY = 'newtab:weather';
/** Clima mais novo que isso não é buscado de novo. */
export const WEATHER_REFRESH_MS = 30 * 60 * 1000;
/** Sem rede, o último clima ainda é mostrado até ficar velho assim. */
const STALE_LIMIT_MS = 6 * 60 * 60 * 1000;

export interface CurrentWeather {
  latitude: number;
  longitude: number;
  temperature: number;
  code: number;
  isDay: boolean;
  fetchedAt: number;
}

// --- Busca de cidade ---------------------------------------------------------

interface GeocodingResult {
  name?: unknown;
  admin1?: unknown;
  country?: unknown;
  latitude?: unknown;
  longitude?: unknown;
}

export async function searchCities(query: string): Promise<WeatherCity[]> {
  const params = new URLSearchParams({ name: query.trim(), count: '6', language: 'pt' });
  const response = await fetch(`${GEOCODING_URL}?${params}`, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(`Geocoding: HTTP ${response.status}`);
  const data = (await response.json()) as { results?: GeocodingResult[] };
  return (data.results ?? []).flatMap((result) => {
    const { name, latitude, longitude } = result;
    if (typeof name !== 'string' || typeof latitude !== 'number' || typeof longitude !== 'number') {
      return [];
    }
    const region = [result.admin1, result.country]
      .filter((part): part is string => typeof part === 'string' && part !== '' && part !== name)
      .join(', ');
    return [{ name, region, latitude, longitude }];
  });
}

// --- Clima atual -------------------------------------------------------------

/** Buscas em andamento por coordenada: vários renders pedindo o mesmo lugar geram uma requisição. */
const inflight = new Map<string, Promise<CurrentWeather>>();

export function fetchWeather(city: WeatherCity): Promise<CurrentWeather> {
  const key = `${city.latitude},${city.longitude}`;
  const pending = inflight.get(key);
  if (pending) return pending;
  const request = requestWeather(city).finally(() => inflight.delete(key));
  inflight.set(key, request);
  return request;
}

async function requestWeather(city: WeatherCity): Promise<CurrentWeather> {
  const params = new URLSearchParams({
    latitude: city.latitude.toFixed(4),
    longitude: city.longitude.toFixed(4),
    current: 'temperature_2m,weather_code,is_day',
    timezone: 'auto',
  });
  const response = await fetch(`${FORECAST_URL}?${params}`, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok) throw new Error(`Forecast: HTTP ${response.status}`);
  const data = (await response.json()) as {
    current?: { temperature_2m?: unknown; weather_code?: unknown; is_day?: unknown };
  };
  const { temperature_2m: temperature, weather_code: code, is_day: isDay } = data.current ?? {};
  if (typeof temperature !== 'number' || typeof code !== 'number') {
    throw new Error('Forecast: resposta inesperada');
  }
  const weather: CurrentWeather = {
    latitude: city.latitude,
    longitude: city.longitude,
    temperature,
    code,
    isDay: isDay !== 0,
    fetchedAt: Date.now(),
  };
  writeCache(weather);
  return weather;
}

/** Último clima salvo para esta cidade, se ainda servir para mostrar. */
export function cachedWeather(city: WeatherCity): CurrentWeather | null {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as CurrentWeather | null;
    if (!raw || typeof raw.temperature !== 'number' || typeof raw.fetchedAt !== 'number') {
      return null;
    }
    const sameCity = raw.latitude === city.latitude && raw.longitude === city.longitude;
    return sameCity && Date.now() - raw.fetchedAt < STALE_LIMIT_MS ? raw : null;
  } catch {
    return null;
  }
}

export const isFresh = (weather: CurrentWeather): boolean =>
  Date.now() - weather.fetchedAt < WEATHER_REFRESH_MS;

function writeCache(weather: CurrentWeather): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(weather));
  } catch {
    // Sem espaço: o clima só não aparece na hora na próxima aba.
  }
}

// --- Códigos WMO -------------------------------------------------------------

export type WeatherKind =
  'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

/** Traduz o código WMO da Open-Meteo em ícone + descrição. */
export function describeWeather(code: number): { kind: WeatherKind; label: MessageKey } {
  if (code === 0) return { kind: 'clear', label: 'weatherClear' };
  if (code === 1) return { kind: 'partly', label: 'weatherMainlyClear' };
  if (code === 2) return { kind: 'partly', label: 'weatherPartly' };
  if (code === 3) return { kind: 'cloudy', label: 'weatherCloudy' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'weatherFog' };
  if (code >= 51 && code <= 57) return { kind: 'drizzle', label: 'weatherDrizzle' };
  if ((code >= 61 && code <= 67) || code === 80) return { kind: 'rain', label: 'weatherRain' };
  if (code === 81 || code === 82) return { kind: 'rain', label: 'weatherShowers' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { kind: 'snow', label: 'weatherSnow' };
  }
  if (code >= 95) return { kind: 'storm', label: 'weatherStorm' };
  return { kind: 'cloudy', label: 'weatherCloudy' };
}
