# Third-party notices

Folloz's own code is under the Mozilla Public License 2.0 (`LICENSE`). These parts come from elsewhere, or are used by it.

## In this repository

### Project Nayuki's QR Code generator (the QR codes on the iPhone and the Apple Watch)

- Copyright: « Copyright (c) Project Nayuki. »
- Licence: MIT.
- Upstream: https://www.nayuki.io/page/qr-code-generator-library — https://github.com/nayuki/QR-Code-generator
- Licence text: in the head of `ios/Shared/Core/QRCode.swift`.
- What comes from it: `ios/Shared/Core/QRCode.swift`, its encoder ported to Swift and reduced to byte mode and error
  correction level M (watchOS has no QR code generator of its own); the mask penalty is written from the standard's rules.

### Natural Earth (the countries' outlines of `server/src/areas.js`)

- Public domain. https://www.naturalearthdata.com — simplified by `server/tools/areas.py`.

## Fetched at build time (not in the repository)

### Android libraries

Bundled into the APKs the CI builds, under their own licences:

- Kotlin standard library (JetBrains, Apache-2.0); AndroidX core-ktx and activity-ktx (The Android Open Source Project,
  Apache-2.0).
- ZXing Android Embedded 4.3.0 (JourneyApps, Apache-2.0) and ZXing core (ZXing authors, Apache-2.0): scanning and drawing
  QR codes.
- Google Play services' Location and Wearable libraries (Google, under the Android Software Development Kit License): the
  fused location of a long run, the Wear OS watch handing its runs to the phone.
- Firebase Cloud Messaging (Google, Apache-2.0), only in a build made with a `google-services.json`.

### The relay

Built and deployed with Cloudflare's `wrangler` (MIT OR Apache-2.0); nothing of it is bundled into the Worker.

## Used at run time (not bundled)

The map's tiles: each phone reads them from the providers `GET /api/folloz/config` names — IGN's Plan IGN and aerial photos
in France (© IGN, Licence Ouverte 2.0), swisstopo's national map and SWISSIMAGE in Switzerland and Liechtenstein
(© swisstopo, open data), OpenStreetMap's standard tiles elsewhere (© OpenStreetMap contributors, ODbL, under the
OpenStreetMap Foundation's tile usage policy); the credits of the layers shown are drawn on the map.
