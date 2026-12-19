#!/usr/bin/env python3
"""Auth only: login + 2FA, save session for fetch.py.

    python3 auth.py
credentials.json beside this file: {"apple_id": "...", "password": "..."}
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load_credentials():
    try:
        creds = json.loads((HERE / "credentials.json").read_text(encoding="utf-8"))
        return creds["apple_id"], creds["password"]
    except (FileNotFoundError, KeyError, json.JSONDecodeError):
        sys.exit('Make credentials.json beside auth.py: {"apple_id": "...", "password": "..."}')


def connect():
    """Return an authenticated PyiCloudService, reusing session/ if valid."""
    from pyicloud import PyiCloudService

    apple_id, password = load_credentials()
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
    return api


if __name__ == "__main__":
    connect()
    print("Authenticated. Session saved in session/ — now run fetch.py")
