'use client';

import { useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import type { LiveAirStation } from '@/lib/aqi';
import {
  formatTemp,
  getAqiMeta,
  MONGOLIA_CITIES,
  UB_STATIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
} from '@/lib/weather-data';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  cities?: CityWeather[];
  selectedCityId: string;
  selectedStationId: string;
  stations?: LiveAirStation[];
  onSelectCity: (cityId: string) => void;
  onSelectStation: (stationId: string) => void;
  tempUnit: TempUnit;
  lang: LangCode;
}

export function SearchModal({
  isOpen,
  onClose,
  cities,
  selectedCityId,
  selectedStationId,
  stations,
  onSelectCity,
  onSelectStation,
  tempUnit,
  lang,
}: SearchModalProps) {
  const [query, setQuery] = useState('');

  const cityPool = useMemo(
    () => (cities && cities.length > 0 ? cities : MONGOLIA_CITIES),
    [cities]
  );

  const stationPool = useMemo(
    () => (stations && stations.length > 0 ? stations : UB_STATIONS),
    [stations]
  );

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cityPool;
    return cityPool.filter(
      (c) =>
        c.nameMn.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.regionMn.toLowerCase().includes(q)
    );
  }, [query, cityPool]);

  const filteredStations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stationPool.slice(0, 6);
    return stationPool.filter(
      (s) =>
        s.nameMn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.districtMn.toLowerCase().includes(q) ||
        s.districtEn.toLowerCase().includes(q)
    );
  }, [query, stationPool]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-start justify-center p-4 pt-16 md:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/35 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-4 border-b border-outline-variant/20 dark:border-slate-800">
          <Search className="w-5 h-5 text-primary dark:text-blue-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'mn'
                ? 'Хот эсвэл УБ станц хайх...'
                : 'Search city or Ulaanbaatar station...'
            }
            className="flex-1 bg-transparent text-sm text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'mn' ? 'Хаах' : 'Close'}
            className="p-2 rounded-full hover:bg-surface-container dark:hover:bg-slate-800 text-on-surface-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-4 space-y-5 scrollbar-thin">
          {/* Cities */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
              {lang === 'mn' ? 'Аймгийн төв & Хот' : 'Mongolia Cities'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filteredCities.map((city) => {
                const isSelected = city.id === selectedCityId;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => {
                      onSelectCity(city.id);
                      onClose();
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-fixed/40 dark:bg-blue-950/60 border-primary/40'
                        : 'bg-surface-container-low dark:bg-slate-800/70 border-transparent hover:border-outline-variant/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface dark:text-slate-100 truncate">
                        {lang === 'mn' ? city.nameMn : city.nameEn}
                      </p>
                      <p className="text-xs text-on-surface-variant dark:text-slate-400 truncate">
                        {lang === 'mn' ? city.conditionMn : city.conditionEn}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-primary dark:text-blue-400 tabular-nums shrink-0 ml-2">
                      {formatTemp(city.tempC, tempUnit)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* UB Stations */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-on-surface-variant dark:text-slate-400">
              {lang === 'mn' ? 'Улаанбаатарын агаарын бохирдлын станцууд' : 'Ulaanbaatar Air Pollution Stations'}
            </h3>
            <div className="space-y-1.5">
              {filteredStations.map((station) => {
                const meta = getAqiMeta(station.aqi);
                const isSelected = station.id === selectedStationId;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => {
                      onSelectStation(station.id);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-primary-fixed/40 dark:bg-blue-950/60 border-primary/40'
                        : 'hover:bg-surface-container-low dark:hover:bg-slate-800/60 border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-4 h-4 text-outline shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-on-surface dark:text-slate-100 truncate">
                          {lang === 'mn' ? station.nameMn : station.nameEn}
                        </p>
                        <p className="text-xs text-on-surface-variant dark:text-slate-400 truncate">
                          {lang === 'mn' ? station.districtMn : station.districtEn}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold tabular-nums ${meta.badgeClass}`}>
                      {station.aqi}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
