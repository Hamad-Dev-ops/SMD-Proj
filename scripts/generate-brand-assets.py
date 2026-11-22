"""Generate the 502 Card Battle app icon, Android adaptive-icon layers and
splash image (original artwork; replaces the Expo template images).

Design: an ivory playing card with a gold border on midnight navy, a red
heart (a nod to the 7 of Hearts) and "502" in bold navy block digits.
Colours match src/theme/colors.ts.

Usage (from the project root):  python scripts/generate-brand-assets.py
Requires: numpy. Output: assets/images/*.png (1024 x 1024).
"""
import os
import struct
import zlib

import numpy as np

NAVY = (0x0B, 0x16, 0x26)
GOLD = (0xD4, 0xAF, 0x37)
IVORY = (0xFA, 0xF6, 0xEC)
RED = (0xB3, 0x26, 0x1E)
WHITE = (0xFF, 0xFF, 0xFF)

SIZE = 1024
SS = 2  # supersampling factor for anti-aliasing
HI = SIZE * SS
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")

ys, xs = np.mgrid[0:HI, 0:HI].astype(np.float32) / SS  # coordinates in output pixels


def rounded_rect(cx, cy, w, h, r):
    dx = np.maximum(np.abs(xs - cx) - (w / 2 - r), 0)
    dy = np.maximum(np.abs(ys - cy) - (h / 2 - r), 0)
    return (dx * dx + dy * dy) <= r * r


def rect(x0, y0, x1, y1):
    return (xs >= x0) & (xs <= x1) & (ys >= y0) & (ys <= y1)


def heart(cx, cy, size):
    # Implicit heart curve (x^2 + y^2 - 1)^3 - x^2 y^3 <= 0, y pointing up.
    x = (xs - cx) / (size / 2.4)
    y = -(ys - cy) / (size / 2.4)
    return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0


# Seven-segment style glyphs on a unit box (0..1 x 0..1): segment rectangles.
SEGMENTS = {
    "top": (0.0, 0.0, 1.0, 0.18),
    "mid": (0.0, 0.41, 1.0, 0.59),
    "bot": (0.0, 0.82, 1.0, 1.0),
    "ul": (0.0, 0.0, 0.30, 0.59),
    "ur": (0.70, 0.0, 1.0, 0.59),
    "ll": (0.0, 0.41, 0.30, 1.0),
    "lr": (0.70, 0.41, 1.0, 1.0),
}
GLYPHS = {
    "5": ["top", "ul", "mid", "lr", "bot"],
    "0": ["top", "bot", "ul", "ll", "ur", "lr"],
    "2": ["top", "ur", "mid", "ll", "bot"],
}


def text_502(cx, cy, glyph_w, glyph_h, gap):
    total = 3 * glyph_w + 2 * gap
    x = cx - total / 2
    mask = np.zeros_like(xs, dtype=bool)
    for ch in "502":
        for seg in GLYPHS[ch]:
            a, b, c, d = SEGMENTS[seg]
            mask |= rect(x + a * glyph_w, cy - glyph_h / 2 + b * glyph_h, x + c * glyph_w, cy - glyph_h / 2 + d * glyph_h)
        x += glyph_w + gap
    return mask


def card_layers(scale):
    """Masks for the card artwork at a given scale (1.0 = full icon size)."""
    c = SIZE / 2
    w, h = 600 * scale, 800 * scale
    border = 22 * scale
    outer = rounded_rect(c, c, w, h, 64 * scale)
    inner = rounded_rect(c, c, w - 2 * border, h - 2 * border, 46 * scale)
    heart_mask = heart(c, c - 150 * scale, 210 * scale)
    digits = text_502(c, c + 170 * scale, 132 * scale, 220 * scale, 26 * scale)
    return outer, inner, heart_mask, digits


def paint(img, mask, color):
    img[mask, 0], img[mask, 1], img[mask, 2], img[mask, 3] = color[0], color[1], color[2], 255


def downsample(img):
    return img.reshape(SIZE, SS, SIZE, SS, 4).mean(axis=(1, 3)).round().astype(np.uint8)


def write_png(path, rgba):
    raw = b"".join(b"\x00" + rgba[y].tobytes() for y in range(rgba.shape[0]))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", rgba.shape[1], rgba.shape[0], 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)
    print("wrote", os.path.relpath(path))


def card_image(scale, background=None, mono=False):
    img = np.zeros((HI, HI, 4), dtype=np.float32)
    if background is not None:
        img[..., :3] = background
        img[..., 3] = 255
    outer, inner, heart_mask, digits = card_layers(scale)
    if mono:
        # Android themed icon: white silhouette, symbols cut out (transparent).
        paint(img, outer & ~heart_mask & ~digits, WHITE)
        return downsample(img)
    paint(img, outer, GOLD)
    paint(img, inner, IVORY)
    paint(img, heart_mask, RED)
    paint(img, digits, NAVY)
    return downsample(img)


def main():
    write_png(os.path.join(OUT, "icon.png"), card_image(1.0, background=NAVY))
    bg = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    bg[..., :3], bg[..., 3] = NAVY, 255
    write_png(os.path.join(OUT, "android-icon-background.png"), bg)
    # Adaptive icons keep content inside the central ~66% safe zone.
    write_png(os.path.join(OUT, "android-icon-foreground.png"), card_image(0.62))
    write_png(os.path.join(OUT, "android-icon-monochrome.png"), card_image(0.62, mono=True))
    write_png(os.path.join(OUT, "splash-icon.png"), card_image(1.0))


if __name__ == "__main__":
    main()
