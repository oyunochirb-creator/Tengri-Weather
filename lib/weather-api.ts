import type {
  CityWeather,
  DailyForecast,
  HourlyPoint,
  WeatherConditionKey,
} from './weather-data';

export interface LiveCityWeather {
  id: string;
  tempC: number;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  condition: WeatherConditionKey;
  conditionMn: string;
  conditionEn: string;
  windKmh: number;
  windDirMn: string;
  windDirEn: string;
  humidity: number;
  pressureHpa: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
  hourly: Array<Omit<HourlyPoint, 'aqi'>>;
  weekly: Array<Omit<DailyForecast, 'id' | 'aqi' | 'humidity'>>;
}

export interface WeatherApiResponse {
  cities: Record<string, LiveCityWeather>;
  updatedAt: string;
  cached: boolean;
  source: 'open-meteo';
}

export function mergeLiveWeatherIntoCity(
  baseCity: CityWeather,
  live: LiveCityWeather | undefined
): CityWeather {
  if (!live) return baseCity;

  const mergedHourly: HourlyPoint[] =
    live.hourly.length > 0
      ? live.hourly.map((slot, idx) => ({
          ...slot,
          aqi: baseCity.hourly[idx]?.aqi ?? baseCity.aqi,
        }))
      : baseCity.hourly;

  const mergedWeekly: DailyForecast[] =
    live.weekly.length > 0
      ? live.weekly.map((day, idx) => {
          const fallback = baseCity.weekly[idx] ?? baseCity.weekly[0];
          return {
            id: fallback?.id ?? `day-${idx}`,
            dayMn: day.dayMn,
            dayEn: day.dayEn,
            dateLabel: day.dateLabel,
            condition: day.condition,
            conditionMn: day.conditionMn,
            conditionEn: day.conditionEn,
            precipChance: day.precipChance,
            minC: day.minC,
            maxC: day.maxC,
            windKmh: day.windKmh,
            humidity: idx === 0 ? live.humidity : fallback?.humidity ?? live.humidity,
            aqi: fallback?.aqi ?? baseCity.aqi,
          };
        })
      : baseCity.weekly;

  return {
    ...baseCity,
    tempC: live.tempC,
    feelsLikeC: live.feelsLikeC,
    highC: live.highC,
    lowC: live.lowC,
    condition: live.condition,
    conditionMn: live.conditionMn,
    conditionEn: live.conditionEn,
    windKmh: live.windKmh,
    windDirMn: live.windDirMn,
    windDirEn: live.windDirEn,
    humidity: live.humidity,
    pressureHpa: live.pressureHpa,
    uvIndex: live.uvIndex,
    sunrise: live.sunrise || baseCity.sunrise,
    sunset: live.sunset || baseCity.sunset,
    hourly: mergedHourly,
    weekly: mergedWeekly,
  };
}
