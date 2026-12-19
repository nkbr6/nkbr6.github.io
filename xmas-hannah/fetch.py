#!/usr/bin/env python3
"""Fetch only: 2026 iCloud photo thumbnails + index.json.

    python3 auth.py   # once
    python3 fetch.py
Writes thumbs/ (gitignored). Picker is picker/ (temp, removable).
Read-only against iCloud. Full-size downloads later, picks only.
"""

import json
import shutil
from pathlib import Path

from auth import HERE, connect

YEAR = 2026
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".webp"}


def photo_date(photo):
    return getattr(photo, "asset_date", None) or getattr(photo, "created", None)


def is_wanted(photo, year=YEAR):
    date = photo_date(photo)
    if date is None or date.year != year:
        return False
    return Path(photo.filename or "").suffix.lower() in IMAGE_EXTS


def save_download(download, dest):
    if download is None:
        return False
    if isinstance(download, (bytes, bytearray)):
        dest.write_bytes(download)
    else:
        with open(dest, "wb") as f:
            shutil.copyfileobj(download.raw, f)
    return dest.exists() and dest.stat().st_size > 0


def thumb_name(photo, taken):
    return f"{taken:%Y-%m-%d}_{Path(photo.filename).stem}.jpg"


def main():
    api = connect()
    thumbs = HERE / "thumbs"
    thumbs.mkdir(exist_ok=True)

    entries, used = [], set()
    for photo in api.photos.all:
        if not is_wanted(photo):
            continue
        taken = photo_date(photo)
        name, n = thumb_name(photo, taken), 2
        while name in used:
            name = f"{taken:%Y-%m-%d}_{Path(photo.filename).stem}-{n}.jpg"
            n += 1
        used.add(name)
        dest = thumbs / name
        if not dest.exists() or dest.stat().st_size == 0:
            try:
                ok = save_download(photo.download("thumb"), dest)
            except Exception as e:
                print("skip", photo.filename, e)
                continue
            if not ok:
                print("skip", photo.filename, "no thumb")
                continue
        entries.append({"thumb": name, "filename": photo.filename, "date": f"{taken:%Y-%m-%d}"})
        print(len(entries), name)

    entries.sort(key=lambda e: (e["date"], e["filename"]))
    (thumbs / "index.json").write_text(json.dumps(entries, indent=2), encoding="utf-8")
    print(f"\n{len(entries)} thumbnails from {YEAR}. Run picker/picker.py and pick.")


if __name__ == "__main__":
    main()
