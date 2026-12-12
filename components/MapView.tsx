'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Layers, LocateFixed, MapPin, Search } from 'lucide-react';
import { APP_ASSETS } from '@/lib/assets';
import {
  formatTemp,
  getAqiMeta,
  MONGOLIA_CITIES,
  VIBE_OPTIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';
import { WeatherIcon } from './WeatherIcon';

interface MapViewProps {
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenSearch: () => void;
  onOpenHome: () => void;
}

type MapLayerType = 'temp' | 'aqi' | 'wind';

export function MapView({
  selectedCityId,
  onSelectCity,
  tempUnit,
  lang,
  vibe,
  onOpenSearch,
  onOpenHome,
}: MapViewProps) {
  const [activeLayer, setActiveLayer] = useState<MapLayerType>('temp');
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];

  const selectedCity: CityWeather =
    MONGOLIA_CITIES.find((c) => c.id === selectedCityId) ?? MONGOLIA_CITIES[0];
  const aqiMeta = getAqiMeta(selectedCity.aqi);

  const cycleLayer = () => {
    setActiveLayer((prev) =>
      prev === 'temp' ? 'aqi' : prev === 'aqi' ? 'wind' : 'temp'
    );
  };

  const layerLabel =
    activeLayer === 'temp'
      ? lang === 'mn'
        ? 'Температур давхарга'
        : 'Temperature Layer'
      : activeLayer === 'aqi'
        ? lang === 'mn'
          ? 'Агаарын чанар (AQI)'
          : 'Air Quality Layer'
        : lang === 'mn'
          ? 'Салхины хурд'
          : 'Wind Layer';

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-12 space-y-5">
      {/* Map Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
          <h1 className="text-xl md:text-2xl font-bold text-on-surface dark:text-slate-100">
            {lang === 'mn' ? 'Монгол Улс — Цаг агаарын зураг' : 'Mongolia Weather Map'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800">
            {(
              [
                { id: 'temp', labelMn: 'Температур', labelEn: 'Temp' },
                { id: 'aqi', labelMn: 'AQI', labelEn: 'AQI' },
                { id: 'wind', labelMn: 'Салхи', labelEn: 'Wind' },
              ] as const
            ).map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeLayer === layer.id
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-slate-100'
                }`}
              >
                {lang === 'mn' ? layer.labelMn : layer.labelEn}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={lang === 'mn' ? 'Хайлт' : 'Search'}
            className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{lang === 'mn' ? 'Хайх' : 'Search'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Map Canvas */}
        <div className={`lg:col-span-8 relative min-h-[460px] md:min-h-[540px] overflow-hidden flex flex-col justify-between transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900 dark:border-slate-800`}>
          <Image
            src={APP_ASSETS.mongoliaWeatherMap}
            alt="Монгол Улсын цаг агаарын интерактив газрын зураг"
            fill
            sizes="(max-width: 1024px) 100vw, 66vw"
            className="object-cover opacity-90 dark:opacity-75"
            referrerPolicy="no-referrer"
          />

          {/* Interactive Weather Markers */}
          {MONGOLIA_CITIES.map((city) => {
            const isSelected = city.id === selectedCity.id;
            const cityAqi = getAqiMeta(city.aqi);

            const metricText =
              activeLayer === 'temp'
                ? `${formatTemp(city.tempC, tempUnit)} · ${
                    lang === 'mn' ? city.conditionMn : city.conditionEn
                  }`
                : activeLayer === 'aqi'
                  ? `AQI ${city.aqi} · ${lang === 'mn' ? cityAqi.labelMn : cityAqi.labelEn}`
                  : `${city.windKmh} ${lang === 'mn' ? 'км/ц' : 'km/h'} · ${
                      lang === 'mn' ? city.windDirMn : city.windDirEn
                    }`;

            return (
              <button
                key={city.id}
                type="button"
                onClick={() => onSelectCity(city.id)}
                style={{ left: `${city.mapX}%`, top: `${city.mapY}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-xl border backdrop-blur-md flex items-center gap-2 transition-transform cursor-pointer ${
                  isSelected
                    ? 'z-20 scale-105 bg-primary text-on-primary border-primary shadow-lg'
                    : 'z-10 bg-surface-container-lowest/92 dark:bg-slate-900/92 text-on-surface dark:text-slate-100 border-outline-variant/50 dark:border-slate-700 hover:scale-105 shadow-md'
                }`}
              >
                <WeatherIcon
                  condition={city.condition}
                  className={`w-4 h-4 shrink-0 ${
                    isSelected ? 'text-white' : 'text-primary dark:text-blue-400'
                  }`}
                />
                <div className="text-left">
                  <div className="text-xs font-bold leading-tight whitespace-nowrap">
                    {lang === 'mn' ? city.nameMn : city.nameEn}
                  </div>
                  <div
                    className={`text-[11px] font-medium leading-tight whitespace-nowrap tabular-nums ${
                      isSelected
                        ? 'text-blue-100'
                        : 'text-on-surface-variant dark:text-slate-400'
                    }`}
                  >
                    {metricText}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Floating Map Controls Overlay */}
          <div className="relative z-30 mt-auto p-4 flex justify-between items-end pointer-events-none">
            <button
              type="button"
              onClick={cycleLayer}
              className="bg-surface-container-lowest/92 dark:bg-slate-900/92 backdrop-blur-xl border border-outline-variant/40 dark:border-slate-700 px-4 py-2.5 rounded-2xl shadow-md pointer-events-auto flex items-center gap-2.5 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
              <span className="text-xs font-semibold text-on-surface dark:text-slate-100">
                {layerLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectCity('ulaanbaatar')}
              aria-label={lang === 'mn' ? 'Улаанбаатарт төвлөрүүлэх' : 'Center on Ulaanbaatar'}
              className="bg-surface-container-lowest/92 dark:bg-slate-900/92 backdrop-blur-xl border border-outline-variant/40 dark:border-slate-700 p-3 rounded-2xl shadow-md hover:bg-surface-container dark:hover:bg-slate-800 active:scale-95 transition-all text-on-surface dark:text-slate-100 pointer-events-auto cursor-pointer"
            >
              <LocateFixed className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Selected City Inspector Sidebar */}
        <aside className={`lg:col-span-4 p-6 flex flex-col justify-between gap-5 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}>
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-on-surface-variant dark:text-slate-400">
                  {lang === 'mn' ? selectedCity.regionMn : selectedCity.regionEn}
                </p>
                <h2 className="text-2xl font-bold text-on-surface dark:text-slate-100 mt-0.5">
                  {lang === 'mn' ? selectedCity.nameMn : selectedCity.nameEn}
                </h2>
              </div>
              <div className="p-2.5 rounded-2xl bg-primary-fixed dark:bg-blue-950 text-primary dark:text-blue-300">
                <WeatherIcon condition={selectedCity.condition} className="w-6 h-6" />
              </div>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-bold text-on-surface dark:text-slate-100 tabular-nums">
                {formatTemp(selectedCity.tempC, tempUnit)}
              </span>
              <span className="text-sm font-medium text-on-surface-variant dark:text-slate-400">
                {lang === 'mn' ? selectedCity.conditionMn : selectedCity.conditionEn}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-outline-variant/20 dark:border-slate-800">
              <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                  {lang === 'mn' ? 'Агаарын чанар' : 'Air Quality'}
                </span>
                <span className={`text-base font-bold tabular-nums ${aqiMeta.textClass}`}>
                  AQI {selectedCity.aqi}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                  {lang === 'mn' ? 'Салхи' : 'Wind'}
                </span>
                <span className="text-base font-bold text-on-surface dark:text-slate-100 tabular-nums">
                  {selectedCity.windKmh} {lang === 'mn' ? 'км/ц' : 'km/h'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                  {lang === 'mn' ? 'Чийгшил' : 'Humidity'}
                </span>
                <span className="text-base font-bold text-on-surface dark:text-slate-100 tabular-nums">
                  {selectedCity.humidity}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-xs text-on-surface-variant dark:text-slate-400 block">
                  {lang === 'mn' ? 'Үзэгдэх орчин' : 'Visibility'}
                </span>
                <span className="text-base font-bold text-on-surface dark:text-slate-100 tabular-nums">
                  {selectedCity.visibilityKm} {lang === 'mn' ? 'км' : 'km'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <p className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
                {lang === 'mn' ? 'Бүх аймгийн төвүүд' : 'Quick City Jump'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MONGOLIA_CITIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCity(c.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      c.id === selectedCity.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-surface-container'
                    }`}
                  >
                    {lang === 'mn' ? c.nameMn : c.nameEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenHome}
            className="w-full py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            {lang === 'mn'
              ? `${selectedCity.nameMn} — дэлгэрэнгүй харах`
              : `Open ${selectedCity.nameEn} Overview`}
          </button>
        </aside>
      </div>
    </div>
  );
}
