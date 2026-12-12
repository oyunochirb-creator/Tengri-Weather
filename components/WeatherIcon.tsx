'use client';

import {
  Cloud,
  CloudFog,
  CloudSnow,
  MoonStar,
  Snowflake,
  Sun,
  Wind,
} from 'lucide-react';
import type { WeatherConditionKey } from '@/lib/weather-data';

interface WeatherIconProps {
  condition: WeatherConditionKey;
  className?: string;
}

export function WeatherIcon({ condition, className = 'w-5 h-5' }: WeatherIconProps) {
  switch (condition) {
    case 'snow':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'cloudy':
      return <Cloud className={className} aria-hidden="true" />;
    case 'sunny':
      return <Sun className={className} aria-hidden="true" />;
    case 'clear':
      return <MoonStar className={className} aria-hidden="true" />;
    case 'windy':
      return <Wind className={className} aria-hidden="true" />;
    case 'smog':
      return <CloudFog className={className} aria-hidden="true" />;
    default:
      return <CloudSnow className={className} aria-hidden="true" />;
  }
}
