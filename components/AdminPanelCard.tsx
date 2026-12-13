'use client';

import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  ExternalLink,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
  PRIMARY_ADMIN_UID,
} from '@/lib/firebase';
import { VIBE_OPTIONS, type LangCode, type VibeId } from '@/lib/weather-data';

interface AdminRecord {
  uid: string;
  role: 'admin';
  email?: string;
  displayName?: string;
  addedBy: string;
}

interface AdminPanelCardProps {
  currentUser: User;
  vibe: VibeId;
  lang: LangCode;
  onRefreshAir: () => Promise<void> | void;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function AdminPanelCard({
  currentUser,
  vibe,
  lang,
  onRefreshAir,
}: AdminPanelCardProps) {
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [isLoadingAdmins, setIsLoadingAdmins] = useState(true);
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshingCache, setIsRefreshingCache] = useState(false);

  const fetchAdminsFromFirestore = useCallback(async (): Promise<AdminRecord[]> => {
    const path = 'admins';
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const list: AdminRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Partial<AdminRecord>;
      list.push({
        uid: data.uid ?? docSnap.id,
        role: 'admin',
        email: data.email,
        displayName: data.displayName,
        addedBy: data.addedBy ?? PRIMARY_ADMIN_UID,
      });
    });

    if (!list.some((a) => a.uid === PRIMARY_ADMIN_UID)) {
      list.unshift({
        uid: PRIMARY_ADMIN_UID,
        role: 'admin',
        email: PRIMARY_ADMIN_EMAIL,
        displayName: 'Primary Admin',
        addedBy: PRIMARY_ADMIN_UID,
      });
    }
    return list;
  }, []);

  const loadAdmins = useCallback(async () => {
    setIsLoadingAdmins(true);
    setErrorMessage(null);
    try {
      const list = await fetchAdminsFromFirestore();
      setAdmins(list);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      } catch (wrapped) {
        setErrorMessage(
          wrapped instanceof Error ? wrapped.message : 'Admin list error'
        );
      }
    } finally {
      setIsLoadingAdmins(false);
    }
  }, [fetchAdminsFromFirestore]);

  useEffect(() => {
    let active = true;
    fetchAdminsFromFirestore()
      .then((list) => {
        if (!active) return;
        setAdmins(list);
        setErrorMessage(null);
        setIsLoadingAdmins(false);
      })
      .catch((error) => {
        if (!active) return;
        try {
          handleFirestoreError(error, OperationType.LIST, 'admins');
        } catch (wrapped) {
          setErrorMessage(
            wrapped instanceof Error ? wrapped.message : 'Admin list error'
          );
        } finally {
          setIsLoadingAdmins(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fetchAdminsFromFirestore]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = newUid.trim();
    const cleanEmail = newEmail.trim();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!VALID_ID_REGEX.test(cleanUid)) {
      setErrorMessage(
        lang === 'mn'
          ? 'UID буруу форматтай байна (зөвхөн үсэг, тоо, _, -).'
          : 'Invalid UID format (letters, numbers, _, - only).'
      );
      return;
    }

    if (cleanEmail.length > 200) {
      setErrorMessage(
        lang === 'mn' ? 'Имэйл хаяг хэт урт байна.' : 'Email is too long.'
      );
      return;
    }

    setIsSubmitting(true);
    const path = `admins/${cleanUid}`;
    try {
      await setDoc(doc(db, 'admins', cleanUid), {
        uid: cleanUid,
        role: 'admin',
        addedBy: currentUser.uid,
        ...(cleanEmail ? { email: cleanEmail } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewUid('');
      setNewEmail('');
      setStatusMessage(
        lang === 'mn'
          ? `${cleanUid} админаар нэмэгдлээ.`
          : `Added ${cleanUid} as admin.`
      );
      await loadAdmins();
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch (wrapped) {
        setErrorMessage(
          wrapped instanceof Error ? wrapped.message : 'Failed to add admin'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (targetUid: string) => {
    if (targetUid === PRIMARY_ADMIN_UID) return;
    setErrorMessage(null);
    setStatusMessage(null);
    const path = `admins/${targetUid}`;
    try {
      await deleteDoc(doc(db, 'admins', targetUid));
      setAdmins((prev) => prev.filter((a) => a.uid !== targetUid));
      setStatusMessage(
        lang === 'mn'
          ? `${targetUid} админ эрхээс хасагдлаа.`
          : `Removed admin ${targetUid}.`
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (wrapped) {
        setErrorMessage(
          wrapped instanceof Error ? wrapped.message : 'Failed to remove admin'
        );
      }
    }
  };

  const handleForceRefreshCache = async () => {
    setIsRefreshingCache(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await deleteDoc(doc(db, 'cache', 'latest'));
      await onRefreshAir();
      setStatusMessage(
        lang === 'mn'
          ? 'AQI кэшийг цэвэрлэж шинэчлэлээ.'
          : 'Cleared AQI cache and refreshed live data.'
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, 'cache/latest');
      } catch (wrapped) {
        setErrorMessage(
          wrapped instanceof Error ? wrapped.message : 'Failed to clear cache'
        );
      }
    } finally {
      setIsRefreshingCache(false);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-on-surface dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>{lang === 'mn' ? 'Админ удирдлага' : 'Admin Console'}</span>
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href="#/admin"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 text-on-surface dark:text-slate-100 text-xs font-semibold hover:bg-surface-container dark:hover:bg-slate-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-primary dark:text-blue-400" aria-hidden="true" />
            <span>{lang === 'mn' ? 'Админ самбар' : 'Full Admin'}</span>
          </a>
          <button
            type="button"
            onClick={() => void handleForceRefreshCache()}
            disabled={isRefreshingCache}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshingCache ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{lang === 'mn' ? 'Кэш шинэчлэх' : 'Force Sync AQI'}</span>
          </button>
        </div>
      </div>

      <div
        className={`p-4 space-y-4 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
      >
        <form onSubmit={handleAddAdmin} className="space-y-2.5">
          <label
            htmlFor="admin-uid-input"
            className="block text-xs font-semibold text-on-surface-variant dark:text-slate-300"
          >
            {lang === 'mn' ? 'Шинэ админ UID нэмэх' : 'Add Admin by Firebase UID'}
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="admin-uid-input"
              type="text"
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder={lang === 'mn' ? 'Firebase UID...' : 'Firebase UID...'}
              maxLength={128}
              className="flex-1 bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={lang === 'mn' ? 'Имэйл (заавал биш)' : 'Email (optional)'}
              maxLength={200}
              className="sm:w-44 bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-on-surface dark:text-slate-100 placeholder:text-outline focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={isSubmitting || !newUid.trim()}
              className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'mn' ? 'Нэмэх' : 'Add'}</span>
            </button>
          </div>
        </form>

        {statusMessage && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {statusMessage}
          </p>
        )}
        {errorMessage && (
          <p className="text-xs font-medium text-error dark:text-red-400 break-all">
            {errorMessage}
          </p>
        )}

        <div className="space-y-2 pt-2 border-t border-outline-variant/20 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-on-surface-variant dark:text-slate-400">
            <span>{lang === 'mn' ? 'Бүртгэлтэй админууд' : 'Registered Admins'}</span>
            <span className="tabular-nums">
              {isLoadingAdmins ? '...' : admins.length}
            </span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin">
            {admins.map((admin) => {
              const isPrimary = admin.uid === PRIMARY_ADMIN_UID;
              return (
                <div
                  key={admin.uid}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-surface-container-low dark:bg-slate-800/70 border border-outline-variant/20 dark:border-slate-700"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCheck
                      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-on-surface dark:text-slate-100 truncate">
                        {admin.uid}
                      </p>
                      <p className="text-[11px] text-on-surface-variant dark:text-slate-400 truncate">
                        {admin.email || (isPrimary ? PRIMARY_ADMIN_EMAIL : 'Admin')}
                        {isPrimary
                          ? lang === 'mn'
                            ? ' · Үндсэн админ'
                            : ' · Primary'
                          : ''}
                      </p>
                    </div>
                  </div>
                  {!isPrimary && (
                    <button
                      type="button"
                      onClick={() => void handleRemoveAdmin(admin.uid)}
                      aria-label={lang === 'mn' ? 'Админ хасах' : 'Remove admin'}
                      className="p-1.5 rounded-md text-error hover:bg-error-container/60 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
