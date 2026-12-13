'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AirApiResponse } from '@/lib/aqi';
import { AdminPage } from '@/components/AdminPage';

export default function AdminRoutePage() {
  const router = useRouter();
  const [airData, setAirData] = useState<AirApiResponse | null>(null);

  const fetchAir = useCallback(async () => {
    try {
      const response = await fetch('/api/air', { cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as AirApiResponse;
      setAirData(data);
    } catch {
      // ignore initial air fetch errors on /admin
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/air', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AirApiResponse | null) => {
        if (active && data) setAirData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminPage
      airData={airData}
      onRefreshAir={fetchAir}
      onExitAdmin={() => router.push('/')}
    />
  );
}
