'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Clock,
  Droplets,
  ExternalLink,
  Flame,
  Leaf,
  MapPin,
  Megaphone,
  RefreshCw,
  Search,
  ShoppingBag,
  Wind,
} from 'lucide-react';
import { isSafeHttpUrl, isSafeImageUrl, type AdCampaign } from '@/lib/ads';
import { APP_ASSETS } from '@/lib/assets';
import type { AirApiResponse, AqiLevelKey, LiveAirStation } from '@/lib/aqi';
import { db } from '@/lib/firebase';
import {
  AQI_LEVELS,
  formatTemp,
  getAqiMeta,
  MONGOLIA_CITIES,
  RECOMMENDED_PRODUCTS,
  VIBE_OPTIONS,
  type LangCode,
  type ProductItem,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';
import { AirHistoryMiniChart } from './AirHistoryMiniChart';

interface WebDashboardViewProps {
  stations: LiveAirStation[];
  airData: AirApiResponse | null;
  isAirLoading: boolean;
  airError: string | null;
  onRefreshAir: () => void;
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  tempUnit: TempUnit;
  lang: LangCode;
  vibe: VibeId;
  onOpenProducts: (product?: ProductItem) => void;
  onOpenSearch: () => void;
  onOpenHomeView: () => void;
}

type MapFilterMode = 'all' | 'elevated' | 'clean';

function formatUpdatedClock(iso: string | undefined): string {
  if (!iso) return '--:--';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function WebDashboardView({
  stations,
  airData,
  isAirLoading,
  airError,
  onRefreshAir,
  selectedStationId,
  onSelectStation,
  tempUnit,
  lang,
  vibe,
  onOpenProducts,
  onOpenSearch,
  onOpenHomeView,
}: WebDashboardViewProps) {
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const [stationQuery, setStationQuery] = useState('');
  const [mapFilter, setMapFilter] = useState<MapFilterMode>('all');
  const [activeAds, setActiveAds] = useState<AdCampaign[]>([]);
  const [brokenAdImages, setBrokenAdImages] = useState<Record<string, boolean>>({});
  const viewedAdIdsRef = useRef<Set<string>>(new Set());

  const ubWeather = MONGOLIA_CITIES[0];

  const selectedStation: LiveAirStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? stations[0],
    [stations, selectedStationId]
  );

  const filteredStations = useMemo(() => {
    const q = stationQuery.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter(
      (s) =>
        s.nameMn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.districtMn.toLowerCase().includes(q) ||
        s.districtEn.toLowerCase().includes(q)
    );
  }, [stations, stationQuery]);

  const cleanestStations = useMemo(() => {
    if (airData?.cleanest3 && airData.cleanest3.length > 0) {
      return airData.cleanest3;
    }
    return [...stations].sort((a, b) => a.aqi - b.aqi).slice(0, 3);
  }, [airData, stations]);

  const pollutedStations = useMemo(() => {
    if (airData?.polluted3 && airData.polluted3.length > 0) {
      return airData.polluted3;
    }
    return [...stations].sort((a, b) => b.aqi - a.aqi).slice(0, 3);
  }, [airData, stations]);

  const mapPins = useMemo(() => {
    if (mapFilter === 'clean') {
      return stations.filter((s) => s.aqi <= 100);
    }
    if (mapFilter === 'elevated') {
      return stations.filter((s) => s.aqi > 100);
    }
    return stations;
  }, [stations, mapFilter]);

  const cityAvgAqi =
    airData?.avgAqi ??
    (stations.length > 0
      ? Math.round(stations.reduce((sum, s) => sum + s.aqi, 0) / stations.length)
      : 0);
  const cityAvgMeta = getAqiMeta(cityAvgAqi);

  const aqiMeta = getAqiMeta(selectedStation.aqi);
  const activeLevelIndex = AQI_LEVELS.findIndex((lvl) => lvl.key === aqiMeta.key);
  const lastUpdated = formatUpdatedClock(airData?.updatedAt);

  useEffect(() => {
    let active = true;
    const adsQuery = query(
      collection(db, 'ads'),
      where('active', '==', true),
      limit(10)
    );
    getDocs(adsQuery)
      .then((snap) => {
        if (!active) return;
        const rows: AdCampaign[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Partial<AdCampaign>;
          if (
            typeof data.partner === 'string' &&
            typeof data.title === 'string' &&
            typeof data.link === 'string' &&
            isSafeHttpUrl(data.link)
          ) {
            rows.push({
              id: docSnap.id,
              partner: data.partner,
              title: data.title,
              imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
              link: data.link,
              levels: Array.isArray(data.levels)
                ? (data.levels as AqiLevelKey[])
                : [],
              active: data.active === true,
              views: typeof data.views === 'number' ? data.views : 0,
              clicks: typeof data.clicks === 'number' ? data.clicks : 0,
              createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
            });
          }
        });
        setActiveAds(rows);
      })
      .catch(() => {
        // Ignore non-critical ad query failure
      });
    return () => {
      active = false;
    };
  }, []);

  const featuredAd = useMemo(() => {
    if (activeAds.length === 0) return null;
    const matching = activeAds.filter(
      (ad) => ad.levels.length === 0 || ad.levels.includes(cityAvgMeta.key)
    );
    return matching[0] ?? activeAds[0] ?? null;
  }, [activeAds, cityAvgMeta.key]);

  useEffect(() => {
    if (!featuredAd) return;
    if (viewedAdIdsRef.current.has(featuredAd.id)) return;
    viewedAdIdsRef.current.add(featuredAd.id);
    updateDoc(doc(db, 'ads', featuredAd.id), {
      views: increment(1),
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore non-critical view increment failure
    });
  }, [featuredAd]);

  const handleAdClick = (ad: AdCampaign) => {
    updateDoc(doc(db, 'ads', ad.id), {
      clicks: increment(1),
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Ignore non-critical click increment failure
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-12 space-y-6">
      {/* Contextual Dashboard Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-outline-variant/20 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-fixed dark:bg-blue-950 text-primary dark:text-blue-300 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-on-surface dark:text-slate-100 leading-tight">
              {lang === 'mn'
                ? 'Улаанбаатарын агаарын бохирдлын хяналт'
                : 'Ulaanbaatar Air Quality & Weather Monitor'}
            </h1>
            <p className="text-xs text-on-surface-variant dark:text-slate-400">
              {lang === 'mn'
                ? `Улаанбаатар хот, Монгол Улс · ${selectedStation.nameMn}`
                : `Ulaanbaatar, Mongolia · ${selectedStation.nameEn}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 text-xs font-semibold text-on-surface dark:text-slate-200 hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
            <span>{lang === 'mn' ? 'Хот солих' : 'Switch City'}</span>
          </button>

          <button
            type="button"
            onClick={onRefreshAir}
            disabled={isAirLoading}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 text-xs font-medium text-on-surface dark:text-slate-200 hover:bg-surface-container-high dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Clock className="w-3.5 h-3.5 text-outline" aria-hidden="true" />
            <span className="tabular-nums">
              {lang === 'mn' ? `Шинэчлэгдсэн: ${lastUpdated}` : `Updated: ${lastUpdated}`}
            </span>
            <RefreshCw
              className={`w-3.5 h-3.5 text-primary dark:text-blue-400 ${
                isAirLoading ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {airError && (
        <div className="p-3.5 rounded-xl bg-error-container/60 dark:bg-red-950/50 border border-error/30 text-xs text-on-error-container dark:text-red-200 flex items-center justify-between gap-3">
          <span>
            {lang === 'mn'
              ? `Агаарын чанарын мэдээлэл шинэчлэхэд алдаа гарлаа: ${airError}`
              : `Unable to refresh air quality feed: ${airError}`}
          </span>
          <button
            type="button"
            onClick={onRefreshAir}
            className="font-semibold underline cursor-pointer shrink-0"
          >
            {lang === 'mn' ? 'Дахин оролдох' : 'Retry'}
          </button>
        </div>
      )}

      {/* 12-Column Stitch Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (3 cols): Stations List, Cleanest 3 & Most Polluted 3 */}
        <section className="lg:col-span-3 flex flex-col gap-6">
          <div
            className={`p-5 flex flex-col gap-4 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-on-surface dark:text-slate-100">
                {lang === 'mn' ? 'Станцууд' : 'Stations'}
              </h2>
              <span className="text-xs font-medium text-on-surface-variant dark:text-slate-400 tabular-nums">
                {lang === 'mn' ? `Бүгд (${stations.length})` : `All (${stations.length})`}
              </span>
            </div>

            <div className="relative">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={stationQuery}
                onChange={(e) => setStationQuery(e.target.value)}
                placeholder={lang === 'mn' ? 'Станц хайх...' : 'Search stations...'}
                aria-label={lang === 'mn' ? 'Станц хайх' : 'Search stations'}
                className="w-full bg-surface-container-low dark:bg-slate-800/70 border border-outline-variant/35 dark:border-slate-700 rounded-lg pl-9 pr-3 py-2 text-sm text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredStations.length === 0 ? (
                <div className="py-8 text-center text-sm text-on-surface-variant dark:text-slate-400">
                  {lang === 'mn' ? 'Тохирох станц олдсонгүй.' : 'No matching stations found.'}
                </div>
              ) : (
                filteredStations.map((station) => {
                  const meta = getAqiMeta(station.aqi);
                  const isSelected = station.id === selectedStation.id;
                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => onSelectStation(station.id)}
                      className={`w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary-fixed/45 dark:bg-blue-950/60 border-primary/35 dark:border-blue-700'
                          : 'bg-transparent border-transparent hover:bg-surface-container-low dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-on-surface dark:text-slate-100 truncate">
                          {lang === 'mn' ? station.nameMn : station.nameEn}
                        </p>
                        <p className="text-xs text-on-surface-variant dark:text-slate-400 truncate">
                          {lang === 'mn' ? station.districtMn : station.districtEn}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold tabular-nums shrink-0 ${meta.badgeClass}`}
                      >
                        {station.aqi}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Cleanest 3 Stations Card */}
          <div
            className={`p-5 flex flex-col gap-3 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <h3 className="text-base font-semibold text-on-surface dark:text-slate-100">
              {lang === 'mn' ? 'Хамгийн цэвэр 3 станц' : 'Top 3 Cleanest Stations'}
            </h3>
            <div className="flex flex-col gap-2">
              {cleanestStations.map((station) => {
                const meta = getAqiMeta(station.aqi);
                const isSelected = station.id === selectedStation.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => onSelectStation(station.id)}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700'
                        : 'bg-surface-container-low dark:bg-slate-800/60 border-transparent hover:border-outline-variant/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Leaf
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-on-surface dark:text-slate-100 truncate">
                        {lang === 'mn' ? station.nameMn : station.nameEn}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${meta.textClass}`}
                    >
                      {station.aqi} ({lang === 'mn' ? meta.labelMn : meta.labelEn})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Most Polluted 3 Stations Card */}
          <div
            className={`p-5 flex flex-col gap-3 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <h3 className="text-base font-semibold text-on-surface dark:text-slate-100">
              {lang === 'mn' ? 'Хамгийн бохир 3 станц' : 'Top 3 Most Polluted'}
            </h3>
            <div className="flex flex-col gap-2">
              {pollutedStations.map((station) => {
                const meta = getAqiMeta(station.aqi);
                const isSelected = station.id === selectedStation.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => onSelectStation(station.id)}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-error-container/50 dark:bg-red-950/50 border-error/40 dark:border-red-700'
                        : 'bg-surface-container-low dark:bg-slate-800/60 border-transparent hover:border-outline-variant/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Flame
                        className={`w-4 h-4 shrink-0 ${meta.textClass}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-on-surface dark:text-slate-100 truncate">
                        {lang === 'mn' ? station.nameMn : station.nameEn}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${meta.textClass}`}
                    >
                      {station.aqi} ({lang === 'mn' ? meta.labelMn : meta.labelEn})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* CENTER COLUMN (6 cols): Main AQI, 24h Mini-Chart & Silver Map */}
        <section className="lg:col-span-6 flex flex-col gap-6">
          {/* Hero AQI & Weather Metrics Card */}
          <div
            className={`overflow-hidden flex flex-col transition-all ${vibeMeta.heroFrameClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            {/* Vibe Atmospheric Scene Strip */}
            <div className="relative w-full h-36 overflow-hidden">
              <Image
                src={vibeMeta.artwork}
                alt={vibeMeta.title}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
              <div className="absolute top-3 left-4 bg-black/55 backdrop-blur-md text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg">
                {vibeMeta.title}
              </div>
              <button
                type="button"
                onClick={onOpenHomeView}
                className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white text-left cursor-pointer group"
              >
                <div>
                  <p className="text-xs text-white/80">
                    {lang === 'mn' ? selectedStation.nameMn : selectedStation.nameEn}
                  </p>
                  <p className="text-sm font-medium text-white group-hover:underline">
                    {lang === 'mn' ? ubWeather.conditionMn : ubWeather.conditionEn}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold tabular-nums">
                    {formatTemp(selectedStation.tempC ?? ubWeather.tempC, tempUnit)}
                  </span>
                </div>
              </button>
            </div>

            <div className="p-6 md:p-7 flex flex-col gap-6">
              <div className="flex flex-wrap justify-between items-start gap-4">
                <div>
                  <p className="text-xs font-medium text-on-surface-variant dark:text-slate-400 tracking-wide">
                    {lang === 'mn'
                      ? `Агаарын чанарын индекс · ${selectedStation.nameMn}`
                      : `Air Quality Index · ${selectedStation.nameEn}`}
                  </p>
                  <div className="flex items-baseline gap-3 mt-1">
                    <span
                      className={`text-5xl font-bold tracking-tight tabular-nums ${aqiMeta.textClass}`}
                    >
                      {selectedStation.aqi}
                    </span>
                    <span className={`text-base font-semibold ${aqiMeta.textClass}`}>
                      {lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs text-on-surface-variant dark:text-slate-400">
                    {lang === 'mn' ? 'Хотын дундаж AQI' : 'City Avg AQI'}
                  </p>
                  <div className="flex items-baseline justify-end gap-2 mt-1">
                    <span className={`text-2xl font-bold tabular-nums ${cityAvgMeta.textClass}`}>
                      {cityAvgAqi}
                    </span>
                    <span className={`text-xs font-semibold ${cityAvgMeta.textClass}`}>
                      {lang === 'mn' ? cityAvgMeta.labelMn : cityAvgMeta.labelEn}
                    </span>
                  </div>
                </div>
              </div>

              {/* Secondary Metrics Row */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-outline-variant/15 dark:border-slate-800">
                <div className="flex flex-col">
                  <span className="text-xs text-on-surface-variant dark:text-slate-400">
                    {selectedStation.pm25 !== undefined
                      ? 'PM2.5'
                      : lang === 'mn'
                        ? 'Идэвхтэй станц'
                        : 'Active Stations'}
                  </span>
                  <span className="text-base md:text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                    {selectedStation.pm25 !== undefined
                      ? `${selectedStation.pm25} ${lang === 'mn' ? 'мкг/м³' : 'µg/m³'}`
                      : `${stations.length}`}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-on-surface-variant dark:text-slate-400 flex items-center gap-1">
                    <Wind className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
                    <span>{lang === 'mn' ? 'Салхи' : 'Wind'}</span>
                  </span>
                  <span className="text-base md:text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                    {selectedStation.windMs ?? Math.round((ubWeather.windKmh / 3.6) * 10) / 10}{' '}
                    {lang === 'mn' ? 'м/с' : 'm/s'}{' '}
                    <span className="text-xs font-normal text-on-surface-variant dark:text-slate-400">
                      (
                      {lang === 'mn'
                        ? selectedStation.windDirMn ?? ubWeather.windDirMn
                        : selectedStation.windDirEn ?? ubWeather.windDirEn}
                      )
                    </span>
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs text-on-surface-variant dark:text-slate-400 flex items-center gap-1">
                    <Droplets
                      className="w-3.5 h-3.5 text-primary dark:text-blue-400"
                      aria-hidden="true"
                    />
                    <span>{lang === 'mn' ? 'Чийгшил' : 'Humidity'}</span>
                  </span>
                  <span className="text-base md:text-lg font-semibold text-on-surface dark:text-slate-100 mt-1 tabular-nums">
                    {selectedStation.humidity ?? ubWeather.humidity}%
                  </span>
                </div>
              </div>

              {/* 6-Level AQI Color Scale Bar */}
              <div className="flex flex-col gap-2 pt-2">
                <div className="grid grid-cols-6 gap-1 text-[11px] text-on-surface-variant dark:text-slate-400">
                  {AQI_LEVELS.map((lvl, idx) => (
                    <span
                      key={lvl.key}
                      className={`truncate ${
                        idx === activeLevelIndex
                          ? 'font-bold text-on-surface dark:text-slate-100'
                          : ''
                      } ${idx === 5 ? 'text-right' : idx === 0 ? 'text-left' : 'text-center'}`}
                    >
                      {lang === 'mn' ? lvl.shortMn : lvl.shortEn}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-6 h-3 rounded-lg overflow-hidden gap-1">
                  {AQI_LEVELS.map((lvl, idx) => (
                    <div
                      key={lvl.key}
                      className={`${lvl.barClass} relative transition-opacity ${
                        idx === activeLevelIndex
                          ? 'ring-2 ring-on-surface dark:ring-white ring-offset-1 opacity-100'
                          : 'opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 24-Hour Average AQI History Mini-Chart */}
          <AirHistoryMiniChart
            history={airData?.history ?? []}
            avgAqi={cityAvgAqi}
            lang={lang}
            vibe={vibe}
            isLoading={isAirLoading}
          />

          {/* Silver Style Map Container */}
          <div
            className={`p-5 flex flex-col gap-4 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h3 className="text-lg font-semibold text-on-surface dark:text-slate-100">
                {lang === 'mn' ? 'Бодит газрын зураг' : 'Live Station Map'}
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-surface-container-low dark:bg-slate-800">
                {(
                  [
                    { id: 'all', labelMn: 'Бүгд', labelEn: 'All' },
                    { id: 'elevated', labelMn: 'Бохирдолтой', labelEn: 'Elevated' },
                    { id: 'clean', labelMn: 'Цэвэр', labelEn: 'Clean' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMapFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      mapFilter === tab.id
                        ? 'bg-surface-container-lowest dark:bg-slate-900 text-on-surface dark:text-slate-100 shadow-sm'
                        : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-slate-200'
                    }`}
                  >
                    {lang === 'mn' ? tab.labelMn : tab.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full h-[340px] rounded-xl overflow-hidden border border-outline-variant/25 dark:border-slate-800 bg-surface-container">
              <Image
                src={APP_ASSETS.ulaanbaatarSilverMap}
                alt="Улаанбаатар хотын агаарын чанарын станцуудын газрын зураг"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover grayscale contrast-110 opacity-95 dark:opacity-80"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/15 via-transparent to-transparent pointer-events-none" />

              {mapPins.map((station) => {
                const meta = getAqiMeta(station.aqi);
                const isSelected = station.id === selectedStation.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => onSelectStation(station.id)}
                    style={{ left: `${station.mapX}%`, top: `${station.mapY}%` }}
                    title={`${lang === 'mn' ? station.nameMn : station.nameEn} · AQI ${station.aqi}`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full border flex items-center gap-1.5 text-xs font-semibold tabular-nums transition-transform cursor-pointer ${
                      isSelected
                        ? 'z-20 scale-110 bg-on-surface text-surface border-on-surface shadow-md dark:bg-white dark:text-slate-950'
                        : 'z-10 bg-surface/95 dark:bg-slate-900/95 text-on-surface dark:text-slate-100 border-outline-variant/60 dark:border-slate-700 hover:scale-105'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
                      aria-hidden="true"
                    />
                    <span>{station.aqi}</span>
                  </button>
                );
              })}

              {/* Selected Station Map Caption */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 pointer-events-none">
                <div className="bg-surface/92 dark:bg-slate-900/92 backdrop-blur-md border border-outline-variant/40 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-on-surface dark:text-slate-100 flex items-center gap-2 pointer-events-auto">
                  <span className="font-semibold">
                    {lang === 'mn' ? selectedStation.nameMn : selectedStation.nameEn}
                  </span>
                  <span aria-hidden="true" className="text-outline">
                    ·
                  </span>
                  <span className="text-on-surface-variant dark:text-slate-400 tabular-nums">
                    AQI {selectedStation.aqi} ({lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (3 cols): Advisory & Recommended Products */}
        <section className="lg:col-span-3 flex flex-col gap-6">
          {/* Health Warnings & Advisory */}
          <div
            className={`p-5 flex flex-col gap-3.5 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`w-5 h-5 shrink-0 ${aqiMeta.textClass}`}
                aria-hidden="true"
              />
              <h3 className="text-base font-semibold text-on-surface dark:text-slate-100">
                {lang === 'mn' ? 'Эрүүл мэндийн анхааруулга' : 'Health Advisory'}
              </h3>
            </div>
            <p className="text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
              {lang === 'mn' ? aqiMeta.advisoryMn : aqiMeta.advisoryEn}
            </p>
            <div className="p-3 rounded-lg bg-surface-container-low dark:bg-slate-800/70 border border-error/25 dark:border-red-800/50">
              <p className="text-xs font-medium text-on-surface dark:text-slate-200 leading-relaxed">
                {lang === 'mn' ? aqiMeta.riskGroupMn : aqiMeta.riskGroupEn}
              </p>
            </div>
          </div>

          {/* Partner Sponsored Ad Card (from Firestore ads) */}
          {featuredAd && isSafeHttpUrl(featuredAd.link) && (
            <div
              className={`p-5 flex flex-col gap-3 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary dark:text-blue-400">
                  {lang === 'mn' ? 'Түншийн санал' : 'Partner Offer'}
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400 truncate">
                  {featuredAd.partner}
                </span>
              </div>

              <a
                href={featuredAd.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleAdClick(featuredAd)}
                className="group flex flex-col gap-3 rounded-xl bg-surface-container-low dark:bg-slate-800/60 p-3 border border-outline-variant/20 dark:border-slate-700 hover:border-primary/40 transition-colors"
              >
                {isSafeImageUrl(featuredAd.imageUrl) &&
                !brokenAdImages[featuredAd.id] ? (
                  <div className="relative w-full aspect-[4/3] rounded-lg overflow-hidden bg-surface dark:bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featuredAd.imageUrl}
                      alt={featuredAd.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenAdImages((prev) => ({
                          ...prev,
                          [featuredAd.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className="w-full aspect-[4/3] rounded-lg bg-gradient-to-br from-primary-fixed/60 to-surface-container dark:from-blue-950/60 dark:to-slate-800 flex items-center justify-center">
                    <Megaphone
                      className="w-8 h-8 text-primary dark:text-blue-400"
                      aria-hidden="true"
                    />
                  </div>
                )}

                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-on-surface dark:text-slate-100 leading-snug group-hover:text-primary dark:group-hover:text-blue-300 transition-colors">
                    {featuredAd.title}
                  </p>
                  <ExternalLink
                    className="w-4 h-4 text-outline group-hover:text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                </div>
              </a>
            </div>
          )}

          {/* Recommended Products */}
          <div
            className={`p-5 flex flex-col gap-4 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
          >
            <div className="flex justify-between items-center">
              <h3 className="text-base font-semibold text-on-surface dark:text-slate-100">
                {lang === 'mn' ? 'Санал болгох бараа' : 'Recommended Gear'}
              </h3>
              <button
                type="button"
                onClick={() => onOpenProducts()}
                className="text-xs font-semibold text-primary dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{lang === 'mn' ? 'Бүгд' : 'View all'}</span>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {RECOMMENDED_PRODUCTS.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onOpenProducts(product)}
                  className="w-full text-left flex items-center gap-3 p-2.5 bg-surface-container-low dark:bg-slate-800/60 hover:bg-surface-container dark:hover:bg-slate-800 rounded-lg border border-transparent hover:border-outline-variant/40 transition-colors cursor-pointer"
                >
                  <div className="relative w-16 h-16 bg-surface-variant dark:bg-slate-700 rounded-md shrink-0 overflow-hidden">
                    <Image
                      src={product.image}
                      alt={lang === 'mn' ? product.nameMn : product.nameEn}
                      fill
                      sizes="64px"
                      className="object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-medium text-on-surface dark:text-slate-100 truncate">
                      {lang === 'mn' ? product.nameMn : product.nameEn}
                    </h4>
                    <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5 tabular-nums">
                      {lang === 'mn' ? 'Үнэ: ' : 'Price: '}
                      {product.priceMnt.toLocaleString('en-US')} ₮
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
