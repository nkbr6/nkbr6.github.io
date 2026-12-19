#!/usr/bin/env python3
"""Fetch 2026 iCloud photo thumbnails for Hannah's Christmas card.

Run locally (password stays on this machine):
    pip install pyicloud
    # credentials.json beside this file: {"apple_id": "...", "password": "..."}
    chmod 600 credentials.json
    python3 fetch.py

Writes thumbs/ (gitignored): one thumbnail per 2026 photo, index.json,
and index.html, a contact sheet to pick from. Read-only against iCloud.
Full-size downloads happen later, for the picks only.
"""

import html
import json
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
YEAR = 2026
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".heic", ".heif", ".webp"}


def photo_date(photo):
    """EXIF date if present, else upload date; either may be None."""
    return getattr(photo, "asset_date", None) or getattr(photo, "created", None)


def is_wanted(photo, year=YEAR):
    date = photo_date(photo)
    if date is None or date.year != year:
        return False
    return Path(photo.filename or "").suffix.lower() in IMAGE_EXTS


def save_download(download, dest):
    """pyicloud versions differ: bytes, or a streamed response."""
    if isinstance(download, (bytes, bytearray)):
        dest.write_bytes(download)
    else:
        with open(dest, "wb") as f:
            shutil.copyfileobj(download.raw, f)


def thumb_name(photo, taken):
    # Date prefix keeps the folder chronological; stem keeps it recognizable.
    # Collisions (same name, same day) get a numeric suffix in main().
    return f"{taken:%Y-%m-%d}_{Path(photo.filename).stem}.jpg"


def write_contact_sheet(thumbs_dir, entries):
    cells = "\n".join(
        f'<figure data-name="{html.escape(e["filename"])}" onclick="toggle(this)">'
        f'<img src="{html.escape(e["thumb"])}" loading="lazy">'
        f"<figcaption>{html.escape(e['date'])} · {html.escape(e['filename'])}</figcaption></figure>"
        for e in entries
    )
    page = f"""<!doctype html>
<meta charset="utf-8">
<title>2026 photos — pick for the card</title>
<style>
body{{font-family:system-ui;margin:1rem;background:#111;color:#eee}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1rem}}
figure{{margin:0;cursor:pointer;border:3px solid transparent;border-radius:10px;padding:2px}}
figure.picked{{border-color:#4ade80;background:#14532d}}
img{{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;display:block}}
header{{position:sticky;top:0;background:#111;padding:.6rem 0;display:flex;gap:1rem;align-items:center}}
button{{font-size:1rem;padding:.4rem .9rem;border-radius:8px;border:0;cursor:pointer}}
figcaption{{font-size:.8rem;opacity:.75;margin-top:.25rem;word-break:break-all}}
</style>
<header><h1 style="margin:0">{len(entries)} photos from {YEAR}</h1>
<span id="count">0 picked</span>
<button onclick="copyPicks()">Copy picks</button>
<button onclick="downloadPicks()">Download picks.json</button></header>
<p>Tap photos to pick them for the card.</p>
<main>
{cells}
</main>
<script>
const picked=new Set(JSON.parse(localStorage.getItem("picks")||"[]"));
function paint(){{document.querySelectorAll("figure").forEach(f=>f.classList.toggle("picked",picked.has(f.dataset.name)));
document.getElementById("count").textContent=picked.size+" picked";
localStorage.setItem("picks",JSON.stringify([...picked]));}}
function toggle(f){{picked.has(f.dataset.name)?picked.delete(f.dataset.name):picked.add(f.dataset.name);paint();}}
function copyPicks(){{navigator.clipboard.writeText([...picked].join("\n"));}}
function downloadPicks(){{const a=document.createElement("a");
a.href=URL.createObjectURL(new Blob([JSON.stringify([...picked],null,2)],{{type:"application/json"}}));
a.download="picks.json";a.click();}}
paint();
</script>
"""
    (thumbs_dir / "index.html").write_text(page, encoding="utf-8")


def main():
    try:
        creds = json.loads((HERE / "credentials.json").read_text(encoding="utf-8"))
        apple_id, password = creds["apple_id"], creds["password"]
    except (FileNotFoundError, KeyError, json.JSONDecodeError):
        sys.exit('Make credentials.json beside fetch.py: {"apple_id": "...", "password": "..."}')

    from pyicloud import PyiCloudService

    api = PyiCloudService(apple_id, password, cookie_directory=str(HERE / "session"))

    if api.requires_2fa:
        code = input("Enter the 2FA code from an approved device: ").strip()
        if not api.validate_2fa_code(code):
            sys.exit("2FA code rejected.")
    elif api.requires_2sa:
        devices = api.trusted_devices
        for i, device in enumerate(devices):
            print(i, device.get("deviceName") or device.get("phoneNumber"))
        device = devices[int(input("Pick a device number: "))]
        if not api.send_verification_code(device):
            sys.exit("Could not send verification code.")
        code = input("Enter the code: ").strip()
        if not api.validate_verification_code(device, code):
            sys.exit("Verification code rejected.")

    if not api.is_trusted_session:
        api.trust_session()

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
        if not dest.exists():  # re-runs only fetch what is missing
            save_download(photo.download("thumb"), dest)
        entries.append(
            {"thumb": name, "filename": photo.filename, "date": f"{taken:%Y-%m-%d}"}
        )
        print(len(entries), name)

    entries.sort(key=lambda e: (e["date"], e["filename"]))
    (thumbs / "index.json").write_text(json.dumps(entries, indent=2), encoding="utf-8")
    write_contact_sheet(thumbs, entries)
    print(f"\n{len(entries)} thumbnails from {YEAR}. Open thumbs/index.html and pick.")


if __name__ == "__main__":
    main()
