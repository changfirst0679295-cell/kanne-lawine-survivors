# Project Engineering & Deployment Discipline

## 1. Three-Branch Git Policy (Never Deploy Directly from `main`)
- `main`: Clean stable baseline branch (tagged milestones such as `v1.0-baseline`). Not used as the deployment trigger.
- `dev`: Active daily development branch. All feature work, balance tuning, UI polish, bug fixes, and tests are committed here locally.
- `release`: Dedicated production deployment branch triggering GitHub Pages (and optional Cloud Run continuous deployment).
  - **NEVER** merge, fast-forward, or `git push` to `release` unless the user explicitly asks to deploy/release.
  - Keep linear history on `release` via `git merge --ff-only dev`.
  - Immediately switch back to `dev` right after pushing `origin/release` so subsequent work never lands on `release` by accident.
- Commit messages must remain clean and concise with **no AI attribution** and **no `Co-authored-by` trailers**.

## 2. Per-Repo SSH Deploy Key Isolation
- This repository uses its own dedicated Ed25519 SSH Deploy Key configured strictly in local `.git/config` (`core.sshCommand`) with `-o IdentitiesOnly=yes`.
- Never modify global SSH configuration or commit any private keys, `.env` files, or production passcodes.
- Never hardcode production passcodes, personal emails, or private backend URLs into client source files.

## 3. CI Quality Gate & Build Hygiene
- Before any release push, run the full local gate on `dev`:
  ```bash
  npm test && npm run build && touch dist/.nojekyll && node scripts/verify-ci.mjs
  ```
- Keep `shared/` strictly DOM-free and deterministic (`SeededRng`, 30Hz fixed timestep).
- Keep the game strictly bilingual (`zh-TW` / `en`) with zero Japanese kana.

## 4. Standard Production Release SOP (Only When Explicitly Requested)
1. On `dev`, run `npm test && npm run build && touch dist/.nojekyll && node scripts/verify-ci.mjs`.
2. Fast-forward and push `release`:
   ```bash
   git checkout release && git merge --ff-only dev && git push origin release
   ```
3. Immediately return to `dev` (and optionally push `dev` backup if requested):
   ```bash
   git checkout dev
   ```
4. Wait ~30–45 seconds, verify the GitHub Actions workflow run succeeded, and verify live HTTPS responses (`HTTP 200`) for `index.html` and key assets with `curl`.
