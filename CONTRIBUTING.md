# Contributing

Thank you for helping. Folloz is young: reports from real phones and watches, on real runs, are the most useful
contributions of all.

## Reporting a bug

Open an issue at <https://github.com/kerkia/Folloz/issues> and give:

- the app's version and the device (model, Android or iOS version; the watch, if one is involved);
- what you did, what you expected, what happened — step by step;
- the pace (Direct or Course longue) and the network conditions, when positions or alerts are concerned.

**Never put real positions, a GPX file of a real run, or a channel's code in an issue**: the repository is public. A code
link (`https://ozimut.com/z/…`) lets whoever holds it follow the runner.

## Proposing a change

Open a pull request. Before you do:

- **The contract first**: a change to what the apps and the relay exchange starts in `docs/design.md`, then the code of both
  platforms and the relay in the same change.
- The tests pass: Android `cd android && gradle testDebugUnitTest`, iPhone the `FollozTests` scheme, the relay
  `cd server && npx wrangler dev --port 8765` then `npm test`. The workflows run them on every push.
- **Every text is in four languages** — French (the reference), English, German, Spanish — in the same change: Android's
  `res/values*/strings.xml`, the iPhone's tables in `ios/tools/strings.py` (run it, commit its outputs), the relay's page
  `server/src/page.js`. French typography: a no-break space (U+00A0) before « : ; ? ! » and inside « ».
- **No code from GPL or AGPL projects.** Code from projects under permissive licences (MIT, BSD, Apache-2.0) is fine when its
  notice is kept and listed in `THIRD-PARTY-NOTICES.md`.
- Tests use **invented data only**: no real positions, names or secrets.
- **The app sells nothing**: no price, no subscription, no link to buying, no advertising, no analytics.
- A new file starts with the MPL header:

  ```
  // This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
  // distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
  ```

## Sign-off and licence

Contributions are accepted under the Mozilla Public License 2.0. Sign each commit off to certify the
[Developer Certificate of Origin](https://developercertificate.org/) — that you wrote the change or have the right to submit
it under this licence:

```
git commit -s
```

## Code of conduct

Be kind and patient. Assume good faith, criticise ideas and code rather than people. Harassment or contempt of anyone is not
welcome, and the maintainer may remove comments or contributors that behave so.
