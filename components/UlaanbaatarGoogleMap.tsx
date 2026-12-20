'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Wind } from 'lucide-react';
import { getAqiMeta, type LiveAirStation } from '@/lib/aqi';
import {
  findNearestStation,
  UB_CENTER,
  UB_DISTRICT_BOUNDS,
  type LatLngPoint,
} from '@/lib/geo';
import type { LiveCityWeather } from '@/lib/weather-api';
import {
  formatTemp,
  type LangCode,
  type TempUnit,
} from '@/lib/weather-data';

export type UbMapLayerMode = 'aqi' | 'temp' | 'wind';

interface UlaanbaatarGoogleMapProps {
  apiKey: string;
  stations: LiveAirStation[];
  selectedStationId: string;
  onSelectStation: (stationId: string) => void;
  layerMode?: UbMapLayerMode;
  tempUnit: TempUnit;
  lang: LangCode;
  ubTempC: number;
  ubWindKmh: number;
  ubWindDirMn: string;
  ubWindDirEn: string;
  isWeatherLive?: boolean;
  userLocation?: LatLngPoint | null;
  userWeather?: LiveCityWeather | null;
  fitUbNonce?: number;
  focusUserNonce?: number;
  focusStationNonce?: number;
  className?: string;
}

const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

function aqiPinColors(aqi: number): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  if (aqi <= 50) {
    return {
      bg: '#16a34a',
      text: '#ffffff',
      border: '#15803d',
      dot: '#bbf7d0',
    };
  }
  if (aqi <= 100) {
    return {
      bg: '#eab308',
      text: '#0f172a',
      border: '#ca8a04',
      dot: '#fef08a',
    };
  }
  if (aqi <= 150) {
    return {
      bg: '#f97316',
      text: '#ffffff',
      border: '#ea580c',
      dot: '#fed7aa',
    };
  }
  if (aqi <= 200) {
    return {
      bg: '#dc2626',
      text: '#ffffff',
      border: '#b91c1c',
      dot: '#fecaca',
    };
  }
  if (aqi <= 300) {
    return {
      bg: '#7e22ce',
      text: '#ffffff',
      border: '#6b21a8',
      dot: '#e9d5ff',
    };
  }
  return {
    bg: '#881337',
    text: '#ffffff',
    border: '#4c0519',
    dot: '#fecdd3',
  };
}

interface StationMarkerProps {
  station: LiveAirStation;
  isSelected: boolean;
  isOpen: boolean;
  layerMode: UbMapLayerMode;
  tempUnit: TempUnit;
  lang: LangCode;
  ubTempC: number;
  ubWindKmh: number;
  ubWindDirMn: string;
  ubWindDirEn: string;
  isWeatherLive: boolean;
  onSelect: (station: LiveAirStation) => void;
  onCloseInfo: () => void;
}

function StationMarkerItem({
  station,
  isSelected,
  isOpen,
  layerMode,
  tempUnit,
  lang,
  ubTempC,
  ubWindKmh,
  ubWindDirMn,
  ubWindDirEn,
  isWeatherLive,
  onSelect,
  onCloseInfo,
}: StationMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const colors = aqiPinColors(station.aqi);
  const meta = getAqiMeta(station.aqi);

  const displayTempC = isWeatherLive ? ubTempC : station.tempC ?? ubTempC;
  const displayWindMs = isWeatherLive
    ? Math.round((ubWindKmh / 3.6) * 10) / 10
    : station.windMs ?? Math.round((ubWindKmh / 3.6) * 10) / 10;
  const displayWindDir =
    lang === 'mn'
      ? isWeatherLive
        ? ubWindDirMn
        : station.windDirMn ?? ubWindDirMn
      : isWeatherLive
        ? ubWindDirEn
        : station.windDirEn ?? ubWindDirEn;

  const badgeText =
    layerMode === 'temp'
      ? formatTemp(displayTempC, tempUnit)
      : layerMode === 'wind'
        ? `${displayWindMs} ${lang === 'mn' ? 'м/с' : 'm/s'}`
        : `${station.aqi}`;

  const pinStyle =
    layerMode === 'aqi'
      ? {
          backgroundColor: colors.bg,
          color: colors.text,
          borderColor: isSelected ? '#0f172a' : colors.border,
        }
      : layerMode === 'temp'
        ? {
            backgroundColor: isSelected ? '#0047bb' : '#ffffff',
            color: isSelected ? '#ffffff' : '#0f172a',
            borderColor: isSelected ? '#00358d' : '#cbd5e1',
          }
        : {
            backgroundColor: isSelected ? '#0f766e' : '#ffffff',
            color: isSelected ? '#ffffff' : '#0f172a',
            borderColor: isSelected ? '#115e59' : '#cbd5e1',
          };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: station.lat, lng: station.lon }}
        title={`${lang === 'mn' ? station.nameMn : station.nameEn} · ${lang === 'mn' ? 'Агаарын бохирдол' : 'Air Pollution'} ${station.aqi}`}
        zIndex={isSelected ? 40 : 10}
        onClick={() => onSelect(station)}
      >
        <div
          style={pinStyle}
          className={`flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-xs font-bold shadow-md transition-transform cursor-pointer select-none whitespace-nowrap ${
            isSelected ? 'scale-110 ring-2 ring-white/90' : 'hover:scale-105'
          }`}
        >
          {layerMode === 'wind' ? (
            <Wind className="w-3 h-3 shrink-0" aria-hidden="true" />
          ) : (
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor:
                  layerMode === 'aqi' ? colors.dot : colors.bg,
              }}
              aria-hidden="true"
            />
          )}
          <span className="tabular-nums">{badgeText}</span>
        </div>
      </AdvancedMarker>

      {isOpen && marker && (
        <InfoWindow
          anchor={marker}
          onCloseClick={onCloseInfo}
          headerDisabled
        >
          <div className="min-w-[190px] p-1 text-slate-900 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold leading-snug text-slate-900">
                  {lang === 'mn' ? station.nameMn : station.nameEn}
                </p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'mn' ? station.districtMn : station.districtEn}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseInfo}
                aria-label={lang === 'mn' ? 'Хаах' : 'Close'}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold px-1 cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-slate-200 text-[11px]">
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Бохирдол' : 'Air'}
                </span>
                <span className={`font-bold tabular-nums ${meta.textClass}`}>
                  {station.aqi}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Хэм' : 'Temp'}
                </span>
                <span className="font-bold tabular-nums">
                  {formatTemp(displayTempC, tempUnit)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Салхи' : 'Wind'}
                </span>
                <span className="font-bold tabular-nums">
                  {displayWindMs}
                  {lang === 'mn' ? ' м/с' : ' m/s'}
                </span>
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              {lang === 'mn' ? meta.labelMn : meta.labelEn} · {displayWindDir}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface UserMarkerProps {
  position: LatLngPoint;
  userWeather: LiveCityWeather | null;
  nearestStation: { station: LiveAirStation; distanceKm: number } | null;
  tempUnit: TempUnit;
  lang: LangCode;
  isOpen: boolean;
  onToggleOpen: () => void;
  onCloseInfo: () => void;
}

function UserLocationMarker({
  position,
  userWeather,
  nearestStation,
  tempUnit,
  lang,
  isOpen,
  onToggleOpen,
  onCloseInfo,
}: UserMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const aqiMeta = nearestStation
    ? getAqiMeta(nearestStation.station.aqi)
    : null;
  const windMs = userWeather
    ? Math.round((userWeather.windKmh / 3.6) * 10) / 10
    : null;

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={lang === 'mn' ? 'Миний байршил' : 'My Location'}
        zIndex={60}
        onClick={onToggleOpen}
      >
        <div className="relative flex flex-col items-center cursor-pointer select-none">
          {userWeather && (
            <div className="mb-1 px-2.5 py-1 rounded-full bg-blue-600 text-white border-2 border-white shadow-lg flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap tabular-nums">
              <Navigation className="w-3 h-3 fill-white shrink-0" aria-hidden="true" />
              <span>{formatTemp(userWeather.tempC, tempUnit)}</span>
              {nearestStation && (
                <>
                  <span className="opacity-60">·</span>
                  <span>
                    {lang === 'mn' ? 'Бохирдол' : 'Air'} {nearestStation.station.aqi}
                  </span>
                </>
              )}
              {windMs !== null && (
                <>
                  <span className="opacity-60">·</span>
                  <span>
                    {windMs} {lang === 'mn' ? 'м/с' : 'm/s'}
                  </span>
                </>
              )}
            </div>
          )}
          <div className="relative flex items-center justify-center">
            <span className="w-6 h-6 rounded-full bg-blue-500/30 animate-ping absolute" />
            <span className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md relative" />
          </div>
        </div>
      </AdvancedMarker>

      {isOpen && marker && (
        <InfoWindow
          anchor={marker}
          onCloseClick={onCloseInfo}
          headerDisabled
        >
          <div className="min-w-[210px] p-1 text-slate-900 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold text-blue-700">
                {lang === 'mn' ? 'Миний байршил' : 'Your Location'}
              </p>
              <button
                type="button"
                onClick={onCloseInfo}
                aria-label={lang === 'mn' ? 'Хаах' : 'Close'}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold px-1 cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 text-[11px]">
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Хэм' : 'Temp'}
                </span>
                <span className="font-bold tabular-nums">
                  {userWeather ? formatTemp(userWeather.tempC, tempUnit) : '--'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Бохирдол' : 'Air'}
                </span>
                <span
                  className={`font-bold tabular-nums ${aqiMeta?.textClass ?? ''}`}
                >
                  {nearestStation ? nearestStation.station.aqi : '--'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">
                  {lang === 'mn' ? 'Салхи' : 'Wind'}
                </span>
                <span className="font-bold tabular-nums">
                  {windMs !== null
                    ? `${windMs}${lang === 'mn' ? ' м/с' : ' m/s'}`
                    : '--'}
                </span>
              </div>
            </div>
            {nearestStation && (
              <p className="text-[10px] text-slate-500">
                {lang === 'mn'
                  ? `Ойрхон станц: ${nearestStation.station.nameMn} (${nearestStation.distanceKm.toFixed(1)} км)`
                  : `Nearest: ${nearestStation.station.nameEn} (${nearestStation.distanceKm.toFixed(1)} km)`}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

interface MapViewportControllerProps {
  stations: LiveAirStation[];
  selectedStationId: string;
  userLocation?: LatLngPoint | null;
  fitUbNonce: number;
  focusUserNonce: number;
  focusStationNonce: number;
}

function MapViewportController({
  stations,
  selectedStationId,
  userLocation,
  fitUbNonce,
  focusUserNonce,
  focusStationNonce,
}: MapViewportControllerProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || fitUbNonce === 0) return;
    if (stations.length >= 2) {
      const bounds = new google.maps.LatLngBounds(
        { lat: UB_DISTRICT_BOUNDS.south, lng: UB_DISTRICT_BOUNDS.west },
        { lat: UB_DISTRICT_BOUNDS.north, lng: UB_DISTRICT_BOUNDS.east }
      );
      stations.forEach((s) => {
        if (
          s.lat >= 47.7 &&
          s.lat <= 48.1 &&
          s.lon >= 106.6 &&
          s.lon <= 107.3
        ) {
          bounds.extend({ lat: s.lat, lng: s.lon });
        }
      });
      map.fitBounds(bounds, 36);
    } else {
      map.panTo(UB_CENTER);
      map.setZoom(12);
    }
  }, [map, fitUbNonce, stations]);

  useEffect(() => {
    if (!map || focusUserNonce === 0 || !userLocation) return;
    map.panTo(userLocation);
    map.setZoom(13);
  }, [map, focusUserNonce, userLocation]);

  useEffect(() => {
    if (!map || focusStationNonce === 0) return;
    const found = stations.find((s) => s.id === selectedStationId);
    if (!found) return;
    map.panTo({ lat: found.lat, lng: found.lon });
    map.setZoom(13);
  }, [map, focusStationNonce, selectedStationId, stations]);

  return null;
}

export function UlaanbaatarGoogleMap({
  apiKey,
  stations,
  selectedStationId,
  onSelectStation,
  layerMode = 'aqi',
  tempUnit,
  lang,
  ubTempC,
  ubWindKmh,
  ubWindDirMn,
  ubWindDirEn,
  isWeatherLive = false,
  userLocation = null,
  userWeather = null,
  fitUbNonce = 0,
  focusUserNonce = 0,
  focusStationNonce = 0,
  className = 'w-full h-[460px]',
}: UlaanbaatarGoogleMapProps) {
  const [openStationId, setOpenStationId] = useState<string | null>(null);
  const [openUserInfo, setOpenUserInfo] = useState(false);

  const nearestToUser = useMemo(() => {
    if (!userLocation) return null;
    return findNearestStation(userLocation, stations);
  }, [userLocation, stations]);

  const handleSelectStationMarker = useCallback(
    (station: LiveAirStation) => {
      onSelectStation(station.id);
      setOpenUserInfo(false);
      setOpenStationId(station.id);
    },
    [onSelectStation]
  );

  const handleCloseInfo = useCallback(() => {
    setOpenStationId(null);
  }, []);

  if (!apiKey) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-3 rounded-xl bg-surface-container-low dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 p-6 text-center`}
      >
        <MapPin
          className="w-8 h-8 text-primary dark:text-blue-400"
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-on-surface dark:text-slate-100">
          {lang === 'mn'
            ? 'Google Maps API түлхүүр тохируулагдаагүй байна'
            : 'Google Maps API key is not configured'}
        </p>
        <p className="text-xs text-on-surface-variant dark:text-slate-400 max-w-sm">
          {lang === 'mn'
            ? 'VITE_GOOGLE_MAPS_API_KEY тохиргоог шалгаад хуудсаа шинэчилнэ үү.'
            : 'Check the VITE_GOOGLE_MAPS_API_KEY secret and reload the page.'}
        </p>
      </div>
    );
  }

  return (
    <div className={`${className} relative overflow-hidden`}>
      <APIProvider
        apiKey={apiKey}
        language={lang}
        region="MN"
        libraries={['marker']}
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={UB_CENTER}
          defaultZoom={12}
          minZoom={10}
          maxZoom={18}
          gestureHandling="greedy"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={true}
          zoomControl={true}
          internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
          onClick={() => {
            setOpenStationId(null);
            setOpenUserInfo(false);
          }}
          className="w-full h-full"
        >
          <MapViewportController
            stations={stations}
            selectedStationId={selectedStationId}
            userLocation={userLocation}
            fitUbNonce={fitUbNonce}
            focusUserNonce={focusUserNonce}
            focusStationNonce={focusStationNonce}
          />

          {stations.map((station) => (
            <StationMarkerItem
              key={station.id}
              station={station}
              isSelected={station.id === selectedStationId}
              isOpen={openStationId === station.id}
              layerMode={layerMode}
              tempUnit={tempUnit}
              lang={lang}
              ubTempC={ubTempC}
              ubWindKmh={ubWindKmh}
              ubWindDirMn={ubWindDirMn}
              ubWindDirEn={ubWindDirEn}
              isWeatherLive={isWeatherLive}
              onSelect={handleSelectStationMarker}
              onCloseInfo={handleCloseInfo}
            />
          ))}

          {userLocation && (
            <UserLocationMarker
              position={userLocation}
              userWeather={userWeather}
              nearestStation={nearestToUser}
              tempUnit={tempUnit}
              lang={lang}
              isOpen={openUserInfo}
              onToggleOpen={() => {
                setOpenStationId(null);
                setOpenUserInfo((prev) => !prev);
              }}
              onCloseInfo={() => setOpenUserInfo(false)}
            />
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
}
