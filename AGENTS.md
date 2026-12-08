# Agent guide: Uni Study

Local study manager (Moodle, Echo360, timetable, notes, flashcards). Node 24+, npm workspaces:
`apps/server`, `apps/web`, `packages/{ai,db,lms,transcribe}`. Tests live in `tests/`.

## Quality gates (all must pass before a PR)
1. `npm ci` from a clean checkout
2. `npm test`
3. `npm run typecheck`
4. `npm run build`

There is no lint script. Build warnings are fine; errors are not.

## How work happens
- Every task starts from a PRD in `docs/prd/NNN-short-name.json`. Read it fully first.
- Work only on a branch named `agent/<short-name>`, never on `main`.
- Stay inside the PRD's scope. If something outside it is broken, note it in the PR, don't fix it.
- Add or update tests for any behaviour you change.
- Keep going until every gate is green. Paste the final gate output into the PR body.
- When green: ask the human before pushing and opening the PR with `gh pr create --base main`.
- Never merge, never push to `main`, never force-push, never deploy.

## Hard rules
- Never commit anything in `data/`, credentials, tokens, `.env` files or lecture audio.
- Secrets come from env vars or Keychain, never files or chat.
- Writing in docs and PRs: NZ English, plain and short, no em dashes.
