// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

// /z/<channel>#<code>.<key>.<name> — a Folloz code (docs/design.md): the link or QR code a followed phone shows to
// the people who will follow it. Opened by Folloz (App Links, universal links) it never reaches here; in a browser this page
// says what it is and where to get the app. The part after « # » never leaves the browser: nothing of the channel is read.
import { LANGS } from "./util.js";

const TXT = {
  fr: { title: "Suivre quelqu'un avec Folloz", p: "Quelqu'un t'invite à le suivre en direct pendant sa course. Ouvre ce lien sur un téléphone où l'application Folloz est installée, ou scanne le code dans Folloz (« Je suis › Scanner un code »).", soon: "Folloz n'est pas encore dans les magasins d'applications : elle est en essai.", android: "Folloz pour Android", ios: "Folloz pour iPhone", what: "Folloz est une application gratuite de suivi GPS en direct, sans compte : la position n'est lisible que par les téléphones qui suivent." },
  en: { title: "Follow someone with Folloz", p: "Someone invites you to follow them live during their run. Open this link on a phone where the Folloz app is installed, or scan the code in Folloz (« Following › Scan a code »).", soon: "Folloz is not in the app stores yet: it is being tested.", android: "Folloz for Android", ios: "Folloz for iPhone", what: "Folloz is a free live GPS tracking app, with no account: only the phones that follow can read the position." },
  de: { title: "Jemandem mit Folloz folgen", p: "Jemand lädt dich ein, ihm während seines Laufs live zu folgen. Öffne diesen Link auf einem Telefon, auf dem die App Folloz installiert ist, oder scanne den Code in Folloz (« Ich folge › Einen Code scannen »).", soon: "Folloz ist noch nicht in den App-Stores: Die App wird getestet.", android: "Folloz für Android", ios: "Folloz für iPhone", what: "Folloz ist eine kostenlose App für die Live-GPS-Verfolgung, ohne Konto: Nur die folgenden Telefone können die Position lesen." },
  es: { title: "Seguir a alguien con Folloz", p: "Alguien te invita a seguirle en directo durante su carrera. Abre este enlace en un teléfono con la aplicación Folloz instalada, o escanea el código en Folloz (« Sigo a › Escanear un código »).", soon: "Folloz aún no está en las tiendas de aplicaciones: está en pruebas.", android: "Folloz para Android", ios: "Folloz para iPhone", what: "Folloz es una aplicación gratuita de seguimiento GPS en directo, sin cuenta: solo los teléfonos que siguen pueden leer la posición." },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function langOf(request) {
  const al = request.headers.get("Accept-Language") || "";
  for (const part of al.split(",")) { const l = part.trim().slice(0, 2).toLowerCase(); if (LANGS.includes(l)) return l; }
  return "en";
}

export function page(request, env) {
  const lang = langOf(request), T = TXT[lang];
  const android = env.FOLLOZ_ANDROID_URL || "", ios = env.FOLLOZ_IOS_URL || "";
  const stores = android || ios
    ? `${android ? `<a class="b" href="${esc(android)}">${esc(T.android)}</a>` : ""}${ios ? `<a class="b" href="${esc(ios)}">${esc(T.ios)}</a>` : ""}`
    : `<p class="n">${esc(T.soon)}</p>`;
  return new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(T.title)}</title>
<style>body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;background:#f4f6f9;color:#1b2430}main{max-width:520px;margin:0 auto;padding:32px 18px}
h1{font-size:22px}.n{background:#fff;border-radius:10px;padding:12px 16px}.w{color:#5b6573;font-size:14px}
a.b{display:block;margin:12px 0;background:#d4561a;color:#fff;text-decoration:none;padding:12px 16px;border-radius:8px;text-align:center}
@media (prefers-color-scheme:dark){body{background:#13171c;color:#e6e9ee}.n{background:#1f252d}.w{color:#9aa4b2}}</style>
</head><body><main><p style="font-weight:700;font-size:20px;display:flex;align-items:center;gap:8px"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="34" height="34" aria-hidden="true"><circle cx="16" cy="16" r="3.4" fill="#E8641C"/><path d="M20.90 11.00A7 7 0 0 1 20.90 21.00M11.10 21.00A7 7 0 0 1 11.10 11.00M24.47 7.50A12 12 0 0 1 24.47 24.50M7.53 24.50A12 12 0 0 1 7.53 7.50" fill="none" stroke="#1B1A17" stroke-width="2" stroke-linecap="round"/></svg>Folloz</p><h1>${esc(T.title)}</h1>
<p>${esc(T.p)}</p>${stores}<p class="w">${esc(T.what)}</p></main></body></html>`,
  { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}
