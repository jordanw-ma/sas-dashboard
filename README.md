# sas-dashboard

Two-screen station turnout display.

| File | What it is |
|---|---|
| `turnout-sas.user.js` | Userscript that draws the screens from the alerts already shown on the SAS Turnout page |
| `turnout-dashboard.html` | Demo with made-up data |

## Install
1. In Tampermonkey choose **Create a new script**, paste in `turnout-sas.user.js`, save.
2. Sign in to SAS, open **Turnout**, press **T**.

Keys: **A** both screens, **1** screen 1, **2** screen 2, **T** show or hide (userscript only).

## Before you use it
- Get your brigade's OK: it shows data from your own SAS sign-in.
- Job addresses are sent to Google Maps to draw the map.
- It only reads the page. It does not read your login token or call the SAS API.
- It has no auto-update. Read any change before pasting it in.
- It is not a replacement for your pager. Check it against SAS before relying on it.

Unofficial. Not affiliated with or endorsed by any emergency service.

## Raspberry Pi 4
For two portrait screens on a Pi, see [turnout-pi](turnout-pi/README.md).
