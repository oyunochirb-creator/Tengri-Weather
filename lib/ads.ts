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

export function isSafeRedirectTarget(value: string): boolean {
  return isSafeImageUrl(value);
}

const LEVEL_ALIASES: Record<AqiLevelKey, string[]> = {
  clean: ['clean', 'цэвэр', 'сайн', 'good'],
  normal: ['normal', 'хэвийн', 'дунд зэрэг'],
  moderate: ['moderate', 'дунд', 'мэдрэг', 'sensitive'],
  polluted: ['polluted', 'бохирдолтой', 'муу', 'unhealthy'],
  bad: ['bad', 'маш муу', 'муу', 'very unhealthy', 'very poor'],
  hazardous: ['hazardous', 'аюултай', 'онц аюултай'],
};

export function adMatchesLevel(
  adLevels: unknown[],
  currentKey: AqiLevelKey,
  currentLabelMn?: string
): boolean {
  if (!Array.isArray(adLevels) || adLevels.length === 0) return false;
  const accepted = new Set<string>(LEVEL_ALIASES[currentKey] ?? [currentKey]);
  accepted.add(currentKey.toLowerCase());
  if (currentLabelMn) {
    accepted.add(currentLabelMn.trim().toLowerCase());
  }
  return adLevels.some(
    (entry) =>
      typeof entry === 'string' && accepted.has(entry.trim().toLowerCase())
  );
}

const CANONICAL_LEVEL_MAP: Record<string, AqiLevelKey> = {
  clean: 'clean',
  'цэвэр': 'clean',
  'сайн': 'clean',
  good: 'clean',
  normal: 'normal',
  'хэвийн': 'normal',
  'дунд зэрэг': 'normal',
  moderate: 'moderate',
  'дунд': 'moderate',
  'мэдрэг': 'moderate',
  sensitive: 'moderate',
  polluted: 'polluted',
  'бохирдолтой': 'polluted',
  'муу': 'polluted',
  unhealthy: 'polluted',
  bad: 'bad',
  'маш муу': 'bad',
  'very unhealthy': 'bad',
  'very poor': 'bad',
  hazardous: 'hazardous',
  'аюултай': 'hazardous',
  'онц аюултай': 'hazardous',
};

export function normalizeAdLevels(rawLevels: unknown): AqiLevelKey[] {
  if (!Array.isArray(rawLevels)) return [];
  const unique = new Set<AqiLevelKey>();
  for (const entry of rawLevels) {
    if (typeof entry !== 'string') continue;
    const mapped = CANONICAL_LEVEL_MAP[entry.trim().toLowerCase()];
    if (mapped) {
      unique.add(mapped);
    }
  }
  return Array.from(unique);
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

