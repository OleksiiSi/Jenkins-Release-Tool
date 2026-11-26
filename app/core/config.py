import os
import sys
from pathlib import Path

if getattr(sys, "frozen", False):
    APP_DIR = Path(sys.executable).resolve().parent
else:
    APP_DIR = Path(__file__).resolve().parent.parent

# Per user and out of the install folder, so an uninstall or a new installer never touches it. Dev mode uses it too.
SETTINGS_PATH = Path(os.environ["APPDATA"]) / "Release Tool" / "settings.json"
SETTINGS_DEFAULT_PATH = APP_DIR / "settings.default.json"
# shortcut: cache lives in the install dir, needs a user-writable install; move it to %LOCALAPPDATA% if installs
# ever go to Program Files or MSIX
CONNECTION_CHECKS_CACHE_PATH = APP_DIR / "cache" / "connection_checks_cache.json"

KEYRING_SERVICE_NAME = "jenkins-env-promotion-tool"
KEYRING_TOKEN_USERNAME = "jenkins_api_token"

MAX_WORKERS = 20
