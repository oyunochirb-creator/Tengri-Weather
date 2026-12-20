'use client';

import Image from 'next/image';
import {
  Droplets,
  Eye,
  Gauge,
  Leaf,
  MapPin,
  Search,
  Sun,
  Wind,
} from 'lucide-react';
import {
  formatTemp,
  getAqiMeta,
  VIBE_OPTIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';

interface DetailsViewProps {
  city: CityWeather;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenSearch: () => void;
  onOpenDashboard: () => void;
}

export function DetailsView({
  city,
  tempUnit,
  lang,
  vibe,
  onOpenSearch,
  onOpenDashboard,
}: DetailsViewProps) {
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const aqiMeta = getAqiMeta(city.aqi);

  return (
    <div className="relative max-w-5xl mx-auto px-3 sm:px-4 md:px-6 pt-3 md:pt-6 pb-24 md:pb-12 space-y-4 md:space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center gap-2 min-h-[44px] text-base sm:text-lg font-bold text-on-surface dark:text-slate-100 hover:text-primary transition-colors cursor-pointer"
        >
          <MapPin className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
          <span>{lang === 'mn' ? city.nameMn : city.nameEn}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 hover:bg-surface-container-low transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
          <span>{lang === 'mn' ? 'Хот солих' : 'Switch City'}</span>
        </button>
      </div>

      {/* Main Content Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
        {/* Hero Weather Card with Vibe Artwork */}
        <section
          className={`lg:col-span-5 relative overflow-hidden transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900 dark:border-slate-800`}
        >
          <div className="relative w-full aspect-[16/10] sm:aspect-[4/3] overflow-hidden">
            <Image
              src={vibeMeta.artwork}
              alt={vibeMeta.title}
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
            <div className="absolute top-3 left-3 bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
              {vibeMeta.title}
            </div>
            <div className="absolute inset-x-4 bottom-4 flex flex-col items-center text-center text-white">
              <span className="text-xs font-semibold text-white/85 tracking-wider mb-1">
                {lang === 'mn' ? 'Өнөөдөр' : 'Today'}
              </span>
              <div className="text-5xl md:text-6xl font-extrabold tracking-tight tabular-nums">
                {formatTemp(city.tempC, tempUnit)}
              </div>
              <p className="text-sm text-white/90 mt-1">
                {lang === 'mn' ? city.conditionMn : city.conditionEn}
              </p>
            </div>
          </div>

          <div className="p-3.5 md:p-4 flex justify-center">
            <div className="flex items-center gap-3 text-xs font-medium text-on-surface-variant dark:text-slate-300 tabular-nums">
              <span>
                {lang === 'mn' ? 'Их:' : 'High:'} {formatTemp(city.highC, tempUnit)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'mn' ? 'Бага:' : 'Low:'} {formatTemp(city.lowC, tempUnit)}
              </span>
            </div>
          </div>
        </section>

        {/* 6-Card Weather Metrics Bento Grid */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-base md:text-lg font-semibold text-on-surface dark:text-slate-100 px-1">
            {lang === 'mn'
              ? 'Цаг агаарын дэлгэрэнгүй үзүүлэлтүүд'
              : 'Detailed Atmospheric Metrics'}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-3.5">
            {/* Wind Speed */}
            <div
              className={`p-3.5 md:p-4 flex flex-col justify-between min-h-[116px] md:min-h-[132px] ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Салхи' : 'Wind'}
                </span>
                <Wind className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.windKmh} {lang === 'mn' ? 'км/ц' : 'km/h'}
                </div>
                <div className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
                  {lang === 'mn' ? city.windDirMn : city.windDirEn}
                </div>
              </div>
            </div>

            {/* Humidity */}
            <div
              className={`p-4 flex flex-col justify-between min-h-[132px] ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Чийгшил' : 'Humidity'}
                </span>
                <Droplets className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.humidity}%
                </div>
                <div className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
                  {lang === 'mn' ? 'Хэвийн түвшинд' : 'Normal range'}
                </div>
              </div>
            </div>

            {/* UV Index */}
            <div
              className={`p-4 flex flex-col justify-between min-h-[132px] ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Хэт ягаан туяа' : 'UV Index'}
                </span>
                <Sun className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.uvIndex}/10
                </div>
                <div className="text-xs text-primary dark:text-blue-400 mt-1 font-medium">
                  {lang === 'mn' ? 'Бага' : 'Low'}
                </div>
              </div>
            </div>

            {/* Air Quality */}
            <button
              type="button"
              onClick={onOpenDashboard}
              className={`text-left p-4 flex flex-col justify-between min-h-[132px] hover:border-primary/40 transition-colors cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Агаарын бохирдол' : 'Air Pollution'}
                </span>
                <Leaf className={`w-4 h-4 ${aqiMeta.textClass}`} aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.aqi}
                </div>
                <div className={`text-xs mt-1 font-medium ${aqiMeta.textClass}`}>
                  {lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn}
                </div>
              </div>
            </button>

            {/* Visibility */}
            <div
              className={`p-4 flex flex-col justify-between min-h-[132px] ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Алсын харагдац' : 'Visibility'}
                </span>
                <Eye className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.visibilityKm} {lang === 'mn' ? 'км' : 'km'}
                </div>
                <div className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
                  {lang === 'mn' ? 'Тодорхой' : 'Clear'}
                </div>
              </div>
            </div>

            {/* Atmospheric Pressure */}
            <div
              className={`p-4 flex flex-col justify-between min-h-[132px] ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between text-on-surface-variant dark:text-slate-400">
                <span className="text-xs font-semibold">
                  {lang === 'mn' ? 'Агаарын даралт' : 'Pressure'}
                </span>
                <Gauge className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <div className="text-2xl font-semibold text-on-surface dark:text-slate-100 tabular-nums">
                  {city.pressureHpa} {lang === 'mn' ? 'гПа' : 'hPa'}
                </div>
                <div className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
                  {lang === 'mn' ? 'Тогтвортой' : 'Steady'}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
