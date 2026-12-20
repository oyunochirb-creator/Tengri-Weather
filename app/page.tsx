import { TengerApp } from '@/components/TengerApp';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const mapsApiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    '';

  return <TengerApp mapsApiKey={mapsApiKey} />;
}

