#!/bin/bash
# Runs inside X: turns both monitors to portrait and opens one browser across them.
DIR="$HOME/turnout"
. "$DIR/settings.conf"

xset s off -dpms s noblank            # never blank the screens
unclutter -idle 3 &                   # hide the mouse pointer when not moving

mapfile -t OUT < <(xrandr --query | awk '/ connected/{print $1}')
A=${OUT[0]}; B=${OUT[1]}
[ "$SWAP_SCREENS" = yes ] && [ -n "$B" ] && { A=${OUT[1]}; B=${OUT[0]}; }

WIDTH=1080
xrandr --output "$A" --mode 1920x1080 --rotate "$ROTATE_SCREEN_1" --pos 0x0
if [ -n "$B" ]; then
  xrandr --output "$B" --mode 1920x1080 --rotate "$ROTATE_SCREEN_2" --pos 1080x0
  WIDTH=2160
fi

BROWSER=$(command -v chromium || command -v chromium-browser)
while true; do                        # reopen the browser if it closes or crashes
  "$BROWSER" \
    --user-data-dir="$DIR/profile" \
    --load-extension="$DIR/extension" \
    --disable-features=DisableLoadExtensionCommandLineSwitch \
    --window-position=0,0 --window-size=$WIDTH,1920 \
    --no-first-run --noerrdialogs --disable-session-crashed-bubble \
    --password-store=basic \
    --app="https://sas.em.vic.gov.au/#/turnout/events"
  sleep 3
done
