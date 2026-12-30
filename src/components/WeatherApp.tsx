import { useEffect, useState } from 'react';
import { CloudSun, Droplets, Wind, Thermometer, MapPin, Search } from 'lucide-react';

interface WeatherData {
  temp: number;
  wind: number;
  humidity: number;
  code: number;
  daily: { date: string; max: number; min: number; code: number }[];
}

const WMO: Record<number, string> = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Icy fog', 51: 'Light drizzle', 61: 'Rain', 63: 'Rain',
  65: 'Heavy rain', 71: 'Snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Showers',
  81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm',
};

export function WeatherApp({ offline }: { offline: boolean }) {
  const [city, setCity] = useState('New York');
  const [query, setQuery] = useState('');
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (offline) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const geo = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
        );
        const gj = await geo.json();
        if (cancelled) return;
        if (!gj.results || gj.results.length === 0) {
          setError('City not found.');
          setData(null);
          return;
        }
        const { latitude, longitude, name } = gj.results[0];
        const wx = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
            '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
            '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6'
        );
        const wj = await wx.json();
        if (cancelled) return;
        setData({
          temp: Math.round(wj.current.temperature_2m),
          humidity: wj.current.relative_humidity_2m,
          wind: Math.round(wj.current.wind_speed_10m),
          code: wj.current.weather_code,
          daily: (wj.daily.time as string[]).map((d, i) => ({
            date: d,
            max: Math.round(wj.daily.temperature_2m_max[i]),
            min: Math.round(wj.daily.temperature_2m_min[i]),
            code: wj.daily.weather_code[i],
          })),
        });
        setCity(name);
      } catch {
        if (!cancelled) setError('Could not load weather.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [city, offline]);

  if (offline) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
        <CloudSun size={30} className="text-neutral-400" />
        <p className="max-w-xs text-sm text-neutral-300">
          Live weather needs an internet connection. Check back once you are back online.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col text-sm">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) setCity(query.trim());
        }}
        className="flex shrink-0 gap-2 p-3"
      >
        <div className="flex flex-1 items-center gap-2 rounded-lg bg-white/10 px-3">
          <Search size={14} className="text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city…"
            className="w-full bg-transparent py-2 text-sm text-white outline-none placeholder:text-neutral-500"
          />
        </div>
        <button className="rounded-lg bg-sky-400 px-4 text-sm font-semibold text-sky-950 hover:bg-sky-300">Go</button>
      </form>
      {loading && <p className="p-4 text-neutral-400">Loading…</p>}
      {error && <p className="p-4 text-red-400">{error}</p>}
      {data && !loading && (
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="rounded-xl bg-gradient-to-br from-sky-400/30 to-cyan-300/10 p-5">
            <div className="flex items-center gap-1 text-xs text-sky-200">
              <MapPin size={12} /> {city}
            </div>
            <p className="mt-1 text-5xl font-light text-white">{data.temp}°</p>
            <p className="text-sm text-sky-200">{WMO[data.code] ?? 'Unknown'}</p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs text-neutral-300">
            <div className="rounded-lg bg-white/5 p-3">
              <Thermometer size={15} className="mx-auto mb-1 text-sky-300" />
              {data.humidity}% humidity
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <Wind size={15} className="mx-auto mb-1 text-sky-300" />
              {data.wind} km/h wind
            </div>
            <div className="rounded-lg bg-white/5 p-3">
              <Droplets size={15} className="mx-auto mb-1 text-sky-300" />
              Feels like {data.temp}°
            </div>
          </div>
          <div className="mt-3 space-y-1">
            {data.daily.map((d) => (
              <div key={d.date} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs text-neutral-300">
                <span>
                  {new Date(d.date).toLocaleDateString([], { weekday: 'long' })}
                </span>
                <span className="text-neutral-500">{WMO[d.code] ?? ''}</span>
                <span className="tabular-nums">
                  <span className="font-semibold text-white">{d.max}°</span> / {d.min}°
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
