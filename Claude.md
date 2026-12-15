# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Required reading and document ownership

`Agents.md` is the canonical working guide. Read it, `.agents/plan.md`, and `.agents/phases.md` before making changes. If this file conflicts with `Agents.md`, follow `Agents.md`.

| Document            | Owns                                                              |
| ------------------- | ----------------------------------------------------------------- |
| `Agents.md`         | Agent working rules and safety gates                              |
| `.agents/plan.md`   | Product scope, architecture, security design, durable decisions   |
| `.agents/phases.md` | The **only** progress tracker: tasks, evidence, blockers          |
| `.agents/flow.md`   | User journeys and screen-to-screen behavior                       |
| `supabase/RUNBOOK.md` | Operations: environments, credentials, migrations, backups      |

Record durable product/architecture decisions in `.agents/plan.md`, journeys in `.agents/flow.md`, and progress **only** in `.agents/phases.md`. Never copy phase status into this file or the README.

## Commands

Frontend, run from `frontend/` (pnpm):

```bash
pnpm dev                      # Vite dev server on :5173 (host 0.0.0.0)
pnpm format:check             # Prettier
pnpm lint                     # ESLint, --max-warnings=0
pnpm typecheck                # tsc --noEmit, strict
pnpm test                     # Vitest run (jsdom)
pnpm build                    # production build to frontend/dist
pnpm e2e                      # Playwright (chromium + mobile-chromium)
```

Single test / narrowed runs:

```bash
pnpm vitest run src/lib/part-life.test.ts          # one file
pnpm vitest run src/lib -t 'archived'              # one test name
pnpm exec playwright test e2e/theme.spec.ts        # one e2e spec
```

Supabase, run from the repo root with `npx supabase <cmd>` (no global install). `SUPABASE_ACCESS_TOKEN` from the root `.env` is required for `link`, `config push`, `functions deploy`, `secrets set`:

```bash
npx supabase migration list                        # applied vs pending — check before pushing
npx supabase db push                               # apply migrations/ to the live project
npx supabase config push                           # push config.toml Auth/Storage settings
npx supabase functions deploy <name> --use-api     # deploy one Edge Function without Docker
cd supabase && npx supabase gen types typescript --linked > ../frontend/src/lib/database.types.ts
node supabase/scripts/verify-data-layer.mjs        # live RLS/function verification scripts
```

Docker/Podman is unavailable here, so `supabase start`, `db reset`, and `functions serve` do not work. `gen types --linked` does work (CLI 2.110.0) despite older notes claiming otherwise. There is **one** environment — the live hosted project — so treat every `db push`/deploy as production-adjacent.

## Architecture

Two deployables, no application server: a Vite SPA in `frontend/` and Supabase (Postgres + Auth + Edge Functions) in `supabase/`. There is deliberately no Express/FastAPI layer.

**Authorization lives in Postgres, not the client.** RLS is the boundary; `src/lib/permissions.ts` (`can(user, 'machine:edit')`) only decides what UI to render. Roles are `officer` and `supervisor` only — Viewer was removed from scope. Officers write; supervisors are read-mostly on machines but can add/edit parts, maintenance, and repairs. Any change to what a role may do must land in both the RLS policy and `permissions.ts`.

**Department scope is the other axis.** RLS on `departments` returns exactly the caller's authorized rows, and `DepartmentProvider` (`src/lib/department-context.tsx`) reads scope ids straight from that query rather than recomputing them from names. Data functions take an `AccessScope { departmentIds, includeArchived }` and filter with `.in('department_id', scope.departmentIds)` — belt-and-braces over RLS, never a substitute for it. `src/lib/department-scope.ts` only persists the Officer's chosen department in `localStorage`.

**Data access is one layer.** Every read/write goes through `src/lib/supabase/*.ts` (`machines.ts`, `parts.ts`, `maintenance.ts`, `repairs.ts`, `attachments.ts`, `profiles.ts`, `audit-logs.ts`, `departments.ts`, `technicians.ts`, `auth.ts`). Pages never call `getSupabaseClient()` directly. Inside that layer:

- `mappers.ts` converts snake_case rows to the domain types in `src/lib/types.ts`. `database.types.ts` is generated output; view columns come back nullable even when the join can't produce null, hence `assumeNonNull` and `?? 0` — re-check both after regenerating types.
- `pagination.ts` provides `toRange`/`clampPageSize`/`withTieBreaker`/`fetchAllPages`; server-side paging returns `PagedResult<T>`. Always order with a tie-breaker or paging drifts.
- `query-keys.ts` is the single TanStack Query key factory (arrays, most-general-first, so scope-level invalidation works). Don't invent local keys.
- Derived status comes from Postgres views (e.g. `machines_with_derived`), not recomputed in TypeScript.
- Records are archived/voided with audit metadata, never hard-deleted — in the database and the UI both.

**Auth flow** (`src/lib/auth-context.tsx`): Supabase email/password only — no Google OAuth, no public self-registration; accounts are bootstrapped by an operator (`supabase/scripts/bootstrap-user.mjs`). A resolved session is tagged with its session id so "not yet resolved" (`undefined`) never collapses into "signed out" (`null`). The `/reset-password` route deliberately skips profile/active checks: a recovery link *is* a session, and running it through authorization would sign the user out before they could set a password.

**Images** never touch Cloudinary from the browser. `ImageUploader` calls the `cloudinary-sign` Edge Function for a signed upload, uploads directly, then `cloudinary-finalize` re-validates the actual reported format/size before writing the `attachments` row; `cloudinary-delete` removes both. Secrets live only in the Edge Function secret store. `supabase/scripts/reconcile-cloudinary-orphans.mjs` is the manual drift check — there is no automated retry/compensation yet.

**Routing** is Wouter with a manifest in `src/lib/routes.ts`; `App.tsx` registers routes from it, and static routes must precede dynamic ones (`/machines/add` before `/machines/:id`). `routes.test.ts` locks that ordering — add new routes to the manifest, not as bare strings.

## Conventions

- Strict TypeScript; avoid `any` unless unavoidable and documented.
- Reuse `src/components/shared/` (`LoadingState`, `ErrorState`, `EmptyState`, `FeedbackMessage`, `PageSection`, `PageHeader`, `ListToolbar`, `Pagination`, `ResponsiveRecordList`, `ConfirmDialog`, `StatusBadge`, `ImageUploader`) instead of inventing parallel patterns. `src/components/ui/` is shadcn/Radix — keep that visual language.
- `@/` aliases `frontend/src` in both Vite and Vitest.
- Comments in this codebase explain *why* a non-obvious choice was made, often citing the decision's date or a `plan.md` section. Match that when the reasoning isn't self-evident; skip it when it is.
- Migrations are **additive only, no down-migrations**: correct a bad migration with a new one, never by editing an applied file. Regenerate `database.types.ts` after any schema change.
- `VITE_*` is public and embedded in the bundle — only the project URL and publishable key. Service-role keys and Cloudinary secrets belong in Edge Functions/scripts only.
- `.env`, `supabase.txt`, and `cloudinary.txt` are gitignored credential files. Read them only when the task genuinely needs live credentials, and never echo their contents.
- Untracked working-tree changes are the user's work: inspect before editing, and don't clean or reset the worktree.
- Don't commit, push, deploy, or mutate external services (Supabase, Cloudinary, Vercel) unless the user explicitly asks.

## Definition of done

A task is complete only when its `.agents/phases.md` acceptance criteria are met and `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` all pass, plus RLS/security negative cases where relevant. Report evidence and blockers honestly — `.agents/phases.md` documents partial work as partial, and that standard is deliberate. Then tick only the completed checkboxes there.
