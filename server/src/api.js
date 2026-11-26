// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Folloz's relay API, under /api/folloz (docs/design.md): the tracking app needs no account. Every route but /config and
// /channel names a channel and goes to its Durable Object (channel.js TracChannel, binding CHANNEL), which checks the
// secrets itself; this handler makes new channels, limits the anonymous routes by address (limits.js), and sends the
// notifications the object asks for (data only, push.js).
//
//   GET    config                 the map's layers by country (maps.js) and the batch intervals
//   POST   channel                a new channel -> { c, cs }
//   GET    <c>                    the watchee's view (Bearer cs)
//   DELETE <c>                    everything goes (Bearer cs)
//   POST   <c>/invite             a code (Bearer cs)
//   POST   <c>/join               a watcher joins with a code
//   POST   <c>/push               a batch (Bearer cs)
//   PUT    <c>/token              the watchee's own push token (Bearer cs): a watcher's request for Direct wakes it
//   GET    <c>/w/<w>              a watcher's read (Bearer ws)
//   PUT    <c>/w/<w>/push         a watcher's push token (Bearer ws)
//   POST   <c>/w/<w>/pace         a watcher asks for Direct for a while, or the long pace again (Bearer ws)
//   DELETE <c>/w/<w>              a watcher goes (Bearer cs or ws)

import { allow } from "./limits.js";
import { maps } from "./maps.js";
import { sendAll } from "./push.js";
import { clientIp, json, rand32, randKey, sha } from "./util.js";

const MAX_BODY = 512 * 1024;
const FORWARD = [
  ["GET", /^$/], ["DELETE", /^$/], ["POST", /^invite$/], ["POST", /^join$/], ["POST", /^push$/], ["PUT", /^token$/],
  ["GET", /^w\/[a-z2-7]{8}$/], ["PUT", /^w\/[a-z2-7]{8}\/push$/], ["POST", /^w\/[a-z2-7]{8}\/pace$/], ["DELETE", /^w\/[a-z2-7]{8}$/],
];

export const stub = (env, c) => env.CHANNEL.get(env.CHANNEL.idFromName(c));

/** The notifications a channel's object asked for; tokens gone are told back to it. */
async function notify(env, c, list) {
  const gone = await sendAll(env, list);
  if (gone.length) await stub(env, c).fetch("https://folloz/_gone", { method: "POST", body: JSON.stringify({ w: gone }) });
}

/** `parts`: the path after /api/folloz, split. */
export async function api(request, env, ctx, parts) {
  const method = request.method;
  const head = parts[0] || "";

  if (head === "config" && method === "GET") {
    return json({ ...maps(env), watched: 15, idle: 120 }, 200, { "Cache-Control": "public, max-age=3600" });
  }
  if (!env.CHANNEL) return json({ error: "off" }, 503);

  if (head === "channel" && method === "POST") {
    if (!(await allow(env, `ozc:${clientIp(request)}`, 20, 3600))) return json({ error: "too many" }, 429);
    for (let i = 0; i < 4; i++) {
      const c = rand32(16), cs = randKey();
      const r = await stub(env, c).fetch("https://folloz/init", { method: "POST", body: JSON.stringify({ c, csh: await sha(cs) }) });
      if (r.status === 201) return json({ c, cs }, 201);
    }
    return json({ error: "failed" }, 500);
  }

  if (!/^[a-z2-7]{16}$/.test(head)) return json({ error: "bad request" }, 400);
  const rest = parts.slice(1).join("/");
  if (!FORWARD.some(([m, re]) => m === method && re.test(rest))) return json({ error: "bad request" }, 400);
  if (rest === "join" && !(await allow(env, `ozj:${clientIp(request)}`, 40, 3600))) return json({ error: "too many" }, 429);

  let body;
  if (method === "POST" || method === "PUT") {
    body = await request.text();
    if (body.length > MAX_BODY) return json({ error: "too large" }, 413);
  }
  const url = new URL(request.url);
  const res = await stub(env, head).fetch(`https://folloz/${rest}${url.search}`, {
    method, body, headers: { Authorization: request.headers.get("Authorization") || "", "Content-Type": "application/json" },
  });
  const out = await res.json().catch(() => ({ error: "failed" }));
  if (out && Array.isArray(out.notify)) {
    const list = out.notify;
    delete out.notify;
    if (list.length) ctx.waitUntil(notify(env, head, list));
  }
  return json(out, res.status, { "Cache-Control": "no-store" });
}
