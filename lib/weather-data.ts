import type { StaticImageData } from 'next/image';
import { APP_ASSETS } from './assets';
import {
  AQI_LEVELS,
  getAqiMeta,
  type AqiLevelKey,
} from './aqi';

export { AQI_LEVELS, getAqiMeta, type AqiLevelKey };

export type ViewId = 'dashboard' | 'home' | 'forecast' | 'map' | 'details' | 'profile';
export type TempUnit = 'C' | 'F';
export type LangCode = 'mn' | 'en';
export type VibeId =
  | '2d-cartoon'
  | 'anime'
  | 'paper-cutout'
  | 'claymation'
  | 'felt-animation'
  | 'embroidery';

export type WeatherConditionKey = 'snow' | 'cloudy' | 'sunny' | 'clear' | 'windy' | 'smog';

export interface StationData {
  id: string;
  nameMn: string;
  nameEn: string;
  districtMn: string;
  districtEn: string;
  aqi: number;
  pm25: number;
  pm10: number;
  tempC: number;
  condition: WeatherConditionKey;
  conditionMn: string;
  conditionEn: string;
  windMs: number;
  windDirMn: string;
  windDirEn: string;
  humidity: number;
  pressureHpa: number;
  mapX: number; // percentage 0..100
  mapY: number; // percentage 0..100
  isCleanest?: boolean;
}

export interface HourlyPoint {
  timeMn: string;
  timeEn: string;
  tempC: number;
  condition: WeatherConditionKey;
  aqi: number;
  precipChance: number;
}

export interface DailyForecast {
  id: string;
  dayMn: string;
  dayEn: string;
  dateLabel: string;
  condition: WeatherConditionKey;
  conditionMn: string;
  conditionEn: string;
  precipChance: number;
  minC: number;
  maxC: number;
  windKmh: number;
  humidity: number;
  aqi: number;
}

export interface CityWeather {
  id: string;
  nameMn: string;
  nameEn: string;
  regionMn: string;
  regionEn: string;
  tempC: number;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  condition: WeatherConditionKey;
  conditionMn: string;
  conditionEn: string;
  aqi: number;
  windKmh: number;
  windDirMn: string;
  windDirEn: string;
  humidity: number;
  pressureHpa: number;
  uvIndex: number;
  visibilityKm: number;
  sunrise: string;
  sunset: string;
  mapX: number;
  mapY: number;
  hourly: HourlyPoint[];
  weekly: DailyForecast[];
}

export interface ProductItem {
  id: string;
  nameMn: string;
  nameEn: string;
  priceMnt: number;
  categoryMn: string;
  categoryEn: string;
  rating: string;
  descriptionMn: string;
  descriptionEn: string;
  image: StaticImageData;
}

export interface VibeOption {
  id: VibeId;
  title: string;
  subtitleMn: string;
  subtitleEn: string;
  artwork: StaticImageData;
  accentBg: string;
  heroFrameClass: string;
  cardClass: string;
  canvasClass: string;
  ambientGlowClass: string;
  badgeTextMn: string;
  badgeTextEn: string;
}


export function formatTemp(tempC: number, unit: TempUnit): string {
  const val = unit === 'C' ? Math.round(tempC) : Math.round((tempC * 9) / 5 + 32);
  return `${val > 0 && unit === 'C' ? `+${val}` : val}°${unit}`;
}

export function formatTempShort(tempC: number, unit: TempUnit): string {
  const val = unit === 'C' ? Math.round(tempC) : Math.round((tempC * 9) / 5 + 32);
  return `${val}°`;
}

export const UB_STATIONS: StationData[] = [
  {
    id: 'baruun-4-zam',
    nameMn: 'Баруун 4 зам',
    nameEn: 'West 4-Way Intersection',
    districtMn: 'Төв район',
    districtEn: 'Central District',
    aqi: 185,
    pm25: 115,
    pm10: 162,
    tempC: -12,
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    windMs: 3.2,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 68,
    pressureHpa: 1014,
    mapX: 28,
    mapY: 42,
  },
  {
    id: 'muis',
    nameMn: 'Монгол Улсын Их Сургууль',
    nameEn: 'National University (NUM)',
    districtMn: 'Сүхбаатар дүүрэг',
    districtEn: 'Sukhbaatar District',
    aqi: 112,
    pm25: 64,
    pm10: 98,
    tempC: -11,
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    windMs: 2.8,
    windDirMn: 'Баруун хойд',
    windDirEn: 'Northwest',
    humidity: 71,
    pressureHpa: 1015,
    mapX: 48,
    mapY: 46,
  },
  {
    id: 'misheel-expo',
    nameMn: 'Мишээл Экспо',
    nameEn: 'Misheel Expo',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
    aqi: 68,
    pm25: 28,
    pm10: 49,
    tempC: -11,
    condition: 'clear',
    conditionMn: 'Цэлмэг',
    conditionEn: 'Clear',
    windMs: 4.1,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 64,
    pressureHpa: 1014,
    mapX: 34,
    mapY: 70,
  },
  {
    id: 'bukhiin-urguu',
    nameMn: 'Бөхийн өргөө',
    nameEn: 'Wrestling Palace',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
    aqi: 194,
    pm25: 124,
    pm10: 171,
    tempC: -12,
    condition: 'snow',
    conditionMn: 'Цас орж байна',
    conditionEn: 'Snowing',
    windMs: 2.5,
    windDirMn: 'Хойд',
    windDirEn: 'North',
    humidity: 74,
    pressureHpa: 1013,
    mapX: 64,
    mapY: 44,
  },
  {
    id: 'khoroolol-3-4',
    nameMn: '3, 4 дүгээр хороолол',
    nameEn: '3rd & 4th Microdistrict',
    districtMn: 'Баянгол дүүрэг',
    districtEn: 'Bayangol District',
    aqi: 145,
    pm25: 89,
    pm10: 132,
    tempC: -13,
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    windMs: 3.0,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 70,
    pressureHpa: 1014,
    mapX: 25,
    mapY: 26,
  },
  {
    id: '100-ail',
    nameMn: '100 айл',
    nameEn: '100 Ail',
    districtMn: 'Сүхбаатар дүүрэг',
    districtEn: 'Sukhbaatar District',
    aqi: 172,
    pm25: 104,
    pm10: 148,
    tempC: -13,
    condition: 'snow',
    conditionMn: 'Цас орж байна',
    conditionEn: 'Snowing',
    windMs: 2.1,
    windDirMn: 'Хойд',
    windDirEn: 'North',
    humidity: 76,
    pressureHpa: 1013,
    mapX: 50,
    mapY: 24,
  },
  {
    id: 'tolgoit',
    nameMn: 'Толгойт',
    nameEn: 'Tolgoit',
    districtMn: 'Сонгинохайрхан дүүрэг',
    districtEn: 'Songinokhairkhan District',
    aqi: 218,
    pm25: 156,
    pm10: 198,
    tempC: -14,
    condition: 'smog',
    conditionMn: 'Манан, утаатай',
    conditionEn: 'Hazy',
    windMs: 1.8,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 79,
    pressureHpa: 1012,
    mapX: 14,
    mapY: 46,
  },
  {
    id: 'bayankhoshuu',
    nameMn: 'Баянхошуу',
    nameEn: 'Bayankhoshuu',
    districtMn: 'Сонгинохайрхан дүүрэг',
    districtEn: 'Songinokhairkhan District',
    aqi: 234,
    pm25: 168,
    pm10: 214,
    tempC: -15,
    condition: 'smog',
    conditionMn: 'Утаатай',
    conditionEn: 'Smoky',
    windMs: 1.6,
    windDirMn: 'Хойд',
    windDirEn: 'North',
    humidity: 81,
    pressureHpa: 1012,
    mapX: 18,
    mapY: 18,
  },
  {
    id: 'amgalan',
    nameMn: 'Амгалан',
    nameEn: 'Amgalan',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
    aqi: 158,
    pm25: 96,
    pm10: 138,
    tempC: -12,
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    windMs: 3.4,
    windDirMn: 'Зүүн',
    windDirEn: 'East',
    humidity: 72,
    pressureHpa: 1014,
    mapX: 78,
    mapY: 50,
  },
  {
    id: 'nisekh',
    nameMn: 'Нисэх',
    nameEn: 'Nisekh (Airport)',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
    aqi: 56,
    pm25: 22,
    pm10: 38,
    tempC: -10,
    condition: 'clear',
    conditionMn: 'Цэлмэг',
    conditionEn: 'Clear',
    windMs: 5.2,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 60,
    pressureHpa: 1016,
    mapX: 18,
    mapY: 78,
  },
  {
    id: 'zaisan',
    nameMn: 'Зайсан',
    nameEn: 'Zaisan',
    districtMn: 'Хан-Уул дүүрэг',
    districtEn: 'Khan-Uul District',
    aqi: 34,
    pm25: 11,
    pm10: 21,
    tempC: -10,
    condition: 'clear',
    conditionMn: 'Цэлмэг',
    conditionEn: 'Clear',
    windMs: 4.5,
    windDirMn: 'Өмнөд',
    windDirEn: 'South',
    humidity: 58,
    pressureHpa: 1016,
    mapX: 48,
    mapY: 79,
    isCleanest: true,
  },
  {
    id: 'gachuurt',
    nameMn: 'Гачуурт',
    nameEn: 'Gachuurt',
    districtMn: 'Баянзүрх дүүрэг',
    districtEn: 'Bayanzurkh District',
    aqi: 42,
    pm25: 14,
    pm10: 25,
    tempC: -13,
    condition: 'sunny',
    conditionMn: 'Цэлмэг, нартай',
    conditionEn: 'Sunny & Crisp',
    windMs: 3.9,
    windDirMn: 'Зүүн',
    windDirEn: 'East',
    humidity: 62,
    pressureHpa: 1017,
    mapX: 88,
    mapY: 34,
    isCleanest: true,
  },
];

const UB_WEEKLY: DailyForecast[] = [
  {
    id: 'mon',
    dayMn: 'Даваа',
    dayEn: 'Mon',
    dateLabel: '12/07',
    condition: 'snow',
    conditionMn: 'Цас орно',
    conditionEn: 'Snowy',
    precipChance: 80,
    minC: -18,
    maxC: -8,
    windKmh: 14,
    humidity: 85,
    aqi: 185,
  },
  {
    id: 'tue',
    dayMn: 'Мягмар',
    dayEn: 'Tue',
    dateLabel: '12/08',
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    precipChance: 20,
    minC: -22,
    maxC: -12,
    windKmh: 9,
    humidity: 78,
    aqi: 162,
  },
  {
    id: 'wed',
    dayMn: 'Лхагва',
    dayEn: 'Wed',
    dateLabel: '12/09',
    condition: 'sunny',
    conditionMn: 'Нартай',
    conditionEn: 'Sunny',
    precipChance: 0,
    minC: -20,
    maxC: -10,
    windKmh: 11,
    humidity: 65,
    aqi: 118,
  },
  {
    id: 'thu',
    dayMn: 'Пүрэв',
    dayEn: 'Thu',
    dateLabel: '12/10',
    condition: 'cloudy',
    conditionMn: 'Багавтар үүлтэй',
    conditionEn: 'Partly Cloudy',
    precipChance: 10,
    minC: -17,
    maxC: -7,
    windKmh: 16,
    humidity: 70,
    aqi: 94,
  },
  {
    id: 'fri',
    dayMn: 'Баасан',
    dayEn: 'Fri',
    dateLabel: '12/11',
    condition: 'snow',
    conditionMn: 'Цас бударна',
    conditionEn: 'Light Snow',
    precipChance: 60,
    minC: -19,
    maxC: -9,
    windKmh: 18,
    humidity: 82,
    aqi: 130,
  },
  {
    id: 'sat',
    dayMn: 'Бямба',
    dayEn: 'Sat',
    dateLabel: '12/12',
    condition: 'sunny',
    conditionMn: 'Цэлмэг, нартай',
    conditionEn: 'Clear & Sunny',
    precipChance: 0,
    minC: -15,
    maxC: -5,
    windKmh: 12,
    humidity: 60,
    aqi: 74,
  },
  {
    id: 'sun',
    dayMn: 'Ням',
    dayEn: 'Sun',
    dateLabel: '12/13',
    condition: 'sunny',
    conditionMn: 'Тогтуун нартай',
    conditionEn: 'Calm & Sunny',
    precipChance: 5,
    minC: -16,
    maxC: -6,
    windKmh: 10,
    humidity: 62,
    aqi: 82,
  },
];

export const MONGOLIA_CITIES: CityWeather[] = [
  {
    id: 'ulaanbaatar',
    nameMn: 'Улаанбаатар',
    nameEn: 'Ulaanbaatar',
    regionMn: 'Нийслэл хот',
    regionEn: 'Capital City',
    tempC: -12,
    feelsLikeC: -16,
    highC: -4,
    lowC: -18,
    condition: 'snow',
    conditionMn: 'Цас орж байна',
    conditionEn: 'Snowing',
    aqi: 185,
    windKmh: 12,
    windDirMn: 'Баруун хойноос',
    windDirEn: 'Northwest',
    humidity: 85,
    pressureHpa: 1014,
    uvIndex: 1,
    visibilityKm: 8,
    sunrise: '08:15',
    sunset: '17:30',
    mapX: 55,
    mapY: 50,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -12, condition: 'snow', aqi: 185, precipChance: 80 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -11, condition: 'snow', aqi: 178, precipChance: 70 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -12, condition: 'cloudy', aqi: 168, precipChance: 40 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -13, condition: 'cloudy', aqi: 174, precipChance: 25 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -15, condition: 'clear', aqi: 189, precipChance: 10 },
      { timeMn: '18 цаг', timeEn: '18:00', tempC: -16, condition: 'clear', aqi: 196, precipChance: 5 },
      { timeMn: '19 цаг', timeEn: '19:00', tempC: -17, condition: 'clear', aqi: 204, precipChance: 5 },
    ],
    weekly: UB_WEEKLY,
  },
  {
    id: 'darkhan',
    nameMn: 'Дархан',
    nameEn: 'Darkhan',
    regionMn: 'Дархан-Уул аймаг',
    regionEn: 'Darkhan-Uul Province',
    tempC: -10,
    feelsLikeC: -14,
    highC: -6,
    lowC: -17,
    condition: 'cloudy',
    conditionMn: 'Үүлэрхэг',
    conditionEn: 'Cloudy',
    aqi: 78,
    windKmh: 14,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 72,
    pressureHpa: 1016,
    uvIndex: 2,
    visibilityKm: 12,
    sunrise: '08:19',
    sunset: '17:31',
    mapX: 49,
    mapY: 36,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -10, condition: 'cloudy', aqi: 78, precipChance: 20 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -9, condition: 'cloudy', aqi: 74, precipChance: 20 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -10, condition: 'sunny', aqi: 70, precipChance: 10 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -12, condition: 'clear', aqi: 75, precipChance: 5 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -14, condition: 'clear', aqi: 82, precipChance: 5 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC + 2, maxC: d.maxC + 2, aqi: Math.max(40, d.aqi - 60) })),
  },
  {
    id: 'erdenet',
    nameMn: 'Эрдэнэт',
    nameEn: 'Erdenet',
    regionMn: 'Орхон аймаг',
    regionEn: 'Orkhon Province',
    tempC: -14,
    feelsLikeC: -19,
    highC: -9,
    lowC: -20,
    condition: 'snow',
    conditionMn: 'Цас',
    conditionEn: 'Snow',
    aqi: 62,
    windKmh: 16,
    windDirMn: 'Баруун хойд',
    windDirEn: 'Northwest',
    humidity: 80,
    pressureHpa: 1018,
    uvIndex: 1,
    visibilityKm: 7,
    sunrise: '08:26',
    sunset: '17:38',
    mapX: 41,
    mapY: 40,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -14, condition: 'snow', aqi: 62, precipChance: 70 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -13, condition: 'snow', aqi: 60, precipChance: 65 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -14, condition: 'cloudy', aqi: 58, precipChance: 40 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -16, condition: 'cloudy', aqi: 64, precipChance: 20 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -18, condition: 'clear', aqi: 68, precipChance: 10 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC - 2, maxC: d.maxC - 1, aqi: Math.max(35, d.aqi - 80) })),
  },
  {
    id: 'moron',
    nameMn: 'Мөрөн',
    nameEn: 'Mörön',
    regionMn: 'Хөвсгөл аймаг',
    regionEn: 'Khövsgöl Province',
    tempC: -20,
    feelsLikeC: -25,
    highC: -14,
    lowC: -27,
    condition: 'clear',
    conditionMn: 'Цэлмэг',
    conditionEn: 'Clear',
    aqi: 28,
    windKmh: 8,
    windDirMn: 'Хойд',
    windDirEn: 'North',
    humidity: 64,
    pressureHpa: 1024,
    uvIndex: 2,
    visibilityKm: 18,
    sunrise: '08:36',
    sunset: '17:44',
    mapX: 31,
    mapY: 29,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -20, condition: 'clear', aqi: 28, precipChance: 0 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -17, condition: 'sunny', aqi: 26, precipChance: 0 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -18, condition: 'sunny', aqi: 25, precipChance: 0 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -21, condition: 'clear', aqi: 29, precipChance: 0 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -23, condition: 'clear', aqi: 31, precipChance: 0 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC - 6, maxC: d.maxC - 5, aqi: 28 })),
  },
  {
    id: 'khovd',
    nameMn: 'Ховд',
    nameEn: 'Khovd',
    regionMn: 'Ховд аймаг',
    regionEn: 'Khovd Province',
    tempC: -8,
    feelsLikeC: -11,
    highC: -2,
    lowC: -15,
    condition: 'sunny',
    conditionMn: 'Нартай',
    conditionEn: 'Sunny',
    aqi: 34,
    windKmh: 10,
    windDirMn: 'Баруун өмнөд',
    windDirEn: 'Southwest',
    humidity: 52,
    pressureHpa: 1020,
    uvIndex: 3,
    visibilityKm: 20,
    sunrise: '08:48',
    sunset: '18:04',
    mapX: 16,
    mapY: 54,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -8, condition: 'sunny', aqi: 34, precipChance: 0 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -5, condition: 'sunny', aqi: 32, precipChance: 0 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -6, condition: 'sunny', aqi: 30, precipChance: 0 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -8, condition: 'clear', aqi: 35, precipChance: 0 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -10, condition: 'clear', aqi: 38, precipChance: 0 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC + 4, maxC: d.maxC + 4, aqi: 34 })),
  },
  {
    id: 'dalanzadgad',
    nameMn: 'Даланзадгад',
    nameEn: 'Dalanzadgad',
    regionMn: 'Өмнөговь аймаг',
    regionEn: 'Ömnögovi Province',
    tempC: -4,
    feelsLikeC: -8,
    highC: 2,
    lowC: -10,
    condition: 'sunny',
    conditionMn: 'Цэлмэг, нартай',
    conditionEn: 'Sunny & Bright',
    aqi: 24,
    windKmh: 15,
    windDirMn: 'Баруун',
    windDirEn: 'West',
    humidity: 38,
    pressureHpa: 1019,
    uvIndex: 3,
    visibilityKm: 22,
    sunrise: '08:09',
    sunset: '17:42',
    mapX: 50,
    mapY: 75,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -4, condition: 'sunny', aqi: 24, precipChance: 0 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: 0, condition: 'sunny', aqi: 22, precipChance: 0 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: 1, condition: 'sunny', aqi: 21, precipChance: 0 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -2, condition: 'clear', aqi: 24, precipChance: 0 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -5, condition: 'clear', aqi: 26, precipChance: 0 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC + 7, maxC: d.maxC + 8, aqi: 24 })),
  },
  {
    id: 'choibalsan',
    nameMn: 'Чойбалсан',
    nameEn: 'Choibalsan',
    regionMn: 'Дорнод аймаг',
    regionEn: 'Dornod Province',
    tempC: -15,
    feelsLikeC: -21,
    highC: -11,
    lowC: -22,
    condition: 'windy',
    conditionMn: 'Салхитай',
    conditionEn: 'Windy',
    aqi: 31,
    windKmh: 24,
    windDirMn: 'Хойд',
    windDirEn: 'North',
    humidity: 58,
    pressureHpa: 1021,
    uvIndex: 2,
    visibilityKm: 16,
    sunrise: '07:45',
    sunset: '17:02',
    mapX: 79,
    mapY: 42,
    hourly: [
      { timeMn: 'одоо', timeEn: 'Now', tempC: -15, condition: 'windy', aqi: 31, precipChance: 5 },
      { timeMn: '14 цаг', timeEn: '14:00', tempC: -13, condition: 'windy', aqi: 29, precipChance: 5 },
      { timeMn: '15 цаг', timeEn: '15:00', tempC: -14, condition: 'cloudy', aqi: 30, precipChance: 10 },
      { timeMn: '16 цаг', timeEn: '16:00', tempC: -16, condition: 'clear', aqi: 32, precipChance: 0 },
      { timeMn: '17 цаг', timeEn: '17:00', tempC: -18, condition: 'clear', aqi: 33, precipChance: 0 },
    ],
    weekly: UB_WEEKLY.map((d) => ({ ...d, minC: d.minC - 3, maxC: d.maxC - 3, aqi: 31 })),
  },
];

export const RECOMMENDED_PRODUCTS: ProductItem[] = [
  {
    id: 'n95-mask',
    nameMn: 'N95 хамгаалалтын маск',
    nameEn: 'N95 Particulate Respirator',
    priceMnt: 5000,
    categoryMn: 'Хувийн хамгаалалт',
    categoryEn: 'Personal Protection',
    rating: 'PM2.5 95% шүүлт',
    descriptionMn: 'Нарийн ширхэгт PM2.5 тоосонцрыг 95% хүртэл шүүх чадалтай олон давхаргат амны хаалт.',
    descriptionEn: 'Multi-layer particulate respirator engineered to filter up to 95% of airborne PM2.5 particles.',
    image: APP_ASSETS.n95RespiratorMask,
  },
  {
    id: 'hepa-purifier',
    nameMn: 'HEPA агаар шүүгч',
    nameEn: 'HEPA H13 Air Purifier',
    priceMnt: 350000,
    categoryMn: 'Гэр ахуйн төхөөрөмж',
    categoryEn: 'Home Air Care',
    rating: '45 м² хүртэл талбай',
    descriptionMn: 'HEPA H13 шүүлтүүр болон идэвхжүүлсэн нүүрстэй, утаа болон үнэрийг хурдан цэвэрлэнэ.',
    descriptionEn: 'True HEPA H13 + activated carbon tower purifier for bedrooms and living spaces up to 45 m².',
    image: APP_ASSETS.hepaAirPurifier,
  },
  {
    id: 'ultrasonic-humidifier',
    nameMn: 'Агаар чийгшүүлэгч',
    nameEn: 'Ultrasonic Air Humidifier',
    priceMnt: 120000,
    categoryMn: 'Өрөөний уур амьсгал',
    categoryEn: 'Indoor Comfort',
    rating: '4.5л багтаамж · Чимээгүй',
    descriptionMn: 'Өвлийн хуурай агаарыг тэнцвэржүүлж, амьсгалын замыг чийгшүүлэх хэт авианы чийгшүүлэгч.',
    descriptionEn: 'Whisper-quiet ultrasonic mist humidifier that restores balanced indoor humidity through winter.',
    image: APP_ASSETS.ultrasonicAirHumidifier,
  },
];

export const VIBE_OPTIONS: VibeOption[] = [
  {
    id: '2d-cartoon',
    title: '2D Cartoon',
    subtitleMn: 'Хөгжилтэй, тод өнгө',
    subtitleEn: 'Bold ink & cel shading',
    artwork: APP_ASSETS.vibe2dCartoon,
    accentBg: 'bg-blue-100 text-blue-900',
    heroFrameClass:
      'rounded-2xl border-2 border-slate-900 dark:border-blue-400 bg-surface-container-lowest shadow-[5px_5px_0px_0px_#0f172a] dark:shadow-[5px_5px_0px_0px_rgba(96,165,250,0.4)]',
    cardClass:
      'rounded-xl border-2 border-slate-900/85 dark:border-slate-700 bg-surface-container-lowest shadow-[3px_3px_0px_0px_rgba(15,23,42,0.85)] dark:shadow-none',
    canvasClass: 'vibe-canvas-2d-cartoon',
    ambientGlowClass: 'from-blue-200/75 via-sky-100/50 to-transparent',
    badgeTextMn: '2D Cartoon горим',
    badgeTextEn: '2D Cartoon Style',
  },
  {
    id: 'anime',
    title: 'Anime',
    subtitleMn: 'Япон хэв маяг',
    subtitleEn: 'Luminous anime sky',
    artwork: APP_ASSETS.vibeAnime,
    accentBg: 'bg-sky-100 text-sky-900',
    heroFrameClass:
      'rounded-3xl border border-sky-300/80 bg-white/85 backdrop-blur-xl dark:bg-slate-900/90 shadow-[0_20px_44px_-14px_rgba(2,132,199,0.28)]',
    cardClass:
      'rounded-2xl border border-sky-200/80 dark:border-sky-800/50 bg-white/80 backdrop-blur-md shadow-[0_10px_28px_-14px_rgba(2,132,199,0.16)]',
    canvasClass: 'vibe-canvas-anime',
    ambientGlowClass: 'from-sky-200/75 via-pink-100/45 to-transparent',
    badgeTextMn: 'Anime горим',
    badgeTextEn: 'Anime Style',
  },
  {
    id: 'paper-cutout',
    title: 'Paper Cutout',
    subtitleMn: 'Цаасан хайчилбар',
    subtitleEn: 'Layered matte cardstock',
    artwork: APP_ASSETS.vibePaperCutout,
    accentBg: 'bg-teal-100 text-teal-900',
    heroFrameClass:
      'rounded-lg border border-stone-400/70 bg-surface-container-lowest shadow-[0_8px_0_0_#d6cfc2,0_16px_26px_-10px_rgba(0,0,0,0.14)]',
    cardClass:
      'rounded-lg border border-stone-300/80 bg-surface-container-lowest shadow-[0_5px_0_0_#ded8cc]',
    canvasClass: 'vibe-canvas-paper-cutout',
    ambientGlowClass: 'from-teal-200/50 via-amber-100/35 to-transparent',
    badgeTextMn: 'Цаасан хайчилбар',
    badgeTextEn: 'Paper Cutout',
  },
  {
    id: 'claymation',
    title: 'Claymation',
    subtitleMn: 'Шавар урлал',
    subtitleEn: 'Soft sculpted polymer',
    artwork: APP_ASSETS.vibeClaymation,
    accentBg: 'bg-violet-100 text-violet-900',
    heroFrameClass:
      'rounded-[34px] border-2 border-white/95 dark:border-slate-700 bg-surface-container-lowest shadow-[inset_0_-10px_18px_rgba(109,40,217,0.11),0_20px_38px_-14px_rgba(109,40,217,0.24)]',
    cardClass:
      'rounded-[26px] border border-white/90 bg-surface-container-lowest shadow-[inset_0_-5px_12px_rgba(109,40,217,0.08),0_8px_20px_-10px_rgba(109,40,217,0.14)]',
    canvasClass: 'vibe-canvas-claymation',
    ambientGlowClass: 'from-violet-200/60 via-orange-100/40 to-transparent',
    badgeTextMn: 'Шавар урлал',
    badgeTextEn: 'Claymation',
  },
  {
    id: 'felt-animation',
    title: 'Felt Animation',
    subtitleMn: 'Эсгий бүтээл',
    subtitleEn: 'Hand-stitched wool felt',
    artwork: APP_ASSETS.vibeFeltAnimation,
    accentBg: 'bg-emerald-100 text-emerald-900',
    heroFrameClass:
      'rounded-2xl border-2 border-dashed border-emerald-700/55 bg-surface-container-lowest shadow-sm',
    cardClass:
      'rounded-2xl border-2 border-dashed border-stone-400/65 bg-surface-container-lowest',
    canvasClass: 'vibe-canvas-felt-animation',
    ambientGlowClass: 'from-emerald-200/50 via-amber-100/45 to-transparent',
    badgeTextMn: 'Эсгий бүтээл',
    badgeTextEn: 'Felt Animation',
  },
  {
    id: 'embroidery',
    title: 'Embroidery',
    subtitleMn: 'Хатгамал хэв маяг',
    subtitleEn: 'Artisan thread & linen',
    artwork: APP_ASSETS.vibeEmbroidery,
    accentBg: 'bg-indigo-100 text-indigo-900',
    heroFrameClass:
      'rounded-2xl border-2 border-indigo-800/45 bg-surface-container-lowest ring-2 ring-dashed ring-rose-700/35 ring-offset-2',
    cardClass:
      'rounded-xl border border-indigo-700/35 bg-surface-container-lowest ring-1 ring-indigo-300/60',
    canvasClass: 'vibe-canvas-embroidery',
    ambientGlowClass: 'from-indigo-200/65 via-rose-100/35 to-transparent',
    badgeTextMn: 'Хатгамал хэв маяг',
    badgeTextEn: 'Embroidery',
  },
];
