export type AqiLevelKey =
  | 'clean'
  | 'normal'
  | 'moderate'
  | 'polluted'
  | 'bad'
  | 'hazardous';

export interface AqiLevelMeta {
  key: AqiLevelKey;
  min: number;
  max: number;
  labelMn: string;
  labelEn: string;
  shortMn: string;
  shortEn: string;
  barClass: string;
  badgeClass: string;
  textClass: string;
  dotClass: string;
  advisoryMn: string;
  advisoryEn: string;
  riskGroupMn: string;
  riskGroupEn: string;
}

export const AQI_LEVELS: AqiLevelMeta[] = [
  {
    key: 'clean',
    min: 0,
    max: 50,
    labelMn: 'Цэвэр',
    labelEn: 'Clean',
    shortMn: 'Цэвэр (0)',
    shortEn: 'Clean (0)',
    barClass: 'bg-primary-fixed',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/60',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    dotClass: 'bg-emerald-500',
    advisoryMn:
      'Агаарын чанар маш сайн байна. Гадаа спортоор хичээллэх, цонхоо нээж агаар сэлгэхэд тохиромжтой.',
    advisoryEn:
      'Air quality is clean and crisp. Ideal for outdoor exercise and opening windows for fresh ventilation.',
    riskGroupMn: 'Бүх насны хүмүүст гадаа чөлөөтэй амарч зугаалахад аюулгүй.',
    riskGroupEn: 'Safe for all groups, including children and older adults.',
  },
  {
    key: 'normal',
    min: 51,
    max: 100,
    labelMn: 'Хэвийн',
    labelEn: 'Moderate',
    shortMn: 'Хэвийн',
    shortEn: 'Moderate',
    barClass: 'bg-primary-container',
    badgeClass:
      'bg-primary-fixed text-on-primary-fixed border border-primary/15 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/60',
    textClass: 'text-primary dark:text-blue-400',
    dotClass: 'bg-primary-container',
    advisoryMn:
      'Агаарын чанар хэвийн түвшинд байна. Ердийн гадаа үйл ажиллагаа явуулахад асуудалгүй.',
    advisoryEn:
      'Air quality is acceptable. Normal outdoor activities are safe for most people.',
    riskGroupMn:
      'Хэт мэдрэг хүмүүс удаан хугацаагаар гадаа ачаалал авахыг хязгаарлана уу.',
    riskGroupEn:
      'Unusually sensitive individuals should monitor prolonged outdoor exertion.',
  },
  {
    key: 'moderate',
    min: 101,
    max: 150,
    labelMn: 'Дунд',
    labelEn: 'Sensitive',
    shortMn: 'Дунд',
    shortEn: 'Sensitive',
    barClass: 'bg-secondary-fixed',
    badgeClass:
      'bg-secondary-fixed text-on-secondary-fixed border border-amber-300/60 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/60',
    textClass: 'text-secondary dark:text-amber-400',
    dotClass: 'bg-amber-400',
    advisoryMn:
      'Агаарын бохирдол нэмэгдэж эхэлсэн тул мэдрэг бүлгийн хүмүүс гадаа удаан байхгүй байхыг зөвлөж байна.',
    advisoryEn:
      'Air pollution is rising. Sensitive groups should limit prolonged outdoor activity and wear a mask.',
    riskGroupMn:
      'Хүүхэд, жирэмсэн эхчүүд болон амьсгалын замын өвчтэй хүмүүс маск зүүнэ үү.',
    riskGroupEn:
      'Children, pregnant individuals, and people with respiratory conditions should wear protection.',
  },
  {
    key: 'polluted',
    min: 151,
    max: 200,
    labelMn: 'Бохирдолтой',
    labelEn: 'Unhealthy',
    shortMn: 'Бохирдолтой',
    shortEn: 'Unhealthy',
    barClass: 'bg-secondary-container',
    badgeClass:
      'bg-error-container text-on-error-container border border-error/20 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800/60',
    textClass: 'text-error dark:text-red-400',
    dotClass: 'bg-error',
    advisoryMn:
      'Агаарын чанар муу байгаа тул гадаа биеийн тамирын дасгал хийхээс зайлсхийж, шаардлагатай тохиолдолд N95 эсвэл FFP2 маск зүүнэ үү.',
    advisoryEn:
      'Air quality is unhealthy. Avoid outdoor workouts and wear an N95 or FFP2 respirator outdoors.',
    riskGroupMn:
      'Өндөр эрсдэлтэй бүлэг (хүүхэд, өндөр настан)-д гадаа явахыг хориглоно.',
    riskGroupEn: 'High-risk groups (children and elderly) should avoid going outdoors.',
  },
  {
    key: 'bad',
    min: 201,
    max: 300,
    labelMn: 'Муу',
    labelEn: 'Very Unhealthy',
    shortMn: 'Муу',
    shortEn: 'Very Poor',
    barClass: 'bg-error-container',
    badgeClass:
      'bg-error-container text-on-error-container border border-error/30 dark:bg-red-950/70 dark:text-red-200 dark:border-red-700/60',
    textClass: 'text-error dark:text-red-400',
    dotClass: 'bg-red-700',
    advisoryMn:
      'Агаарын бохирдол маш өндөр түвшинд хүрлээ. Цонхоо нягт хааж, дотор агаар шүүгч ажиллуулна уу.',
    advisoryEn:
      'Very unhealthy pollution levels. Seal windows and run indoor HEPA filtration continuously.',
    riskGroupMn:
      'Бүх иргэд онц шаардлагагүй бол гадагш гарахгүй байхыг анхааруулж байна.',
    riskGroupEn: 'Everyone should stay indoors unless travel is strictly necessary.',
  },
  {
    key: 'hazardous',
    min: 301,
    max: 9999,
    labelMn: 'Аюултай',
    labelEn: 'Hazardous',
    shortMn: 'Аюултай (500+)',
    shortEn: 'Hazardous (500+)',
    barClass: 'bg-error',
    badgeClass: 'bg-error text-on-error border border-error',
    textClass: 'text-error dark:text-red-400',
    dotClass: 'bg-rose-900',
    advisoryMn:
      'Онцгой анхааруулга! Гадаа гарахыг бүрэн хязгаарлаж, агаар цэвэршүүлэгч болон хамгаалалтын хэрэгсэл ашиглана уу.',
    advisoryEn:
      'Hazardous alert! Remain indoors with air purifiers active and wear N95 protection if going outside.',
    riskGroupMn: 'Эмзэг бүлгийн хүмүүст гадаа гарахыг хатуу хориглоно.',
    riskGroupEn: 'Strict indoor shelter advised for all vulnerable groups.',
  },
];

export function getAqiMeta(aqi: number): AqiLevelMeta {
  const safeAqi = Number.isFinite(aqi) ? Math.max(0, Math.round(aqi)) : 0;
  return (
    AQI_LEVELS.find((lvl) => safeAqi >= lvl.min && safeAqi <= lvl.max) ??
    AQI_LEVELS[AQI_LEVELS.length - 1]
  );
}

export interface LiveAirStation {
  id: string;
  uid: number;
  name: string;
  nameMn: string;
  nameEn: string;
  districtMn: string;
  districtEn: string;
  aqi: number;
  level: AqiLevelKey;
  levelMn: string;
  levelEn: string;
  lat: number;
  lon: number;
  mapX: number;
  mapY: number;
  pm25?: number;
  tempC?: number;
  windMs?: number;
  windDirMn?: string;
  windDirEn?: string;
  humidity?: number;
  updatedAt?: string;
}

export interface AirReadingPoint {
  at: string;
  avgAqi: number;
  level: AqiLevelKey;
  stationCount: number;
}

export interface AirApiResponse {
  stations: LiveAirStation[];
  avgAqi: number;
  level: AqiLevelKey;
  levelMn: string;
  levelEn: string;
  cleanest3: LiveAirStation[];
  polluted3: LiveAirStation[];
  updatedAt: string;
  history: AirReadingPoint[];
  cached: boolean;
  source: 'firestore-cache' | 'waqi-live' | 'waqi-no-db' | 'fallback';
  firebaseConfigured: boolean;
  waqiConfigured: boolean;
  warning?: string;
}
