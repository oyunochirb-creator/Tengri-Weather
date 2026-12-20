'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { getAqiMeta, type AirApiResponse, type LiveAirStation } from '@/lib/aqi';
import {
  findNearestStation,
  type LatLngPoint,
} from '@/lib/geo';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_ADMIN_UID,
  testFirestoreConnection,
} from '@/lib/firebase';
import {
  mergeLiveWeatherIntoCity,
  type LiveCityWeather,
  type WeatherApiResponse,
} from '@/lib/weather-api';
import {
  MONGOLIA_CITIES,
  UB_STATIONS,
  VIBE_OPTIONS,
  type LangCode,
  type ProductItem,
  type TempUnit,
  type VibeId,
  type ViewId,
} from '@/lib/weather-data';
import { AdminPage } from './AdminPage';
import { DetailsView } from './DetailsView';
import { ForecastView } from './ForecastView';
import { HomeAqiView } from './HomeAqiView';
import { MapView } from './MapView';
import { ProductsModal } from './ProductsModal';
import { ProfileVibeView } from './ProfileVibeView';
import { SearchModal } from './SearchModal';
import { TopNavBar } from './TopNavBar';
import { WebDashboardView } from './WebDashboardView';

function subscribeHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function getHashSnapshot() {
  return window.location.hash;
}

function getHashServerSnapshot() {
  return '';
}

const FALLBACK_UB_COORDS: Record<string, { lat: number; lon: number }> = {
  'baruun-4-zam': { lat: 47.917, lon: 106.893 },
  bayankhoshuu: { lat: 47.959, lon: 106.824 },
  tolgoit: { lat: 47.916, lon: 106.798 },
  'bukhiin-urguu': { lat: 47.918, lon: 106.935 },
  '100-ail': { lat: 47.934, lon: 106.921 },
  amgalan: { lat: 47.912, lon: 106.993 },
  muis: { lat: 47.921, lon: 106.918 },
  'misheel-expo': { lat: 47.893, lon: 106.874 },
  nisekh: { lat: 47.861, lon: 106.794 },
  zaisan: { lat: 47.882, lon: 106.915 },
};

function toFallbackLiveStations(): LiveAirStation[] {
  return UB_STATIONS.map((s, idx) => {
    const meta = getAqiMeta(s.aqi);
    const coords = FALLBACK_UB_COORDS[s.id] ?? {
      lat: 47.9185 + (idx - 4) * 0.006,
      lon: 106.9177 + (idx - 4) * 0.012,
    };
    return {
      id: s.id,
      uid: idx + 1,
      name: s.nameEn,
      nameMn: s.nameMn,
      nameEn: s.nameEn,
      districtMn: s.districtMn,
      districtEn: s.districtEn,
      aqi: s.aqi,
      level: meta.key,
      levelMn: meta.labelMn,
      levelEn: meta.labelEn,
      lat: coords.lat,
      lon: coords.lon,
      mapX: s.mapX,
      mapY: s.mapY,
      pm25: s.pm25,
      tempC: s.tempC,
      windMs: s.windMs,
      windDirMn: s.windDirMn,
      windDirEn: s.windDirEn,
      humidity: s.humidity,
    };
  });
}

interface TengerAppProps {
  mapsApiKey?: string;
}

export function TengerApp({ mapsApiKey = '' }: TengerAppProps) {
  const currentHash = useSyncExternalStore(
    subscribeHash,
    getHashSnapshot,
    getHashServerSnapshot
  );
  const isAdminHashRoute =
    currentHash === '#/admin' || currentHash.startsWith('#/admin/');

  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [selectedStationId, setSelectedStationId] = useState('baruun-4-zam');
  const [selectedCityId, setSelectedCityId] = useState('ulaanbaatar');
  const [tempUnit, setTempUnit] = useState<TempUnit>('C');
  const [lang, setLang] = useState<LangCode>('mn');
  const [vibe, setVibe] = useState<VibeId>('2d-cartoon');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [highlightedProduct, setHighlightedProduct] = useState<ProductItem | null>(null);
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);

  const [airData, setAirData] = useState<AirApiResponse | null>(null);
  const [isAirLoading, setIsAirLoading] = useState(true);
  const [airError, setAirError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherApiResponse | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLngPoint | null>(null);
  const [userWeather, setUserWeather] = useState<LiveCityWeather | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);

    const w = window as unknown as {
      gm_authFailure?: () => void;
    };
    const prevAuthFailure = w.gm_authFailure;
    w.gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      if (typeof prevAuthFailure === 'function') {
        prevAuthFailure();
      }
    };

    const origConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      const joined = args
        .map((item) => (typeof item === 'string' ? item : ''))
        .join(' ');
      if (
        joined.includes('OverQuotaMapError') ||
        joined.includes('QuotaExceededError') ||
        joined.includes('RESOURCE_EXHAUSTED')
      ) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      origConsoleError.apply(console, args);
    };

    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
      w.gm_authFailure = prevAuthFailure;
      console.error = origConsoleError;
    };
  }, []);

  const fetchWeather = useCallback(async () => {
    try {
      const response = await fetch('/api/weather', { cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as WeatherApiResponse;
      if (data && data.cities) {
        setWeatherData(data);
      }
    } catch {
      // Keep previous or default weather snapshot if Open-Meteo is unreachable
    }
  }, []);

  const fetchAir = useCallback(async () => {
    setIsAirLoading(true);
    setAirError(null);
    void fetchWeather();
    try {
      const response = await fetch('/api/air', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as AirApiResponse;
      setAirData(data);
    } catch (err) {
      setAirError(
        err instanceof Error ? err.message : 'Failed to load /api/air'
      );
    } finally {
      setIsAirLoading(false);
    }
  }, [fetchWeather]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const response = await fetch('/api/air', { cache: 'no-store' });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = (await response.json()) as AirApiResponse;
        if (active) {
          setAirData(data);
        }
      } catch (err) {
        if (active) {
          setAirError(
            err instanceof Error ? err.message : 'Failed to load /api/air'
          );
        }
      } finally {
        if (active) {
          setIsAirLoading(false);
        }
      }
    };
    const loadInitialWeather = async () => {
      try {
        const response = await fetch('/api/weather', { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as WeatherApiResponse;
        if (active && data && data.cities) {
          setWeatherData(data);
        }
      } catch {
        // Keep default snapshot if Open-Meteo is unreachable
      }
    };
    void loadInitial();
    void loadInitialWeather();
    void testFirestoreConnection();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const isBootstrap =
        user.uid === PRIMARY_ADMIN_UID ||
        (user.emailVerified && user.email === PRIMARY_ADMIN_EMAIL);
      const adminDocPath = `admins/${user.uid}`;

      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (!active) return;

        if (isBootstrap) {
          setIsAdmin(true);
          if (!snap.exists()) {
            try {
              await setDoc(doc(db, 'admins', user.uid), {
                uid: user.uid,
                role: 'admin',
                addedBy: user.uid,
                ...(user.email ? { email: user.email } : {}),
                ...(user.displayName ? { displayName: user.displayName } : {}),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } catch (writeErr) {
              handleFirestoreError(writeErr, OperationType.CREATE, adminDocPath);
            }
          }
        } else {
          setIsAdmin(snap.exists());
        }
      } catch (err) {
        if (!active) return;
        setIsAdmin(isBootstrap);
        try {
          handleFirestoreError(err, OperationType.GET, adminDocPath);
        } catch (wrapped) {
          setAuthError(
            wrapped instanceof Error ? wrapped.message : 'Admin check failed'
          );
        }
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in failed'
      );
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-out failed');
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-vibe', vibe);
  }, [vibe]);

  const liveStations = useMemo(
    () =>
      airData?.stations && airData.stations.length > 0
        ? airData.stations
        : toFallbackLiveStations(),
    [airData]
  );

  const resolvedStationId = useMemo(() => {
    if (liveStations.some((s) => s.id === selectedStationId)) {
      return selectedStationId;
    }
    return liveStations[0]?.id ?? 'baruun-4-zam';
  }, [liveStations, selectedStationId]);

  const handleLocateUser = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(
        lang === 'mn'
          ? 'Таны хөтөч байршил тодорхойлохыг дэмжихгүй байна.'
          : 'Geolocation is not supported by your browser.'
      );
      return;
    }
    setIsLocating(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const point: LatLngPoint = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserLocation(point);

        const nearest = findNearestStation(point, liveStations);
        if (nearest) {
          setSelectedStationId(nearest.station.id);
        }

        try {
          const res = await fetch(
            `/api/weather?lat=${encodeURIComponent(point.lat.toFixed(4))}&lon=${encodeURIComponent(point.lng.toFixed(4))}`,
            { cache: 'no-store' }
          );
          if (res.status === 429) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
          if (res.ok) {
            const payload = (await res.json()) as { weather?: LiveCityWeather };
            if (payload.weather) {
              setUserWeather(payload.weather);
            }
          }
        } catch {
          // Keep UB live weather snapshot if coordinate fetch fails
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? lang === 'mn'
              ? 'Байршил хандах зөвшөөрөл өгөөгүй байна. Улаанбаатарын төвийг харуулж байна.'
              : 'Location permission denied. Showing Ulaanbaatar center.'
            : lang === 'mn'
              ? 'Байршил тодорхойлох боломжгүй байна. Дахин оролдоно уу.'
              : 'Unable to determine your location. Please try again.'
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  }, [lang, liveStations]);

  const handleClearUserLocation = useCallback(() => {
    setUserLocation(null);
    setUserWeather(null);
    setLocationError(null);
  }, []);

  const liveCities = useMemo(() => {
    return MONGOLIA_CITIES.map((baseCity) => {
      const merged = mergeLiveWeatherIntoCity(
        baseCity,
        weatherData?.cities[baseCity.id]
      );
      if (baseCity.id === 'ulaanbaatar' && airData && airData.avgAqi > 0) {
        return {
          ...merged,
          aqi: airData.avgAqi,
        };
      }
      return merged;
    });
  }, [weatherData, airData]);

  const activeCity = useMemo(() => {
    return (
      liveCities.find((c) => c.id === selectedCityId) ?? liveCities[0]
    );
  }, [liveCities, selectedCityId]);

  const ubLiveCity = liveCities[0];
  const isWeatherLive = Boolean(weatherData?.cities.ulaanbaatar);

  const activeVibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];

  const handleOpenProducts = (product?: ProductItem) => {
    setHighlightedProduct(product ?? null);
    setIsProductsOpen(true);
  };

  const handleToggleSaveProduct = (productId: string) => {
    setSavedProductIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleExitAdmin = useCallback(() => {
    if (typeof window !== 'undefined' && window.location.hash.startsWith('#/admin')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  }, []);

  if (isAdminHashRoute) {
    return (
      <AdminPage
        airData={airData}
        onRefreshAir={fetchAir}
        onExitAdmin={handleExitAdmin}
      />
    );
  }

  return (
    <div
      data-vibe={vibe}
      className={`min-h-screen bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100 transition-colors duration-300 ${activeVibeMeta.canvasClass}`}
    >
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs text-center"
        >
          {lang === 'mn'
            ? 'Google Maps-ийн үнэгүй квот дууссан байна. '
            : 'Google Maps free quota limit has been reached. '}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold"
          >
            {lang === 'mn' ? 'Квот сэргээх заавар' : 'Learn how to resolve quota errors'}
          </a>
        </div>
      )}

      <TopNavBar
        activeView={activeView}
        onSelectView={setActiveView}
        activeCityName={lang === 'mn' ? activeCity.nameMn : activeCity.nameEn}
        onOpenSearch={() => setIsSearchOpen(true)}
        lang={lang}
      />

      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeView === 'dashboard' && (
              <WebDashboardView
                mapsApiKey={mapsApiKey}
                stations={liveStations}
                airData={airData}
                isAirLoading={isAirLoading}
                airError={airError}
                onRefreshAir={fetchAir}
                selectedStationId={resolvedStationId}
                onSelectStation={setSelectedStationId}
                userLocation={userLocation}
                userWeather={userWeather}
                isLocating={isLocating}
                onLocateUser={handleLocateUser}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenProducts={handleOpenProducts}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenHomeView={() => setActiveView('home')}
                ubWeather={ubLiveCity}
                isWeatherLive={isWeatherLive}
              />
            )}

            {activeView === 'home' && (
              <HomeAqiView
                city={activeCity}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenDashboard={() => setActiveView('dashboard')}
                onOpenDetails={() => setActiveView('details')}
                onOpenForecast={() => setActiveView('forecast')}
              />
            )}

            {activeView === 'forecast' && (
              <ForecastView
                city={activeCity}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenSearch={() => setIsSearchOpen(true)}
              />
            )}

            {activeView === 'map' && (
              <MapView
                mapsApiKey={mapsApiKey}
                stations={liveStations}
                selectedStationId={resolvedStationId}
                onSelectStation={setSelectedStationId}
                ubWeather={ubLiveCity}
                isWeatherLive={isWeatherLive}
                userLocation={userLocation}
                userWeather={userWeather}
                isLocating={isLocating}
                locationError={locationError}
                onLocateUser={handleLocateUser}
                onClearUserLocation={handleClearUserLocation}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenDashboard={() => setActiveView('dashboard')}
              />
            )}

            {activeView === 'details' && (
              <DetailsView
                city={activeCity}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenDashboard={() => setActiveView('dashboard')}
              />
            )}

            {activeView === 'profile' && (
              <ProfileVibeView
                city={activeCity}
                vibe={vibe}
                onChangeVibe={setVibe}
                lang={lang}
                onToggleLang={() => setLang((prev) => (prev === 'mn' ? 'en' : 'mn'))}
                tempUnit={tempUnit}
                onToggleTempUnit={() =>
                  setTempUnit((prev) => (prev === 'C' ? 'F' : 'C'))
                }
                notificationsEnabled={notificationsEnabled}
                onToggleNotifications={() =>
                  setNotificationsEnabled((prev) => !prev)
                }
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((prev) => !prev)}
                firebaseUser={firebaseUser}
                authReady={authReady}
                isAdmin={isAdmin}
                authError={authError}
                onSignIn={handleGoogleSignIn}
                onSignOut={handleSignOut}
                onRefreshAir={fetchAir}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        cities={liveCities}
        selectedCityId={selectedCityId}
        selectedStationId={resolvedStationId}
        stations={liveStations}
        onSelectCity={(cityId) => {
          setSelectedCityId(cityId);
          if (activeView === 'dashboard') {
            setActiveView('home');
          }
        }}
        onSelectStation={(stationId) => {
          setSelectedStationId(stationId);
          setActiveView('dashboard');
        }}
        tempUnit={tempUnit}
        lang={lang}
      />

      <ProductsModal
        isOpen={isProductsOpen}
        onClose={() => setIsProductsOpen(false)}
        highlightedProduct={highlightedProduct}
        savedIds={savedProductIds}
        onToggleSave={handleToggleSaveProduct}
        lang={lang}
      />
    </div>
  );
}
