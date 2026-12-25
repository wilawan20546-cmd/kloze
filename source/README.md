# Kloze source, build scripts, assets and tests

The folders served by Vercel (`app/`, `login/`, `index.html` …) are **generated output**. Everything needed to regenerate them,
and every test that guards them, lives here. Nothing in this folder is served: `vercel.json` redirects `/source/*` to `/`.

Requirements: Python 3.11+, Node 18+ (only `node --check`), `pip install playwright pillow` + `playwright install chromium`,
`ffmpeg` (videos only), Postgres 15+ (only `t70`).

## Layout
| Folder | Contents | Output |
|---|---|---|
| `app/` | `base_v2.html`, `kloze_mod_v2.js`, `ready_new.js`, `ui3_*.js`, `ui4.js`, `ui5_*.js`, `ui6_prop.js` (Phase B1), `k3.css`, `k4.css`, `k5.css` (Phase B1), `build_mod.py`, `patch_v2.py`, `patch_v3.py`, `build.sh` | `../app/index.html` |
| `landing/` | `build_site.py`, `landing.tpl.html`, `posts.json`, `illus.py`, `make_demo.py`, `capture_posts.py` | `../index.html`, `../site/demo-data.js` |
| `login/` | `gen_pages.py` | `../login/index.html`, `../register/index.html` |
| `tests/` | Playwright suites `t20`…`t85`, harness (`ms.py`, `vserve.py`, `common.py`, `seed.py`), `fx/` and `fixtures/` | |
| `tools/` | screenshot / screen-recording / audit helpers (`rec2.py`, `app_shots.py`, `fontaudit.py`, `ghost.py`, `b1_seed.py`, `b1_shots.py`, `b1_photos.py` …) | `source/_out/` (git-ignored) |
| `kws.py` | the only place paths are defined (`KR` repo root, `KT` tests, `KOUT` scratch; override with `KLOZE_OUT`) | |

## Rebuild
```
bash source/app/build.sh              # app/index.html            (byte-identical to the committed file)
python3 source/login/gen_pages.py     # login/ + register/
python3 source/landing/build_site.py  # index.html + site/demo-data.js
python3 source/landing/legal_pages.py # privacy/ + terms/ (DRAFTS; need legal review, owner fields are placeholders)
git status                            # a clean tree means the committed output equals what the sources build
```
The app build writes its intermediates to `source/app/.build/` (git-ignored).

## Tests
```
cd source/tests && npm ci             # fixtures for the CDN libraries the tests serve locally (qrcode, xlsx, pdf.js, fonts)
python3 t88.py   # per-account local workspaces (legacy data never renamed/deleted, one claimant, guest after sign-out)
python3 t89.py   # features merged from main: LINE-by-phone, all highlights, post queue (schedule, due dialog), queue per account
python3 t86.py                        # Beta-readiness: draft legal pages + landing links, SRI on app libraries, CSP on new routes, no secrets in tracked files
python3 t85.py                        # Phase B1 final polish (one-row card actions, mobile density, drawer footer bar, wide grid, portrait/landscape/square photos, comparison criteria labels)
python3 t84.py                        # Phase B1 property workspace (cards, filters, drawer, compare, discover, overflow at 6 sizes)
python3 t83.py                        # Phase A layout / motion / ghosting / type size
python3 t82.py; python3 t81.py        # app desktop checks, Living City login
python3 t60.py; python3 t61.py        # security headers, CSP, auth pages
python3 t50.py … t53.py; t40…t42; t30…t35; t20…t25   # product regression
```
`t21`, `t22`, `t23`, `t24`, `t25` are V2/V3-era UI suites: they look for the old inline customer form and filters, which the V4 UI replaced, so they fail on every build since V4 (checked: the V6 commit `d62593a` has none of those elements either). They are kept for history, are not part of the regression baseline, and are superseded by `t40`–`t42` and `t82`. `t20`, `t20a/b`, `t21b`, `t22b/c` still run clean.
`t70.py` needs a throw-away Postgres (`PGHOST=127.0.0.1 PGPORT=54329 PGUSER=postgres`): it applies `supabase/*.sql` and checks that
user A cannot read or write user B's rows. `t80.py` is the Phase A first-pass suite, superseded by `t82.py` (kept for history).
**Phase B1 note:** the my-properties and discover toolbars were rebuilt (`fbar` in `ui6_prop.js`: search + deal switch + collapsible filter panel + active-filter chips). Suites that located the old always-visible selects directly (type / status / category / sort) must open the panel first (`.fbtn`) — see `t84.py`. **B1 final polish:** the card's "ลูกค้าที่เหมาะ" action is now an icon button (`.btn.ib`, visually hidden text keeps `has-text("ลูกค้าที่เหมาะ")` selectors working); the drawer footer is a sibling of `.dbody` (not sticky inside it); comparison chips read "ราคาต่ำสุด / ต่อ ตร.ม. ต่ำสุด / ค่างวดต่ำสุด / ผลตอบแทนสูงสุด" instead of "ดีที่สุด". Photo-shape tests use generated images (`tools/b1_photos.py`); `B1_REAL_PHOTO=<file>` crops a local photo for visual review only and is never stored in the repo. No IndexedDB schema change; `t84` asserts the DB version and store names are identical before/after.
Every suite prints `PASS`/`FAIL` lines and a final `FAILED [...]` list; an empty list is a pass.

## Not carried over (on purpose)
The V1 single-file prototype (`ProAgent-Closing-Kit.html`) and its suites (`t.py`, `t2`–`t16`, `reg/`, `up*.py`) target a file that no
longer exists in the product, so they are not part of this repo. `fixtures/v3_index.html` is the V3 build that `t51.py` compares against.
Secrets: none are stored here. `t70.py` builds fake, unsigned JWTs on the fly.

## Supabase: new project checklist
- Run `supabase/migrations/20261217000000_kloze_core.sql` in the SQL Editor ("Run and enable RLS" is fine; the warnings are false positives).
- **Settings > Integrations > Data API must be enabled.** If it is off, every request fails with 503 / PGRST002 and the app shows "ดำเนินการไม่สำเร็จ (รหัส 503)".
- Auth > URL Configuration: set Site URL and add the Redirect URLs of every domain you test on (a new Vercel preview domain is not allowed until you add it).
- Put only the Project URL and the publishable key in `site/config.js`. Never the `service_role` / `sb_secret_` key or the database password.
- `site/config.js` currently points at the staging project. Production needs its own project and its own config.
- **Free plan only (owner's decision).** A Free project is paused after about 1 week of low activity (restore from the dashboard) and an organization gets 2 active Free projects: staging + production fit exactly. Free has no downloadable backups, so the app's own export/backup buttons matter. Built-in auth email is rate-limited; do not announce a launch to many people at once.
