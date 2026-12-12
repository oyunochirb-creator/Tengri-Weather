import { NextResponse } from 'next/server';
import {
  addDoc,
  collection,
  doc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  getAqiMeta,
  type AirApiResponse,
  type AirReadingPoint,
  type AqiLevelKey,
  type LiveAirStation,
} from '@/lib/aqi';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE_TTL_MS = 10 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const UB_BOUNDS = {
  minLat: 47.8,
  maxLat: 48.0,
  minLon: 106.7,
  maxLon: 107.1,
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {},
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface WaqiBoundsItem {
  lat: number;
  lon: number;
  uid: number;
  aqi: string | number;
  station?: {
    name?: string;
    time?: string;
  };
}

interface CacheLatestDoc {
  stations?: LiveAirStation[];
  avgAqi?: number;
  level?: AqiLevelKey;
  updatedAt?: unknown;
}

const KNOWN_STATION_LABELS: Array<{
  keywords: string[];
  nameMn: string;
  nameEn: string;
  districtMn: string;
  districtEn: string;
}> = [
  {
    keywords: ['baruun 4', 'west crossroad', 'баруун 4'],
    nameMn: 'Баруун 4 зам',
    nameEn: 'West 4-Way Intersection',
    districtMn: 'Баянгол дүүрэг',
    districtEn: 'Bayangol District',
  },
  {
    keywords: ['bayankhoshuu', 'баянхошуу'],
    nameMn: 'Баянхошуу',
    nameEn: 'Bayankhoshuu',
    districtMn: 'Сонгинохайрхан дүүрэг',
    districtEn: 'Songinokhairkhan District',
  },
  {
    keywords: ['tolgoit', 'толгойт'],
    nameMn: 'Толгойт',
    nameEn: 'Tolgoit',
    districtMn: 'Сонгинохайрхан дүүрэг',
    districtEn: 'Songinokhairkhan District',
  },
  {
    keywords: ['amgalan', 'амгалан'],
    nameMn: 'Амгалан',
    nameEn: 'Amgalan',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
  },
  {
    keywords: ['misheel', 'мишээл'],
    nameMn: 'Мишээл Экспо',
    nameEn: 'Misheel Expo',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
  },
  {
    keywords: ['mnb', 'tv', 'телевиз'],
    nameMn: 'МҮОНРТ (Телевиз)',
    nameEn: 'MNB Broadcasting',
    districtMn: 'Баянгол дүүрэг',
    districtEn: 'Bayangol District',
  },
  {
    keywords: ['100 ail', '100 айл', 'zuun ail'],
    nameMn: '100 айл',
    nameEn: '100 Ail',
    districtMn: 'Сүхбаатар дүүрэг',
    districtEn: 'Sukhbaatar District',
  },
  {
    keywords: ['bukhiin', 'wrestling', 'бөхийн'],
    nameMn: 'Бөхийн өргөө',
    nameEn: 'Wrestling Palace',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
  },
  {
    keywords: ['embassy', 'us embassy', 'элчин'],
    nameMn: 'АНУ-ын ЭСЯ орчим',
    nameEn: 'U.S. Embassy Area',
    districtMn: 'Сүхбаатар дүүрэг',
    districtEn: 'Sukhbaatar District',
  },
  {
    keywords: ['nisekh', 'airport', 'buyant', 'нисэх'],
    nameMn: 'Нисэх',
    nameEn: 'Nisekh',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
  },
  {
    keywords: ['zaisan', 'зайсан'],
    nameMn: 'Зайсан',
    nameEn: 'Zaisan',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
  },
  {
    keywords: ['urgakh', 'ургах'],
    nameMn: 'Ургах наран',
    nameEn: 'Urgakh Naran',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
  },
  {
    keywords: ['hailast', 'khailaast', 'хайлааст'],
    nameMn: 'Хайлааст',
    nameEn: 'Khailaast',
    districtMn: 'Чингэлтэй дүүрэг',
    districtEn: 'Chingeltei District',
  },
  {
    keywords: ['dambadarjaa', 'дамбадаржаа'],
    nameMn: 'Дамбадаржаа',
    nameEn: 'Dambadarjaa',
    districtMn: 'Сүхбаатар дүүрэг',
    districtEn: 'Sukhbaatar District',
  },
  {
    keywords: ['nalaikh', 'налайх'],
    nameMn: 'Налайх',
    nameEn: 'Nalaikh',
    districtMn: 'Налайх дүүрэг',
    districtEn: 'Nalaikh District',
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function latLonToMapCoords(lat: number, lon: number): { mapX: number; mapY: number } {
  const xRatio = (lon - UB_BOUNDS.minLon) / (UB_BOUNDS.maxLon - UB_BOUNDS.minLon);
  const yRatio = (UB_BOUNDS.maxLat - lat) / (UB_BOUNDS.maxLat - UB_BOUNDS.minLat);
  return {
    mapX: clamp(Math.round(xRatio * 80 + 10), 8, 92),
    mapY: clamp(Math.round(yRatio * 76 + 12), 10, 90),
  };
}

function cleanWaqiName(rawName: string): string {
  return rawName
    .replace(/,\s*Ulaanbaatar,\s*Mongolia$/i, '')
    .replace(/,\s*Mongolia$/i, '')
    .replace(/\s*\(Улаанбаатар\)$/i, '')
    .trim();
}

function localizeStationMeta(rawName: string, uid: number) {
  const lower = rawName.toLowerCase();
  const matched = KNOWN_STATION_LABELS.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  if (matched) {
    return matched;
  }
  const cleaned = cleanWaqiName(rawName) || `Station ${uid}`;
  return {
    nameMn: cleaned,
    nameEn: cleaned,
    districtMn: 'Улаанбаатар хот',
    districtEn: 'Ulaanbaatar',
  };
}

function normalizeStation(item: WaqiBoundsItem): LiveAirStation | null {
  if (item.aqi === '-' || item.aqi === null || item.aqi === undefined) {
    return null;
  }
  const numericAqi = Number(item.aqi);
  if (!Number.isFinite(numericAqi) || numericAqi < 0 || numericAqi > 2000) {
    return null;
  }

  const lat = Number(item.lat);
  const lon = Number(item.lon);
  const uid = Number(item.uid);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(uid)) {
    return null;
  }

  const aqi = Math.round(numericAqi);
  const meta = getAqiMeta(aqi);
  const rawName = item.station?.name?.trim() || `WAQI-${uid}`;
  const localized = localizeStationMeta(rawName, uid);
  const { mapX, mapY } = latLonToMapCoords(lat, lon);

  return {
    id: `waqi-${uid}`,
    uid,
    name: rawName,
    nameMn: localized.nameMn,
    nameEn: localized.nameEn,
    districtMn: localized.districtMn,
    districtEn: localized.districtEn,
    aqi,
    level: meta.key,
    levelMn: meta.labelMn,
    levelEn: meta.labelEn,
    lat,
    lon,
    mapX,
    mapY,
    updatedAt: item.station?.time || new Date().toISOString(),
  };
}

function extractMillis(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  if (typeof value === 'string') {
    return Date.parse(value);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return NaN;
}

async function read24hReadings(): Promise<AirReadingPoint[]> {
  const path = 'readings';
  const sinceTimestamp = Timestamp.fromMillis(Date.now() - TWENTY_FOUR_HOURS_MS);
  try {
    const q = query(
      collection(db, path),
      where('at', '>=', sinceTimestamp),
      orderBy('at', 'asc'),
      limit(200)
    );
    const snapshot = await getDocs(q);

    const points: AirReadingPoint[] = [];
    snapshot.forEach((snapDoc) => {
      const data = snapDoc.data() as {
        avgAqi?: unknown;
        stationCount?: unknown;
        at?: unknown;
      };
      const atMs = extractMillis(data.at);
      if (
        Number.isFinite(atMs) &&
        typeof data.avgAqi === 'number' &&
        Number.isFinite(data.avgAqi)
      ) {
        const meta = getAqiMeta(data.avgAqi);
        points.push({
          at: new Date(atMs).toISOString(),
          avgAqi: Math.round(data.avgAqi),
          level: meta.key,
          stationCount:
            typeof data.stationCount === 'number' && Number.isFinite(data.stationCount)
              ? data.stationCount
              : 0,
        });
      }
    });
    return points;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function buildComputedPayload(stations: LiveAirStation[], updatedAt: string) {
  const avgAqi =
    stations.length > 0
      ? Math.round(stations.reduce((sum, station) => sum + station.aqi, 0) / stations.length)
      : 0;
  const avgMeta = getAqiMeta(avgAqi);
  const sortedAsc = [...stations].sort((a, b) => a.aqi - b.aqi);
  const cleanest3 = sortedAsc.slice(0, 3);
  const polluted3 = [...sortedAsc].reverse().slice(0, 3);

  return {
    stations,
    avgAqi,
    level: avgMeta.key,
    levelMn: avgMeta.labelMn,
    levelEn: avgMeta.labelEn,
    cleanest3,
    polluted3,
    updatedAt,
  };
}

function buildFallbackStations(): LiveAirStation[] {
  const seeds: Array<{
    id: string;
    uid: number;
    nameMn: string;
    nameEn: string;
    districtMn: string;
    districtEn: string;
    aqi: number;
    lat: number;
    lon: number;
    pm25: number;
    tempC: number;
    windMs: number;
    windDirMn: string;
    windDirEn: string;
    humidity: number;
  }> = [
    {
      id: 'baruun-4-zam',
      uid: 1001,
      nameMn: 'Баруун 4 зам',
      nameEn: 'West 4-Way Intersection',
      districtMn: 'Баянгол дүүрэг',
      districtEn: 'Bayangol District',
      aqi: 185,
      lat: 47.917,
      lon: 106.893,
      pm25: 115,
      tempC: -12,
      windMs: 3.2,
      windDirMn: 'Баруун',
      windDirEn: 'West',
      humidity: 68,
    },
    {
      id: 'bayankhoshuu',
      uid: 1002,
      nameMn: 'Баянхошуу',
      nameEn: 'Bayankhoshuu',
      districtMn: 'Сонгинохайрхан дүүрэг',
      districtEn: 'Songinokhairkhan District',
      aqi: 234,
      lat: 47.959,
      lon: 106.824,
      pm25: 168,
      tempC: -15,
      windMs: 1.6,
      windDirMn: 'Хойд',
      windDirEn: 'North',
      humidity: 81,
    },
    {
      id: 'tolgoit',
      uid: 1003,
      nameMn: 'Толгойт',
      nameEn: 'Tolgoit',
      districtMn: 'Сонгинохайрхан дүүрэг',
      districtEn: 'Songinokhairkhan District',
      aqi: 218,
      lat: 47.916,
      lon: 106.798,
      pm25: 156,
      tempC: -14,
      windMs: 1.8,
      windDirMn: 'Баруун',
      windDirEn: 'West',
      humidity: 79,
    },
    {
      id: 'bukhiin-urguu',
      uid: 1004,
      nameMn: 'Бөхийн өргөө',
      nameEn: 'Wrestling Palace',
      districtMn: 'Баянзүрх дүүрэг',
      districtEn: 'Bayanzurkh District',
      aqi: 194,
      lat: 47.918,
      lon: 106.935,
      pm25: 124,
      tempC: -12,
      windMs: 2.5,
      windDirMn: 'Хойд',
      windDirEn: 'North',
      humidity: 74,
    },
    {
      id: '100-ail',
      uid: 1005,
      nameMn: '100 айл',
      nameEn: '100 Ail',
      districtMn: 'Сүхбаатар дүүрэг',
      districtEn: 'Sukhbaatar District',
      aqi: 172,
      lat: 47.934,
      lon: 106.921,
      pm25: 104,
      tempC: -13,
      windMs: 2.1,
      windDirMn: 'Хойд',
      windDirEn: 'North',
      humidity: 76,
    },
    {
      id: 'amgalan',
      uid: 1006,
      nameMn: 'Амгалан',
      nameEn: 'Amgalan',
      districtMn: 'Баянзүрх дүүрэг',
      districtEn: 'Bayanzurkh District',
      aqi: 158,
      lat: 47.912,
      lon: 106.993,
      pm25: 96,
      tempC: -12,
      windMs: 3.4,
      windDirMn: 'Зүүн',
      windDirEn: 'East',
      humidity: 72,
    },
    {
      id: 'muis',
      uid: 1007,
      nameMn: 'МУИС орчим',
      nameEn: 'NUM Central',
      districtMn: 'Сүхбаатар дүүрэг',
      districtEn: 'Sukhbaatar District',
      aqi: 112,
      lat: 47.921,
      lon: 106.918,
      pm25: 64,
      tempC: -11,
      windMs: 2.8,
      windDirMn: 'Баруун хойд',
      windDirEn: 'Northwest',
      humidity: 71,
    },
    {
      id: 'misheel-expo',
      uid: 1008,
      nameMn: 'Мишээл Экспо',
      nameEn: 'Misheel Expo',
      districtMn: 'Хан-Уул дүүрэг',
      districtEn: 'Khan-Uul District',
      aqi: 68,
      lat: 47.893,
      lon: 106.874,
      pm25: 28,
      tempC: -11,
      windMs: 4.1,
      windDirMn: 'Баруун',
      windDirEn: 'West',
      humidity: 64,
    },
    {
      id: 'nisekh',
      uid: 1009,
      nameMn: 'Нисэх',
      nameEn: 'Nisekh',
      districtMn: 'Хан-Уул дүүрэг',
      districtEn: 'Khan-Uul District',
      aqi: 56,
      lat: 47.861,
      lon: 106.794,
      pm25: 22,
      tempC: -10,
      windMs: 5.2,
      windDirMn: 'Баруун',
      windDirEn: 'West',
      humidity: 60,
    },
    {
      id: 'zaisan',
      uid: 1010,
      nameMn: 'Зайсан',
      nameEn: 'Zaisan',
      districtMn: 'Хан-Уул дүүрэг',
      districtEn: 'Khan-Uul District',
      aqi: 34,
      lat: 47.882,
      lon: 106.915,
      pm25: 11,
      tempC: -10,
      windMs: 4.5,
      windDirMn: 'Өмнөд',
      windDirEn: 'South',
      humidity: 58,
    },
  ];

  const nowIso = new Date().toISOString();
  return seeds.map((s) => {
    const meta = getAqiMeta(s.aqi);
    const { mapX, mapY } = latLonToMapCoords(s.lat, s.lon);
    return {
      ...s,
      name: `${s.nameEn}, Ulaanbaatar`,
      level: meta.key,
      levelMn: meta.labelMn,
      levelEn: meta.labelEn,
      mapX,
      mapY,
      updatedAt: nowIso,
    };
  });
}

function buildFallbackHistory(stationCount: number): AirReadingPoint[] {
  const sampleAqis = [164, 158, 149, 138, 129, 121, 132, 148, 162, 174, 151, 143];
  const now = Date.now();
  return sampleAqis.map((aqi, idx) => {
    const at = new Date(now - (sampleAqis.length - 1 - idx) * 2 * 60 * 60 * 1000).toISOString();
    return {
      at,
      avgAqi: aqi,
      level: getAqiMeta(aqi).key,
      stationCount,
    };
  });
}

async function fetchLiveWaqiStations(token: string): Promise<LiveAirStation[]> {
  const url = `https://api.waqi.info/map/bounds/?latlng=47.80,106.70,48.00,107.10&token=${encodeURIComponent(token)}`;
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`WAQI HTTP ${response.status}`);
  }

  const json = (await response.json()) as {
    status?: string;
    data?: unknown;
  };

  if (json.status !== 'ok' || !Array.isArray(json.data)) {
    throw new Error('Invalid WAQI response payload');
  }

  return (json.data as WaqiBoundsItem[])
    .map(normalizeStation)
    .filter((station): station is LiveAirStation => station !== null);
}

export async function GET() {
  const waqiToken = process.env.WAQI_TOKEN?.trim() || '';
  const waqiConfigured = Boolean(waqiToken);

  let firebaseHealthy = true;
  let firestoreWarning: string | undefined;
  let staleCache: { data: CacheLatestDoc; updatedIso: string } | null = null;

  // 1. Read Firestore cache/latest via standard Firebase JS SDK
  try {
    const cacheSnap = await getDocFromServer(doc(db, 'cache', 'latest'));
    if (cacheSnap.exists()) {
      const cachedData = cacheSnap.data() as CacheLatestDoc;
      const updatedMs = extractMillis(cachedData.updatedAt);
      const updatedIso = Number.isFinite(updatedMs)
        ? new Date(updatedMs).toISOString()
        : new Date().toISOString();

      if (Array.isArray(cachedData.stations) && cachedData.stations.length > 0) {
        staleCache = { data: cachedData, updatedIso };
      }

      if (
        Number.isFinite(updatedMs) &&
        Date.now() - updatedMs < CACHE_TTL_MS &&
        Array.isArray(cachedData.stations) &&
        cachedData.stations.length > 0
      ) {
        const computed = buildComputedPayload(cachedData.stations, updatedIso);
        const history = await read24hReadings();
        const payload: AirApiResponse = {
          ...computed,
          avgAqi:
            typeof cachedData.avgAqi === 'number' ? cachedData.avgAqi : computed.avgAqi,
          level: cachedData.level ?? computed.level,
          history:
            history.length > 0
              ? history
              : [
                  {
                    at: updatedIso,
                    avgAqi: computed.avgAqi,
                    level: computed.level,
                    stationCount: computed.stations.length,
                  },
                ],
          cached: true,
          source: 'firestore-cache',
          firebaseConfigured: true,
          waqiConfigured,
        };
        return NextResponse.json(payload);
      }
    }
  } catch (err) {
    firebaseHealthy = false;
    firestoreWarning =
      err instanceof Error ? err.message : 'Firestore cache read failed';
  }

  // 2. Cache stale or missing -> fetch WAQI live bounds
  if (waqiToken) {
    try {
      const stations = await fetchLiveWaqiStations(waqiToken);
      if (stations.length > 0) {
        const nowIso = new Date().toISOString();
        const computed = buildComputedPayload(stations, nowIso);
        let history: AirReadingPoint[] = [];

        if (firebaseHealthy) {
          try {
            await setDoc(doc(db, 'cache', 'latest'), {
              stations: computed.stations,
              avgAqi: computed.avgAqi,
              level: computed.level,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            firebaseHealthy = false;
            try {
              handleFirestoreError(err, OperationType.WRITE, 'cache/latest');
            } catch (wrapped) {
              firestoreWarning =
                wrapped instanceof Error ? wrapped.message : String(wrapped);
            }
          }

          if (firebaseHealthy) {
            try {
              await addDoc(collection(db, 'readings'), {
                avgAqi: computed.avgAqi,
                level: computed.level,
                stationCount: computed.stations.length,
                at: serverTimestamp(),
              });
              history = await read24hReadings();
            } catch (err) {
              firebaseHealthy = false;
              try {
                handleFirestoreError(err, OperationType.CREATE, 'readings');
              } catch (wrapped) {
                firestoreWarning =
                  wrapped instanceof Error ? wrapped.message : String(wrapped);
              }
            }
          }
        }

        const payload: AirApiResponse = {
          ...computed,
          history:
            history.length > 0
              ? history
              : [
                  {
                    at: nowIso,
                    avgAqi: computed.avgAqi,
                    level: computed.level,
                    stationCount: computed.stations.length,
                  },
                ],
          cached: false,
          source: firebaseHealthy ? 'waqi-live' : 'waqi-no-db',
          firebaseConfigured: firebaseHealthy,
          waqiConfigured: true,
          ...(firestoreWarning ? { warning: firestoreWarning } : {}),
        };
        return NextResponse.json(payload);
      }
    } catch (err) {
      const waqiErr = err instanceof Error ? err.message : 'WAQI fetch failed';
      if (staleCache?.data.stations && staleCache.data.stations.length > 0 && firebaseHealthy) {
        const computed = buildComputedPayload(
          staleCache.data.stations,
          staleCache.updatedIso
        );
        const history = await read24hReadings().catch(() => []);
        const payload: AirApiResponse = {
          ...computed,
          history,
          cached: true,
          source: 'firestore-cache',
          firebaseConfigured: true,
          waqiConfigured: true,
          warning: waqiErr,
        };
        return NextResponse.json(payload);
      }
      firestoreWarning = waqiErr;
    }
  }

  // 3. Graceful fallback when WAQI_TOKEN is not yet configured in environment
  const fallbackStations = buildFallbackStations();
  const nowIso = new Date().toISOString();
  const computed = buildComputedPayload(fallbackStations, nowIso);
  let persistedHistory: AirReadingPoint[] = [];
  if (firebaseHealthy) {
    persistedHistory = await read24hReadings().catch(() => []);
  }

  const payload: AirApiResponse = {
    ...computed,
    history:
      persistedHistory.length > 0
        ? persistedHistory
        : buildFallbackHistory(fallbackStations.length),
    cached: false,
    source: 'fallback',
    firebaseConfigured: firebaseHealthy,
    waqiConfigured,
    warning:
      firestoreWarning ||
      (!waqiConfigured
        ? 'Missing server environment variable: WAQI_TOKEN'
        : 'Fallback station snapshot'),
  };

  return NextResponse.json(payload);
}
