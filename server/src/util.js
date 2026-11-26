// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Small helpers shared by the Worker's routes.

export const LANGS = ["fr", "en", "de", "es"];

export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
});

export const clientIp = (request) => request.headers.get("CF-Connecting-IP") || "0.0.0.0";

const A32 = "abcdefghijklmnopqrstuvwxyz234567";
export function rand32(n) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => A32[x & 31]).join("");
}
export function randKey() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function sha(s) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s))));
  return Array.from(h, (b) => b.toString(16).padStart(2, "0")).join("");
}
