import type { AqiLevelKey } from './aqi';

export interface AdCampaign {
  id: string;
  partner: string;
  title: string;
  imageUrl: string;
  link: string;
  levels: AqiLevelKey[];
  active: boolean;
  views: number;
  clicks: number;
  createdBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AiExplanationRecord {
  id: string;
  text: string;
  avgAqi: number;
  level: AqiLevelKey;
  model: string;
  createdBy: string;
  createdAt?: string;
}

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

export function calculateCtrPercent(clicks: number, views: number): number {
  if (!Number.isFinite(views) || views <= 0) return 0;
  if (!Number.isFinite(clicks) || clicks <= 0) return 0;
  return (clicks / views) * 100;
}

export function formatCtr(clicks: number, views: number): string {
  return `${calculateCtrPercent(clicks, views).toFixed(2)}%`;
}

export function sortAdsByCtr(ads: AdCampaign[]): AdCampaign[] {
  return [...ads].sort((a, b) => {
    const ctrDiff =
      calculateCtrPercent(b.clicks, b.views) - calculateCtrPercent(a.clicks, a.views);
    if (Math.abs(ctrDiff) > 0.0001) return ctrDiff;
    if (b.clicks !== a.clicks) return b.clicks - a.clicks;
    if (b.views !== a.views) return b.views - a.views;
    return a.partner.localeCompare(b.partner);
  });
}
