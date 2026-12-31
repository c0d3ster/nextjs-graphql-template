# PRD: Site Editor Support

Status: active, 2026-12-31. Owner: c0d3ster admin.
Related: c0d3ster [`docs/prd/site-editor.md`](https://github.com/c0d3ster/c0d3ster/blob/main/docs/prd/site-editor.md)
Inputs: c0d3ster#161 (public media bucket, `media.c0d3ster.com`), `.github/workflows/bootstrap.yml` (the dispatch and token pattern reused here).

## Summary

c0d3ster is getting an "Edit site" mode: a client's live site loads inside c0d3ster, they click text or a photo to change it, and Managed clients can ask an AI for bigger changes. The full design is in c0d3ster's PRD. This repo's part is what every generated site has to carry for that to work: a loader for the editor's bridge script, permission to be framed by c0d3ster, the media host for photos, and the workflow that turns an AI request into a pull request.

## Goal

A site provisioned from this template works with c0d3ster's editor with no per-site setup, for every feature set and variant bootstrap can produce.

## Non-goals

- The editor itself, the bridge script's code, indexing, publishing and plan checks. All of that lives in c0d3ster.
- Moving a site's content or photos in. That is c0d3ster's site migration.
- Updating sites provisioned before this lands. Each gets a one-time pull request with the same changes (see Rollout).

## Contract with c0d3ster

**Bridge.** c0d3ster serves the script at `<editor origin>/site-bridge.js`. The site loads it only when the page is framed, so ordinary visitors make no request to c0d3ster. The script itself checks who framed it; the loader does not need to.

**Framing.** Every response carries `Content-Security-Policy: frame-ancestors 'self' <editor origin>`. Nothing else may frame the site.

**Editor origin.** `https://c0d3ster.com` by default, overridable with `NEXT_PUBLIC_EDITOR_ORIGIN` so the editor can be tested against a preview or local c0d3ster.

**Photos.** `next.config.ts` `images.remotePatterns` allows `https://media.c0d3ster.com/**`. This is a shared host, not per-site env, and sits outside the feature regions so bootstrap never removes it.

**What c0d3ster reads.** Its indexer looks for the loader in `src/app/layout.tsx`, the media host in `next.config.ts` and `site-change.yml` in `.github/workflows` to decide whether a site is set up. Keep those three where they are.

**Site change workflow.** `.github/workflows/site-change.yml`, `workflow_dispatch` only:

| Part | Value |
|---|---|
| Inputs | `request` (the client's words), `edit_id`, optional `branch` (a retry continues on it) |
| Secrets | `SITE_CHANGE_TOKEN` (one-hour GitHub App token for this repo: Contents and Pull requests write, no Workflows), `ANTHROPIC_API_KEY`. c0d3ster sets both before dispatching |
| Run name | `Site change <edit_id>` |
| Branch | `chore/site-change-<edit_id>`, from the default branch unless `branch` is given |
| Pull request | Title carries the edit id; body is the request and a summary of what changed. Opened with `SITE_CHANGE_TOKEN` so CI runs on it |
| Failure | No changes, a disallowed path, or a failed lint, type check or test fails the run and opens nothing |

c0d3ster finds the run by its name and the pull request by its branch, checks the diff again on its side, and shows the client the Vercel preview. It never merges without the client's approval.

## Site change rules

The client's request is untrusted text handed to an agent, so the limits are enforced by the workflow, not only asked for in the prompt.

- **The agent edits files and nothing else.** Claude Code runs with file read and edit tools plus `pnpm lint`, `pnpm check:types` and `pnpm test`. It has no git, no network tools and no secrets other than the model key. A later workflow step commits, pushes and opens the pull request.
- **Allowed paths:** pages and layouts under `src/app` outside `api`, `src/components`, `src/styles`, and `public`.
- **Never:** `.github`, `package.json`, the lockfile, config files, env files, `src/app/api`, auth, GraphQL, models, migrations, services, `scripts`.
- A script checks the changed paths against those lists before the push and fails the run on any miss. c0d3ster repeats the check.
- The request reaches the prompt through an env variable, wrapped and labelled as a client's request for a change to their site, never interpolated into the workflow script.
- Limits: a turn cap, a 20 minute job timeout, and one run at a time per repo.
- Commits follow Conventional Commits with body lines under 100 characters, so the template's commitlint passes.
- `CLAUDE.md` tells the agent the same rules in plain words: what a site change is, where content lives, to reuse existing components and styles, to keep the page's existing structure, and to add a page to the nav and sitemap when it adds one.

## Rollout

1. M1.1 lands, so newly provisioned sites (Rogue's repo, if it is created after this) have editor support from the start.
2. A site provisioned earlier gets one pull request with the same three changes. c0d3ster's editor names what a site is missing.
3. M2 lands before c0d3ster's AI request units (its M4) are used on a real site. Until then c0d3ster reports that a site has no workflow instead of dispatching.

## Milestones

Stacks: `solo: M1.1`, `site-change: M2.1 -> M2.2`

### M1: Editor support

Status: todo
Bridge loader, framing header and media host in every generated site.
Acceptance: a site bootstrapped with any feature set loads the bridge when framed by the editor origin and not otherwise, sends the header, and renders a photo from the media host through `next/image`.
Depends on: none
Open decision: none

### M2: Site change workflow

Status: todo
The rules, the path check and the workflow that turns a dispatched request into a pull request.
Acceptance: dispatching the workflow on a generated repo with a request for a new section opens a pull request on `chore/site-change-<edit_id>` that touches only allowed paths and passes CI; a request that would need a dependency fails the run and opens nothing.
Depends on: none
Open decision: none

## Proposed issues

- **M1.1 Bridge loader, framing header and media host.** Acceptance: `src/app/layout.tsx` includes a loader that adds `<editor origin>/site-bridge.js` only when `window.parent !== window`; the editor origin defaults to `https://c0d3ster.com` and reads `NEXT_PUBLIC_EDITOR_ORIGIN`; `next.config.ts` sends `frame-ancestors 'self' <editor origin>` on every route and allows `media.c0d3ster.com` in `remotePatterns`, both outside the `@module` regions; the supabase variant and every bootstrap feature set keep all three (covered in the bootstrap tests or the feature matrix); tests cover the loader framed and unframed and the config; `docs/TEMPLATING.md` describes the three and the env var. Depends on: none. Open decision: none.
- **M2.1 Site change rules and path check.** Acceptance: `CLAUDE.md` exists with a "Site changes" section stating the rules above; a script takes a list of changed paths and exits non-zero naming any path outside the allowed list or inside the never list; unit tests cover each allowed root, each never entry, a rename into a never path and an empty list; bootstrap keeps the script and `CLAUDE.md`. Depends on: none. Open decision: none.
- **M2.2 `site-change` workflow.** Acceptance: `site-change.yml` matches the contract table (inputs, secrets, run name, branch, pull request, failure cases); skipped on the template itself like `bootstrap.yml`; workflow permissions are read-only and the push uses `SITE_CHANGE_TOKEN`; inputs reach steps through env only; Claude Code runs with the tools, turn cap and timeout in Site change rules; the path check, lint, type check and tests run before the push; a given `branch` is checked out and pushed to instead of a new one; bootstrap keeps the workflow; `docs/TEMPLATING.md` documents the dispatch. NEEDS HUMAN: one real dispatch on a generated repo, since the workflow can't be exercised from the template or in unit tests. Depends on: M2.1. Open decision: none.

## Open questions

1. (deferred) A client's text edit can fail CI when a test asserts on page copy. Tests in generated sites should assert on structure, not wording. Decide whether to enforce that in the template's own page tests when M1.1 touches them.
2. (deferred) Which model the workflow uses and its turn cap. Start with the action's default and 30 turns; revisit after the first real requests show cost and quality.
