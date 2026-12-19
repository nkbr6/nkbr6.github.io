#!/usr/bin/env python3
"""Download only: full-size picks -> photos/, HEIC converted to jpg.

    pip install pillow pillow-heif
    python3 download.py
Reads picks.json (from picker). Resizes to max 1600px wide for web.
"""

import json
import shutil
from pathlib import Path

from auth import HERE, connect


def save_download(download, dest):
    if download is None:
        return False
    if isinstance(download, (bytes, bytearray)):
        dest.write_bytes(download)
    else:
        with open(dest, "wb") as f:
            shutil.copyfileobj(download.raw, f)
    return dest.exists() and dest.stat().st_size > 0


def to_jpg(src, dest, max_w=1600):
    from PIL import Image

    try:
        from pillow_heif import register_heif_opener
        register_heif_opener()
    except ImportError:
        pass
    img = Image.open(src).convert("RGB")
    if img.width > max_w:
        img = img.resize((max_w, int(img.height * max_w / img.width)))
    img.save(dest, "JPEG", quality=85)


def main():
    picks = json.loads((HERE / "picks.json").read_text(encoding="utf-8"))
    wanted = {p.lower(): p for p in picks}
    photos = HERE / "photos"
    photos.mkdir(exist_ok=True)
    tmp = HERE / "photos-raw"
    tmp.mkdir(exist_ok=True)

    api = connect()
    found = 0
    for photo in api.photos.all:
        key = (photo.filename or "").lower()
        if key not in wanted:
            continue
        stem = Path(photo.filename).stem
        dest = photos / f"{stem}.jpg"
        if dest.exists():
            found += 1
            continue
        raw = tmp / photo.filename
        if not save_download(photo.download(), raw):
            print("skip", photo.filename, "no download")
            continue
        to_jpg(raw, dest)
        found += 1
        print(found, dest.name)

    print(f"\n{found}/{len(picks)} picks in photos/")


if __name__ == "__main__":
    main()
