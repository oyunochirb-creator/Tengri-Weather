'use client';

import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { getAqiMeta, type AirReadingPoint } from '@/lib/aqi';
import { VIBE_OPTIONS, type LangCode, type VibeId } from '@/lib/weather-data';

interface AirHistoryMiniChartProps {
  history: AirReadingPoint[];
  avgAqi: number;
  lang: LangCode;
  vibe: VibeId;
  isLoading?: boolean;
}

function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function AirHistoryMiniChart({
  history,
  avgAqi,
  lang,
  vibe,
  isLoading = false,
}: AirHistoryMiniChartProps) {
  const vibeMeta = VIBE_OPTIONS.find((v) => v.id === vibe) ?? VIBE_OPTIONS[0];
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const visiblePoints = useMemo(() => {
    if (history.length <= 24) return history;
    return history.slice(-24);
  }, [history]);

  const stats = useMemo(() => {
    if (visiblePoints.length === 0) {
      return { max: Math.max(100, avgAqi), min: avgAqi, peak: avgAqi };
    }
    const values = visiblePoints.map((p) => p.avgAqi);
    const peak = Math.max(...values);
    const min = Math.min(...values);
    return {
      max: Math.max(100, Math.ceil(peak / 50) * 50),
      min,
      peak,
    };
  }, [visiblePoints, avgAqi]);

  const activePoint =
    hoveredIdx !== null && visiblePoints[hoveredIdx]
      ? visiblePoints[hoveredIdx]
      : visiblePoints[visiblePoints.length - 1] ?? null;

  const activeMeta = getAqiMeta(activePoint?.avgAqi ?? avgAqi);

  return (
    <div
      className={`p-5 flex flex-col gap-3.5 transition-all ${vibeMeta.cardClass} dark:bg-slate-900 dark:border-slate-800`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary dark:text-blue-400 shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-on-surface dark:text-slate-100">
            {lang === 'mn'
              ? 'Хотын дундаж агаарын бохирдол (24 цаг)'
              : 'City Avg Air Pollution (24h)'}
          </h3>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          {activePoint ? (
            <span className="font-semibold text-on-surface dark:text-slate-100">
              {formatClock(activePoint.at)} ·{' '}
              <span className={activeMeta.textClass}>
                {activePoint.avgAqi} ({lang === 'mn' ? activeMeta.labelMn : activeMeta.labelEn})
              </span>
            </span>
          ) : (
            <span className="text-on-surface-variant dark:text-slate-400">
              {lang === 'mn' ? 'Бичлэг хүлээж байна' : 'Awaiting readings'}
            </span>
          )}
        </div>
      </div>

      {isLoading && visiblePoints.length === 0 ? (
        <div className="h-24 flex items-center justify-center text-xs text-on-surface-variant dark:text-slate-400">
          {lang === 'mn' ? 'Түүх уншиж байна...' : 'Loading 24h history...'}
        </div>
      ) : visiblePoints.length === 0 ? (
        <div className="h-24 flex items-center justify-center text-xs text-on-surface-variant dark:text-slate-400">
          {lang === 'mn'
            ? 'Сүүлийн 24 цагийн түүх хараахан бүртгэгдээгүй байна.'
            : 'No 24-hour readings recorded yet.'}
        </div>
      ) : (
        <div className="space-y-2">
          <div
            className="h-24 flex items-end gap-1.5 pt-2 px-1 border-b border-outline-variant/25 dark:border-slate-800"
            role="list"
            aria-label={
              lang === 'mn'
                ? '24 цагийн хотын дундаж агаарын бохирдлын график'
                : '24-hour city average air pollution chart'
            }
          >
            {visiblePoints.map((point, idx) => {
              const meta = getAqiMeta(point.avgAqi);
              const heightPct = Math.max(
                14,
                Math.min(100, Math.round((point.avgAqi / stats.max) * 100))
              );
              const isHighlighted =
                hoveredIdx === idx ||
                (hoveredIdx === null && idx === visiblePoints.length - 1);

              return (
                <button
                  key={`${point.at}-${idx}`}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  title={`${formatClock(point.at)} · ${point.avgAqi}`}
                  aria-label={`${formatClock(point.at)} · ${point.avgAqi}`}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                >
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[20px] rounded-t-md transition-all ${meta.dotClass} ${
                      isHighlighted
                        ? 'opacity-100 ring-2 ring-on-surface/40 dark:ring-white/50'
                        : 'opacity-70 group-hover:opacity-95'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-on-surface-variant dark:text-slate-400 tabular-nums">
            <span>{formatClock(visiblePoints[0].at)}</span>
            <span>
              {lang === 'mn'
                ? `Доод ${stats.min} · Дээд ${stats.peak} · ${visiblePoints.length} хэмжилт`
                : `Min ${stats.min} · Peak ${stats.peak} · ${visiblePoints.length} readings`}
            </span>
            <span>{formatClock(visiblePoints[visiblePoints.length - 1].at)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
