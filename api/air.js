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
import { db } from './_firebase.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const UB_BOUNDS = {
  minLat: 47.8,
  maxLat: 48.0,
  minLon: 106.7,
  maxLon: 107.1,
};

const AQI_RULES = [
  { key: 'clean', min: 0, max: 50, labelMn: 'Цэвэр', labelEn: 'Clean' },
  { key: 'normal', min: 51, max: 100, labelMn: 'Хэвийн', labelEn: 'Moderate' },
  { key: 'moderate', min: 101, max: 150, labelMn: 'Дунд', labelEn: 'Sensitive' },
  { key: 'polluted', min: 151, max: 200, labelMn: 'Бохирдолтой', labelEn: 'Unhealthy' },
  { key: 'bad', min: 201, max: 300, labelMn: 'Муу', labelEn: 'Very Unhealthy' },
  { key: 'hazardous', min: 301, max: 9999, labelMn: 'Аюултай', labelEn: 'Hazardous' },
];

const KNOWN_STATION_LABELS = [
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
];

function getAqiRule(aqi) {
  const safe = Number.isFinite(aqi) ? Math.max(0, Math.round(aqi)) : 0;
  return AQI_RULES.find((r) => safe >= r.min && safe <= r.max) || AQI_RULES[AQI_RULES.length - 1];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function latLonToMapCoords(lat, lon) {
  const xRatio = (lon - UB_BOUNDS.minLon) / (UB_BOUNDS.maxLon - UB_BOUNDS.minLon);
  const yRatio = (UB_BOUNDS.maxLat - lat) / (UB_BOUNDS.maxLat - UB_BOUNDS.minLat);
  return {
    mapX: clamp(Math.round(xRatio * 80 + 10), 8, 92),
    mapY: clamp(Math.round(yRatio * 76 + 12), 10, 90),
  };
}

function cleanWaqiName(rawName) {
  return rawName
    .replace(/,\s*Ulaanbaatar,\s*Mongolia$/i, '')
    .replace(/,\s*Mongolia$/i, '')
    .replace(/\s*\(Улаанбаатар\)$/i, '')
    .trim();
}

function localizeStationMeta(rawName, uid) {
  const lower = rawName.toLowerCase();
  const matched = KNOWN_STATION_LABELS.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  if (matched) return matched;
  const cleaned = cleanWaqiName(rawName) || `Station ${uid}`;
  return {
    nameMn: cleaned,
    nameEn: cleaned,
    districtMn: 'Улаанбаатар хот',
    districtEn: 'Ulaanbaatar',
  };
}

function normalizeStation(item) {
  if (!item || item.aqi === '-' || item.aqi === null || item.aqi === undefined) {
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
  const rule = getAqiRule(aqi);
  const rawName = (item.station && item.station.name ? item.station.name : '').trim() || `WAQI-${uid}`;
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
    level: rule.key,
    levelMn: rule.labelMn,
    levelEn: rule.labelEn,
    lat,
    lon,
    mapX,
    mapY,
    updatedAt: (item.station && item.station.time) || new Date().toISOString(),
  };
}

function extractMillis(value) {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value === 'string') return Date.parse(value);
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return NaN;
}

function buildComputedPayload(stations, updatedAt) {
  const avgAqi =
    stations.length > 0
      ? Math.round(stations.reduce((sum, s) => sum + s.aqi, 0) / stations.length)
      : 0;
  const avgRule = getAqiRule(avgAqi);
  const sortedAsc = [...stations].sort((a, b) => a.aqi - b.aqi);
  return {
    stations,
    avgAqi,
    level: avgRule.key,
    levelMn: avgRule.labelMn,
    levelEn: avgRule.labelEn,
    cleanest3: sortedAsc.slice(0, 3),
    polluted3: [...sortedAsc].reverse().slice(0, 3),
    updatedAt,
  };
}

async function read24hReadings() {
  const sinceTimestamp = Timestamp.fromMillis(Date.now() - TWENTY_FOUR_HOURS_MS);
  const q = query(
    collection(db, 'readings'),
    where('at', '>=', sinceTimestamp),
    orderBy('at', 'asc'),
    limit(200)
  );
  const snapshot = await getDocs(q);
  const points = [];
  snapshot.forEach((snapDoc) => {
    const data = snapDoc.data();
    const atMs = extractMillis(data.at);
    if (Number.isFinite(atMs) && typeof data.avgAqi === 'number' && Number.isFinite(data.avgAqi)) {
      points.push({
        at: new Date(atMs).toISOString(),
        avgAqi: Math.round(data.avgAqi),
        level: getAqiRule(data.avgAqi).key,
        stationCount:
          typeof data.stationCount === 'number' && Number.isFinite(data.stationCount)
            ? data.stationCount
            : 0,
      });
    }
  });
  return points;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const waqiToken = (process.env.WAQI_TOKEN || '').trim();
  const waqiConfigured = Boolean(waqiToken);

  try {
    // 1. Read Firestore cache/latest
    const cacheSnap = await getDocFromServer(doc(db, 'cache', 'latest'));
    if (cacheSnap.exists()) {
      const cachedData = cacheSnap.data();
      const updatedMs = extractMillis(cachedData.updatedAt);
      const updatedIso = Number.isFinite(updatedMs)
        ? new Date(updatedMs).toISOString()
        : new Date().toISOString();

      if (
        Number.isFinite(updatedMs) &&
        Date.now() - updatedMs < CACHE_TTL_MS &&
        Array.isArray(cachedData.stations) &&
        cachedData.stations.length > 0
      ) {
        const computed = buildComputedPayload(cachedData.stations, updatedIso);
        const history = await read24hReadings().catch(() => []);
        return res.status(200).json({
          ...computed,
          avgAqi: typeof cachedData.avgAqi === 'number' ? cachedData.avgAqi : computed.avgAqi,
          level: cachedData.level || computed.level,
          history,
          cached: true,
          source: 'firestore-cache',
          firebaseConfigured: true,
          waqiConfigured,
        });
      }
    }

    if (!waqiToken) {
      return res.status(500).json({
        error: 'Missing WAQI_TOKEN environment variable',
        firebaseConfigured: true,
        waqiConfigured: false,
      });
    }

    // 2. Fetch live WAQI bounds
    const url = `https://api.waqi.info/map/bounds/?latlng=47.80,106.70,48.00,107.10&token=${encodeURIComponent(waqiToken)}`;
    const waqiRes = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });

    if (!waqiRes.ok) {
      return res.status(502).json({ error: `WAQI HTTP ${waqiRes.status}` });
    }

    const waqiJson = await waqiRes.json();
    if (waqiJson.status !== 'ok' || !Array.isArray(waqiJson.data)) {
      return res.status(502).json({ error: 'Invalid WAQI response payload' });
    }

    // 3. Filter "-" and compute station levels, city avg AQI, cleanest/polluted 3
    const stations = waqiJson.data.map(normalizeStation).filter(Boolean);
    const nowIso = new Date().toISOString();
    const computed = buildComputedPayload(stations, nowIso);

    // 4. Save to Firestore cache/latest & readings/{autoId} with exact field names
    if (stations.length > 0) {
      await setDoc(doc(db, 'cache', 'latest'), {
        stations: computed.stations,
        avgAqi: computed.avgAqi,
        level: computed.level,
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'readings'), {
        avgAqi: computed.avgAqi,
        level: computed.level,
        stationCount: computed.stations.length,
        at: serverTimestamp(),
      });
    }

    const history = await read24hReadings().catch(() => []);

    // 5. Return JSON
    return res.status(200).json({
      ...computed,
      history,
      cached: false,
      source: 'waqi-live',
      firebaseConfigured: true,
      waqiConfigured: true,
    });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal Server Error',
    });
  }
}
