# Turnout screens on a Raspberry Pi 4

## You need
- Pi 4 with Raspberry Pi OS (Lite is best), network, and a keyboard and mouse for sign-in
- Two 1920x1080 monitors on the two HDMI ports, mounted portrait

## Install
1. Copy the `turnout-pi` folder to the Pi.
2. In that folder run `bash install.sh`, then `sudo reboot`.
3. Sign in to SAS. Open **Turnout** if it is not already showing. The screens appear by themselves.

## Keys
**T** hide or show (use it to get back to SAS to sign in), **A** both screens, **1** screen 1, **2** screen 2.

## Screen wrong way round
Edit `~/turnout/settings.conf` and restart.

## Turn it off
Delete the `# turnout screens` block from `~/.profile` (or `~/.bash_profile`) and restart.
Run `sudo raspi-config` if you want the desktop back.

## Before relying on it
- Not yet tried on a real Pi or on a real emergency alert. It does not replace your pager.
- The Pi stays signed in to SAS as you. Keep the keyboard away from the public.
- Get your brigade's OK. Job addresses are sent to Google Maps to draw the map.
