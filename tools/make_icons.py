# This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
# distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
"""Folloz's icons: the « live signal » mark (a trademark, see TRADEMARK.md), a dot sending two waves left and right.

Drawn on a 32-unit box centred on (16, 16): the dot of radius 3.4, two arcs of radius 7 and two of radius 12, each
spanning 90° to the right and to the left, strokes 2 units wide with round ends. On the app's tile (orange) the dot is
white and the waves ink; on white (the relay's web page, server/src/page.js) the dot is orange.

    py tools/make_icons.py

writes
- ios/Resources/Assets.xcassets/AppIcon.appiconset/icon-1024.png (the iPhone and Apple Watch icon: 1024 px, no alpha)
- android/{app,wear}/src/main/res/drawable/ic_fg.xml (the adaptive icon's foreground; its background is @color/ic_bg)
- android/{app,wear}/src/main/res/drawable/ic_stat.xml (the notification's icon: a white silhouette)
and prints the mark as SVG, as server/src/page.js inlines it. Needs Pillow.
"""
import math
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORANGE = (232, 100, 28)   # #E8641C, the control flag's orange
INK = (27, 26, 23)        # #1B1A17
WHITE = (255, 255, 255)

DOT = 3.4
WAVES = ((7.0, 45.6), (12.0, 45.1))   # radius, half-span in degrees
STROKE = 2.0
EXTENT = 13.0                          # the mark's radius from its centre, strokes included


def arcs(r, half):
    """The two arcs of radius r as (start, end) points in the 32-unit box, right then left (clockwise each)."""
    a = math.radians(half)
    dx, dy = r * math.cos(a), r * math.sin(a)
    right = ((16 + dx, 16 - dy), (16 + dx, 16 + dy))
    left = ((16 - dx, 16 + dy), (16 - dx, 16 - dy))
    return right, left


def svg(dot="#E8641C", ink="#1B1A17"):
    """The mark as SVG (on a transparent ground)."""
    d = []
    for r, half in WAVES:
        for (x0, y0), (x1, y1) in arcs(r, half):
            d.append(f"M{x0:.2f} {y0:.2f}A{r:g} {r:g} 0 0 1 {x1:.2f} {y1:.2f}")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
            f'<circle cx="16" cy="16" r="{DOT}" fill="{dot}"/>'
            f'<path d="{"".join(d)}" fill="none" stroke="{ink}" stroke-width="{STROKE:g}" stroke-linecap="round"/></svg>')


def tile(size, *, scale_to=0.36, bg=ORANGE, dot=WHITE, ink=INK, ss=8):
    """A square picture of the mark, supersampled `ss` times; `scale_to` = the mark's radius over the picture's width."""
    big = size * ss
    im = Image.new("RGB", (big, big), bg)
    g = ImageDraw.Draw(im)
    s = scale_to * big / EXTENT
    c = big / 2
    w = STROKE * s
    for r, half in WAVES:
        mid = r * s                       # the stroke's middle line
        out = mid + w / 2                 # arc() draws its width inside the box's circle
        box = (c - out, c - out, c + out, c + out)
        for a0, a1 in ((-half, half), (180 - half, 180 + half)):
            g.arc(box, a0, a1, fill=ink, width=round(w))
        for end in arcs(r, half):
            for (x, y) in end:
                X, Y = c + (x - 16) * s, c + (y - 16) * s
                g.ellipse((X - w / 2, Y - w / 2, X + w / 2, Y + w / 2), fill=ink)
    rd = DOT * s
    g.ellipse((c - rd, c - rd, c + rd, c + rd), fill=dot)
    return im.resize((size, size), Image.LANCZOS)


def vector(size_dp, radius_dp, dot, ink, note):
    """An Android vector drawable of the mark, its radius `radius_dp` round the centre of a `size_dp` box."""
    s = radius_dp / EXTENT
    o = size_dp / 2 - 16 * s

    def q(v):
        return o + v * s

    d = []
    for r, half in WAVES:
        for (x0, y0), (x1, y1) in arcs(r, half):
            d.append(f"M{q(x0):.2f},{q(y0):.2f} A{r * s:.2f},{r * s:.2f} 0 0,1 {q(x1):.2f},{q(y1):.2f}")
    c = q(16)
    rd = DOT * s
    dotpath = (f"M{c - rd:.2f},{c:.2f} a{rd:.2f},{rd:.2f} 0 1,0 {2 * rd:.2f},0 "
               f"a{rd:.2f},{rd:.2f} 0 1,0 {-2 * rd:.2f},0 Z")
    return f"""<?xml version="1.0" encoding="utf-8"?>
<!-- {note} tools/make_icons.py -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="{size_dp}dp" android:height="{size_dp}dp"
    android:viewportWidth="{size_dp}" android:viewportHeight="{size_dp}">
    <path android:fillColor="{dot}" android:pathData="{dotpath}" />
    <path android:strokeColor="{ink}" android:strokeWidth="{STROKE * s:.2f}" android:strokeLineCap="round"
        android:fillColor="#00000000"
        android:pathData="{' '.join(d)}" />
</vector>
"""


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(text.replace("\r\n", "\n").encode("utf-8"))


def main():
    icons = ROOT / "ios/Resources/Assets.xcassets/AppIcon.appiconset"
    icons.mkdir(parents=True, exist_ok=True)
    tile(1024).save(icons / "icon-1024.png")
    write(icons / "Contents.json", """{
  "images" : [
    { "filename" : "icon-1024.png", "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" },
    { "filename" : "icon-1024.png", "idiom" : "universal", "platform" : "watchos", "size" : "1024x1024" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
""")
    # the adaptive icon: 108 dp, of which a circle of 66 dp is always shown; the mark within 30 dp of the centre
    fg = vector(108, 30, "#FFFFFFFF", "#FF1B1A17",
                "The adaptive icon's foreground: Folloz's live-signal mark (its background, @color/ic_bg, the orange).")
    stat = vector(24, 11, "#FFFFFFFF", "#FFFFFFFF",
                  "The notification's icon: Folloz's live-signal mark as a white silhouette (Android draws it in one colour).")
    for mod in ("app", "wear"):
        res = ROOT / f"android/{mod}/src/main/res/drawable"
        write(res / "ic_fg.xml", fg)
        write(res / "ic_stat.xml", stat)
    print(svg())


if __name__ == "__main__":
    main()
