import { useSettings } from '@/features/settings/useSettings';
import { openSettings } from '@/features/settings/openSettings';
import { t } from '@/shared/i18n';
import { useNow } from './useNow';
import { useWeather } from './useWeather';
import { WeatherIcon } from './WeatherIcon';
import { describeWeather } from './weather';

/** "Bom dia, Nome" + clima atual, acima da pesquisa. */
export function Greeting() {
  const [settings] = useSettings();
  const { visibility } = settings;
  const now = useNow();
  const name = settings.greeting.name;
  const salutation = t(greetingKey(now.getHours()));

  return (
    <div className="on-wallpaper flex flex-col items-center gap-2 text-center">
      {visibility.greeting && (
        <p className="text-[2.25rem] leading-tight font-semibold tracking-[-0.02em]">
          {name ? t('greetingWithName', [salutation, name]) : salutation}
        </p>
      )}
      {visibility.weather && <WeatherLine />}
    </div>
  );
}

function WeatherLine() {
  const [settings] = useSettings();
  const city = settings.weather.city;
  const weather = useWeather(city);

  if (!city) {
    return (
      <button
        type="button"
        onClick={() => openSettings('weather-city')}
        className="rounded-full px-3 py-1 text-[0.9375rem] opacity-75 transition-opacity hover:bg-on-wallpaper/10 hover:opacity-100"
      >
        {t('weatherSetCity')}
      </button>
    );
  }

  // Reserva a altura enquanto o primeiro clima chega, para a pesquisa não pular.
  if (!weather) return <p aria-hidden className="h-7" />;

  const { kind, label } = describeWeather(weather.code);
  return (
    <p className="flex h-7 items-center gap-2 text-[0.9375rem] opacity-90">
      <WeatherIcon kind={kind} isDay={weather.isDay} />
      <span className="font-semibold">{Math.round(weather.temperature)}°</span>
      <span aria-hidden>·</span>
      <span>{t(label)}</span>
      <span aria-hidden>·</span>
      <span>{city.name}</span>
    </p>
  );
}

function greetingKey(hour: number) {
  if (hour >= 5 && hour < 12) return 'greetingMorning' as const;
  if (hour >= 12 && hour < 18) return 'greetingAfternoon' as const;
  return 'greetingNight' as const;
}
