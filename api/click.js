import { doc, getDoc, increment, updateDoc } from 'firebase/firestore';
import { db } from './_firebase.js';

const AD_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

function isSafeRedirectTarget(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const adId = String(req.query?.ad ?? '').trim();

  if (!AD_ID_PATTERN.test(adId)) {
    res.redirect(302, '/');
    return;
  }

  try {
    const adRef = doc(db, 'ads', adId);
    const snap = await getDoc(adRef);

    if (!snap.exists()) {
      res.redirect(302, '/');
      return;
    }

    const data = snap.data() || {};
    if (data.active !== true) {
      res.redirect(302, '/');
      return;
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

    await updateDoc(adRef, {
      clicks: increment(1),
    }).catch(() => {});

    res.redirect(302, destination);
  } catch {
    res.redirect(302, '/');
  }
}
