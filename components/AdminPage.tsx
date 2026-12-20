'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BarChart3,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  formatCtr,
  isSafeHttpUrl,
  isSafeImageUrl,
  normalizeAdLevels,
  sortAdsByCtr,
  type AdCampaign,
  type AiExplanationRecord,
} from '@/lib/ads';
import {
  AQI_LEVELS,
  getAqiMeta,
  type AirApiResponse,
  type AqiLevelKey,
} from '@/lib/aqi';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_ADMIN_UID,
} from '@/lib/firebase';
import { TengerLogo } from './TengerLogo';

interface AdminPageProps {
  onExitAdmin: () => void;
  airData: AirApiResponse | null;
  onRefreshAir: () => Promise<void> | void;
}

interface DashboardStats {
  avgAqi: number | null;
  level: AqiLevelKey | null;
  updatedAt: string | null;
  readingsCount: number | null;
}

function toIsoString(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  if (
    value &&
    typeof value === 'object' &&
    'seconds' in value &&
    typeof (value as { seconds?: unknown }).seconds === 'number'
  ) {
    return new Date((value as { seconds: number }).seconds * 1000).toISOString();
  }
  return null;
}

function formatDateTimeMn(iso: string | null | undefined): string {
  if (!iso) return 'Мэдээлэлгүй';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Мэдээлэлгүй';
  return date.toLocaleString('mn-MN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatAuthErrorMn(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Имэйл хаягийн формат буруу байна.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Имэйл эсвэл нууц үг буруу байна.';
    case 'auth/too-many-requests':
      return 'Хэт олон удаа буруу оролдлоо. Түр хүлээгээд дахин оролдоно уу.';
    case 'auth/operation-not-allowed':
      return 'Firebase Console дээр Email/Password нэвтрэлт идэвхжээгүй байна.';
    default:
      return err instanceof Error ? err.message : 'Нэвтрэхэд алдаа гарлаа.';
  }
}

export function AdminPage({
  onExitAdmin,
  airData,
  onRefreshAir,
}: AdminPageProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Email/password login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Dashboard metrics & AI explanation
  const [stats, setStats] = useState<DashboardStats>({
    avgAqi: null,
    level: null,
    updatedAt: null,
    readingsCount: null,
  });
  const [latestAi, setLatestAi] = useState<AiExplanationRecord | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Ads management state
  const [ads, setAds] = useState<AdCampaign[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [togglingAdId, setTogglingAdId] = useState<string | null>(null);

  // Add/Edit Ad form state (no manual views/clicks fields)
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [partner, setPartner] = useState('');
  const [title, setTitle] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [link, setLink] = useState('');
  const [selectedLevels, setSelectedLevels] = useState<AqiLevelKey[]>([
    'moderate',
    'polluted',
    'bad',
    'hazardous',
  ]);
  const [isActive, setIsActive] = useState(true);
  const [isSavingAd, setIsSavingAd] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [brokenPreviewUrl, setBrokenPreviewUrl] = useState<string | null>(null);

  // Watch Firebase auth & check admin privilege
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setFirebaseUser(user);

      if (!user) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const isBootstrap =
        user.uid === PRIMARY_ADMIN_UID ||
        (user.emailVerified && user.email === PRIMARY_ADMIN_EMAIL);

      if (isBootstrap) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (!active) return;
        setIsAdmin(snap.exists());
      } catch {
        if (!active) return;
        setIsAdmin(false);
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

  const fetchAdminDashboardBundle = useCallback(async () => {
    const [cacheResult, countResult, aiResult, adsResult] =
      await Promise.allSettled([
        getDoc(doc(db, 'cache', 'latest')),
        getCountFromServer(collection(db, 'readings')),
        getDocs(
          query(
            collection(db, 'ai_explanations'),
            orderBy('createdAt', 'desc'),
            limit(1)
          )
        ),
        getDocs(query(collection(db, 'ads'), limit(100))),
      ]);

    const nextStats: DashboardStats = {
      avgAqi: null,
      level: null,
      updatedAt: null,
      readingsCount: null,
    };

    if (cacheResult.status === 'fulfilled' && cacheResult.value.exists()) {
      const cacheData = cacheResult.value.data() as {
        avgAqi?: unknown;
        level?: unknown;
        updatedAt?: unknown;
      };
      nextStats.avgAqi =
        typeof cacheData.avgAqi === 'number' ? cacheData.avgAqi : null;
      nextStats.level =
        typeof cacheData.level === 'string'
          ? (cacheData.level as AqiLevelKey)
          : null;
      nextStats.updatedAt = toIsoString(cacheData.updatedAt);
    }

    if (countResult.status === 'fulfilled') {
      nextStats.readingsCount = countResult.value.data().count;
    }

    let nextAi: AiExplanationRecord | null = null;
    if (aiResult.status === 'fulfilled' && !aiResult.value.empty) {
      const firstDoc = aiResult.value.docs[0];
      const data = firstDoc.data() as Partial<AiExplanationRecord> & {
        createdAt?: unknown;
      };
      if (typeof data.text === 'string') {
        nextAi = {
          id: firstDoc.id,
          text: data.text,
          avgAqi: typeof data.avgAqi === 'number' ? data.avgAqi : 0,
          level: (data.level as AqiLevelKey) ?? 'normal',
          model: typeof data.model === 'string' ? data.model : 'gemini-4-hydrogen',
          createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
          createdAt: toIsoString(data.createdAt) ?? undefined,
        };
      }
    }

    let nextAds: AdCampaign[] = [];
    let adsErr: string | null = null;
    if (adsResult.status === 'fulfilled') {
      const rows: AdCampaign[] = [];
      adsResult.value.forEach((docSnap) => {
        const d = docSnap.data() as Partial<AdCampaign> & {
          image?: unknown;
          createdAt?: unknown;
          updatedAt?: unknown;
        };
        rows.push({
          id: docSnap.id,
          partner: typeof d.partner === 'string' ? d.partner : '',
          title: typeof d.title === 'string' ? d.title : '',
          imageUrl:
            typeof d.imageUrl === 'string'
              ? d.imageUrl
              : typeof d.image === 'string'
                ? d.image
                : '',
          link: typeof d.link === 'string' ? d.link : '',
          levels: normalizeAdLevels(d.levels),
          active: d.active === true,
          views: typeof d.views === 'number' ? d.views : 0,
          clicks: typeof d.clicks === 'number' ? d.clicks : 0,
          createdBy: typeof d.createdBy === 'string' ? d.createdBy : '',
          createdAt: toIsoString(d.createdAt) ?? undefined,
          updatedAt: toIsoString(d.updatedAt) ?? undefined,
        });
      });
      nextAds = rows;
    } else {
      try {
        handleFirestoreError(adsResult.reason, OperationType.LIST, 'ads');
      } catch (wrapped) {
        adsErr =
          wrapped instanceof Error
            ? wrapped.message
            : 'Заруудын жагсаалтыг уншиж чадсангүй.';
      }
    }

    return { nextStats, nextAi, nextAds, adsErr };
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) return;
    let active = true;
    fetchAdminDashboardBundle()
      .then(({ nextStats, nextAi, nextAds, adsErr }) => {
        if (!active) return;
        setStats(nextStats);
        setLatestAi(nextAi);
        setAds(nextAds);
        setDataError(adsErr);
        setIsLoadingData(false);
      })
      .catch((err) => {
        if (!active) return;
        setDataError(
          err instanceof Error ? err.message : 'Өгөгдөл татахад алдаа гарлаа.'
        );
        setIsLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser, isAdmin, fetchAdminDashboardBundle]);

  const handleRefreshAll = async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      await Promise.resolve(onRefreshAir());
      const { nextStats, nextAi, nextAds, adsErr } =
        await fetchAdminDashboardBundle();
      setStats(nextStats);
      setLatestAi(nextAi);
      setAds(nextAds);
      setDataError(adsErr);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Шинэчлэхэд алдаа гарлаа.'
      );
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Имэйл хаяг болон нууц үгээ оруулна уу.');
      return;
    }
    setIsSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
      setPassword('');
    } catch (err) {
      setAuthError(formatAuthErrorMn(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Системээс гарахад алдаа гарлаа.'
      );
    }
  };

  const effectiveAvgAqi = stats.avgAqi ?? airData?.avgAqi ?? null;
  const effectiveLevel: AqiLevelKey | null =
    stats.level ??
    airData?.level ??
    (effectiveAvgAqi !== null ? getAqiMeta(effectiveAvgAqi).key : null);
  const effectiveUpdatedAt = stats.updatedAt ?? airData?.updatedAt ?? null;
  const effectiveLevelMeta =
    effectiveAvgAqi !== null
      ? getAqiMeta(effectiveAvgAqi)
      : effectiveLevel
        ? AQI_LEVELS.find((lvl) => lvl.key === effectiveLevel) ?? null
        : null;

  const handleGenerateAiExplanation = async () => {
    if (!firebaseUser) return;
    if (effectiveAvgAqi === null) {
      setAiError('AQI мэдээлэл одоогоор ачаалаагүй байна.');
      return;
    }
    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const response = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          avgAqi: effectiveAvgAqi,
          level: effectiveLevel ?? getAqiMeta(effectiveAvgAqi).key,
          stationCount: airData?.stations?.length ?? 0,
          cleanestNames: airData?.cleanest3?.map((s) => s.nameMn) ?? [],
          pollutedNames: airData?.polluted3?.map((s) => s.nameMn) ?? [],
        }),
      });

      const payload = (await response.json()) as {
        text?: string;
        avgAqi?: number;
        level?: AqiLevelKey;
        model?: string;
        error?: string;
      };

      if (!response.ok || !payload.text) {
        throw new Error(payload.error || `HTTP ${response.status}`);
      }

      const newRecord = {
        text: payload.text.slice(0, 4000),
        avgAqi: payload.avgAqi ?? effectiveAvgAqi,
        level: payload.level ?? effectiveLevel ?? 'normal',
        model: (payload.model ?? 'gemini-4-hydrogen').slice(0, 80),
        createdBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'ai_explanations'), newRecord);
      setLatestAi({
        id: docRef.id,
        text: newRecord.text,
        avgAqi: newRecord.avgAqi,
        level: newRecord.level,
        model: newRecord.model,
        createdBy: newRecord.createdBy,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'AI тайлбар үүсгэхэд алдаа гарлаа.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const resetForm = () => {
    setEditingAdId(null);
    setPartner('');
    setTitle('');
    setImageUrl('');
    setLink('');
    setSelectedLevels(['moderate', 'polluted', 'bad', 'hazardous']);
    setIsActive(true);
    setFormError(null);
  };

  const handleEditAd = (ad: AdCampaign) => {
    setEditingAdId(ad.id);
    setPartner(ad.partner);
    setTitle(ad.title);
    setImageUrl(ad.imageUrl);
    setBrokenPreviewUrl(null);
    setLink(ad.link);
    setSelectedLevels(ad.levels.length > 0 ? ad.levels : ['moderate']);
    setIsActive(ad.active);
    setFormError(null);
    setFormSuccess(null);
  };

  const handleToggleLevelCheckbox = (lvlKey: AqiLevelKey) => {
    setSelectedLevels((prev) =>
      prev.includes(lvlKey)
        ? prev.filter((k) => k !== lvlKey)
        : [...prev, lvlKey]
    );
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setFormError(null);
    setFormSuccess(null);

    const cleanPartner = partner.trim().slice(0, 120);
    const cleanTitle = title.trim().slice(0, 200);
    const cleanImageUrl = imageUrl.trim().slice(0, 1000);
    const cleanLink = link.trim().slice(0, 1000);

    if (!cleanPartner) {
      setFormError('Хамтрагчийн нэрийг оруулна уу.');
      return;
    }
    if (!cleanTitle) {
      setFormError('Зарын гарчгийг оруулна уу.');
      return;
    }
    if (!isSafeHttpUrl(cleanLink)) {
      setFormError('Холбоос нь хүчинтэй http:// эсвэл https:// URL байх ёстой.');
      return;
    }
    if (cleanImageUrl && !isSafeImageUrl(cleanImageUrl)) {
      setFormError('Зургийн холбоос нь хүчинтэй URL эсвэл /assets/... зам байх ёстой.');
      return;
    }
    if (selectedLevels.length === 0) {
      setFormError('Дор хаяж нэг AQI түвшин сонгоно уу.');
      return;
    }

    setIsSavingAd(true);
    try {
      if (editingAdId) {
        const path = `ads/${editingAdId}`;
        try {
          await updateDoc(doc(db, 'ads', editingAdId), {
            partner: cleanPartner,
            title: cleanTitle,
            imageUrl: cleanImageUrl,
            link: cleanLink,
            levels: selectedLevels,
            active: isActive,
            updatedAt: serverTimestamp(),
          });
          setAds((prev) =>
            prev.map((item) =>
              item.id === editingAdId
                ? {
                    ...item,
                    partner: cleanPartner,
                    title: cleanTitle,
                    imageUrl: cleanImageUrl,
                    link: cleanLink,
                    levels: selectedLevels,
                    active: isActive,
                    updatedAt: new Date().toISOString(),
                  }
                : item
            )
          );
          setFormSuccess('Зар амжилттай шинэчлэгдлээ.');
          resetForm();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        try {
          const docRef = await addDoc(collection(db, 'ads'), {
            partner: cleanPartner,
            title: cleanTitle,
            imageUrl: cleanImageUrl,
            link: cleanLink,
            levels: selectedLevels,
            active: isActive,
            views: 0,
            clicks: 0,
            createdBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setAds((prev) => [
            {
              id: docRef.id,
              partner: cleanPartner,
              title: cleanTitle,
              imageUrl: cleanImageUrl,
              link: cleanLink,
              levels: selectedLevels,
              active: isActive,
              views: 0,
              clicks: 0,
              createdBy: firebaseUser.uid,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            ...prev,
          ]);
          setFormSuccess('Шинэ зар амжилттай нэмэгдлээ.');
          resetForm();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'ads');
        }
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Зар хадгалахад алдаа гарлаа.'
      );
    } finally {
      setIsSavingAd(false);
    }
  };

  const handleToggleAdActive = async (ad: AdCampaign) => {
    setTogglingAdId(ad.id);
    setDataError(null);
    const nextActive = !ad.active;
    const path = `ads/${ad.id}`;
    try {
      await updateDoc(doc(db, 'ads', ad.id), {
        active: nextActive,
        updatedAt: serverTimestamp(),
      });
      setAds((prev) =>
        prev.map((item) =>
          item.id === ad.id
            ? {
                ...item,
                active: nextActive,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setDataError(
          wrapped instanceof Error
            ? wrapped.message
            : 'Төлөв өөрчлөхөд алдаа гарлаа.'
        );
      }
    } finally {
      setTogglingAdId(null);
    }
  };

  const sortedAds = useMemo(() => sortAdsByCtr(ads), [ads]);
  const editingAdSnapshot = useMemo(
    () => ads.find((a) => a.id === editingAdId) ?? null,
    [ads, editingAdId]
  );

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-sm font-medium text-on-surface-variant dark:text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
          <span>Шалгаж байна...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated gate: ONLY login form
  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 rounded-2xl p-7 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-3">
            <TengerLogo compact />
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Буцах</span>
            </button>
          </div>

          <div>
            <h1 className="text-xl font-bold text-on-surface dark:text-slate-100">
              Админ нэвтрэх
            </h1>
            <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-1">
              Имэйл болон нууц үгээрээ нэвтэрнэ үү.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
              >
                Имэйл хаяг
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/40 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-sm text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-login-password"
                className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
              >
                Нууц үг
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-outline pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/40 dark:border-slate-700 rounded-xl pl-9 pr-10 py-2.5 text-sm text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Нууц үг нуух' : 'Нууц үг харуулах'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-outline hover:text-on-surface dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p className="text-xs font-medium text-error dark:text-red-400 bg-error-container/50 dark:bg-red-950/40 border border-error/25 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSigningIn ? 'Нэвтэрч байна...' : 'Нэвтрэх'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Signed in, but not an admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-800 rounded-2xl p-7 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 text-error dark:text-red-400">
            <ShieldAlert className="w-6 h-6 shrink-0" aria-hidden="true" />
            <h1 className="text-lg font-bold">Админ эрхгүй байна</h1>
          </div>
          <p className="text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
            Таны бүртгэл (<span className="font-mono text-xs">{firebaseUser.email || firebaseUser.uid}</span>) админ эрхээр бүртгэгдээгүй байна.
          </p>
          <p className="text-xs font-mono bg-surface-container-low dark:bg-slate-800 px-3 py-2 rounded-lg text-on-surface-variant dark:text-slate-400 break-all">
            UID: {firebaseUser.uid}
          </p>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-error text-on-error text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Гарах</span>
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container dark:bg-slate-800 text-on-surface dark:text-slate-100 text-xs font-semibold hover:bg-surface-container-high cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Апп руу буцах</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950 text-on-surface dark:text-slate-100">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-surface/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-outline-variant/25 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <TengerLogo compact />
            <div className="min-w-0">
              <p className="text-sm font-bold text-on-surface dark:text-slate-100 truncate">
                Тэнгэр · Админ самбар
              </p>
              <p className="text-[11px] text-on-surface-variant dark:text-slate-400 truncate">
                {firebaseUser.email || firebaseUser.uid}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefreshAll()}
              disabled={isLoadingData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-700 text-xs font-semibold hover:bg-surface-container-high dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-primary dark:text-blue-400 ${
                  isLoadingData ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Шинэчлэх</span>
            </button>

            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-700 text-xs font-semibold hover:bg-surface-container-high dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Апп руу буцах</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-error-container/70 dark:bg-red-950/60 text-on-error-container dark:text-red-200 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Гарах</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 md:px-6 py-6 space-y-8">
        {dataError && (
          <div className="p-3.5 rounded-xl bg-error-container/60 dark:bg-red-950/50 border border-error/30 text-xs text-on-error-container dark:text-red-200 break-all">
            {dataError}
          </div>
        )}

        {/* 1. DASHBOARD OVERVIEW */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
            <h1 className="text-lg font-bold text-on-surface dark:text-slate-100">
              1. Dashboard · Тойм мэдээлэл
            </h1>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-on-surface-variant dark:text-slate-400">
                Хотын дундаж агаарын бохирдол
              </p>
              <p
                className={`text-3xl font-bold tabular-nums mt-2 ${
                  effectiveLevelMeta?.textClass ?? 'text-on-surface dark:text-slate-100'
                }`}
              >
                {effectiveAvgAqi !== null ? effectiveAvgAqi : '--'}
              </p>
            </div>

            <div className="bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-on-surface-variant dark:text-slate-400">
                Түвшин (Level)
              </p>
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                {effectiveLevelMeta ? (
                  <>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${effectiveLevelMeta.badgeClass}`}
                    >
                      {effectiveLevelMeta.labelMn}
                    </span>
                    <span className="text-xs font-mono text-on-surface-variant dark:text-slate-400">
                      ({effectiveLevel})
                    </span>
                  </>
                ) : (
                  <span className="text-lg font-semibold">--</span>
                )}
              </div>
            </div>

            <div className="bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-on-surface-variant dark:text-slate-400">
                Сүүлд шинэчилсэн цаг
              </p>
              <p className="text-base font-semibold text-on-surface dark:text-slate-100 tabular-nums mt-2.5">
                {formatDateTimeMn(effectiveUpdatedAt)}
              </p>
            </div>

            <div className="bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5">
              <p className="text-xs font-medium text-on-surface-variant dark:text-slate-400">
                Нийт readings тоо
              </p>
              <p className="text-3xl font-bold text-on-surface dark:text-slate-100 tabular-nums mt-2">
                {stats.readingsCount !== null
                  ? stats.readingsCount.toLocaleString('en-US')
                  : '--'}
              </p>
            </div>
          </div>

          {/* Latest AI Explanation */}
          <div className="bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                <h2 className="text-sm font-bold text-on-surface dark:text-slate-100">
                  Сүүлийн AI тайлбар
                </h2>
              </div>

              <button
                type="button"
                onClick={() => void handleGenerateAiExplanation()}
                disabled={isGeneratingAi || effectiveAvgAqi === null}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-50"
              >
                <Sparkles
                  className={`w-3.5 h-3.5 ${isGeneratingAi ? 'animate-pulse' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isGeneratingAi ? 'Үүсгэж байна...' : 'AI тайлбар шинэчлэх'}
                </span>
              </button>
            </div>

            {aiError && (
              <p className="text-xs font-medium text-error dark:text-red-400">
                {aiError}
              </p>
            )}

            {latestAi ? (
              <div className="space-y-2">
                <p className="text-sm text-on-surface dark:text-slate-200 leading-relaxed">
                  {latestAi.text}
                </p>
                <p className="text-[11px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                  AQI {latestAi.avgAqi} ({latestAi.level}) ·{' '}
                  {formatDateTimeMn(latestAi.createdAt)}
                </p>
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant dark:text-slate-400">
                Одоогоор хадгалагдсан AI тайлбар алга байна. &ldquo;AI тайлбар шинэчлэх&rdquo; товчоор одоогийн AQI дээр үндэслэн үүсгэнэ үү.
              </p>
            )}
          </div>
        </section>

        {/* 2. ADS TABLE (CTR-sorted) & 3. ADD/EDIT FORM */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* 3. Зар нэмэх / засах */}
          <div className="xl:col-span-4 bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-primary dark:text-blue-400" aria-hidden="true" />
                <h2 className="text-base font-bold text-on-surface dark:text-slate-100">
                  {editingAdId ? '3. Зар засах' : '3. Зар нэмэх'}
                </h2>
              </div>
              {editingAdId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-on-surface-variant hover:text-on-surface dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  Цуцлах
                </button>
              )}
            </div>

            {editingAdSnapshot && (
              <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/70 border border-outline-variant/20 dark:border-slate-700 text-xs flex items-center justify-between gap-2 tabular-nums">
                <span className="text-on-surface-variant dark:text-slate-300">
                  Views: <strong>{editingAdSnapshot.views}</strong> · Clicks:{' '}
                  <strong>{editingAdSnapshot.clicks}</strong>
                </span>
                <span className="font-semibold text-primary dark:text-blue-400">
                  CTR {formatCtr(editingAdSnapshot.clicks, editingAdSnapshot.views)}
                </span>
              </div>
            )}

            <form onSubmit={handleSaveAd} className="space-y-3.5">
              <div className="space-y-1">
                <label
                  htmlFor="ad-partner"
                  className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
                >
                  Хамтрагч (Partner)
                </label>
                <input
                  id="ad-partner"
                  type="text"
                  required
                  maxLength={120}
                  value={partner}
                  onChange={(e) => setPartner(e.target.value)}
                  placeholder="Жишээ: Цэвэр Агаар Дэлгүүр"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ad-title"
                  className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
                >
                  Гарчиг (Title)
                </label>
                <input
                  id="ad-title"
                  type="text"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Утаатай өдөр гэр бүлээ KN95 маскаар хамгаал"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ad-image-url"
                  className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
                >
                  Зургийн URL (Image URL)
                </label>
                <input
                  id="ad-image-url"
                  type="text"
                  maxLength={1000}
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setBrokenPreviewUrl(null);
                  }}
                  placeholder="https://... эсвэл /ads/mask.png"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
                {isSafeImageUrl(imageUrl) && brokenPreviewUrl !== imageUrl.trim() && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-outline-variant/25 dark:border-slate-700 bg-white max-h-40 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl.trim()}
                      alt={title || 'Зарын урьдчилсан харагдац'}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenPreviewUrl(imageUrl.trim())}
                      className="max-h-40 w-full object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ad-link"
                  className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
                >
                  Холбоос (Link)
                </label>
                <input
                  id="ad-link"
                  type="url"
                  required
                  maxLength={1000}
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://example.com/offer"
                  className="w-full bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300">
                  Харуулах AQI түвшин (Levels)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {AQI_LEVELS.map((lvl) => {
                    const checked = selectedLevels.includes(lvl.key);
                    return (
                      <label
                        key={lvl.key}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-primary-fixed/45 dark:bg-blue-950/60 border-primary/40 dark:border-blue-700 text-on-surface dark:text-slate-100 font-semibold'
                            : 'bg-surface-container-low dark:bg-slate-800 border-outline-variant/25 dark:border-slate-700 text-on-surface-variant dark:text-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleLevelCheckbox(lvl.key)}
                          className="accent-primary rounded"
                        />
                        <span className="truncate">{lvl.labelMn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-on-surface-variant dark:text-slate-300">
                  Идэвхтэй эсэх (Active)
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600'
                      : 'bg-outline-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <p className="text-[11px] text-on-surface-variant dark:text-slate-400">
                Тайлбар: Харалт (views) болон даралт (clicks) нь автоматаар тоологдох тул гараар засах боломжгүй.
              </p>

              {formError && (
                <p className="text-xs font-medium text-error dark:text-red-400">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formSuccess}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={isSavingAd}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isSavingAd
                    ? 'Хадгалж байна...'
                    : editingAdId
                      ? 'Өөрчлөлт хадгалах'
                      : 'Зар нэмэх'}
                </span>
              </button>
            </form>
          </div>

          {/* 2. Зарууд (CTR-ээр эрэмбэлэгдсэн хүснэгт) */}
          <div className="xl:col-span-8 bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/25 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-on-surface dark:text-slate-100">
                  2. Зарууд (CTR-ээр эрэмбэлэгдсэн)
                </h2>
                <p className="text-xs text-on-surface-variant dark:text-slate-400 mt-0.5">
                  Зар устгахгүй — зөвхөн идэвхгүй (active=false) болгож түр зогсооно.
                </p>
              </div>
              <span className="text-xs font-semibold text-on-surface-variant dark:text-slate-400 tabular-nums">
                Нийт: {sortedAds.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/25 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wide text-on-surface-variant dark:text-slate-400">
                    <th className="py-2.5 pr-3">Хамтрагч</th>
                    <th className="py-2.5 pr-3">Гарчиг</th>
                    <th className="py-2.5 pr-3">Levels</th>
                    <th className="py-2.5 pr-3">Active</th>
                    <th className="py-2.5 pr-3 text-right">Views</th>
                    <th className="py-2.5 pr-3 text-right">Clicks</th>
                    <th className="py-2.5 pr-3 text-right">CTR</th>
                    <th className="py-2.5 text-right">Засах</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15 dark:divide-slate-800 text-xs">
                  {isLoadingData && sortedAds.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-sm text-on-surface-variant dark:text-slate-400"
                      >
                        <span className="inline-flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
                          <span>Ачаалж байна...</span>
                        </span>
                      </td>
                    </tr>
                  ) : sortedAds.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-sm text-on-surface-variant dark:text-slate-400"
                      >
                        Одоогоор бүртгэгдсэн зар алга байна.
                      </td>
                    </tr>
                  ) : (
                    sortedAds.map((ad) => (
                      <tr
                        key={ad.id}
                        className="hover:bg-surface-container-low/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 pr-3 font-semibold text-on-surface dark:text-slate-100 whitespace-nowrap">
                          {ad.partner}
                        </td>
                        <td className="py-3 pr-3 max-w-[220px]">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-medium text-on-surface dark:text-slate-200">
                              {ad.title}
                            </span>
                            {isSafeHttpUrl(ad.link) && (
                              <a
                                href={ad.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Зарын холбоос нээх"
                                className="text-primary dark:text-blue-400 shrink-0 hover:opacity-80"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {ad.levels.map((lvlKey) => {
                              const meta = AQI_LEVELS.find((l) => l.key === lvlKey);
                              return (
                                <span
                                  key={lvlKey}
                                  className="px-1.5 py-0.5 rounded bg-surface-container dark:bg-slate-800 text-[10px] font-medium text-on-surface-variant dark:text-slate-300"
                                >
                                  {meta?.labelMn ?? lvlKey}
                                </span>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={ad.active}
                            disabled={togglingAdId === ad.id}
                            onClick={() => void handleToggleAdActive(ad)}
                            aria-label={`${ad.partner} зарыг идэвхжүүлэх эсвэл зогсоох`}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                              ad.active
                                ? 'bg-emerald-600'
                                : 'bg-outline-variant dark:bg-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                ad.active ? 'translate-x-4' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums text-on-surface dark:text-slate-200">
                          {ad.views.toLocaleString('en-US')}
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums text-on-surface dark:text-slate-200">
                          {ad.clicks.toLocaleString('en-US')}
                        </td>
                        <td className="py-3 pr-3 text-right tabular-nums font-bold text-primary dark:text-blue-400">
                          {formatCtr(ad.clicks, ad.views)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleEditAd(ad)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container dark:bg-slate-800 hover:bg-surface-container-high dark:hover:bg-slate-700 text-xs font-medium text-on-surface dark:text-slate-100 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>Засах</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
