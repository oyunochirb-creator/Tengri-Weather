'use client';

import { Cloud, Sun, Wind } from 'lucide-react';

interface TengerLogoProps {
  compact?: boolean;
}

export function TengerLogo({ compact = false }: TengerLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      {/* Vibrant multi-stop colorful emblem with Traditional Mongolian script "ᠲᠩᠷᠢ" on top */}
      <span
        className={`relative p-[2px] rounded-2xl bg-gradient-to-tr from-amber-400 via-rose-500 via-55% to-cyan-400 shadow-[0_6px_16px_-4px_rgba(14,165,233,0.45)] shrink-0 ${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        }`}
      >
        <span className="relative w-full h-full rounded-[14px] overflow-hidden bg-gradient-to-br from-sky-500 via-indigo-600 to-emerald-500 flex items-center justify-center">
          {/* Warm colorful glow accents */}
          <span
            aria-hidden="true"
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-300/75 blur-[5px]"
          />
          <span
            aria-hidden="true"
            className="absolute -bottom-2 -left-2 w-6 h-6 rounded-full bg-pink-400/55 blur-[5px]"
          />

          {/* Subtle atmospheric Lucide icons behind the script */}
          <Sun
            aria-hidden="true"
            className="absolute top-1 right-1 w-3 h-3 text-amber-200/85"
          />
          <Cloud
            aria-hidden="true"
            className="absolute bottom-1 left-1 w-3 h-3 text-cyan-100/70"
          />
          <Wind
            aria-hidden="true"
            className="absolute bottom-1 right-1 w-2.5 h-2.5 text-emerald-200/75"
          />

          {/* Traditional Mongolian Script "Тэнгэр" (ᠲᠩᠷᠢ) on top of the logo */}
          <span
            lang="mn-Mong"
            aria-label="Тэнгэр (Монгол бичиг)"
            className={`relative z-10 mongol-script-vertical font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] ${
              compact ? 'text-[15px]' : 'text-[19px]'
            }`}
          >
            ᠲᠩᠷᠢ
          </span>
        </span>
      </span>

      {/* Colorful Brand Wordmark */}
      {!compact && (
        <span className="flex flex-col leading-none text-left">
          <span className="text-[17px] font-extrabold tracking-tight flex items-center gap-1.5">
            <span className="bg-gradient-to-r from-sky-600 via-indigo-600 via-55% to-amber-500 dark:from-sky-300 dark:via-violet-300 dark:to-amber-300 bg-clip-text text-transparent">
              Tenger
            </span>
            <span className="text-on-surface dark:text-slate-100 font-bold">
              Weather
            </span>
          </span>
          <span className="text-[10px] font-semibold tracking-wide text-on-surface-variant dark:text-slate-400 mt-0.5">
            Тэнгэр · Монгол орон
          </span>
        </span>
      )}
    </span>
  );
}
