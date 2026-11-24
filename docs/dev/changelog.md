---
title: "Changelog"
group: dev
order: 40
summary: "What changed in the repository and in the Supabase backend, explained file by file, with rationale, verification results and follow-ups."
---
# Changelog

This page records the changes made to Leand Shell and to its Supabase backend,
with the reasoning behind each one. It is written in English so it can be read by
anyone contributing to the fork, regardless of the language used in the source
comments.

The current `package.json` version is **0.1.5**. The changes below are
**unreleased** — no version bump has been made yet.

## Unreleased — Supabase backend migration (2026-11-24)

### Summary

The desktop shell was pointed at a new Supabase project, and the missing database
schema was rebuilt from the partial migrations shipped in this repository. The
market, account profile and legal-consent flows can now read and write against
the new backend. The application still builds, type-checks and passes its full
test suite.

### Repository state and pull result

Before the change, the working tree was reset to the exact state of
`origin/main` at commit `5116f0d` ("Importa el código de Leand Shell, fork de
Scrakk Studio, con la atribución completa"). A subsequent
`git pull origin main` reported **"Already up to date"**: the remote `main` branch
points to the same commit, so there were no upstream changes to merge. All the
work described here is local and uncommitted unless stated otherwise.

### File-by-file changes

| File | Change | Why it was needed | Impact |
|---|---|---|---|
| `src/main/account/config.ts` | Replaced the default Supabase project URL and publishable key. | The previous backend project was replaced by a new one. | All Supabase clients in the main process now talk to the new project. |
| `docs/dev/changelog.md` | Added this file. | Document the change, its rationale and its verification. | Documentation only; no runtime effect. |
| `docs/README.md` | Added a link to this changelog under "Development". | Make the new document discoverable from the docs index. | Documentation only; no runtime effect. |
| `opencode.json` | Untouched. | It is the untracked MCP configuration used to manage Supabase. | Not part of the application; deliberately left out of the change set. |

#### `src/main/account/config.ts`

This is the only source file that was modified. It exports the two public
constants used by every Supabase client in the main process:

```ts
export const SUPABASE_URL =
  process.env.LEAND_SUPABASE_URL ?? 'https://navvapyjkjjlefvvdsob.supabase.co'

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.LEAND_SUPABASE_KEY ?? 'sb_publishable_4uGQZeLyoHecc6D0-Zmm5g_6BhTUYPu'
```

Previous values:

- URL: `https://ufcwwigmzgmyyfauymim.supabase.co`
- Key: `sb_publishable_l3U5_bv_76IH3EPrffeK6g_YC9a1wzc`

Details that matter for reviewers:

- The **publishable key is public by design**. It only enables GoTrue (auth) and
  whatever the row-level-security policies allow. A `service_role` key is never
  shipped in the IDE — that would be a critical vulnerability.
- The `process.env` overrides are preserved. Self-hosted setups and tests can
  still point the app at a different backend without touching the source.
- The constants are consumed by `src/main/supabaseClient.ts` (per-account clients
  built from the logged-in session) and `src/main/market/service.ts` (an
  anonymous client for public market reads). No other module hardcodes the old
  URL or key.
- `CLI_API_BASE` was **not** changed. The OTP login flow still goes through
  `https://api.leand.art/api`; see "Known limitations" below.

### Database changes

The new project (`navvapyjkjjlefvvdsob`, region `us-west-2`) was created empty.
The repository only ships eight **partial** migrations under `docs/backend/`;
they assume base objects (the `profiles` table, several columns, Storage buckets
and a few helper functions) that were created by migrations not included in this
fork. They were rebuilt here so those eight files could be applied verbatim and
in order.

| Migration | Purpose |
|---|---|
| `0000_base_schema` | Rebuilt the missing base objects: `public.profiles` with every column the app reads, the `avatars` and `chat-images` Storage buckets, and empty stubs for four functions referenced by later migrations but not present in this fork. |
| `0004_ide_accounts` | Social profile fields, automatic profile creation on signup, RLS and column-level grants. |
| `0026_legal_consents` | Per-account Terms/Privacy acceptance via `accept_legal()`. |
| `0027_extensions_shop` | Extension catalogue, ratings, reports, release cache, RLS policies and the original search RPCs. |
| `0028_market_cache` | Owners may refresh their own release cache; admin-guard adjusted. |
| `0030_profiles_select_grants` | Added the missing column grants (`gender`, `custom_status*`, `verified`) so `fetchProfile()` no longer falls back to the local snapshot. |
| `0031_security_hardening` | Admin-guard on INSERT as well as UPDATE, repo-change resets, Storage listing restrictions, `SECURITY DEFINER` legal acceptance, release visibility and removal of `TRUNCATE`/RPC privileges. |
| `0032_function_search_path` | Fixed `search_path` on the functions that existed at that point and revoked trigger-function EXECUTE. |
| `0033_extensions_ranking` | Editorial columns, `extension_events`, Bayesian rating, trending score and the six-argument `search_extensions()` feed RPC. |
| `0034_new_db_hardening` | Fixed `search_path` on the functions introduced by `0033` and on `touch_updated_at()`, and revoked public EXECUTE on the `ensure_profile()` trigger function. |
| `0035_revoke_download_rpc` | Revoked EXECUTE on `increment_extension_download()` from `authenticated` as well as `anon`; the counter is maintained by the server/ETL. |

Resulting schema (all with RLS enabled):

- `public.profiles`
- `public.extensions`
- `public.extension_ratings`
- `public.extension_reports`
- `public.extension_releases`
- `public.extension_events`

Available RPCs used by the shell:

- `search_extensions(query, category, limit, offset, sort, days)` — the feed.
- `extension_categories()` — categories derived from published data.
- `accept_legal(version, locale)` — server-stamped consent.
- `extension_bayes_rating()`, `extension_is_auto_featured()`, `extension_trend_score()` — ranking helpers.
- `increment_extension_download()` — intentionally not callable from clients any more.

The `profiles.handle` check constraint mirrors the client-side rule
(`^[a-z0-9_]{3,24}$`) and rejects a small list of reserved names, so invalid
handles fail in the database with `handle_invalido` / `handle_reservado` instead
of being silently accepted.

### Verification

- `npm run typecheck` — passed.
- `npm run build` — passed (only the pre-existing Vite chunk-size and dynamic-import warnings).
- `npm test` — **80 test files, 765 passed, 1 skipped**.
- Database probe: `search_extensions()` called with the `anon` role returned
  successfully with zero rows, confirming grants and RLS are wired up.
- Supabase security advisors: only one `WARN` remains — `accept_legal()` is a
  `SECURITY DEFINER` function executable by `authenticated`. This is intentional:
  the desktop client must call it, and the function is scoped to `auth.uid()`.
- Project status: `ACTIVE_HEALTHY`.

### Known limitations and follow-ups

1. **The market starts empty.** No data was migrated from the old project, so
   extension metadata, ratings and events must be created again.
2. **Auth is a separate concern.** The new project has zero users. Sessions are
   issued by `api.leand.art` through Supabase Auth; if that backend still signs
   tokens with the old project, those JWTs will be rejected by the new one
   (different signing keys). The API backend should be pointed at
   `navvapyjkjjlefvvdsob` as well before expecting existing accounts to work.
3. **Database changes are remote.** Reverting the source file restores the old
   endpoint, but it does not roll back the migrations applied to the new project.
4. The `opencode.json` file in the repository root is the untracked MCP client
   configuration used to apply those migrations. It is not part of the app and
   was left untouched.

### Rollback

To restore the previous backend endpoint in the application:

```sh
git restore src/main/account/config.ts
```

Or override it at runtime without editing files:

```sh
LEAND_SUPABASE_URL=https://ufcwwigmzgmyyfauymim.supabase.co \
LEAND_SUPABASE_KEY=<old publishable key> npm run dev
```
