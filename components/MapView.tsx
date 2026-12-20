'use client';

import { useMemo, useState } from 'react';
import {
  Compass,
  Droplets,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Navigation,
  Search,
  Wind,
  X,
} from 'lucide-react';
import { getAqiMeta, type LiveAirStation } from '@/lib/aqi';
import { findNearestStation, type LatLngPoint } from '@/lib/geo';
import type { LiveCityWeather } from '@/lib/weather-api';
import {
  formatTemp,
  VIBE_OPTIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';
import {
  UlaanbaatarGoogleMap,
  type UbMapLayerMode,
} from './UlaanbaatarGoogleMap';
import { WeatherIcon } from './WeatherIcon';

interface MapViewProps {
  mapsApiKey: string;
  stations: LiveAirStation[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  ubWeather: CityWeather;
  isWeatherLive?: boolean;
  userLocation: LatLngPoint | null;
  userWeather: LiveCityWeather | null;
  isLocating: boolean;
  locationError: string | null;
  onLocateUser: () => void;
  onClearUserLocation: () => void;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenSearch: () => void;
  onOpenDashboard: () => void;
}

export function MapView({
  mapsApiKey,
  stations,
  selectedStationId,
  onSelectStation,
  ubWeather,
  isWeatherLive = false,
  userLocation,
  userWeather,
  isLocating,
  locationError,
  onLocateUser,
  onClearUserLocation,
  tempUnit,
  lang,
  vibe,
  onOpenSearch,
  onOpenDashboard,
}: MapViewProps) {
  const [activeLayer, setActiveLayer] = useState<UbMapLayerMode>('aqi');
  const [fitUbNonce, setFitUbNonce] = useState(0);
  const [focusUserNonce, setFocusUserNonce] = useState(0);
  const [focusStationNonce, setFocusStationNonce] = useState(0);

  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];

  const selectedStation: LiveAirStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? stations[0],
    [stations, selectedStationId]
  );

  const nearestToUser = useMemo(() => {
    if (!userLocation) return null;
    return findNearestStation(userLocation, stations);
  }, [userLocation, stations]);

  const activeAqiStation = nearestToUser?.station ?? selectedStation;
  const aqiMeta = getAqiMeta(activeAqiStation.aqi);

  const displayTempC = userWeather
    ? userWeather.tempC
    : isWeatherLive
      ? ubWeather.tempC
      : selectedStation.tempC ?? ubWeather.tempC;

  const displayFeelsLikeC = userWeather
    ? userWeather.feelsLikeC
    : ubWeather.feelsLikeC;

  const displayCondition = userWeather
    ? userWeather.condition
    : ubWeather.condition;

  const displayConditionLabel = userWeather
    ? lang === 'mn'
      ? userWeather.conditionMn
      : userWeather.conditionEn
    : lang === 'mn'
      ? ubWeather.conditionMn
      : ubWeather.conditionEn;

  const displayWindMs = userWeather
    ? Math.round((userWeather.windKmh / 3.6) * 10) / 10
    : isWeatherLive
      ? Math.round((ubWeather.windKmh / 3.6) * 10) / 10
      : selectedStation.windMs ?? Math.round((ubWeather.windKmh / 3.6) * 10) / 10;

  const displayWindDir = userWeather
    ? lang === 'mn'
      ? userWeather.windDirMn
      : userWeather.windDirEn
    : lang === 'mn'
      ? isWeatherLive
        ? ubWeather.windDirMn
        : selectedStation.windDirMn ?? ubWeather.windDirMn
      : isWeatherLive
        ? ubWeather.windDirEn
        : selectedStation.windDirEn ?? ubWeather.windDirEn;

  const displayHumidity = userWeather
    ? userWeather.humidity
    : isWeatherLive
      ? ubWeather.humidity
      : selectedStation.humidity ?? ubWeather.humidity;

  const cycleLayer = () => {
    setActiveLayer((prev) =>
      prev === 'aqi' ? 'temp' : prev === 'temp' ? 'wind' : 'aqi'
    );
  };

  const layerLabel =
    activeLayer === 'aqi'
      ? lang === 'mn'
        ? 'Агаарын бохирдол'
        : 'Air Pollution'
      : activeLayer === 'temp'
        ? lang === 'mn'
          ? 'Температур'
          : 'Temp'
        : lang === 'mn'
          ? 'Салхи'
          : 'Wind';

  const handleSelectStationAndPan = (stationId: string) => {
    onSelectStation(stationId);
    setFocusStationNonce((n) => n + 1);
  };

  const handleLocateClick = () => {
    if (userLocation) {
      setFocusUserNonce((n) => n + 1);
    }
    onLocateUser();
  };

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-4 md:px-6 pt-3 md:pt-5 pb-24 md:pb-12 space-y-3.5 md:space-y-5">
      {/* Compact Header Bar — keeps map above the fold on mobile (Visual Hierarchy & Hick's Law) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <MapPin
              className="w-5 h-5 text-primary dark:text-blue-400 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl md:text-2xl font-bold text-on-surface dark:text-slate-100 leading-tight truncate">
                {lang === 'mn'
                  ? 'Улаанбаатар — Амьд зураг'
                  : 'Ulaanbaatar Live Map'}
              </h1>
              <p className="hidden sm:block text-xs text-on-surface-variant dark:text-slate-400">
                {lang === 'mn'
                  ? `${stations.length} станц · Температур, агаарын бохирдол, салхи`
                  : `${stations.length} stations · Temp, Air Pollution & Wind`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={lang === 'mn' ? 'Хайх' : 'Search'}
            className="hidden sm:flex lg:hidden items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 cursor-pointer shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{lang === 'mn' ? 'Хайх' : 'Search'}</span>
          </button>
        </div>

        {/* Controls: full-width 3-segment toggle on mobile (Fitts's Law >=44px) */}
        <div className="flex items-center gap-2">
          {/* Desktop Locate button */}
          <button
            type="button"
            onClick={handleLocateClick}
            disabled={isLocating}
            className="hidden lg:flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <LocateFixed
              className={`w-3.5 h-3.5 ${isLocating ? 'animate-pulse' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isLocating
                ? lang === 'mn'
                  ? 'Тодорхойлж байна...'
                  : 'Locating...'
                : lang === 'mn'
                  ? 'Миний байршил'
                  : 'My Location'}
            </span>
          </button>

          {userLocation && (
            <button
              type="button"
              onClick={onClearUserLocation}
              aria-label={lang === 'mn' ? 'Байршил цэвэрлэх' : 'Clear location'}
              className="hidden lg:flex items-center gap-1 min-h-[40px] px-2.5 py-2 rounded-xl bg-surface-container-low dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-700 text-xs font-medium text-on-surface-variant dark:text-slate-300 hover:text-on-surface cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'mn' ? 'Цэвэрлэх' : 'Clear'}</span>
            </button>
          )}

          {/* Layer Segmented Control */}
          <div className="grid grid-cols-3 lg:flex items-center gap-1 p-1 rounded-xl bg-surface-container-low dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 w-full lg:w-auto">
            {(
              [
                { id: 'aqi', labelMn: 'Бохирдол', labelEn: 'Pollution' },
                { id: 'temp', labelMn: 'Температур', labelEn: 'Temp' },
                { id: 'wind', labelMn: 'Салхи', labelEn: 'Wind' },
              ] as const
            ).map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className={`min-h-[40px] lg:min-h-[34px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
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
            className="hidden lg:flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-100 hover:bg-surface-container-low transition-colors cursor-pointer whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
            <span>{lang === 'mn' ? 'Хайх' : 'Search'}</span>
          </button>
        </div>
      </div>

      {locationError && (
        <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>{locationError}</span>
          <button
            type="button"
            onClick={onClearUserLocation}
            className="font-semibold underline cursor-pointer shrink-0 min-h-[36px] px-1"
          >
            {lang === 'mn' ? 'Хаах' : 'Dismiss'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
        {/* Interactive Google Map Canvas zoomed into Ulaanbaatar */}
        <div className="lg:col-span-8 flex flex-col gap-2.5">
          <div
            className={`relative h-[46vh] min-h-[320px] max-h-[420px] lg:h-full lg:min-h-[580px] lg:max-h-none overflow-hidden transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <UlaanbaatarGoogleMap
              apiKey={mapsApiKey}
              stations={stations}
              selectedStationId={selectedStation.id}
              onSelectStation={onSelectStation}
              layerMode={activeLayer}
              tempUnit={tempUnit}
              lang={lang}
              ubTempC={ubWeather.tempC}
              ubWindKmh={ubWeather.windKmh}
              ubWindDirMn={ubWeather.windDirMn}
              ubWindDirEn={ubWeather.windDirEn}
              isWeatherLive={isWeatherLive}
              userLocation={userLocation}
              userWeather={userWeather}
              fitUbNonce={fitUbNonce}
              focusUserNonce={focusUserNonce}
              focusStationNonce={focusStationNonce}
              className="w-full h-full"
            />

            {/* Desktop Floating Controls */}
            <div className="hidden lg:flex absolute bottom-4 left-4 right-14 items-end justify-between gap-2 pointer-events-none z-10">
              <button
                type="button"
                onClick={cycleLayer}
                className="bg-surface-container-lowest/95 dark:bg-slate-900/95 backdrop-blur-md border border-outline-variant/40 dark:border-slate-700 px-3.5 py-2 rounded-xl shadow-md pointer-events-auto flex items-center gap-2 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Layers
                  className="w-4 h-4 text-primary dark:text-blue-400"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-on-surface dark:text-slate-100">
                  {layerLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFitUbNonce((n) => n + 1)}
                className="bg-surface-container-lowest/95 dark:bg-slate-900/95 backdrop-blur-md border border-outline-variant/40 dark:border-slate-700 px-3 py-2 rounded-xl shadow-md pointer-events-auto flex items-center gap-1.5 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-on-surface dark:text-slate-100 cursor-pointer"
              >
                <Maximize2
                  className="w-3.5 h-3.5 text-primary dark:text-blue-400"
                  aria-hidden="true"
                />
                <span>{lang === 'mn' ? 'Бүх УБ' : 'All UB'}</span>
              </button>
            </div>
          </div>

          {/* Mobile Thumb-Zone Action Row (Fitts's Law: >=46px targets directly under map) */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={handleLocateClick}
              disabled={isLocating}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-blue-600 active:bg-blue-700 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <LocateFixed
                className={`w-4 h-4 shrink-0 ${isLocating ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
              <span>
                {isLocating
                  ? lang === 'mn'
                    ? 'Хайж байна...'
                    : 'Locating...'
                  : lang === 'mn'
                    ? 'Миний байршил'
                    : 'My Location'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFitUbNonce((n) => n + 1)}
              className="min-h-[46px] px-4 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/40 dark:border-slate-700 text-on-surface dark:text-slate-100 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Maximize2
                className="w-4 h-4 text-primary dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <span>{lang === 'mn' ? 'Бүх УБ' : 'All UB'}</span>
            </button>

            {userLocation && (
              <button
                type="button"
                onClick={onClearUserLocation}
                aria-label={lang === 'mn' ? 'Байршил цэвэрлэх' : 'Clear location'}
                className="min-w-[46px] min-h-[46px] rounded-xl bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Summary & UB Station Selector (Miller's Law: clear 3-metric chunking) */}
        <aside
          className={`lg:col-span-4 p-4 md:p-6 flex flex-col justify-between gap-4 md:gap-5 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
        >
          <div className="space-y-4">
            {/* Active location header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-primary dark:text-blue-400 flex items-center gap-1">
                  {userLocation ? (
                    <>
                      <Navigation className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'mn' ? 'Миний байршилаар' : 'Your Location'}
                      </span>
                    </>
                  ) : (
                    <span className="truncate">
                      {lang === 'mn'
                        ? selectedStation.districtMn
                        : selectedStation.districtEn}
                    </span>
                  )}
                </p>
                <h2 className="text-xl md:text-2xl font-bold text-on-surface dark:text-slate-100 mt-0.5 leading-snug truncate">
                  {userLocation
                    ? lang === 'mn'
                      ? nearestToUser?.station.nameMn ?? 'Улаанбаатар'
                      : nearestToUser?.station.nameEn ?? 'Ulaanbaatar'
                    : lang === 'mn'
                      ? selectedStation.nameMn
                      : selectedStation.nameEn}
                </h2>
                {userLocation && nearestToUser && (
                  <p className="text-[11px] text-on-surface-variant dark:text-slate-400 mt-0.5 tabular-nums">
                    {lang === 'mn'
                      ? `Ойрхон станц: ${nearestToUser.distanceKm.toFixed(1)} км`
                      : `Nearest station: ${nearestToUser.distanceKm.toFixed(1)} km`}
                  </p>
                )}
              </div>
              <div className="p-2.5 rounded-2xl bg-primary-fixed dark:bg-blue-950 text-primary dark:text-blue-300 shrink-0">
                <WeatherIcon condition={displayCondition} className="w-6 h-6" />
              </div>
            </div>

            {/* Scannable 3-column key metrics strip (Miller's Law) */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-outline-variant/20 dark:border-slate-800">
              <div className="p-2.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-[11px] text-on-surface-variant dark:text-slate-400 block">
                  {lang === 'mn' ? 'Хэм' : 'Temp'}
                </span>
                <span className="text-xl font-bold text-on-surface dark:text-slate-100 tabular-nums leading-tight mt-0.5 block">
                  {formatTemp(displayTempC, tempUnit)}
                </span>
                <span className="text-[10px] text-on-surface-variant dark:text-slate-400 truncate block">
                  {displayConditionLabel}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-[11px] text-on-surface-variant dark:text-slate-400 block truncate">
                  {lang === 'mn' ? 'Бохирдол' : 'Pollution'}
                </span>
                <span className={`text-xl font-bold tabular-nums leading-tight mt-0.5 block ${aqiMeta.textClass}`}>
                  {activeAqiStation.aqi}
                </span>
                <span className="text-[10px] text-on-surface-variant dark:text-slate-400 truncate block">
                  {lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-surface-container-low dark:bg-slate-800/70">
                <span className="text-[11px] text-on-surface-variant dark:text-slate-400 flex items-center gap-1">
                  <Wind className="w-3 h-3 text-primary dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <span>{lang === 'mn' ? 'Салхи' : 'Wind'}</span>
                </span>
                <span className="text-xl font-bold text-on-surface dark:text-slate-100 tabular-nums leading-tight mt-0.5 block">
                  {displayWindMs}
                  <span className="text-[10px] font-medium ml-0.5">
                    {lang === 'mn' ? 'м/с' : 'm/s'}
                  </span>
                </span>
                <span className="text-[10px] text-on-surface-variant dark:text-slate-400 truncate block">
                  {displayWindDir}
                </span>
              </div>
            </div>

            {/* Quiet secondary unboxed metadata row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant dark:text-slate-400 px-0.5 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <span>{lang === 'mn' ? 'Мэдрэгдэх' : 'Feels'}</span>
                <strong className="text-on-surface dark:text-slate-200">
                  {formatTemp(displayFeelsLikeC, tempUnit)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
                <strong className="text-on-surface dark:text-slate-200">
                  {displayHumidity}%
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
                <strong className="text-on-surface dark:text-slate-200">
                  {userWeather ? userWeather.pressureHpa : ubWeather.pressureHpa} hPa
                </strong>
              </span>
            </div>

            {/* All UB Stations: horizontal snap rail on mobile, clean wrap grid on desktop */}
            <div className="space-y-2 pt-3 border-t border-outline-variant/20 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
                  {lang === 'mn' ? 'УБ-ын бүх станц' : 'All UB Stations'}
                </p>
                <span className="text-[11px] text-on-surface-variant dark:text-slate-500 tabular-nums">
                  {lang === 'mn' ? `${stations.length} станц` : `${stations.length} total`}
                </span>
              </div>
              <div className="flex lg:flex-wrap gap-2 overflow-x-auto lg:overflow-y-auto lg:max-h-[192px] snap-x snap-mandatory lg:snap-none scrollbar-none pb-1 -mx-1 px-1">
                {stations.map((station) => {
                  const sMeta = getAqiMeta(station.aqi);
                  const isActive = station.id === selectedStation.id;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => handleSelectStationAndPan(station.id)}
                      className={`snap-start min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
                        isActive
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-surface-container'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${sMeta.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{lang === 'mn' ? station.nameMn : station.nameEn}</span>
                      <span className="opacity-80 tabular-nums">{station.aqi}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenDashboard}
            className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container active:scale-[0.99] transition-all cursor-pointer"
          >
            {lang === 'mn'
              ? 'Хяналтын самбар руу буцах'
              : 'Back to Air Dashboard'}
          </button>
        </aside>
      </div>
    </div>
  );
}
