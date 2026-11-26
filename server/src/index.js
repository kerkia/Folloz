// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// The Folloz Worker (docs/design.md): the relay's API under /api/folloz, the page a code link opens in a browser under /z/,
// and the Durable Objects behind them — one TracChannel per channel, one Gate per limited key. Served on ozimut.com by the
// routes of wrangler.toml; nothing else of that site goes through it.

import { api } from "./api.js";
import { page } from "./page.js";
import { json } from "./util.js";

export { TracChannel } from "./channel.js";
export { Gate } from "./limits.js";

const API = /^\/api\/folloz(?:\/([a-z0-9_]{1,16}(?:\/[a-z0-9_]{1,16}){0,3}))?\/?$/;
const CODE = /^\/z\/[a-z2-7]{16}$/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const a = url.pathname.match(API);
    if (a) return api(request, env, ctx, a[1] ? a[1].split("/") : []);
    if (CODE.test(url.pathname) && (request.method === "GET" || request.method === "HEAD")) return page(request, env);
    return json({ error: "not found" }, 404);
  },
};
