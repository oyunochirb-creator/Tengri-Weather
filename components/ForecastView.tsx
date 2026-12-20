'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Droplets, MapPin, Search, Wind } from 'lucide-react';
import {
  formatTemp,
  formatTempShort,
  getAqiMeta,
  VIBE_OPTIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';
import { WeatherIcon } from './WeatherIcon';

interface ForecastViewProps {
  city: CityWeather;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenSearch: () => void;
}

export function ForecastView({
  city,
  tempUnit,
  lang,
  vibe,
  onOpenSearch,
}: ForecastViewProps) {
  const [selectedDayId, setSelectedDayId] = useState(city.weekly[0]?.id ?? 'mon');
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];

  const weeklyRange = useMemo(() => {
    const mins = city.weekly.map((d) => d.minC);
    const maxs = city.weekly.map((d) => d.maxC);
    const minAll = Math.min(...mins);
    const maxAll = Math.max(...maxs);
    return { minAll, span: Math.max(1, maxAll - minAll) };
  }, [city.weekly]);

  const activeDay = city.weekly.find((d) => d.id === selectedDayId) ?? city.weekly[0];
  const activeDayAqi = getAqiMeta(activeDay.aqi);

  return (
    <div className="relative max-w-5xl mx-auto px-3 sm:px-4 md:px-6 pt-3 md:pt-6 pb-24 md:pb-12 space-y-4 md:space-y-6">
      {/* Header Section */}
      <div className="flex flex-wrap items-end justify-between gap-3 md:gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-sm font-semibold text-primary dark:text-blue-400 hover:underline cursor-pointer"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'mn' ? city.nameMn : city.nameEn}</span>
          </button>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold text-on-surface dark:text-slate-100">
            {lang === 'mn' ? '7 хоногийн урьдчилсан мэдээ' : '7-Day Weather Forecast'}
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant dark:text-slate-400">
            {lang === 'mn'
              ? 'Ойрын өдрүүдийн цаг агаарын дэлгэрэнгүй төлөв'
              : 'Detailed daily outlook, precipitation probability, and temperature range'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
          <span>{lang === 'mn' ? 'Хот солих' : 'Switch City'}</span>
        </button>
      </div>

      {/* Main Content: Selected Day first on mobile (Visual Hierarchy), Weekly list on left for desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 flex flex-col gap-2.5 md:gap-3">
          {city.weekly.map((day) => {
            const leftPct = ((day.minC - weeklyRange.minAll) / weeklyRange.span) * 100;
            const widthPct = ((day.maxC - day.minC) / weeklyRange.span) * 100;
            const isSelected = day.id === activeDay.id;

            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                className={`w-full min-h-[60px] text-left p-3.5 md:p-4 flex items-center justify-between gap-2.5 sm:gap-4 transition-all cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900 ${
                  isSelected
                    ? 'ring-2 ring-primary/45 border-primary/50 dark:border-blue-500 shadow-sm'
                    : 'hover:border-outline-variant/70 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-[122px] sm:min-w-[140px]">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary-container/10 dark:bg-blue-950/70 flex items-center justify-center text-primary-container dark:text-blue-400 shrink-0">
                    <WeatherIcon condition={day.condition} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-on-surface dark:text-slate-100 block truncate">
                      {lang === 'mn' ? day.dayMn : day.dayEn}{' '}
                      <span className="text-[11px] sm:text-xs font-normal text-on-surface-variant dark:text-slate-400 tabular-nums">
                        {day.dateLabel}
                      </span>
                    </span>
                    <span className="text-xs text-tertiary dark:text-slate-400 flex items-center gap-1 tabular-nums">
                      <Droplets className="w-3.5 h-3.5 text-primary/80" aria-hidden="true" />
                      {day.precipChance}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-end shrink-0">
                  <span className="text-xs sm:text-sm text-on-surface-variant dark:text-slate-400 w-8 sm:w-9 text-right tabular-nums">
                    {formatTempShort(day.minC, tempUnit)}
                  </span>
                  <div className="w-16 sm:w-32 h-2 bg-surface-container-highest dark:bg-slate-800 rounded-full overflow-hidden relative shrink-0">
                    <div
                      style={{
                        left: `${Math.max(0, Math.min(90, leftPct))}%`,
                        width: `${Math.max(12, Math.min(100 - leftPct, widthPct))}%`,
                      }}
                      className="absolute top-0 bottom-0 bg-gradient-to-r from-tertiary-container to-primary-container rounded-full"
                    />
                  </div>
                  <span className="text-xs sm:text-sm text-on-surface dark:text-slate-100 font-semibold w-8 sm:w-9 tabular-nums">
                    {formatTempShort(day.maxC, tempUnit)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Day Breakdown Card (order-1 on mobile for instant clarity) */}
        <aside
          className={`order-1 lg:order-2 lg:col-span-5 overflow-hidden transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900 dark:border-slate-800`}
        >
          <div className="relative w-full h-36 overflow-hidden">
            <Image
              src={vibeMeta.artwork}
              alt={vibeMeta.title}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
            <div className="absolute top-3 left-3 bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
              {vibeMeta.title}
            </div>
            <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between text-white">
              <div>
                <p className="text-xs text-white/80">
                  {lang === 'mn' ? 'Сонгосон өдөр' : 'Selected Day'} · {activeDay.dateLabel}
                </p>
                <h2 className="text-2xl font-bold mt-0.5">
                  {lang === 'mn' ? activeDay.dayMn : activeDay.dayEn}
                </h2>
              </div>
              <div className="w-11 h-11 rounded-xl bg-white/18 backdrop-blur-md border border-white/25 flex items-center justify-center">
                <WeatherIcon condition={activeDay.condition} className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5">

          <div className="flex items-baseline gap-4 pb-4 border-b border-outline-variant/20 dark:border-slate-800">
            <span className="text-4xl font-bold text-on-surface dark:text-slate-100 tabular-nums">
              {formatTemp(activeDay.maxC, tempUnit)}
            </span>
            <span className="text-base text-on-surface-variant dark:text-slate-400 tabular-nums">
              / {formatTemp(activeDay.minC, tempUnit)}
            </span>
            <span className="text-sm font-medium text-primary dark:text-blue-400 ml-auto">
              {lang === 'mn' ? activeDay.conditionMn : activeDay.conditionEn}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
              <span className="text-xs text-on-surface-variant dark:text-slate-400 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                {lang === 'mn' ? 'Тунадасны магадлал' : 'Precipitation'}
              </span>
              <p className="text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                {activeDay.precipChance}%
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
              <span className="text-xs text-on-surface-variant dark:text-slate-400 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                {lang === 'mn' ? 'Салхины хурд' : 'Wind Speed'}
              </span>
              <p className="text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                {activeDay.windKmh} {lang === 'mn' ? 'км/ц' : 'km/h'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
              <span className="text-xs text-on-surface-variant dark:text-slate-400">
                {lang === 'mn' ? 'Харьцангуй чийгшил' : 'Humidity'}
              </span>
              <p className="text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                {activeDay.humidity}%
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
              <span className="text-xs text-on-surface-variant dark:text-slate-400">
                {lang === 'mn' ? 'Агаарын бохирдол' : 'Air Pollution'}
              </span>
              <p className={`text-lg font-semibold mt-1 tabular-nums ${activeDayAqi.textClass}`}>
                {activeDay.aqi} · {lang === 'mn' ? activeDayAqi.labelMn : activeDayAqi.labelEn}
              </p>
            </div>
          </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
