'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Clock,
  Droplets,
  Gauge,
  MapPin,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react';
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

interface HomeAqiViewProps {
  city: CityWeather;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenSearch: () => void;
  onOpenDashboard: () => void;
  onOpenDetails: () => void;
  onOpenForecast: () => void;
}

export function HomeAqiView({
  city,
  tempUnit,
  lang,
  vibe,
  onOpenSearch,
  onOpenDashboard,
  onOpenDetails,
  onOpenForecast,
}: HomeAqiViewProps) {
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const activeHour = city.hourly[selectedHourIdx] ?? city.hourly[0];
  const aqiMeta = getAqiMeta(activeHour?.aqi ?? city.aqi);

  const displayedTempC = selectedHourIdx === 0 ? city.tempC : activeHour.tempC;
  const displayedCondition = selectedHourIdx === 0 ? city.condition : activeHour.condition;

  return (
    <div className="relative max-w-6xl mx-auto px-3 sm:px-4 md:px-6 pt-3 md:pt-5 pb-24 md:pb-12">
      {/* Subtle Ambient Background matching Stitch Home */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-[640px] h-[520px] bg-gradient-to-br ${vibeMeta.ambientGlowClass} rounded-full blur-3xl opacity-75`}
        />
      </div>

      <div className="relative z-10 space-y-4 md:space-y-6">
        {/* Desktop City & Vibe Context Bar */}
        <div className="hidden md:flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 text-lg font-bold text-on-surface dark:text-slate-100 hover:text-primary transition-colors cursor-pointer"
          >
            <MapPin className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
            <span>{lang === 'mn' ? city.nameMn : city.nameEn}</span>
            <span className="text-sm font-normal text-on-surface-variant dark:text-slate-400">
              · {lang === 'mn' ? city.regionMn : city.regionEn}
            </span>
          </button>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-on-surface-variant dark:text-slate-400">
              {lang === 'mn' ? vibeMeta.badgeTextMn : vibeMeta.badgeTextEn}
            </span>
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
              <span>{lang === 'mn' ? 'Хот хайх' : 'Change City'}</span>
            </button>
          </div>
        </div>

        {/* Desktop 2-Column Layout / Mobile Vertical Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Hero Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Hero Weather Status with Vibe Artwork */}
            <section
              className={`relative overflow-hidden transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900/90 dark:border-slate-800`}
            >
              {/* Atmospheric Vibe Scene */}
              <div className="relative w-full aspect-[16/10] overflow-hidden">
                <Image
                  src={vibeMeta.artwork}
                  alt={vibeMeta.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute top-3 left-3 bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                  {vibeMeta.title}
                </div>
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <h1 className="text-5xl font-bold tracking-tight tabular-nums leading-none">
                      {formatTemp(displayedTempC, tempUnit)}
                    </h1>
                    <p className="text-base font-medium text-white/90 mt-1">
                      {lang === 'mn' ? city.conditionMn : city.conditionEn}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <WeatherIcon condition={displayedCondition} className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>

              <div className="p-4 flex justify-center">
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="w-full flex flex-wrap items-center justify-center gap-2 text-xs text-on-surface-variant dark:text-slate-300 bg-surface-container-low dark:bg-slate-800/80 px-4 py-2.5 rounded-xl border border-outline-variant/35 dark:border-slate-700 hover:border-primary/50 transition-colors cursor-pointer"
                >
                  <span className="tabular-nums">
                    {lang === 'mn' ? 'Мэдрэгдэх температур' : 'Feels like'}{' '}
                    {formatTemp(city.feelsLikeC, tempUnit)}
                  </span>
                  <span aria-hidden="true" className="text-outline">
                    •
                  </span>
                  <span className={`font-bold tabular-nums ${aqiMeta.textClass}`}>
                    {lang === 'mn' ? 'Агаарын бохирдол' : 'Air Pollution'}{' '}
                    {activeHour?.aqi ?? city.aqi}{' '}
                    {lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn}
                  </span>
                </button>
              </div>
            </section>

            {/* Smart Recommendations Section */}
            <section
              className={`p-5 space-y-3.5 ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-on-surface-variant dark:text-slate-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span>
                    {lang === 'mn' ? 'Зөвлөмж ба анхааруулга' : 'Recommendations & Alerts'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="text-xs font-semibold text-primary dark:text-blue-400 hover:underline cursor-pointer min-h-[36px] px-1 flex items-center"
                >
                  {lang === 'mn' ? 'Дэлгэрэнгүй' : 'Air Monitor'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low/75 dark:bg-slate-800/70 border border-outline-variant/25 dark:border-slate-700">
                  <div className="p-2.5 rounded-lg bg-blue-500/10 text-primary dark:text-blue-400 shrink-0">
                    <Shirt className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-on-surface dark:text-slate-100">
                      {lang === 'mn' ? 'Дулаан хувцаслаарай' : 'Bundle Up Warmly'}
                    </h3>
                    <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5 leading-relaxed">
                      {lang === 'mn'
                        ? 'Хүйтэн тул малгай, ороолт, бээлийгээ бүү мартаарай.'
                        : 'Sub-zero wind chill outside. Wear a hat, scarf, and insulated gloves.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low/75 dark:bg-slate-800/70 border border-outline-variant/25 dark:border-slate-700">
                  <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                    <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-on-surface dark:text-slate-100">
                      {city.aqi > 100
                        ? lang === 'mn'
                          ? 'N95 амны хаалт зүүх'
                          : 'Wear an N95 Mask'
                        : lang === 'mn'
                          ? 'Агаар цэвэр байна'
                          : 'Fresh Air Quality'}
                    </h3>
                    <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5 leading-relaxed">
                      {city.aqi > 100
                        ? lang === 'mn'
                          ? 'Агаарын чанар муу байгаа тул гадаа явахдаа анхаарна уу.'
                          : 'Elevated particulate matter outdoors. Use particulate protection.'
                        : lang === 'mn'
                          ? 'Өнөөдөр гадаа алхах болон агаар сэлгэхэд таатай байна.'
                          : 'Great conditions for outdoor walks and natural ventilation.'}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right / Forecast & Metrics Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Hourly Weather Forecast Horizontal Scroll */}
            <section
              className={`p-5 ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-sm font-semibold text-on-surface-variant dark:text-slate-300 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span>
                    {lang === 'mn'
                      ? 'Цаг агаарын урьдчилсан төлөв'
                      : 'Hourly Weather Forecast'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={onOpenForecast}
                  className="text-xs font-semibold text-primary dark:text-blue-400 hover:underline cursor-pointer min-h-[36px] px-1 flex items-center"
                >
                  {lang === 'mn' ? '7 хоногийн төлөв' : '7-Day Outlook'}
                </button>
              </div>

              <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1 -mx-1 px-1">
                {city.hourly.map((slot, idx) => {
                  const isActive = idx === selectedHourIdx;
                  return (
                    <button
                      key={slot.timeMn}
                      type="button"
                      onClick={() => setSelectedHourIdx(idx)}
                      className={`snap-start flex flex-col items-center justify-center p-3 rounded-xl min-w-[72px] min-h-[88px] shrink-0 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-primary-container text-on-primary-container shadow-sm'
                          : 'bg-surface-container-low/75 dark:bg-slate-800/75 text-on-surface dark:text-slate-100 border border-outline-variant/25 dark:border-slate-700 hover:bg-surface-container dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-medium mb-2 ${
                          isActive ? 'opacity-90' : 'text-on-surface-variant dark:text-slate-400'
                        }`}
                      >
                        {lang === 'mn' ? slot.timeMn : slot.timeEn}
                      </span>
                      <WeatherIcon
                        condition={slot.condition}
                        className={`w-5 h-5 mb-2 ${
                          isActive ? 'text-white' : 'text-primary dark:text-blue-400'
                        }`}
                      />
                      <span className="text-sm font-bold tabular-nums">
                        {formatTempShort(slot.tempC, tempUnit)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Metrics Bento Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
              {/* Wind Speed Card */}
              <button
                type="button"
                onClick={onOpenDetails}
                className={`text-left p-5 flex flex-col justify-between transition-colors hover:border-primary/40 cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="flex items-center gap-2 text-on-surface-variant dark:text-slate-400 mb-3">
                  <Wind className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium">
                    {lang === 'mn' ? 'Салхины хурд' : 'Wind Speed'}
                  </span>
                </div>
                <div>
                  <div className="text-2xl md:text-3xl font-semibold text-on-surface dark:text-slate-100 tabular-nums mb-1">
                    {city.windKmh}{' '}
                    <span className="text-sm font-normal text-on-surface-variant dark:text-slate-400">
                      {lang === 'mn' ? 'км/ц' : 'km/h'}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">
                    {lang === 'mn' ? city.windDirMn : city.windDirEn}
                  </p>
                </div>
              </button>

              {/* Humidity Card */}
              <button
                type="button"
                onClick={onOpenDetails}
                className={`text-left p-5 flex flex-col justify-between transition-colors hover:border-primary/40 cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="flex items-center gap-2 text-on-surface-variant dark:text-slate-400 mb-3">
                  <Droplets className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium">
                    {lang === 'mn' ? 'Чийгшил' : 'Humidity'}
                  </span>
                </div>
                <div>
                  <div className="text-2xl md:text-3xl font-semibold text-on-surface dark:text-slate-100 tabular-nums mb-1">
                    {city.humidity}%
                  </div>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">
                    {lang === 'mn' ? 'Хэвийн' : 'Normal'}
                  </p>
                </div>
              </button>

              {/* Air Pressure Card */}
              <button
                type="button"
                onClick={onOpenDetails}
                className={`text-left p-5 flex flex-col justify-between transition-colors hover:border-primary/40 cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="flex items-center gap-2 text-on-surface-variant dark:text-slate-400 mb-3">
                  <Gauge className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium">
                    {lang === 'mn' ? 'Агаарын даралт' : 'Air Pressure'}
                  </span>
                </div>
                <div>
                  <div className="text-2xl md:text-3xl font-semibold text-on-surface dark:text-slate-100 tabular-nums mb-1">
                    {city.pressureHpa}{' '}
                    <span className="text-sm font-normal text-on-surface-variant dark:text-slate-400">
                      {lang === 'mn' ? 'гПа' : 'hPa'}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">
                    {lang === 'mn' ? 'Тогтвортой' : 'Steady'}
                  </p>
                </div>
              </button>

              {/* UV Index Card */}
              <button
                type="button"
                onClick={onOpenDetails}
                className={`text-left p-5 flex flex-col justify-between transition-colors hover:border-primary/40 cursor-pointer ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="flex items-center gap-2 text-on-surface-variant dark:text-slate-400 mb-3">
                  <Sun className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                  <span className="text-xs font-medium">
                    {lang === 'mn' ? 'Хэт ягаан туяа' : 'UV Index'}
                  </span>
                </div>
                <div>
                  <div className="text-2xl md:text-3xl font-semibold text-on-surface dark:text-slate-100 tabular-nums mb-1">
                    {city.uvIndex} / 10
                  </div>
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">
                    {lang === 'mn' ? 'Бага түвшин' : 'Low'}
                  </p>
                </div>
              </button>
            </div>

            {/* Sunrise & Sunset Cards */}
            <div className="grid grid-cols-2 gap-4">
              <div
                className={`p-4 flex items-center gap-3.5 ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                  <Sunrise className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                    {lang === 'mn' ? 'Наран ургах' : 'Sunrise'}
                  </span>
                  <span className="text-lg font-bold text-on-surface dark:text-slate-100 tabular-nums">
                    {city.sunrise}
                  </span>
                </div>
              </div>

              <div
                className={`p-4 flex items-center gap-3.5 ${vibeMeta.cardClass} dark:bg-slate-900/90 dark:border-slate-800`}
              >
                <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 shrink-0">
                  <Sunset className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                    {lang === 'mn' ? 'Наран жаргах' : 'Sunset'}
                  </span>
                  <span className="text-lg font-bold text-on-surface dark:text-slate-100 tabular-nums">
                    {city.sunset}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
