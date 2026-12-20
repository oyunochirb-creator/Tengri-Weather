import { NextRequest, NextResponse } from 'next/server';
import { doc, increment, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const AD_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

async function handleTrack(req: NextRequest) {
  const adId = req.nextUrl.searchParams.get('ad')?.trim() ?? '';
  const eventType = req.nextUrl.searchParams.get('type')?.trim() ?? '';

  if (!AD_ID_PATTERN.test(adId)) {
    return NextResponse.json({ error: 'Invalid ad id' }, { status: 400 });
  }

  if (eventType !== 'view') {
    return NextResponse.json({ error: 'Unsupported track type' }, { status: 400 });
  }

  try {
    await updateDoc(doc(db, 'ads', adId), {
      views: increment(1),
    });
    return NextResponse.json({ ok: true, ad: adId, type: 'view' });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to track ad view';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleTrack(req);
}

export async function POST(req: NextRequest) {
  return handleTrack(req);
}
