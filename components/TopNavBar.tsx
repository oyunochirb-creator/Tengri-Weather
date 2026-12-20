'use client';

import Image from 'next/image';
import {
  Calendar,
  FileBarChart2,
  Home,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Search,
  User,
} from 'lucide-react';
import { APP_ASSETS } from '@/lib/assets';
import type { LangCode, ViewId } from '@/lib/weather-data';
import { TengerLogo } from './TengerLogo';

interface TopNavBarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  activeCityName: string;
  onOpenSearch: () => void;
  lang: LangCode;
}

export function TopNavBar({
  activeView,
  onSelectView,
  activeCityName,
  onOpenSearch,
  lang,
}: TopNavBarProps) {
  const navItems: { id: ViewId; labelMn: string; labelEn: string }[] = [
    { id: 'dashboard', labelMn: 'Хяналтын самбар', labelEn: 'Air Pollution' },
    { id: 'home', labelMn: 'Өнөөдөр', labelEn: 'Today' },
    { id: 'forecast', labelMn: '7 хоног', labelEn: 'Forecast' },
    { id: 'map', labelMn: 'Газрын зураг', labelEn: 'Map' },
    { id: 'details', labelMn: 'Дэлгэрэнгүй', labelEn: 'Details' },
  ];

  const mobileTabs: {
    id: ViewId;
    labelMn: string;
    labelEn: string;
    icon: typeof Home;
  }[] = [
    { id: 'dashboard', labelMn: 'Бохирдол', labelEn: 'Air', icon: LayoutDashboard },
    { id: 'home', labelMn: 'Өнөөдөр', labelEn: 'Today', icon: Home },
    { id: 'forecast', labelMn: '7 хоног', labelEn: '7-Day', icon: Calendar },
    { id: 'map', labelMn: 'Зураг', labelEn: 'Map', icon: MapIcon },
    { id: 'profile', labelMn: 'Профайл', labelEn: 'Profile', icon: User },
  ];

  return (
    <>
      {/* Desktop 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-surface/85 dark:bg-slate-950/85 backdrop-blur-xl border-b border-outline-variant/25 dark:border-slate-800">
        {/* Desktop Header */}
        <div className="hidden md:flex max-w-[1440px] mx-auto items-center justify-between gap-8 px-6 h-16">
          {/* Zone 1: Colorful Brand Emblem with Traditional Mongolian Script */}
          <button
            type="button"
            onClick={() => onSelectView('dashboard')}
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl px-1 py-0.5 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <TengerLogo />
          </button>

          {/* Zone 2: 5 Single-Line Navigation Links */}
          <nav aria-label="Primary Navigation" className="flex items-center gap-6">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md px-1 ${
                    isActive
                      ? 'text-primary dark:text-blue-400 font-semibold'
                      : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-slate-100'
                  }`}
                >
                  {lang === 'mn' ? item.labelMn : item.labelEn}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-1 right-1 -bottom-[13px] h-0.5 bg-primary dark:bg-blue-400 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Profile & Vibe) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onSelectView('profile')}
              className={`flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                activeView === 'profile'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-low dark:bg-slate-900 text-on-surface dark:text-slate-100 border border-outline-variant/40 dark:border-slate-800 hover:bg-surface-container dark:hover:bg-slate-800'
              }`}
            >
              <span className="relative w-6 h-6 rounded-full overflow-hidden shrink-0 border border-outline-variant/30">
                <Image
                  src={APP_ASSETS.researcherProfileAvatar}
                  alt="Бат-Эрдэнэ Д."
                  fill
                  sizes="24px"
                  className="object-cover"
                  referrerPolicy="no-referrer"
                />
              </span>
              <span>{lang === 'mn' ? 'Профайл & Vibe' : 'Profile & Vibe'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Compact Header (< 15% aggregate sticky cap) */}
        <div className="flex md:hidden items-center justify-between px-3 h-[52px] gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onSelectView('dashboard')}
              aria-label="Tenger Weather"
              className="shrink-0 cursor-pointer rounded-xl min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <TengerLogo compact />
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center gap-1.5 min-h-[44px] text-on-surface dark:text-slate-100 font-bold text-sm whitespace-nowrap min-w-0 cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-primary dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[155px]">
                {activeView === 'map' || activeView === 'dashboard'
                  ? lang === 'mn'
                    ? 'Улаанбаатар'
                    : 'Ulaanbaatar'
                  : activeCityName}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectView('details')}
              aria-label={lang === 'mn' ? 'Дэлгэрэнгүй' : 'Details'}
              className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                activeView === 'details'
                  ? 'bg-primary-fixed text-primary dark:bg-blue-950 dark:text-blue-300'
                  : 'text-on-surface-variant dark:text-slate-300 hover:bg-surface-container dark:hover:bg-slate-800'
              }`}
            >
              <FileBarChart2 className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label={lang === 'mn' ? 'Хайлт' : 'Search'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-on-surface dark:text-slate-200 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (Natural Thumb Zone + Safe Area) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/95 dark:bg-slate-950/95 backdrop-blur-2xl border-t border-outline-variant/25 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)]"
      >
        <div className="grid grid-cols-5 items-center max-w-md mx-auto px-1.5 h-[60px]">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectView(tab.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors cursor-pointer active:scale-95 ${
                  isActive
                    ? 'text-primary dark:text-blue-400 bg-primary-fixed/45 dark:bg-blue-950/60'
                    : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-[21px] h-[21px] ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap tracking-tight">
                  {lang === 'mn' ? tab.labelMn : tab.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
