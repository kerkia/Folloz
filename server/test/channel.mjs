// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// End-to-end test of Folloz's relay through the Worker run locally (`npx wrangler dev --port 8765`): docs/design.md.
const B = process.env.BASE || "http://localhost:8765/api/folloz";
const A32 = "abcdefghijklmnopqrstuvwxyz234567";
const b64u = (b) => Buffer.from(b).toString("base64url");
const rand32 = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => A32[x & 31]).join("");
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } else console.log("ok  ", m); };

async function call(method, path, body, secret) {
  const r = await fetch(B + path, { method, headers: { "Content-Type": "application/json", ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
async function seal(k, aad, text) {
  const key = await crypto.subtle.importKey("raw", Buffer.from(k, "base64url"), "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) }, key, new TextEncoder().encode(text)));
  return b64u(Buffer.concat([Buffer.from(iv), Buffer.from(ct)]));
}
async function open(k, aad, s) {
  const b = Buffer.from(s, "base64url");
  const key = await crypto.subtle.importKey("raw", Buffer.from(k, "base64url"), "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.subarray(0, 12), additionalData: new TextEncoder().encode(aad) }, key, b.subarray(12));
  return new TextDecoder().decode(pt);
}

const cfg = await call("GET", "/config");
ok(cfg.s === 200 && cfg.j.tiles.includes("{z}") && cfg.j.watched === 15, "config");

const ch = await call("POST", "/channel", {});
ok(ch.s === 201 && /^[a-z2-7]{16}$/.test(ch.j.c) && ch.j.cs.length === 43, "channel created");
const { c, cs } = ch.j;

ok((await call("GET", `/${c}`, undefined, "wrong")).s === 401, "watchee view refused with a wrong secret");
ok((await call("GET", `/${rand32(16)}`, undefined, cs)).s === 404, "unknown channel 404");
const v0 = await call("GET", `/${c}`, undefined, cs);
ok(v0.s === 200 && v0.j.watchers.length === 0 && v0.j.run === null, "empty view");

// an invitation, a watcher joins with its name sealed with k
const i = rand32(16), k = b64u(crypto.getRandomValues(new Uint8Array(32)));
ok((await call("POST", `/${c}/invite`, { i }, cs)).s === 200, "invite");
ok((await call("POST", `/${c}/invite`, { i: "bad" }, cs)).s === 400, "bad invite refused");
const joinName = await seal(k, `${c}|name`, "Mamie");   // w unknown before joining: the name sealed with w = "?"
const jn = await call("POST", `/${c}/join`, { i, name: joinName });
ok(jn.s === 200 && /^[a-z2-7]{8}$/.test(jn.j.w), "join");
const { w, ws } = jn.j;
ok((await call("POST", `/${c}/join`, { i, name: joinName })).s === 409, "a code serves once");

const v1 = await call("GET", `/${c}`, undefined, cs);
ok(v1.j.watchers.length === 1 && v1.j.watchers[0].w === w, "watchee sees the watcher");
ok((await open(k, `${c}|name`, v1.j.watchers[0].name)) === "Mamie", "watchee opens the watcher's name");

// a run: two batches, help, end
const run = "r_20261123T190000_ab12";
const fixes = { t0: 1795460000, dt: [0, 1, 1], la: [48700000, 10, 12], lo: [2130000, -5, 3], ac: [5, 6, 5] };
const s1 = await seal(k, `${c}|${w}|${run}|1`, JSON.stringify(fixes));
const p1 = await call("POST", `/${c}/push`, { v: 1, run, seq: 1, state: "run", sealed: { [w]: s1 }, alerts: [], bat: 80, lp: false }, cs);
ok(p1.s === 200 && p1.j.ack === 1 && p1.j.next === 120 && p1.j.notify === undefined, "first batch, idle 120, notify stripped");
ok((await call("POST", `/${c}/push`, { v: 1, run, seq: 1, state: "run", sealed: { [w]: s1 } }, cs)).j.ack === 1, "a batch again is acked");
ok((await call("POST", `/${c}/push`, { v: 1, run, seq: 2, state: "run", sealed: {} }, "wrong")).s === 401, "push refused with a wrong secret");

const r1 = await call("GET", `/${c}/w/${w}`, undefined, ws);
ok(r1.s === 200 && r1.j.run === run && r1.j.blobs.length === 1 && r1.j.alerts.some((a) => a.kind === "start"), "watcher reads the run and its start");
ok(JSON.parse(await open(k, `${c}|${w}|${run}|1`, r1.j.blobs[0][1])).la[0] === 48700000, "watcher opens the batch");
ok((await call("GET", `/${c}/w/${w}`, undefined, cs)).s === 401, "watchee's secret does not read a watcher's blobs");

const s2 = await seal(k, `${c}|${w}|${run}|2`, JSON.stringify({ ...fixes, t0: 1795460003 }));
const p2 = await call("POST", `/${c}/push`, { v: 1, run, seq: 2, state: "help", sealed: { [w]: s2 }, alerts: ["battery", "nonsense"], bat: 12 }, cs);
ok(p2.j.ack === 2 && p2.j.next === 15 && p2.j.watched === 1, "a watcher looking: next 15");
const r2 = await call("GET", `/${c}/w/${w}?run=${run}&since=1`, undefined, ws);
ok(r2.j.blobs.length === 1 && r2.j.blobs[0][0] === 2, "since: only the new batch");
ok(r2.j.alerts.some((a) => a.kind === "help") && r2.j.alerts.some((a) => a.kind === "battery") && !r2.j.alerts.some((a) => a.kind === "nonsense") && r2.j.bat === 12, "help and battery alerts, unknown kind dropped");

ok((await call("PUT", `/${c}/w/${w}/push`, { kind: "fcm", token: "x".repeat(40) }, ws)).s === 200, "push token kept");
const p3 = await call("POST", `/${c}/push`, { v: 1, run, seq: 3, state: "end", sealed: {} }, cs);
ok(p3.s === 200, "end");
const r3 = await call("GET", `/${c}/w/${w}`, undefined, ws);
ok(r3.j.state === "end" && r3.j.alerts.some((a) => a.kind === "end") && r3.j.blobs.length === 2, "ended run kept with its batches");

// a new run drops the former's batches
const run2 = "r_20261124T080000_cd34";
await call("POST", `/${c}/push`, { v: 1, run: run2, seq: 1, state: "run", sealed: { [w]: await seal(k, `${c}|${w}|${run2}|1`, "{}") } }, cs);
const r4 = await call("GET", `/${c}/w/${w}?run=${run}&since=3`, undefined, ws);
ok(r4.j.run === run2 && r4.j.blobs.length === 1, "a new run: the former's batches gone, the new one's given whole");

// leaving, and the channel's deletion
ok((await call("DELETE", `/${c}/w/${w}`, undefined, ws)).s === 200, "watcher leaves");
ok((await call("GET", `/${c}/w/${w}`, undefined, ws)).s === 401, "gone watcher refused");
ok((await call("POST", `/${c}/x`, {}, cs)).s === 400, "unknown route refused");
ok((await call("POST", `/${c}/_gone`, { w: [w] }, cs)).s === 400, "internal route not forwarded");
ok((await call("DELETE", `/${c}`, undefined, cs)).s === 200, "channel deleted");
ok((await call("GET", `/${c}`, undefined, cs)).s === 404, "deleted channel 404");

console.log(`${n - fails}/${n} ok`);
process.exit(fails ? 1 : 0);
