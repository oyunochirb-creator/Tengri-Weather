# Firestore Security Specification (`Tenger Weather`)

## Architecture Note
`/api/air` connects to Firestore using the standard Firebase JS SDK (`firebase/app`, `firebase/firestore`) configured via `firebase-applet-config.json` (no Admin SDK or service account). Security Rules validate exact schemas, allowed AQI level enums, bounded array/numeric ranges, bounded list queries (`limit <= 200`), and server-enforced timestamps (`request.time == serverTimestamp()`).

## 1. Data Invariants
1. Only document `cache/latest` may be read (`get`), created, or updated in `/cache/{cacheId}`; `list` and `delete` on `/cache` are forbidden.
2. `cache/latest` must contain strictly the 4 keys `['stations', 'avgAqi', 'level', 'updatedAt']`, with `stations` a non-empty list (`<= 100` maps), `avgAqi` between `0` and `2000`, `level` in the 6 AQI enum values, and `updatedAt == request.time`.
3. `/readings/{readingId}` documents are append-only (`create` only, no `update` or `delete`), with strictly the 4 keys `['avgAqi', 'level', 'stationCount', 'at']`, `stationCount` in `1..100`, and `at == request.time`.
4. `list` queries on `/readings` require an explicit bound (`request.query.limit != null && request.query.limit <= 200`).
5. All document IDs must match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), and unknown collections fall through to global deny.

## 2. The "Dirty Dozen" Payloads (Adversarial Verification)
1. **Shadow field on `cache/latest` (`isAdmin: true`)** -> `PERMISSION_DENIED` (`hasOnly`)
2. **Client-spoofed `updatedAt` timestamp (`!= request.time`)** -> `PERMISSION_DENIED` (`updatedAt == request.time`)
3. **Invalid `level` enum (`level: "fake"`) on `cache/latest`** -> `PERMISSION_DENIED`
4. **Empty `stations: []` or >100 entries on `cache/latest`** -> `PERMISSION_DENIED`
5. **Write to wrong cache ID (`cache/other`)** -> `PERMISSION_DENIED`
6. **Delete `cache/latest`** -> `PERMISSION_DENIED`
7. **Unbounded `list` query on `/cache`** -> `PERMISSION_DENIED`
8. **Unbounded `list` query on `/readings` (missing `limit` or `limit > 200`)** -> `PERMISSION_DENIED`
9. **Spoofed `at` timestamp on `/readings/{id}` (`!= request.time`)** -> `PERMISSION_DENIED`
10. **Update or delete existing `/readings/{id}` document** -> `PERMISSION_DENIED`
11. **1.5KB junk document ID in `/readings/{poisonedId}`** -> `PERMISSION_DENIED`
12. **Write to unlisted collection `/admins/attacker`** -> `PERMISSION_DENIED`

## 3. Test Runner Reference (`firestore.rules.test.ts`)
```ts
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import fs from 'node:fs';

async function runDirtyDozen() {
  const testEnv = await initializeTestEnvironment({
    projectId: 'tenger-weather-test',
    firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
  });

  const db = testEnv.unauthenticatedContext().firestore();

  await assertFails(setDoc(doc(db, 'cache/latest'), { stations: [{ aqi: 50 }], avgAqi: 50, level: 'clean', updatedAt: serverTimestamp(), isAdmin: true }));
  await assertFails(setDoc(doc(db, 'cache/latest'), { stations: [{ aqi: 50 }], avgAqi: 50, level: 'clean', updatedAt: Timestamp.fromMillis(1000) }));
  await assertFails(setDoc(doc(db, 'cache/latest'), { stations: [{ aqi: 50 }], avgAqi: 50, level: 'fake', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'cache/latest'), { stations: [], avgAqi: 0, level: 'clean', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'cache/other'), { stations: [{ aqi: 50 }], avgAqi: 50, level: 'clean', updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(db, 'cache/latest')));
  await assertFails(getDocs(collection(db, 'cache')));
  await assertFails(getDocs(query(collection(db, 'readings'), limit(500))));
  await assertFails(setDoc(doc(db, 'readings/r1'), { avgAqi: 50, level: 'clean', stationCount: 5, at: Timestamp.fromMillis(1000) }));
  await assertFails(updateDoc(doc(db, 'readings/r1'), { avgAqi: 10 }));
  await assertFails(setDoc(doc(db, `readings/${'x'.repeat(1500)}`), { avgAqi: 50, level: 'clean', stationCount: 5, at: serverTimestamp() }));
  await assertFails(setDoc(doc(db, 'admins/attacker'), { role: 'admin' }));

  await testEnv.cleanup();
}
```
