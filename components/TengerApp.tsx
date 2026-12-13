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

function toFallbackLiveStations(): LiveAirStation[] {
  return UB_STATIONS.map((s, idx) => {
    const meta = getAqiMeta(s.aqi);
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
      lat: 47.918,
      lon: 106.917,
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

export function TengerApp() {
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

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchAir = useCallback(async () => {
    setIsAirLoading(true);
    setAirError(null);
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
  }, []);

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
    void loadInitial();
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

  const activeCity = useMemo(() => {
    const baseCity =
      MONGOLIA_CITIES.find((c) => c.id === selectedCityId) ?? MONGOLIA_CITIES[0];
    if (baseCity.id === 'ulaanbaatar' && airData && airData.avgAqi > 0) {
      return {
        ...baseCity,
        aqi: airData.avgAqi,
      };
    }
    return baseCity;
  }, [selectedCityId, airData]);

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
                stations={liveStations}
                airData={airData}
                isAirLoading={isAirLoading}
                airError={airError}
                onRefreshAir={fetchAir}
                selectedStationId={resolvedStationId}
                onSelectStation={setSelectedStationId}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenProducts={handleOpenProducts}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenHomeView={() => setActiveView('home')}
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
                selectedCityId={selectedCityId}
                onSelectCity={setSelectedCityId}
                tempUnit={tempUnit}
                lang={lang}
                vibe={vibe}
                onOpenSearch={() => setIsSearchOpen(true)}
                onOpenHome={() => setActiveView('home')}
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
