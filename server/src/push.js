// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Folloz's notifications (docs/design.md « Notifications »): data only, the app writes the words with the name it holds.
// Firebase Cloud Messaging (HTTP v1, a service account's JWT) for Android and Wear OS, Apple Push Notification service (an
// ES256 JWT) for the iPhone. Secrets (`npx wrangler secret put …`): FCM_SERVICE_ACCOUNT (the service account's JSON),
// APNS_KEY (the .p8 key's text), APNS_KEY_ID, APNS_TEAM_ID; FOLLOZ_APNS_TOPIC the app's bundle id (com.ozimut.folloz by
// default). Without them nothing is sent, and the rest works.
// Not yet tried against the real services: APNs needs HTTP/2, which the Workers' fetch is expected (not verified) to use.

const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const fcmReady = (env) => !!env.FCM_SERVICE_ACCOUNT;
export const apnsReady = (env) => !!(env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID);

const enc = new TextEncoder();
const jsonB64 = (o) => b64u(enc.encode(JSON.stringify(o)));
function pemBytes(pem) {
  const body = String(pem).replace(/-----[^-]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}

let fcmToken = null, fcmExp = 0, apnsJwt = null, apnsExp = 0;

async function fcmAccess(env) {
  if (fcmToken && Date.now() < fcmExp) return fcmToken;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${jsonB64({ alg: "RS256", typ: "JWT" })}.${jsonB64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${b64u(sig)}` }) });
  if (!res.ok) throw new Error(`fcm token ${res.status}`);
  const j = await res.json();
  fcmToken = j.access_token; fcmExp = Date.now() + 50 * 60e3;
  return fcmToken;
}

async function apnsToken(env) {
  if (apnsJwt && Date.now() < apnsExp) return apnsJwt;
  const unsigned = `${jsonB64({ alg: "ES256", kid: env.APNS_KEY_ID })}.${jsonB64({ iss: env.APNS_TEAM_ID, iat: Math.floor(Date.now() / 1000) })}`;
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(env.APNS_KEY), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(unsigned));     // raw r‖s, as JWS wants
  apnsJwt = `${unsigned}.${b64u(sig)}`; apnsExp = Date.now() + 50 * 60e3;
  return apnsJwt;
}

/** One alert to one phone. `quiet`: a message to the app itself, never shown (the runner's phone told to change its pace,
 *  « Pace »): on the iPhone a background notification. `p` = { kind: "fcm" | "apns", token, env }.
 *  -> "ok" | "gone" (the token is no more: forget it) | "failed" | "off" */
export async function sendData(env, p, data, { urgent = false, ttl = 3600, quiet = false } = {}) {
  const strings = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v ?? "")]));
  try {
    if (p.kind === "fcm" && fcmReady(env)) {
      const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, { method: "POST",
        headers: { Authorization: `Bearer ${await fcmAccess(env)}`, "Content-Type": "application/json" },
        body: JSON.stringify({ message: { token: p.token, data: strings, android: { priority: urgent ? "high" : "normal", ttl: `${ttl}s` } } }) });
      if (res.status === 404 || res.status === 400) return /UNREGISTERED|INVALID_ARGUMENT/.test(await res.text()) ? "gone" : "failed";
      return res.ok ? "ok" : "failed";
    }
    if (p.kind === "apns" && apnsReady(env)) {
      // the iPhone app localises the words from the key and fills the name in its notification extension
      const host = p.env === "dev" ? "api.sandbox.push.apple.com" : "api.push.apple.com";
      const exp = String(Math.floor(Date.now() / 1000) + ttl);
      const topic = env.FOLLOZ_APNS_TOPIC || "com.ozimut.folloz";
      const res = await fetch(`https://${host}/3/device/${p.token}`, { method: "POST",
        headers: quiet
          ? { authorization: `bearer ${await apnsToken(env)}`, "apns-topic": topic,
            "apns-push-type": "background", "apns-priority": "5", "apns-expiration": exp }
          : { authorization: `bearer ${await apnsToken(env)}`, "apns-topic": topic,
            "apns-push-type": "alert", "apns-priority": "10", "apns-expiration": exp },
        body: JSON.stringify(quiet ? { aps: { "content-available": 1 }, ...strings }
          : { aps: { alert: { "loc-key": `OZ_ALERT_${strings.kind.toUpperCase()}` }, sound: "default", "mutable-content": 1,
            ...(urgent ? { "interruption-level": "time-sensitive" } : {}) }, ...strings }) });
      if (res.status === 410) return "gone";
      if (res.status === 400) return /BadDeviceToken|DeviceTokenNotForTopic/.test(await res.text()) ? "gone" : "failed";
      return res.ok ? "ok" : "failed";
    }
    return "off";
  } catch (e) {
    return "failed";
  }
}

/** The alerts a channel's object asked for: [{ w, push, data, urgent, quiet }] -> the watchers whose token is gone
 *  ("@": the watchee's own). */
export async function sendAll(env, list) {
  const gone = [];
  for (const n of list || []) {
    const r = await sendData(env, n.push, n.data, { urgent: !!n.urgent, ttl: n.quiet ? 600 : n.urgent ? 3600 : 1800, quiet: !!n.quiet });
    if (r === "gone") gone.push(n.w);
  }
  return gone;
}
