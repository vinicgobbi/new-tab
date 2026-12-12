import type { WeatherKind } from './weather';

const CLOUD = 'M7 18h10a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7 9.5 4.25 4.25 0 0 0 7 18z';

/** Ícones de clima desenhados localmente (traço na cor do texto). */
export function WeatherIcon({ kind, isDay }: { kind: WeatherKind; isDay: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'clear' && (isDay ? <Sun cx={12} cy={12} r={4} rays={8} /> : <Moon />)}
      {kind === 'partly' && (
        <>
          {isDay ? (
            <Sun cx={8.5} cy={8} r={2.75} rays={5.5} />
          ) : (
            <path d="M10.5 4.5a4 4 0 1 0 3.6 5.6 3.2 3.2 0 0 1-3.6-5.6z" />
          )}
          <path d="M8.5 19h8a3.25 3.25 0 0 0 .5-6.46A4.5 4.5 0 0 0 8.5 12a3.5 3.5 0 0 0 0 7z" />
        </>
      )}
      {kind === 'cloudy' && <path d={CLOUD} />}
      {kind === 'fog' && <path d="M4 9h16M6 13h12M4 17h16" />}
      {kind === 'drizzle' && (
        <>
          <path d="M7 15h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7 7.5a3.75 3.75 0 0 0 0 7.5z" />
          <path d="M9 18.5v.5M13 18.5v.5M17 18.5v.5" />
        </>
      )}
      {kind === 'rain' && (
        <>
          <path d="M7 15h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7 7.5a3.75 3.75 0 0 0 0 7.5z" />
          <path d="M9 17.5l-1 3M13 17.5l-1 3M17 17.5l-1 3" />
        </>
      )}
      {kind === 'snow' && (
        <>
          <path d="M7 15h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7 7.5a3.75 3.75 0 0 0 0 7.5z" />
          <path d="M9 19h.01M12.5 20.5h.01M16 19h.01" strokeWidth="2.4" />
        </>
      )}
      {kind === 'storm' && (
        <>
          <path d="M7 15h10a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 7 7.5a3.75 3.75 0 0 0 0 7.5z" />
          <path d="M12.5 15.5l-2 3.5h3l-2 3.5" />
        </>
      )}
    </svg>
  );
}

/** Sol: círculo de raio `r` e 8 raios que vão até o raio `rays`. */
function Sun({ cx, cy, r, rays }: { cx: number; cy: number; r: number; rays: number }) {
  const lines = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4;
    const from = r + 2;
    const to = Math.max(rays, from + 1.5);
    return `M${cx + Math.cos(angle) * from} ${cy + Math.sin(angle) * from}L${cx + Math.cos(angle) * to} ${cy + Math.sin(angle) * to}`;
  });
  return (
    <>
      <circle cx={cx} cy={cy} r={r} />
      <path d={lines.join('')} />
    </>
  );
}

function Moon() {
  return <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />;
}
