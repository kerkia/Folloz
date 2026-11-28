# Folloz — notes for coding sessions

Folloz is live GPS tracking between phones with no account: a runner's phone (the « watchee ») makes a channel on the relay,
the people following (« watchers ») join by scanning its code, every batch of positions is sealed for each watcher with a key
the relay never sees. Two paces (Direct, Course longue), alerts, watches, maps by country; a phone may also be linked to an
Ozimut account. Public repository, Mozilla Public License 2.0. Author and copyright holder: Yann Le Helloco (GitHub
`kerkia`), who also runs ozimut.com (repository `kerkia/Ozimut`, all rights reserved). Code, comments and commit messages in
English.

**Read `docs/design.md` first**: the contract between the apps and the relay. Change it first, then the code — of both
platforms and the relay together. The link to Ozimut (« Relier à Ozimut ») follows Ozimut's own
[`docs/track/design.md`](https://github.com/kerkia/Ozimut/blob/main/docs/track/design.md) « Pairing a phone » and « Sending »:
that protocol is Ozimut's, served by ozimut.com's `/api/track`, and changes there first.

## History

Built inside Ozimut's repository from 2026-11-21 (« Ozitrac » until 2026-11-26, renamed by the owner: an Australian company
sells « Trac Oz » services), moved here on 2026-11-26 with its relay (owner: open source, so that « the relay cannot read a
position » can be checked). Before, its relay was a Durable Object class of Ozimut's `ocn-live` Worker and its API a Pages
Function of ozimut.com; Ozimut's git history keeps that code (`track/`, `live/src/folloz.js`, `functions/api/folloz/`).

## Layout

- `android/` — Kotlin, Gradle 8.14, JDK 17. `app` (Folloz for Android, application id `com.ozimut.folloz`, namespace
  `com.ozimut.app`), `wear` (Wear OS: compiles the phone app's tracker files as they are, `SHARED` in its build file). See
  `android/README.md`.
- `ios/` — Swift, XcodeGen (`project.yml`): the iPhone app, its Live Activity widget, its notification extension, the Apple
  Watch app, the tests. Texts in `ios/tools/strings.py` (run it, commit its outputs). See `ios/README.md`.
- `server/` — the relay, a Cloudflare Worker `folloz` (Durable Objects `TracChannel` per channel, `Gate` for the limits),
  served on ozimut.com's routes `/api/folloz*` and `/z/*` (`wrangler.toml`). See `server/README.md`.
- `docs/design.md` — the contract. `tools/make_icons.py` — the apps' icons (Folloz's « live signal » mark, a trademark).
- `.github/workflows/` — `android.yml`, `ios.yml`, `server.yml`, each on a push touching its folder. Builds are unsigned
  until the owner's signing secrets exist (listed in the apps' READMEs).

## Rules

- **The relay cannot read a position**, nor a watcher's name: never add anything that would let it. What it keeps is listed
  in `PRIVACY.md` — update that file whenever it changes.
- **Texts in four languages in the same commit**: French (the reference), English, German, Spanish — Android's
  `strings.xml`, `ios/tools/strings.py`, `server/src/page.js`. Never a French fallback for another language. French
  typography: a no-break space before « : ; ? ! » and inside « ».
- **The app sells nothing**: no price, no subscription, no link to buying, no page of Ozimut inside it (App Review 3.1.3,
  Google Play's payments policy).
- **Never any (A)GPL code.** Permissive code only with its notice, listed in `THIRD-PARTY-NOTICES.md`.
- **The repository is public**: invented data only in tests and examples; never real positions, GPX of real runs, codes,
  push tokens or secrets.
- **MPL header** on every new file (see `CONTRIBUTING.md`).
- The map's tiles are fetched by each phone from the providers, never through Ozimut or the relay.

## Deploying the relay

By hand, from `server/`: `npx wrangler deploy` (the PC's wrangler is logged in to the Cloudflare account holding ozimut.com).
It replaces the routes' code at once: run the tests locally first. The relay's Durable Objects are SQLite-backed (the free
plan); a new class or a renamed one needs a `[[migrations]]` entry. The Workers free quota (100 000 requests a day) is the
account's, shared with ozimut.com and its live relay.

## Testing

- Relay: `cd server && npx wrangler dev --port 8765 --persist-to <an empty folder>`, then `npm test` (`test/channel.mjs`,
  `test/pace.mjs`; the channel limit of 20 an hour an address applies to a second run in the same state).
- Android and iPhone: only in CI so far (no Android SDK or Mac on the PC); read the run's annotations and logs.
- **Never run on a real phone or watch yet** (2026-11-26).
