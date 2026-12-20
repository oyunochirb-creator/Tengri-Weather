'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { User } from 'firebase/auth';
import {
  Bell,
  Brush,
  Check,
  ChevronRight,
  Feather,
  Globe,
  HelpCircle,
  Info,
  Layers,
  LogIn,
  LogOut,
  Moon,
  Palette,
  Scissors,
  Shapes,
  ShieldCheck,
  Sparkles,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import { APP_ASSETS } from '@/lib/assets';
import {
  formatTemp,
  getAqiMeta,
  VIBE_OPTIONS,
  type CityWeather,
  type LangCode,
  type TempUnit,
  type VibeId,
} from '@/lib/weather-data';
import { AdminPanelCard } from './AdminPanelCard';
import { WeatherIcon } from './WeatherIcon';

interface ProfileVibeViewProps {
  city: CityWeather;
  vibe: VibeId;
  onChangeVibe: (vibe: VibeId) => void;
  lang: LangCode;
  onToggleLang: () => void;
  tempUnit: TempUnit;
  onToggleTempUnit: () => void;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  firebaseUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefreshAir: () => Promise<void> | void;
}

const VIBE_ICONS: Record<VibeId, typeof Brush> = {
  '2d-cartoon': Brush,
  anime: Sparkles,
  'paper-cutout': Layers,
  claymation: Shapes,
  'felt-animation': Scissors,
  embroidery: Feather,
};

export function ProfileVibeView({
  city,
  vibe,
  onChangeVibe,
  lang,
  onToggleLang,
  tempUnit,
  onToggleTempUnit,
  notificationsEnabled,
  onToggleNotifications,
  darkMode,
  onToggleDarkMode,
  firebaseUser,
  authReady,
  isAdmin,
  authError,
  onSignIn,
  onSignOut,
  onRefreshAir,
}: ProfileVibeViewProps) {
  const [infoModal, setInfoModal] = useState<'help' | 'about' | null>(null);
  const activeVibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const ActiveVibeIcon = VIBE_ICONS[vibe];
  const aqiMeta = getAqiMeta(city.aqi);

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 pt-6 pb-28 md:pb-12 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile Header, Admin Panel & Settings */}
        <div className="lg:col-span-5 space-y-6">
          {/* User Profile Header Card */}
          <section className={`p-6 space-y-4 transition-all ${activeVibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-full overflow-hidden shrink-0 border-2 border-primary-fixed dark:border-blue-800 bg-primary-container">
                <Image
                  src={firebaseUser?.photoURL || APP_ASSETS.researcherProfileAvatar}
                  alt={firebaseUser?.displayName || 'Бат-Эрдэнэ Д.'}
                  fill
                  sizes="64px"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold text-on-surface dark:text-slate-100 truncate">
                    {firebaseUser?.displayName || 'Бат-Эрдэнэ Д.'}
                  </h1>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>{lang === 'mn' ? 'Админ' : 'Admin'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant dark:text-slate-400 truncate">
                  {firebaseUser?.email || 'baterdene@tenger.mn'}
                </p>
                {firebaseUser ? (
                  <p className="text-[11px] font-mono text-on-surface-variant dark:text-slate-400 mt-1 truncate">
                    UID: {firebaseUser.uid}
                  </p>
                ) : (
                  <p className="text-xs font-medium text-primary dark:text-blue-400 mt-1">
                    {lang === 'mn'
                      ? 'Премиум хэрэглэгч · Улаанбаатар'
                      : 'Premium Member · Ulaanbaatar'}
                  </p>
                )}
              </div>
            </div>

            {authReady && (
              <div className="pt-3 border-t border-outline-variant/20 dark:border-slate-800 flex items-center justify-between gap-3">
                {firebaseUser ? (
                  <>
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">
                      {isAdmin
                        ? lang === 'mn'
                          ? 'Админ эрх баталгаажсан'
                          : 'Verified Administrator'
                        : lang === 'mn'
                          ? 'Google бүртгэлээр нэвтэрсэн'
                          : 'Signed in with Google'}
                    </span>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-low dark:bg-slate-800 border border-outline-variant/35 dark:border-slate-700 text-xs font-semibold text-on-surface dark:text-slate-200 hover:bg-surface-container dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'mn' ? 'Гарах' : 'Sign out'}</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {lang === 'mn'
                        ? 'Google-ээр нэвтрэх (Админ / Хувийн бүртгэл)'
                        : 'Sign in with Google'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {authError && (
              <p className="text-xs text-error dark:text-red-400 break-all">
                {authError}
              </p>
            )}
          </section>

          {firebaseUser && isAdmin && (
            <AdminPanelCard
              currentUser={firebaseUser}
              vibe={vibe}
              lang={lang}
              onRefreshAir={onRefreshAir}
            />
          )}

          {/* Preferences & Settings Section */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-on-surface dark:text-slate-100">
              {lang === 'mn' ? 'Тохиргоо' : 'Preferences'}
            </h2>
            <div className={`divide-y divide-outline-variant/15 dark:divide-slate-800 overflow-hidden transition-all ${activeVibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}>
              {/* Language Selector */}
              <button
                type="button"
                onClick={onToggleLang}
                className="w-full text-left flex items-center justify-between p-4 hover:bg-surface-container-low dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <Globe className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <span className="block text-sm font-medium text-on-surface dark:text-slate-100">
                      Хэл / Language
                    </span>
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">
                      {lang === 'mn' ? 'Монгол (Халх)' : 'English'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
              </button>

              {/* Temperature Units */}
              <button
                type="button"
                onClick={onToggleTempUnit}
                className="w-full text-left flex items-center justify-between p-4 hover:bg-surface-container-low dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <Thermometer className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <span className="block text-sm font-medium text-on-surface dark:text-slate-100">
                      {lang === 'mn' ? 'Температурын нэгж' : 'Temperature Unit'}
                    </span>
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">
                      {tempUnit === 'C'
                        ? lang === 'mn'
                          ? 'Цельсий (°C)'
                          : 'Celsius (°C)'
                        : lang === 'mn'
                          ? 'Фаренгейт (°F)'
                          : 'Fahrenheit (°F)'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
              </button>

              {/* Appearance / Theme */}
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="w-full text-left flex items-center justify-between p-4 hover:bg-surface-container-low dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  {darkMode ? (
                    <Moon className="w-5 h-5 text-primary" aria-hidden="true" />
                  ) : (
                    <Sun className="w-5 h-5 text-primary" aria-hidden="true" />
                  )}
                  <div>
                    <span className="block text-sm font-medium text-on-surface dark:text-slate-100">
                      {lang === 'mn' ? 'Харагдах горим' : 'Appearance'}
                    </span>
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">
                      {darkMode
                        ? lang === 'mn'
                          ? 'Шөнийн горим (Dark)'
                          : 'Dark Mode'
                        : lang === 'mn'
                          ? 'Өдрийн горим (Light)'
                          : 'Light Mode'}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
              </button>

              {/* Notifications Toggle */}
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3.5">
                  <Bell className="w-5 h-5 text-primary dark:text-blue-400" aria-hidden="true" />
                  <div>
                    <span className="block text-sm font-medium text-on-surface dark:text-slate-100">
                      {lang === 'mn' ? 'Мэдэгдэл' : 'Alerts & Notifications'}
                    </span>
                    <span className="text-xs text-on-surface-variant dark:text-slate-400">
                      {notificationsEnabled
                        ? lang === 'mn'
                          ? 'Цаг агаарын сэрэмжлүүлэг асаалттай'
                          : 'Weather & AQI alerts active'
                        : lang === 'mn'
                          ? 'Сэрэмжлүүлэг унтраалттай'
                          : 'Alerts paused'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationsEnabled}
                  aria-label={lang === 'mn' ? 'Мэдэгдэл солих' : 'Toggle notifications'}
                  onClick={onToggleNotifications}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    notificationsEnabled
                      ? 'bg-primary'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Support & About */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-on-surface dark:text-slate-100">
              {lang === 'mn' ? 'Бусад' : 'Support & Info'}
            </h2>
            <div className={`divide-y divide-outline-variant/15 dark:divide-slate-800 overflow-hidden transition-all ${activeVibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}>
              <button
                type="button"
                onClick={() => setInfoModal('help')}
                className="w-full text-left flex items-center justify-between p-4 hover:bg-surface-container-low dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <HelpCircle className="w-5 h-5 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
                  <span className="text-sm font-medium text-on-surface dark:text-slate-100">
                    {lang === 'mn' ? 'Тусламж & Дэмжлэг' : 'Help & Support'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setInfoModal('about')}
                className="w-full text-left flex items-center justify-between p-4 hover:bg-surface-container-low dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <Info className="w-5 h-5 text-on-surface-variant dark:text-slate-400" aria-hidden="true" />
                  <span className="text-sm font-medium text-on-surface dark:text-slate-100">
                    {lang === 'mn' ? 'Аппын тухай' : 'About Tenger Weather'}
                  </span>
                </div>
                <span className="text-xs text-on-surface-variant dark:text-slate-400 tabular-nums">
                  v2.4.0
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Live Vibe Preview + VIBE Style Selector */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex justify-between items-start gap-4">
            <div>
              <h2 className="text-xl font-semibold text-on-surface dark:text-slate-100">
                {lang === 'mn' ? 'VIBE загвар' : 'VIBE Visual Style'}
              </h2>
              <p className="text-sm text-on-surface-variant dark:text-slate-400 mt-0.5">
                {lang === 'mn'
                  ? 'Сонгосон урлагийн хэв маягаар аппликейшны бүх дүрслэл өөрчлөгдөнө'
                  : 'Every screen adopts the artwork, texture, and visual framing of your chosen Vibe'}
              </p>
            </div>
            <Palette className="w-5 h-5 text-primary dark:text-blue-400 shrink-0 mt-1" aria-hidden="true" />
          </div>

          {/* Instant Live Vibe Scene Preview Card */}
          <div
            className={`relative overflow-hidden min-h-[190px] flex items-end p-5 md:p-6 transition-all duration-300 ${activeVibeMeta.heroFrameClass}`}
          >
            <Image
              src={activeVibeMeta.artwork}
              alt={activeVibeMeta.title}
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />

            <div className="relative z-10 w-full flex flex-wrap items-end justify-between gap-4 text-white">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                  <WeatherIcon condition={city.condition} className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs font-medium text-white/85 flex items-center gap-1.5">
                    <ActiveVibeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{activeVibeMeta.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'mn' ? city.nameMn : city.nameEn}</span>
                  </p>
                  <div className="flex items-baseline gap-2.5 mt-0.5">
                    <span className="text-3xl md:text-4xl font-bold tabular-nums">
                      {formatTemp(city.tempC, tempUnit)}
                    </span>
                    <span className="text-sm font-medium text-white/90">
                      {lang === 'mn' ? city.conditionMn : city.conditionEn}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[11px] text-white/75 block">
                  {lang === 'mn' ? 'Идэвхтэй хэв маяг' : 'Active Vibe'}
                </span>
                <span className="text-sm font-bold tabular-nums text-white">
                  {lang === 'mn' ? 'Бохирдол' : 'Air Pollution'} {city.aqi} ·{' '}
                  {lang === 'mn' ? aqiMeta.labelMn : aqiMeta.labelEn}
                </span>
              </div>
            </div>
          </div>

          {/* 6 Vibe Options Grid with Real Medium Artwork */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {VIBE_OPTIONS.map((option) => {
              const Icon = VIBE_ICONS[option.id];
              const isSelected = vibe === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onChangeVibe(option.id)}
                  className={`group relative overflow-hidden text-left flex flex-col transition-all cursor-pointer ${option.cardClass} dark:bg-slate-900 ${
                    isSelected
                      ? 'ring-3 ring-primary ring-offset-2 dark:ring-offset-slate-950 scale-[1.01]'
                      : 'hover:-translate-y-0.5'
                  }`}
                >
                  <div className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container">
                    <Image
                      src={option.artwork}
                      alt={option.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 220px"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    {isSelected && (
                      <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>

                  <div className="p-3 flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${option.accentBg}`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-on-surface dark:text-slate-100 truncate">
                        {option.title}
                      </span>
                      <span className="text-[11px] text-on-surface-variant dark:text-slate-400 block truncate">
                        {lang === 'mn' ? option.subtitleMn : option.subtitleEn}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Info Modal for Help / About */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="w-full max-w-md bg-surface-container-lowest dark:bg-slate-900 border border-outline-variant/30 dark:border-slate-700 rounded-2xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface dark:text-slate-100">
                {infoModal === 'help'
                  ? lang === 'mn'
                    ? 'Тусламж & Дэмжлэг'
                    : 'Help & Support'
                  : lang === 'mn'
                    ? 'Tenger Weather тухай'
                    : 'About Tenger Weather'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close"
                className="p-2 rounded-full hover:bg-surface-container dark:hover:bg-slate-800 text-on-surface-variant cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {infoModal === 'help' ? (
              <div className="space-y-3 text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
                <p>
                  {lang === 'mn'
                    ? 'Агаарын чанарын индекс (AQI) нь PM2.5, PM10 тоосонцрын хэмжилтэд суурилан 0–500 хооронд үнэлэгдэнэ. Станцууд хэсгээс дүүрэг бүрийн бодит мэдээллийг харна уу.'
                    : 'AQI values range from 0 to 500 based on live PM2.5 and PM10 particulate readings across 12 Ulaanbaatar monitoring stations.'}
                </p>
                <p className="text-xs text-outline">
                  {lang === 'mn'
                    ? 'Холбоо барих: support@tenger.mn'
                    : 'Support contact: support@tenger.mn'}
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
                <p>
                  {lang === 'mn'
                    ? 'Tenger Weather v2.4.0 — Улаанбаатарын агаарын бохирдлын хяналт болон Монгол Улсын 7 хоногийн цаг агаарын мэдээллийн нэгдсэн платформ.'
                    : 'Tenger Weather v2.4.0 — Unified air quality and meteorological monitoring system for Ulaanbaatar and across Mongolia.'}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              {lang === 'mn' ? 'Хаах' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
