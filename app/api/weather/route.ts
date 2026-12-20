import { NextRequest, NextResponse } from 'next/server';
import type { WeatherConditionKey } from '@/lib/weather-data';
import type { LiveCityWeather, WeatherApiResponse } from '@/lib/weather-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE_TTL_MS = 10 * 60 * 1000;

interface CityCoord {
  id: string;
  lat: number;
  lon: number;
}

const CITY_COORDS: CityCoord[] = [
  { id: 'ulaanbaatar', lat: 47.9185, lon: 106.9177 },
  { id: 'darkhan', lat: 49.4867, lon: 105.9228 },
  { id: 'erdenet', lat: 49.0278, lon: 104.0444 },
  { id: 'moron', lat: 49.6342, lon: 100.1625 },
  { id: 'khovd', lat: 48.0056, lon: 91.6419 },
  { id: 'dalanzadgad', lat: 43.5708, lon: 104.425 },
  { id: 'choibalsan', lat: 48.0725, lon: 114.5326 },
];

const MN_DAYS = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface OpenMeteoSingleResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
    surface_pressure?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    weather_code?: number[];
    precipitation_probability?: number[];
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    sunrise?: string[];
    sunset?: string[];
    precipitation_probability_max?: number[];
    wind_speed_10m_max?: number[];
    uv_index_max?: number[];
  };
}

let cachedResponse: { data: WeatherApiResponse; expiresAt: number } | null = null;
const coordCache = new Map<
  string,
  { weather: LiveCityWeather; updatedAt: string; expiresAt: number }
>();

function mapWmoCode(
  code: number,
  windKmh: number
): { condition: WeatherConditionKey; mn: string; en: string } {
  if (code === 0) {
    return windKmh >= 28
      ? { condition: 'windy', mn: 'Салхитай, цэлмэг', en: 'Windy & Clear' }
      : { condition: 'clear', mn: 'Цэлмэг', en: 'Clear' };
  }
  if (code === 1) {
    return { condition: 'sunny', mn: 'Багавтар үүлтэй', en: 'Mostly Clear' };
  }
  if (code === 2) {
    return { condition: 'cloudy', mn: 'Хэсэгчилсэн үүлтэй', en: 'Partly Cloudy' };
  }
  if (code === 3 || code === 45 || code === 48) {
    return { condition: 'cloudy', mn: 'Үүлэрхэг', en: 'Overcast' };
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82) ||
    code >= 95
  ) {
    return { condition: 'cloudy', mn: 'Хур тунадастай', en: 'Rain / Showers' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { condition: 'snow', mn: 'Цас орж байна', en: 'Snow' };
  }
  return { condition: 'cloudy', mn: 'Үүлэрхэг', en: 'Cloudy' };
}

function mapWindDirection(deg: number): { mn: string; en: string } {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = [
    { mn: 'Хойд', en: 'North' },
    { mn: 'Зүүн хойд', en: 'Northeast' },
    { mn: 'Зүүн', en: 'East' },
    { mn: 'Зүүн өмнөд', en: 'Southeast' },
    { mn: 'Өмнөд', en: 'South' },
    { mn: 'Баруун өмнөд', en: 'Southwest' },
    { mn: 'Баруун', en: 'West' },
    { mn: 'Баруун хойд', en: 'Northwest' },
  ];
  return dirs[Math.round(normalized / 45) % 8];
}

function extractClock(iso: string | undefined): string {
  if (!iso) return '';
  const match = iso.match(/T(\d{2}:\d{2})/);
  return match ? match[1] : '';
}

function safeRound(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function normalizeCityWeather(
  id: string,
  raw: OpenMeteoSingleResponse
): LiveCityWeather | null {
  const current = raw.current;
  if (!current || typeof current.temperature_2m !== 'number') {
    return null;
  }

  const windKmh = Math.max(0, safeRound(current.wind_speed_10m, 0));
  const wmo = mapWmoCode(safeRound(current.weather_code, 3), windKmh);
  const windDir = mapWindDirection(safeRound(current.wind_direction_10m, 0));

  const dailyTimes = raw.daily?.time ?? [];
  const weekly = dailyTimes.slice(0, 7).map((dateStr, idx) => {
    const parsedDate = new Date(`${dateStr}T12:00:00Z`);
    const dayIdx = Number.isNaN(parsedDate.getTime()) ? idx % 7 : parsedDate.getUTCDay();
    const parts = dateStr.split('-');
    const dateLabel = parts.length === 3 ? `${parts[1]}/${parts[2]}` : dateStr;
    const dayWind = Math.max(0, safeRound(raw.daily?.wind_speed_10m_max?.[idx], windKmh));
    const dayWmo = mapWmoCode(safeRound(raw.daily?.weather_code?.[idx], 3), dayWind);
    return {
      dayMn: idx === 0 ? 'Өнөөдөр' : MN_DAYS[dayIdx],
      dayEn: idx === 0 ? 'Today' : EN_DAYS[dayIdx],
      dateLabel,
      condition: dayWmo.condition,
      conditionMn: dayWmo.mn,
      conditionEn: dayWmo.en,
      precipChance: Math.max(0, Math.min(100, safeRound(raw.daily?.precipitation_probability_max?.[idx], 0))),
      minC: safeRound(raw.daily?.temperature_2m_min?.[idx], safeRound(current.temperature_2m)),
      maxC: safeRound(raw.daily?.temperature_2m_max?.[idx], safeRound(current.temperature_2m)),
      windKmh: dayWind,
    };
  });

  const hourlyTimes = raw.hourly?.time ?? [];
  const currentHourPrefix = (current.time ?? '').slice(0, 13);
  let startIdx = hourlyTimes.findIndex((t) => t.slice(0, 13) === currentHourPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly = hourlyTimes.slice(startIdx, startIdx + 7).map((timeIso, offset) => {
    const idx = startIdx + offset;
    const hourStr = extractClock(timeIso).slice(0, 2) || '00';
    const hourWmo = mapWmoCode(safeRound(raw.hourly?.weather_code?.[idx], 3), windKmh);
    return {
      timeMn: offset === 0 ? 'одоо' : `${hourStr} цаг`,
      timeEn: offset === 0 ? 'Now' : `${hourStr}:00`,
      tempC: safeRound(raw.hourly?.temperature_2m?.[idx], safeRound(current.temperature_2m)),
      condition: hourWmo.condition,
      precipChance: Math.max(
        0,
        Math.min(100, safeRound(raw.hourly?.precipitation_probability?.[idx], 0))
      ),
    };
  });

  const highC =
    weekly[0]?.maxC ?? safeRound(raw.daily?.temperature_2m_max?.[0], safeRound(current.temperature_2m));
  const lowC =
    weekly[0]?.minC ?? safeRound(raw.daily?.temperature_2m_min?.[0], safeRound(current.temperature_2m));

  return {
    id,
    tempC: safeRound(current.temperature_2m),
    feelsLikeC: safeRound(current.apparent_temperature, safeRound(current.temperature_2m)),
    highC,
    lowC,
    condition: wmo.condition,
    conditionMn: wmo.mn,
    conditionEn: wmo.en,
    windKmh,
    windDirMn: windDir.mn,
    windDirEn: windDir.en,
    humidity: Math.max(0, Math.min(100, safeRound(current.relative_humidity_2m, 50))),
    pressureHpa: Math.max(850, Math.min(1100, safeRound(current.surface_pressure, 1013))),
    uvIndex: Math.max(0, Math.min(15, safeRound(raw.daily?.uv_index_max?.[0], 1))),
    sunrise: extractClock(raw.daily?.sunrise?.[0]),
    sunset: extractClock(raw.daily?.sunset?.[0]),
    hourly,
    weekly,
  };
}

function parseValidCoord(raw: string | null, min: number, max: number): number | null {
  if (raw === null || raw.trim() === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < min || num > max) return null;
  return num;
}

export async function GET(req: NextRequest) {
  const latParam = req.nextUrl.searchParams.get('lat');
  const lonParam = req.nextUrl.searchParams.get('lon');

  if (latParam !== null || lonParam !== null) {
    const lat = parseValidCoord(latParam, -90, 90);
    const lon = parseValidCoord(lonParam, -180, 180);
    if (lat === null || lon === null) {
      return NextResponse.json(
        { error: 'Invalid lat/lon coordinates' },
        { status: 400 }
      );
    }

    const cacheKey = `${lat.toFixed(2)},${lon.toFixed(2)}`;
    const cachedCoord = coordCache.get(cacheKey);
    if (cachedCoord && Date.now() < cachedCoord.expiresAt) {
      return NextResponse.json({
        weather: cachedCoord.weather,
        lat,
        lon,
        updatedAt: cachedCoord.updatedAt,
        cached: true,
        source: 'open-meteo',
      });
    }

    try {
      const params = new URLSearchParams({
        latitude: lat.toFixed(4),
        longitude: lon.toFixed(4),
        current:
          'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
        hourly: 'temperature_2m,weather_code,precipitation_probability',
        daily:
          'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,uv_index_max',
        wind_speed_unit: 'kmh',
        timezone: 'Asia/Ulaanbaatar',
        forecast_days: '2',
      });

      const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
      const res = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }
      const rawJson = (await res.json()) as OpenMeteoSingleResponse;
      const normalized = normalizeCityWeather('user-location', rawJson);
      if (!normalized) {
        throw new Error('Open-Meteo returned empty weather payload for coordinates');
      }

      const updatedAt = new Date().toISOString();
      coordCache.set(cacheKey, {
        weather: normalized,
        updatedAt,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });

      return NextResponse.json({
        weather: normalized,
        lat,
        lon,
        updatedAt,
        cached: false,
        source: 'open-meteo',
      });
    } catch (err) {
      if (cachedCoord) {
        return NextResponse.json({
          weather: cachedCoord.weather,
          lat,
          lon,
          updatedAt: cachedCoord.updatedAt,
          cached: true,
          source: 'open-meteo',
        });
      }
      const message =
        err instanceof Error ? err.message : 'Failed to fetch coordinate weather';
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  if (cachedResponse && Date.now() < cachedResponse.expiresAt) {
    return NextResponse.json({
      ...cachedResponse.data,
      cached: true,
    });
  }

  try {
    const latitudes = CITY_COORDS.map((c) => c.lat).join(',');
    const longitudes = CITY_COORDS.map((c) => c.lon).join(',');

    const params = new URLSearchParams({
      latitude: latitudes,
      longitude: longitudes,
      current:
        'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m',
      hourly: 'temperature_2m,weather_code,precipitation_probability',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,uv_index_max',
      wind_speed_unit: 'kmh',
      timezone: 'Asia/Ulaanbaatar',
      forecast_days: '7',
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const rawJson = (await res.json()) as
      | OpenMeteoSingleResponse[]
      | OpenMeteoSingleResponse;
    const list = Array.isArray(rawJson) ? rawJson : [rawJson];

    const cities: Record<string, LiveCityWeather> = {};
    CITY_COORDS.forEach((coord, idx) => {
      const entry = list[idx];
      if (!entry) return;
      const normalized = normalizeCityWeather(coord.id, entry);
      if (normalized) {
        cities[coord.id] = normalized;
      }
    });

    if (Object.keys(cities).length === 0) {
      throw new Error('Open-Meteo returned empty weather payload');
    }

    const payload: WeatherApiResponse = {
      cities,
      updatedAt: new Date().toISOString(),
      cached: false,
      source: 'open-meteo',
    };

    cachedResponse = {
      data: payload,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(payload);
  } catch (err) {
    if (cachedResponse) {
      return NextResponse.json({
        ...cachedResponse.data,
        cached: true,
      });
    }
    const message =
      err instanceof Error ? err.message : 'Failed to fetch Open-Meteo weather';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
