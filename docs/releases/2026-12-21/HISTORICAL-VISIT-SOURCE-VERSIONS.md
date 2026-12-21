# Historical visit source-version fix and Production import

Date: 21 December 2026. Scope: Production Supabase `pbkwpfdpdtelmvbkzgvx` only, explicitly authorized by the owner for the 17 previously reviewed eligible visits.

## Problem and change

The immutable officer assignments reference an earlier workbook fingerprint. Seventeen dated visit observations belong to the newer final workbook. The original composite assignment foreign key required one fingerprint for both pieces of evidence, so these otherwise eligible observations could not be inserted.

Migration `20261221073601_historical_visit_source_versions.sql` adds nullable `visit_source_sha256`. For cross-version observations this is the actual workbook fingerprint for `source_row_id`; the original `source_sha256` remains the assignment-evidence fingerprint in the unchanged composite foreign key. NULL retains the original same-workbook contract. The source-row trigger validates the actual observation fingerprint, while the assignment foreign key continues to bind officer, centre, month and reviewed evidence.

No existing row was updated. The trigger remains invoker-security, owned by `mass_core_owner`, with its original execution ACL and fixed search path. Immutability, unique keys, forced RLS and direct-access denial are unchanged. The legacy renderer tolerates only the new nullable metadata when comparing exact retries.

## Production installation and import

- Canonical migration ledger: `20261221073601`; provider installation ledger alias: `20261221074225`. Both identify `historical_visit_source_versions`; retain both provenance records and do not replay the installed migration.
- Installed transactionally with the reviewed activation seal and canonical statement. Transactional assertions confirmed unchanged original visits, assignments, public API definitions and feature gates.
- Newer final visit workbook SHA-256: `d97b2b727d7ec603a9a809e88ef88dc4998232045c6845208c17b5b3ab6c306e`.
- Original assignment workbook SHA-256: `361b17ec158ce597878bd3f706039f37e53d8ee61536f691046e5c721d3d1a63`.
- Reviewed 17-visit append-plan SHA-256: `25e91ac8a1d69cbc6a02acad300212bb629871981e4053130a25550b5b417abe`.
- The private allowlist records the exact source rows, content fingerprints, assignment IDs and deterministic visit IDs. It remains outside Git, with the private payload-fingerprint key.
- The import verifies every source and assignment, checks operational overlap under a short write-blocking table lock, and uses the restricted importer role. No existing fact is overwritten. The temporary role SET option is restored before commit.
- A Production insert rehearsal verified all 17 records, then rolled back: 255 historical visits remained and no cross-version records persisted.
- The committed batch added exactly 17 visits: historical visits **255 → 272**, assignments **96 → 96**. Programme-centre visit totals including the two dashboard records are **257 → 274**.
- A post-commit exact-retry rehearsal rolled back without adding duplicates. The database has zero duplicate historical visit keys.
- Original visit and assignment row digests, public API definitions and feature gates are unchanged. Student deletion remains disabled.
- Other fact totals are unchanged: 2,680 children; 2,465 assessments; 107,628 attendance records; 2,639 monthly activity records; six Morarji memberships. These include retained synthetic/non-programme records.

## Validation and tracker

Passed: 52 historical-visit checks, full portable PostgreSQL suite (including 1,440 calculation parity cases), lint and static syntax checks. Tests cover legacy retry after migration, genuine cross-version observations, incorrect fingerprints, foreign assignment scope, review mismatch, duplicate rejection, rollback, immutability and denied anonymous/authenticated/service-role direct access.

The donor tabs in [Migration Tracker](https://docs.google.com/spreadsheets/d/1Bmzmxs51uPDnqMvb-_VnE2qSxb3hN6QGGod92J7dQrg/edit) and [Data Tracker](https://docs.google.com/spreadsheets/d/15lamkIWSVXXjxjCrO-u8sRbbyXfbLMO_eS2i0ql72As/edit) were updated for the 17 affected centres. Source visit matches are now **170 / 290 input rows**, with **120 held**. Receipt dropdowns retain their existing meanings and values. All conflicting/unconfirmed records, including held assessments, remain untouched. Archive and old folders remain excluded.

## Delivery boundary and recovery

No frontend deployment, main/staging merge, Preview database change, Auth setting or feature activation occurred. This branch contains the migration, compatibility adjustment and synthetic regression checks for review.

Before the append, rollback leaves facts untouched. After the append, retain the added field and both fingerprints: dropping it would discard the newer-source provenance. Any reversal must be a separately reviewed forward correction; do not disable immutable guards or silently delete evidence.
