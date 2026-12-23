#!/usr/bin/env python3
"""Make the small WebP copies that pages list in srcset. Needs Pillow: pip install pillow

Run after adding or replacing a cover:  python scripts/make-web-images.py
Originals stay in place: they are the fallback, and share cards and schema use them.
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
WIDTHS = (360, 640, 800)


def convert(source, out_dir, widths):
    out_dir.mkdir(exist_ok=True)
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened)
        image = image.convert("RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB")
        # Never enlarge: a narrow original gets one copy at its own width.
        for width in sorted({min(w, image.width) for w in widths}):
            height = round(image.height * width / image.width)
            target = out_dir / f"{source.stem}-{width}.webp"
            image.resize((width, height), Image.LANCZOS).save(target, "WEBP", quality=80, method=6)
            print(f"{target.relative_to(ROOT)}  {target.stat().st_size // 1024}k")


for cover in sorted(ROOT.glob("cover-*.*")):
    if cover.name not in ("cover-growing-up-ifb-2nd.jpg", "cover-kept-warm.png"):  # not used on the site
        convert(cover, ROOT / "web-images", WIDTHS)
convert(ROOT / "images/jonathan-grisham.jpg", ROOT / "web-images", (128, 360, 800))
for sticker in sorted((ROOT / "merch").glob("sticker-*.png")):
    convert(sticker, ROOT / "web-images", (360, 640))
