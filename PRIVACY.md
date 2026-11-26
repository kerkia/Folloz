# Privacy

This page says what Folloz keeps, where, and what it sends. It describes the apps and the relay built from this repository.
An Ozimut account a phone is linked to (« Relier à Ozimut ») is governed by ozimut.com's own privacy page.

## On the phone

- **Every run**, as a file on the runner's phone (its positions and times), until the runner deletes it. It leaves the phone
  only when the runner shares or saves it as GPX, or, for a watch, to reach the paired phone.
- **The channel's secret** and, for each person following, their first name and their key; the zone, if one is set.
- **What was received** of the people one follows, for their map.
- **Map tiles**, kept 30 days.

## Sent to the relay

The relay is a Cloudflare Worker served on ozimut.com (`/api/folloz`). It receives:

- **Sealed batches** of positions during a run, encrypted on the runner's phone for each person following with that person's
  own key, which the relay never sees: the relay cannot read a position. With them, in clear: the batch's number and time, the
  run's state (running, help, ended), the kinds of alerts the phone saw (low battery, standing still, out of the zone), the
  battery level and the pace chosen.
- **The first names** of the people following, sealed the same way.
- **Push tokens**, so that alerts can be notified.

It keeps a channel's secrets as hashes, the run under way and its sealed batches until 24 hours after the run's end (or until
the next run starts), and a channel nobody used for 180 days is deleted. To limit abuse it counts, for one hour, how many
channels and joins come from an address, under a hash of that address.

## Sent elsewhere

- **Notifications** go through Google's Firebase Cloud Messaging (Android, Wear OS) or Apple's Push Notification service
  (iPhone, Apple Watch). They carry the channel's number and the alert's kind, never a position or a name.
- **Map tiles** are fetched by each phone from the providers (IGN, swisstopo, OpenStreetMap), naming the app; the area shown is
  therefore known to the provider of those tiles, as with any map app. Nothing goes through Ozimut.
- **Ozimut**, only when the runner linked the phone to an account: every run is then also sent there with Ozimut's own
  protocol, in clear, as ozimut.com's privacy page describes.

Folloz contains no analytics, no advertising and no tracker of its own.
