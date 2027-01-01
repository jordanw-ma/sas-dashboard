#!/bin/bash
# Run once on the Pi, as your normal user (not with sudo):  bash install.sh
set -e
[ "$(id -u)" -ne 0 ] || { echo "Run without sudo."; exit 1; }
SRC=$(cd "$(dirname "$0")" && pwd)
DIR="$HOME/turnout"

sudo apt-get update
sudo apt-get install -y xserver-xorg xinit x11-xserver-utils unclutter fonts-liberation
sudo apt-get install -y chromium || sudo apt-get install -y chromium-browser

mkdir -p "$DIR/extension"
cp "$SRC"/extension/* "$DIR/extension/"
cp "$SRC/start-screens.sh" "$DIR/"
[ -f "$DIR/settings.conf" ] || cp "$SRC/settings.conf" "$DIR/"

sudo timedatectl set-timezone Australia/Melbourne   # alert times are read as local time
sudo raspi-config nonint do_boot_behaviour B2       # boot to console, signed in

PROFILE="$HOME/.profile"
[ -f "$HOME/.bash_profile" ] && PROFILE="$HOME/.bash_profile"
grep -q 'turnout/start-screens.sh' "$PROFILE" 2>/dev/null || cat >> "$PROFILE" <<'EOF'

# turnout screens
if [ -z "$DISPLAY" ] && [ "$(tty)" = /dev/tty1 ]; then
  exec startx /bin/bash "$HOME/turnout/start-screens.sh"
fi
EOF

echo "Done. Restart with: sudo reboot"
