// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Folloz's paces (docs/design.md « Pace », 2026-11-25): a long run, a watcher's request for Direct, the runner's
// token. Through the Worker run locally (8765), as channel.mjs.
const B = process.env.BASE || "http://localhost:8765/api/folloz";
const A32 = "abcdefghijklmnopqrstuvwxyz234567";
const rand32 = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => A32[x & 31]).join("");
const b64u = (b) => Buffer.from(b).toString("base64url");
let fails = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fails++; console.log("FAIL", m); } else console.log("ok  ", m); };
async function call(method, path, body, secret) {
  const r = await fetch(B + path, { method, headers: { "Content-Type": "application/json", ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
}
const now = () => Math.floor(Date.now() / 1000);
const name = b64u(crypto.getRandomValues(new Uint8Array(30)));   // stands for a sealed name

const { c, cs } = (await call("POST", "/channel", {})).j;
async function watcher() {
  const i = rand32(16);
  await call("POST", `/${c}/invite`, { i }, cs);
  return (await call("POST", `/${c}/join`, { i, name })).j;
}
const w1 = await watcher(), w2 = await watcher();
ok(w1?.w && w2?.w, "two watchers joined");

const run = `r_20261125T100000_${rand32(4)}`;
let seq = 0;
const batch = (pace, extra = {}) => call("POST", `/${c}/push`, { v: 1, run, seq: ++seq, state: "run", sealed: {}, bat: 80, ...(pace ? { pace } : {}), ...extra }, cs);

let r = await batch(null);
ok(r.s === 200 && r.j.next === 120 && r.j.boost === null, "a Direct batch: next 120, no boost");
r = await call("POST", `/${c}/w/${w1.w}/pace`, { min: 15 }, w1.ws);
ok(r.s === 409 && r.j.error === "pace", "no request for Direct in a Direct run");

const long = { mode: "long", fix: 30, send: 600, remote: true, boost: 0, by: "" };
r = await batch(long);
ok(r.s === 200 && r.j.next === 600, "a long batch: next = its send");
let rd = await call("GET", `/${c}/w/${w1.w}`, undefined, w1.ws);
ok(rd.s === 200 && rd.j.pace.mode === "long" && rd.j.pace.send === 600 && rd.j.pace.remote === true && rd.j.boost === null, "the watcher reads the long pace");

ok((await call("POST", `/${c}/w/${w1.w}/pace`, { min: 61 }, w1.ws)).s === 400, "61 minutes refused");
ok((await call("POST", `/${c}/w/${w1.w}/pace`, { min: 15 }, w2.ws)).s === 401, "another watcher's secret refused");
const t0 = now();
r = await call("POST", `/${c}/w/${w1.w}/pace`, { min: 15 }, w1.ws);
ok(r.s === 200 && Math.abs(r.j.boost.until - (t0 + 900)) <= 2 && r.j.boost.by === w1.w && !("notify" in r.j), "Direct asked for 15 min (no notify leaked)");
const at1 = r.j.boost.at;
ok((await call("POST", `/${c}/w/${w1.w}/pace`, { min: 5 }, w1.ws)).s === 429, "a second request within 15 s refused");

r = await batch({ ...long, boost: t0 + 900, by: w1.w });
ok(r.j.next === 15 && r.j.boost?.at === at1 && r.j.boost.until >= t0 + 898, "the runner's next batch gets the request, next 15");
rd = await call("GET", `/${c}/w/${w2.w}`, undefined, w2.ws);
ok(rd.j.boost?.by === w1.w && rd.j.pace.boost === t0 + 900, "every watcher sees who asked and the pace kept");

r = await call("POST", `/${c}/w/${w2.w}/pace`, { min: 0 }, w2.ws);
ok(r.s === 200 && r.j.boost.until <= now() && r.j.boost.at > at1, "back to the long pace asked, a new `at`");
r = await batch(long);
ok(r.j.next === 600, "after the request to go back: next 600");

// the runner's own token
ok((await call("PUT", `/${c}/token`, { kind: "fcm", token: "x".repeat(40) }, "wrong")).s === 401, "token refused with a wrong secret");
ok((await call("PUT", `/${c}/token`, { kind: "fcm", token: "f".repeat(40) }, cs)).s === 200, "the runner's token kept");

// remote off
r = await batch({ ...long, remote: false });
ok((await call("POST", `/${c}/w/${w2.w}/pace`, { min: 5 }, w2.ws)).j?.error === "pace", "no request when the runner did not allow it");

// a pace a batch cannot fake
r = await batch({ mode: "long", fix: -5, send: 99999, remote: "yes" });
rd = await call("GET", `/${c}/w/${w1.w}`, undefined, w1.ws);
ok(rd.j.pace.fix === 1 && rd.j.pace.send === 3600 && rd.j.pace.remote === false, "a pace out of range clamped");

r = await call("POST", `/${c}/push`, { v: 1, run, seq: ++seq, state: "end", sealed: {} }, cs);
ok(r.s === 200, "end");
ok((await call("POST", `/${c}/w/${w1.w}/pace`, { min: 5 }, w1.ws)).j?.error === "pace", "no request once the run ended");

await call("DELETE", `/${c}`, undefined, cs);
console.log(`${n - fails}/${n} ok`);
process.exit(fails ? 1 : 0);
