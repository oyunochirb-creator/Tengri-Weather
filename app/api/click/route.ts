import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, increment, updateDoc } from 'firebase/firestore';
import { isSafeRedirectTarget } from '@/lib/ads';
import { db } from '@/lib/firebase';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const AD_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export async function GET(req: NextRequest) {
  const adId = req.nextUrl.searchParams.get('ad')?.trim() ?? '';
  if (!AD_ID_PATTERN.test(adId)) {
    return NextResponse.redirect(new URL('/', req.url), { status: 302 });
  }

  try {
    const adRef = doc(db, 'ads', adId);
    const snap = await getDoc(adRef);

    if (!snap.exists()) {
      return NextResponse.redirect(new URL('/', req.url), { status: 302 });
    }

    const data = snap.data() as {
      active?: unknown;
      link?: unknown;
      image?: unknown;
      imageUrl?: unknown;
    };

    if (data.active !== true) {
      return NextResponse.redirect(new URL('/', req.url), { status: 302 });
    }

    const rawLink = typeof data.link === 'string' ? data.link.trim() : '';
    const rawImage =
      typeof data.image === 'string'
        ? data.image.trim()
        : typeof data.imageUrl === 'string'
          ? data.imageUrl.trim()
          : '';

    const destination = isSafeRedirectTarget(rawLink)
      ? rawLink
      : isSafeRedirectTarget(rawImage)
        ? rawImage
        : '/';

    // Increment strictly the clicks field (+1)
    await updateDoc(adRef, {
      clicks: increment(1),
    }).catch(() => {
      // Redirect even if transient Firestore write fails
    });

    const redirectUrl = destination.startsWith('/')
      ? new URL(destination, req.url)
      : destination;

    return NextResponse.redirect(redirectUrl, { status: 302 });
  } catch {
    return NextResponse.redirect(new URL('/', req.url), { status: 302 });
  }
}
