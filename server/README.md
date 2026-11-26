# Folloz's relay

A Cloudflare Worker (`folloz`) with Durable Objects, served on two paths of ozimut.com: `/api/folloz` (the apps' API) and
`/z/` (the page a code link opens in a browser without the app). The contract is [`docs/design.md`](../docs/design.md).

| File | What |
|---|---|
| `src/index.js` | The entry: routes a request to the API or the page; exports the Durable Object classes. |
| `src/api.js` | The API: new channels, the limits, every channel route handed to its object, the notifications it asks for. |
| `src/channel.js` | `TracChannel`, one Durable Object per channel: secrets' hashes, watchers, codes, the run under way and its sealed batches, the alarm (silence, a run given up, the end of keeping). |
| `src/limits.js` | `Gate`, one Durable Object per limited key (a hashed address and a route): 20 new channels and 40 joins an hour an address. |
| `src/push.js` | Firebase Cloud Messaging and APNs, data-only alerts. |
| `src/maps.js`, `src/areas.js` | The map layers by country (`GET /api/folloz/config`); the outlines made by `tools/areas.py`. |
| `src/page.js` | The code link's page, in four languages. |
| `test/` | End-to-end tests against the Worker run locally. |

## Locally

```
npx wrangler dev --port 8765
node test/channel.mjs
node test/pace.mjs
```

The tests create channels: the limit of 20 an hour an address applies, so a second run within the hour needs a fresh local
state (`--persist-to <an empty folder>`).

## Deploying

By hand, from this folder, with a Cloudflare account that holds the ozimut.com zone:

```
npx wrangler deploy
```

Secrets (`npx wrangler secret put <NAME>`), all optional — without them nothing is notified and the rest works:
`FCM_SERVICE_ACCOUNT` (a Firebase service account's JSON), `APNS_KEY` (the .p8 key's text), `APNS_KEY_ID`, `APNS_TEAM_ID`.
Settings (`[vars]` in `wrangler.toml`): `FOLLOZ_APNS_TOPIC`, `FOLLOZ_ANDROID_URL`, `FOLLOZ_IOS_URL`, `FOLLOZ_TILES`,
`FOLLOZ_TILES_CREDIT`, `FOLLOZ_MAX_ZOOM`.

## What it keeps

A channel's secrets as hashes, its watchers' first names as the watchee's phone sealed them (unreadable here), their push
tokens, the open codes, the run under way and its batches sealed for each watcher — never a readable position. A run's
batches go 24 hours after its end or when the next run starts, a channel nobody used for 180 days goes. The limits keep a
count for the current hour under a hash of the address, nothing more.
