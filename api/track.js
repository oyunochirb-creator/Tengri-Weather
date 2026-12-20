import { doc, increment, updateDoc } from 'firebase/firestore';
import { db } from './_firebase.js';

const AD_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export default async function handler(req, res) {
  const adId = String(req.query?.ad ?? '').trim();
  const type = String(req.query?.type ?? '').trim();

  if (!AD_ID_PATTERN.test(adId)) {
    res.status(400).json({ error: 'Invalid ad id' });
    return;
  }

  if (type !== 'view') {
    res.status(400).json({ error: 'Unsupported track type' });
    return;
  }

  try {
    await updateDoc(doc(db, 'ads', adId), {
      views: increment(1),
    });
    res.status(200).json({ ok: true, ad: adId, type: 'view' });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to track ad view',
    });
  }
}
