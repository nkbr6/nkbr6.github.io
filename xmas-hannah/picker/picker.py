#!/usr/bin/env python3
"""Temp photo picker. Independent of fetch.py.

Serves xmas-hannah/ locally and opens the picker page:
    python3 picker/picker.py
Reads thumbs/index.json (written by ../fetch.py). Delete picker/ when done.
"""

import http.server
import socketserver
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # xmas-hannah/
PORT = 8000


def main():
    if not (ROOT / "thumbs" / "index.json").exists():
        print("No thumbs/index.json yet — run ../fetch.py first.")
    handler = lambda *a, **kw: http.server.SimpleHTTPRequestHandler(*a, directory=ROOT, **kw)
    with socketserver.TCPServer(("", PORT), handler) as server:
        url = f"http://localhost:{PORT}/picker/"
        print(f"Picker at {url}  (Ctrl+C to stop)")
        webbrowser.open(url)
        server.serve_forever()


if __name__ == "__main__":
    main()
