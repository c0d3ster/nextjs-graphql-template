# Template Tasks

Task inventory only. Design reference: docs/prd/site-editor.md. Where a task differs from the PRD, the task wins.

## Agent-Ready

- [ ] #1 [stack: solo] Keep the template's planning files out of generated sites.
  - Bootstrap deletes `TASKS.md`, `docs/nightlight-meta.json`, `docs/prd`, `docs/stack-notes` and `docs/tasks-archive`, the same way it deletes `docs/TEMPLATING.md`. `--keep-tooling` keeps them.
  - A missing path is not an error.
  - Tests cover both cases.
  - Files: `scripts/bootstrap/modules.ts`, `scripts/bootstrap/apply.ts` and their tests.

- [ ] #2 [stack: solo] Add the bridge loader, framing header and media host. (PRD: docs/prd/site-editor.md M1.1)
  - `src/app/layout.tsx` adds `<editor origin>/site-bridge.js` only when `window.parent !== window`. The literal `site-bridge.js` stays in that file, because c0d3ster looks for it there.
  - The editor origin defaults to `https://www.c0d3ster.com` and reads `NEXT_PUBLIC_EDITOR_ORIGIN`. An empty value counts as unset and a trailing slash is removed. Update the PRD's contract to match.
  - `next.config.ts` sends `Content-Security-Policy: frame-ancestors 'self' <editor origin>` on every route and allows `https://media.c0d3ster.com/**` in `remotePatterns`, both outside the `@module` regions.
  - Tests cover the loader framed and unframed, the header, the photo host and the env override.
  - A bootstrap test checks that all three survive both variants and every feature set.
  - `docs/TEMPLATING.md` describes them, and `.env` has a commented line for the variable. Both say a change needs a redeploy.
  - Notes: put the origin in `src/utils/editorOrigin.ts`, not `Env.ts`, which the test setup mocks. Put loader tests in a new file, because the supabase variant overwrites `layout.test.tsx`.

- [ ] #3 [stack: site-change] Add the site change rules and path check. (PRD: docs/prd/site-editor.md M2.1)
  - `CLAUDE.md` has a "Site changes" section with the PRD's rules in plain words. It reads correctly for every feature set.
  - A script takes changed paths and exits non-zero, naming each one that isn't allowed. An empty list passes.
  - Allowed: `page.*` and `layout.*` under `src/app`, `src/app/sitemap.ts`, `src/components`, `src/styles` and `public`.
  - Never, even inside an allowed folder: the PRD's never list, any auth folder, test files, config files and env files.
  - Rejects `..`, absolute paths and backslashes. Both sides of a rename and deleted files are checked.
  - Unit tests cover each allowed root, each never entry, a rename into a never path and an empty list. They also run in generated sites.
  - A bootstrap test checks that the script and `CLAUDE.md` are kept. Update the PRD's allowed list with the sitemap.
  - Notes: write `scripts/check-site-paths.mjs` in plain Node, since bootstrap can remove `tsx`. In `vitest.config.mts`, drop the bootstrap marker from the `scripts/**/*.test.ts` include.

- [ ] #4 [stack: site-change] Add the `site-change` workflow. (PRD: docs/prd/site-editor.md M2.2)
  - `site-change.yml` matches the PRD's contract table: inputs, secrets, run name, branch, pull request and failure cases. It is skipped on the template itself and stops early if a secret is missing.
  - Inputs reach steps through env only. `edit_id` allows only letters, digits and hyphens, and `branch` must start with `chore/site-change-`.
  - The AI can only read, search and edit files. It has no shell. Limits: 30 turns, 20 minutes, one run at a time.
  - Lint, type check and tests run afterwards without the model key. If they fail, the AI gets the output and one more try.
  - A separate job on a clean checkout applies the change, runs the default branch's path check, then pushes and opens the pull request with `SITE_CHANGE_TOKEN`. AI-written code never runs in that job.
  - The path check covers the whole branch, rejects symlinks, and fails if the bridge loader is missing from `src/app/layout.tsx`.
  - A retry pushes to the given branch and updates its open pull request.
  - No changes, a failed check, a timeout or hitting the turn limit opens nothing.
  - The request and summary can't mention or notify anyone from the pull request.
  - A bootstrap test checks that the workflow is kept, and `docs/TEMPLATING.md` documents the dispatch.
  - NEEDS HUMAN: with both secrets set, do one real dispatch on a generated repo: a success, a request that needs a dependency, and a retry. Confirm CI starts on the pull request.
  - Notes: check whether `anthropics/claude-code-action` accepts a dispatch from the GitHub App's bot user and works with read-only permissions. If not, use the CLI.

## Research (agent can draft findings, human decides)

## Decisions (human only, do not attempt)

## Discovered
