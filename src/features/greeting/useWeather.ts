import { useEffect, useState } from 'react';
import type { WeatherCity } from '@/types/models';
import {
  WEATHER_REFRESH_MS,
  cachedWeather,
  fetchWeather,
  isFresh,
  type CurrentWeather,
} from './weather';

/**
 * Clima atual da cidade: mostra na hora o último salvo e renova quando passa de 30 min
 * (também com a aba aberta). Sem rede, mantém o salvo enquanto ele não estiver velho demais.
 */
export function useWeather(city: WeatherCity | null): CurrentWeather | null {
  const key = city ? `${city.latitude},${city.longitude}` : null;
  const [state, setState] = useState<{ key: string | null; weather: CurrentWeather | null }>(
    () => ({ key, weather: city ? cachedWeather(city) : null }),
  );
  // Cidade trocada: começa do cache da cidade nova (ou vazio).
  if (state.key !== key) setState({ key, weather: city ? cachedWeather(city) : null });

  useEffect(() => {
    if (!city) return;
    let cancelled = false;
    const refresh = () => {
      const cached = cachedWeather(city);
      if (cached && isFresh(cached)) return;
      fetchWeather(city)
        .then((weather) => !cancelled && setState({ key, weather }))
        .catch(() => undefined); // offline/erro: segue com o que já está na tela
    };
    refresh();
    const interval = window.setInterval(refresh, WEATHER_REFRESH_MS / 6);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
    // Rodar de novo com o mesmo lugar só confere o cache (não busca se estiver fresco).
  }, [city, key]);

  return state.key === key ? state.weather : null;
}
