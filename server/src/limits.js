// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Limits on the anonymous routes (a new channel, a watcher joining), counted by address: one small Durable Object `Gate`
// per key (binding GATE), which keeps the current window's count and forgets it once the window is over. The address is
// hashed before it names the object: no address is stored.

import { DurableObject } from "cloudflare:workers";
import { sha } from "./util.js";

/** May one more request under `key` pass, `max` per `windowSec` seconds? Without the binding: yes. */
export async function allow(env, key, max, windowSec) {
  if (!env.GATE) return true;
  const stub = env.GATE.get(env.GATE.idFromName(await sha(key)));
  const r = await stub.fetch("https://gate/hit", { method: "POST", body: JSON.stringify({ max, win: windowSec }) });
  return r.status === 200;
}

export class Gate extends DurableObject {
  async fetch(request) {
    const { max, win } = await request.json();
    const now = Math.floor(Date.now() / 1000);
    const start = Math.floor(now / win) * win;
    let w = await this.ctx.storage.get("w");
    if (!w || w.start !== start) w = { start, n: 0 };
    w.n++;
    await this.ctx.storage.put("w", w);
    await this.ctx.storage.setAlarm((start + win + 5) * 1000);
    return new Response(null, { status: w.n <= max ? 200 : 429 });
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
