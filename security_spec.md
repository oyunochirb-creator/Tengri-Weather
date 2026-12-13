# Firestore Security Specification (`Tenger Weather`)

## Architecture Note
`/api/air` reads and updates `/cache/latest` and `/readings/{autoId}` via standard Firebase JS SDK. Administrator access control uses `/admins/{adminUid}` plus bootstrap primary admin identity (`UID: CDqGSKodGrOwFlVnfVf1PpkYUMt1` or verified email `oyunochirb@gmail.com`). Admin console (`#/admin`) uses Firebase Email/Password authentication and manages `/ads/{adId}` and `/ai_explanations/{explanationId}`.

## 1. Data Invariants
1. Only document `cache/latest` may be read (`get`), created, or updated in `/cache/{cacheId}`; only `isAdmin()` may delete `cache/latest` to force refresh.
2. `cache/latest` must contain strictly `['stations', 'avgAqi', 'level', 'updatedAt']` with `updatedAt == request.time`.
3. `/readings/{readingId}` documents are append-only (`create` only) with strictly `['avgAqi', 'level', 'stationCount', 'at']` and `at == request.time`; public `list` queries require `limit <= 200` (admins may also run `getCountFromServer` aggregations); only `isAdmin()` may delete corrupted readings.
4. `/admins/{adminUid}`: only `isAdmin()` may `list`, `create`, `update`, or `delete` admin entries; signed-in users may only `get` their own `admins/$(request.auth.uid)` record to verify status. The bootstrap primary admin UID (`CDqGSKodGrOwFlVnfVf1PpkYUMt1`) cannot be deleted.
5. `isBootstrapAdmin()` accepts exact Firebase UID `'CDqGSKodGrOwFlVnfVf1PpkYUMt1'` OR email `'oyunochirb@gmail.com'` only when `request.auth.token.email_verified == true` to prevent email-spoofing attacks.
6. `/ads/{adId}`:
   - Public users may `get`/`list` only `active == true` ads (bounded `limit <= 20`); admins may read all ads (`limit <= 100`).
   - Only `isAdmin()` may `create` ads, and initial `views` and `clicks` must be `0`.
   - Admins may update `['partner', 'title', 'imageUrl', 'link', 'levels', 'active', 'updatedAt']`, and **cannot** tamper with `views`, `clicks`, `createdBy`, or `createdAt`.
   - Public impression/click tracking updates on `active == true` ads may **only** increment `views` or `clicks` by `+1` along with `updatedAt == request.time`.
   - `allow delete: if false;` — ads are never deleted, only deactivated (`active = false`).
7. `/ai_explanations/{explanationId}`: only `isAdmin()` may `get`, `list` (`limit <= 50`), or `create` AI explanation snapshots (`update` and `delete` are denied).

## 2. The "Dirty Dozen" Payloads (Adversarial Verification)
1. **Unauthenticated write to `/admins/hacker`** -> `PERMISSION_DENIED`
2. **Non-admin verified user self-assigning `/admins/{ownUid}`** -> `PERMISSION_DENIED`
3. **Spoofed admin email (`oyunochirb@gmail.com`) with `email_verified: false` and non-bootstrap UID** -> `PERMISSION_DENIED`
4. **Non-admin attempting `list` on `/admins` (PII scraping)** -> `PERMISSION_DENIED`
5. **Non-admin attempting `get` on another user's `/admins/{otherUid}`** -> `PERMISSION_DENIED`
6. **Admin attempting to delete primary admin `/admins/CDqGSKodGrOwFlVnfVf1PpkYUMt1`** -> `PERMISSION_DENIED`
7. **Admin attempting to manually set `views` or `clicks` on `/ads/{adId}` (create with `views: 999` or update `clicks`)** -> `PERMISSION_DENIED`
8. **Any user attempting `deleteDoc` on `/ads/{adId}`** -> `PERMISSION_DENIED`
9. **Public client trying to increment `views` by `+10` or on an inactive (`active: false`) ad** -> `PERMISSION_DENIED`
10. **Non-admin reading or writing `/ai_explanations/{id}`** -> `PERMISSION_DENIED`
11. **Shadow field or spoofed timestamp on `cache/latest`, `readings`, `ads`, or `ai_explanations`** -> `PERMISSION_DENIED`
12. **1.5KB junk document ID or write to unlisted `/secrets/doc`** -> `PERMISSION_DENIED`
