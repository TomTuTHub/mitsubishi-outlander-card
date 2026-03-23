# TomTuT Mitsubishi Outlander Card

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
[![HA Version](https://img.shields.io/badge/Home%20Assistant-2024.1.0%2B-blue)](https://www.home-assistant.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Custom Lovelace card for Home Assistant — designed for the **[TomTuT Mitsubishi Outlander PHEV EU](https://github.com/TomTuTHub/mitsubishi-outlander-phev-eu)** integration. Displays battery, range, charging status, GPS location with reverse geocoding, door/lock state, climate control, and remote commands in a single compact card.

> **Disclaimer:** This is an unofficial community project. It is not affiliated with, endorsed by, or supported by Mitsubishi Motors or any of its subsidiaries. Use at your own risk.

---

## Features

- **Battery & Range** — State of charge, EV range, fuel range and total range at a glance
- **Charging Status** — Shows active charging, remaining charge time (days, hours, minutes)
- **GPS Location** — Displays current vehicle address via reverse geocoding (OpenStreetMap / Nominatim), clickable → opens Apple Maps
- **Door & Lock Status** — Door lock state with icon, all door/window sensors evaluated
- **Climate Control** — AC status tile, click opens the HA climate dialog for full control
- **12V Battery** — Auxiliary battery voltage in the footer
- **Remote Commands** — Horn, flash lights and force-refresh vehicle status directly from the card
- **Auto-refresh** — Refresh button updates device tracker location and clears the address cache

---

## Requirements

- Home Assistant 2024.1.0 or newer
- [HACS](https://hacs.xyz/) installed
- [TomTuT Mitsubishi Outlander PHEV EU](https://github.com/TomTuTHub/mitsubishi-outlander-phev-eu) integration configured

---

## Installation

### Via HACS (recommended)

1. Open HACS in Home Assistant
2. Go to **Frontend** → click the three-dot menu → **Custom repositories**
3. Add: `https://github.com/TomTuTHub/mitsubishi-outlander-card` — Category: **Dashboard**
4. Search for **TomTuT Mitsubishi Outlander Card** and click **Download**
5. Reload your browser

### Manual Installation

1. Download `mitsubishi-outlander-card.js` from the [latest release](https://github.com/TomTuTHub/mitsubishi-outlander-card/releases/latest)
2. Copy it to `config/www/` (or a subfolder) in your Home Assistant instance
3. In HA go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/mitsubishi-outlander-card.js` (adjust path as needed)
   - Resource type: **JavaScript module**
4. Reload your browser

---

## Configuration

Add the card to any dashboard view:

```yaml
type: custom:mitsubishi-outlander-card
entity_prefix: lr_tt_83_e
```

| Option | Required | Description |
|---|---|---|
| `entity_prefix` | ✅ | The entity prefix used by your vehicle (e.g. `lr_tt_83_e`) |

The prefix is the part before the underscore-separated sensor name — it matches the device name set by the integration. Example: if your battery entity is `sensor.lr_tt_83_e_batteriestand`, the prefix is `lr_tt_83_e`.

---

## Entity Requirements

The card uses the following entities from the integration (all provided by v1.0.2+):

| Entity | Description |
|---|---|
| `sensor.*_batteriestand` | High-voltage battery state of charge |
| `sensor.*_elektrische_reichweite` | EV range |
| `sensor.*_benzin_reichweite` | Fuel range |
| `sensor.*_gesamtreichweite` | Total range |
| `sensor.*_restladezeit` | Remaining charge time |
| `sensor.*_12v_batterie` | Auxiliary battery voltage |
| `sensor.*_fahrzeugstatus` | Vehicle status text |
| `binary_sensor.*_ladevorgang` | Charging active |
| `binary_sensor.*_ladekabel_angeschlossen` | Charge cable connected |
| `binary_sensor.*_turschloss` | Doors locked |
| `climate.*_klimaanlage` | Climate pre-conditioning |
| `device_tracker.*_standort` | GPS location |
| `button.*_hupe` | Horn |
| `button.*_lichthupe` | Flash lights |
| `button.*_status_aktualisieren` | Force status refresh |

---

## Important Notes

- **GPS address:** The card resolves GPS coordinates to a street address using the free Nominatim API (OpenStreetMap). No API key required. The resolved address is cached per coordinate pair to reduce requests.
- **Climate control:** Clicking the climate tile opens the built-in HA climate dialog — full control (temperature, on/off) from there.
- **Location on refresh:** The refresh button presses the status-update button and triggers a `homeassistant.update_entity` call on the device tracker to force a fresh GPS position.

---

## Support & Issues

Please report bugs and feature requests at:
[https://github.com/TomTuTHub/mitsubishi-outlander-card/issues](https://github.com/TomTuTHub/mitsubishi-outlander-card/issues)

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

## About the Author

I am a trained IT specialist for system integration with many years of experience in IT. Back in the day it was MCSE — today it's vibe coding. This card was built with the help of Claude and ChatGPT. Without AI assistance I never could have pulled this off on the side — it would have taken me months. The code has been reviewed and tested by me and runs in my own production setup.

---

Das war TomTuT, bleib hart am Gas.
