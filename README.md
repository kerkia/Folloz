# Folloz

Folloz is live GPS tracking between phones, with no account. A runner starts a run, and the people they chose follow it on a
map on their own phones: their family during an orienteering race, a friend's ultra-trail or raid of several days, a child
out on a training run. Every run also stays on the runner's phone, ready to export as GPX.

**The relay that carries the positions cannot read them.** Each person following gets a key of their own from the runner's
phone when they scan its code; the runner's phone encrypts every batch of positions for each of them (AES-256-GCM), and the
relay only stores and passes on sealed batches. Nothing is kept once a run is over: its batches go 24 hours after its end.

Folloz is free, has no account, sells nothing and shows no advertising. It is made by the author of
[Ozimut](https://ozimut.com), a site about orienteering: a phone may also be linked to an Ozimut account, its runs then
going there too, but nothing of Folloz needs one.

**Status: young.** The apps and the relay are built and tested automatically (unit tests of the sealing, the batches, the
codes and the paces on both platforms; end-to-end tests of the relay). They have **not yet** run on a real phone or watch,
and are not in the app stores.

## What it does

- **Two roles on one phone.** « Ma course »: start a run, hold Help or Stop for two seconds, see who follows you, add or
  remove someone, keep your runs. « Je suis »: the people you follow, each with their live map and their state.
- **Two paces.** « Direct »: one position a second, sent every 15 seconds while someone is looking. « Course longue »: one
  position every 15 to 60 seconds, sent every 5 to 15 minutes, for days, sparing the battery. Someone following may ask the
  runner's phone for Direct for a while, when the runner allowed it.
- **Alerts** to those following: start, end, help, silence, low battery, standing still, leaving a chosen zone.
- **Watches**: a Wear OS watch or an Apple Watch with its own mobile connection is followed on its own, and hands its runs to
  the phone.
- **Maps by country**: Plan IGN and IGN's aerial photos in France, swisstopo's maps in Switzerland and Liechtenstein,
  OpenStreetMap everywhere; each phone fetches its own tiles from the providers.
- **Four languages**: French, English, German, Spanish.

## The repository

| Folder | What |
|---|---|
| [`docs/design.md`](docs/design.md) | **The contract** between the apps and the relay: the codes, the sealing, the API, the batches, the paces, the alerts, the map. Change it first, then the code. |
| [`android/`](android/README.md) | Folloz for Android (`app`) and for Wear OS (`wear`), in Kotlin. |
| [`ios/`](ios/README.md) | Folloz for iPhone and Apple Watch, in Swift (XcodeGen). |
| [`server/`](server/README.md) | The relay: a Cloudflare Worker with Durable Objects. |
| `tools/` | `make_icons.py`, the apps' icons. |

Each part is built and tested by its workflow in `.github/workflows/` on every push touching it.

## Licence

The code is under the [Mozilla Public License 2.0](LICENSE). The names « Folloz » and « Ozimut », Folloz's logo and the Ozimut logo are not
covered by it: see [TRADEMARK.md](TRADEMARK.md). Third-party parts: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
Privacy: [PRIVACY.md](PRIVACY.md). Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).
