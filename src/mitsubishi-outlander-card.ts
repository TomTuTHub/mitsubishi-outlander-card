import { LitElement, html, css, svg, unsafeCSS } from "lit";
import { customElement, property, state } from "lit/decorators.js";

// @ts-ignore
import carImageSilver from "./images/outlander-silver.jpg";

interface CardConfig {
  entity_prefix: string;
  license_plate?: string;
  name?: string;
  car_image?: string;
}

interface HassEntity {
  state: string;
  attributes: Record<string, any>;
}

interface Hass {
  states: Record<string, HassEntity>;
  callService: (domain: string, service: string, data: object) => void;
}

@customElement("mitsubishi-outlander-card")
export class MitsubishiOutlanderCard extends LitElement {
  @property({ attribute: false }) public hass!: Hass;
  @state() private config!: CardConfig;
  @state() private _address: string | null = null;
  private _lastLatLon: string = "";

  static getConfigElement() {
    return document.createElement("mitsubishi-outlander-card-editor");
  }

  static getStubConfig() {
    return {
      entity_prefix: "lr_tt_83_e",
      license_plate: "LR-TT-83-E",
      name: "Outlander PHEV",
    };
  }

  setConfig(config: CardConfig) {
    if (!config.entity_prefix) {
      throw new Error("entity_prefix ist erforderlich");
    }
    this.config = config;
  }

  private _entity(suffix: string): HassEntity | null {
    const key = `${this.config.entity_prefix}_${suffix}`;
    const domains = ["sensor", "binary_sensor", "switch", "lock", "climate", "button", "device_tracker", "select", "time", "update"];
    for (const domain of domains) {
      const entity = this.hass?.states[`${domain}.${key}`];
      if (entity) return entity;
    }
    return null;
  }

  private _state(suffix: string): string {
    return this._entity(suffix)?.state ?? "–";
  }

  private _stateNum(suffix: string): string {
    const s = this._entity(suffix)?.state;
    if (!s || s === "unknown" || s === "unavailable") return "–";
    return s;
  }

  private _attr(suffix: string, attr: string): any {
    return this._entity(suffix)?.attributes?.[attr] ?? null;
  }

  private _isOn(suffix: string): boolean {
    return this._state(suffix) === "on";
  }

  private async _fetchAddress(lat: number, lon: number) {
    const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
    if (key === this._lastLatLon) return;
    this._lastLatLon = key;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`, {
        headers: { "Accept-Language": "de" }
      });
      const data = await res.json();
      const a = data.address || {};
      const line1 = [a.road, a.house_number].filter(Boolean).join(" ");
      const line2 = [a.postcode, a.city || a.town || a.village].filter(Boolean).join(" ");
      this._address = [line1, line2].filter(Boolean).join("\n");
    } catch {
      this._address = null;
    }
  }

  private _refresh() {
    const prefix = this.config.entity_prefix;
    // Fahrzeugstatus-Button drücken
    this.hass.callService("button", "press", { entity_id: `button.${prefix}_status_aktualisieren` });
    // Standort-Entity separat neu laden
    this.hass.callService("homeassistant", "update_entity", { entity_id: `device_tracker.${prefix}_standort` });
    // Address-Cache leeren damit nach Update neu geocodiert wird
    this._lastLatLon = "";
    this._address = null;
  }

  private _setTemp(temp: number) {
    const clamped = Math.min(28, Math.max(16, temp));
    this.hass.callService("climate", "set_temperature", {
      entity_id: `climate.${this.config.entity_prefix}_klimaanlage`,
      temperature: clamped,
    });
  }

  private _openMoreInfo(entityId: string) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  private _callService(domain: string, service: string, entitySuffix: string) {
    const entityId = `${domain}.${this.config.entity_prefix}_${entitySuffix}`;
    this.hass.callService(domain, service, { entity_id: entityId });
  }

  private _carTopView(dFL: boolean, dFR: boolean, dRL: boolean, dRR: boolean, trunk: boolean, hood: boolean, wFL: boolean, wFR: boolean, wRL: boolean, wRR: boolean) {
    const door  = (o: boolean) => o ? 'rgba(244,67,54,0.35)' : 'rgba(255,255,255,0.06)';
    const dstr  = (o: boolean) => o ? '#f44336' : 'rgba(255,255,255,0.18)';
    const win   = (o: boolean) => o ? 'rgba(255,152,0,0.45)' : 'rgba(100,160,255,0.08)';
    const panel = (o: boolean) => o ? 'rgba(244,67,54,0.25)' : 'rgba(255,255,255,0.04)';
    return svg`
      <svg viewBox="0 0 180 290" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-height:220px;display:block;margin:0 auto;">
        <!-- Karosserie Hintergrund -->
        <path d="M62,6 L118,6 L158,48 L158,242 L118,282 L62,282 L22,242 L22,48 Z"
          fill="#1e1e20" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>

        <!-- Motorhaube -->
        <path d="M64,8 L116,8 L152,48 L28,48 Z"
          fill="${panel(hood)}" stroke="${hood ? '#f44336' : 'rgba(255,255,255,0.18)'}" stroke-width="1"/>
        ${hood ? svg`<text x="90" y="35" text-anchor="middle" fill="#f44336" font-size="9" font-family="system-ui">offen</text>` : ''}

        <!-- Frontscheibe -->
        <path d="M30,50 L150,50 L146,76 L34,76 Z"
          fill="rgba(80,130,200,0.12)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>

        <!-- Tür vorne links -->
        <rect x="22" y="78" width="65" height="80" rx="1"
          fill="${door(dFL)}" stroke="${dstr(dFL)}" stroke-width="1"/>
        <!-- Fenster vorne links -->
        <rect x="26" y="82" width="57" height="40" rx="1"
          fill="${win(wFL)}" stroke="none"/>
        <text x="54" y="136" text-anchor="middle" fill="rgba(255,255,255,0.35)" font-size="9" font-family="system-ui">VL</text>
        ${dFL ? svg`<path d="M22,90 L-5,72" stroke="#f44336" stroke-width="9" stroke-linecap="round"/>` : ''}

        <!-- Tür vorne rechts -->
        <rect x="93" y="78" width="65" height="80" rx="1"
          fill="${door(dFR)}" stroke="${dstr(dFR)}" stroke-width="1"/>
        <!-- Fenster vorne rechts -->
        <rect x="97" y="82" width="57" height="40" rx="1"
          fill="${win(wFR)}" stroke="none"/>
        <text x="126" y="136" text-anchor="middle" fill="rgba(255,255,255,0.35)" font-size="9" font-family="system-ui">VR</text>
        ${dFR ? svg`<path d="M158,90 L185,72" stroke="#f44336" stroke-width="9" stroke-linecap="round"/>` : ''}

        <!-- B-Säule -->
        <line x1="22" y1="160" x2="158" y2="160" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>

        <!-- Tür hinten links -->
        <rect x="22" y="162" width="65" height="78" rx="1"
          fill="${door(dRL)}" stroke="${dstr(dRL)}" stroke-width="1"/>
        <!-- Fenster hinten links -->
        <rect x="26" y="166" width="57" height="38" rx="1"
          fill="${win(wRL)}" stroke="none"/>
        <text x="54" y="218" text-anchor="middle" fill="rgba(255,255,255,0.35)" font-size="9" font-family="system-ui">HL</text>
        ${dRL ? svg`<path d="M22,175 L-5,195" stroke="#f44336" stroke-width="9" stroke-linecap="round"/>` : ''}

        <!-- Tür hinten rechts -->
        <rect x="93" y="162" width="65" height="78" rx="1"
          fill="${door(dRR)}" stroke="${dstr(dRR)}" stroke-width="1"/>
        <!-- Fenster hinten rechts -->
        <rect x="97" y="166" width="57" height="38" rx="1"
          fill="${win(wRR)}" stroke="none"/>
        <text x="126" y="218" text-anchor="middle" fill="rgba(255,255,255,0.35)" font-size="9" font-family="system-ui">HR</text>
        ${dRR ? svg`<path d="M158,175 L185,195" stroke="#f44336" stroke-width="9" stroke-linecap="round"/>` : ''}

        <!-- Heckscheibe -->
        <path d="M34,242 L146,242 L152,242 L150,260 L30,260 Z"
          fill="rgba(80,130,200,0.12)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>

        <!-- Heckklappe -->
        <path d="M28,262 L152,262 L118,280 L62,280 Z"
          fill="${panel(trunk)}" stroke="${trunk ? '#f44336' : 'rgba(255,255,255,0.18)'}" stroke-width="1"/>
        ${trunk ? svg`<text x="90" y="275" text-anchor="middle" fill="#f44336" font-size="9" font-family="system-ui">offen</text>` : ''}

        <!-- Dach / Mittelsäule -->
        <rect x="34" y="78" width="112" height="162" rx="0"
          fill="rgba(255,255,255,0.015)" stroke="none"/>
        <line x1="90" y1="78" x2="90" y2="240" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>

        <!-- Dachfenster-Highlight (Outlander hat Panoramadach) -->
        <rect x="50" y="90" width="80" height="140" rx="4"
          fill="rgba(255,255,255,0.02)" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>

        <!-- Vorne/Hinten Label -->
        <text x="90" y="18" text-anchor="middle" fill="rgba(255,255,255,0.2)" font-size="7" font-family="system-ui" letter-spacing="1">VORNE</text>
        <text x="90" y="288" text-anchor="middle" fill="rgba(255,255,255,0.2)" font-size="7" font-family="system-ui" letter-spacing="1">HINTEN</text>
      </svg>`;
  }

  render() {
    if (!this.config || !this.hass) return html``;

    const battery = this._stateNum("batteriestand");
    const batteryNum = parseFloat(battery) || 0;
    const battery12v = this._stateNum("12v_batterie");
    const evRange = Math.round(parseFloat(this._stateNum("elektrische_reichweite"))) || "–";
    const fuelRange = Math.round(parseFloat(this._stateNum("benzin_reichweite"))) || "–";
    const totalRange = Math.round(parseFloat(this._stateNum("gesamtreichweite"))) || "–";
    const charging = this._isOn("ladevorgang");
    const cableConnected = this._isOn("ladekabel_angeschlossen");
    const remainingMins = parseInt(this._stateNum("restladezeit")) || 0;
    const remainingCharge = (() => {
      if (!remainingMins) return "–";
      const d = Math.floor(remainingMins / 1440);
      const h = Math.floor((remainingMins % 1440) / 60);
      const m = remainingMins % 60;
      if (d > 0) return `${d}T ${h}h ${m}min`;
      if (h > 0) return `${h}h ${m}min`;
      return `${m}min`;
    })();
    const locked = this._state("turschloss") === "locked";
    const climate = this._isOn("klimaanlage");
    const targetTemp = this._attr("klimaanlage", "temperature") ?? "–";
    const vehicleStatus = this._stateNum("fahrzeugstatus");
    const location = this._state("standort");
    const lat = this._attr("standort", "latitude");
    const lon = this._attr("standort", "longitude");
    const mapsUrl = lat && lon
      ? `https://maps.apple.com/?q=${lat},${lon}`
      : null;

    // Türen & Fenster
    const doorFL = this._isOn("tur_vorne_links");
    const doorFR = this._isOn("tur_vorne_rechts");
    const doorRL = this._isOn("tur_hinten_links");
    const doorRR = this._isOn("tur_hinten_rechts");
    const trunk = this._isOn("heckklappe");
    const hood = this._isOn("motorhaube");
    const winFL = this._isOn("fenster_vorne_links");
    const winFR = this._isOn("fenster_vorne_rechts");
    const winRL = this._isOn("fenster_hinten_links");
    const winRR = this._isOn("fenster_hinten_rechts");
    const anyDoorOpen = doorFL || doorFR || doorRL || doorRR || trunk || hood;
    const anyWinOpen = winFL || winFR || winRL || winRR;

    if (lat && lon) this._fetchAddress(lat, lon);
    const addressLines = this._address ? this._address.split("\n") : null;

    const carImage = this.config.car_image || carImageSilver;
    const licensePlate = this.config.license_plate || "";
    const carName = this.config.name || "Outlander PHEV";

    const batteryColor = batteryNum > 50 ? "#4caf50" : batteryNum > 20 ? "#ff9800" : "#f44336";

    const locationLabel = location === "home" ? "Zuhause" : "Unterwegs";

    return html`
      <ha-card>
        <div class="card-header">
          <span class="car-name">${carName}</span>
          <span class="status-badge ${charging ? 'charging' : cableConnected ? 'plugged' : ''}">
            ${charging ? "⚡ Lädt" : cableConnected ? "🔌 Angeschlossen" : "🚗 Bereit"}
          </span>
        </div>

        <div class="car-container">
          <img class="car-image" src="${carImage}" alt="Outlander PHEV" />

          ${licensePlate ? html`
            <div class="license-plate">
              <span class="plate-eu">EU</span>
              <span class="plate-text">${licensePlate}</span>
            </div>
          ` : ""}
        </div>

        <!-- Batterie & Reichweite -->
        <div class="battery-section">
          <div class="battery-bar-wrap">
            <div class="battery-label">
              <span>🔋 ${battery}%</span>
              ${charging ? html`<span class="charge-anim">⚡ Fertig in ${remainingCharge}</span>` : ""}
            </div>
            <div class="battery-bar">
              <div class="battery-fill" style="width:${batteryNum}%; background:${batteryColor}; ${charging ? 'animation: pulse 1.5s infinite;' : ''}"></div>
            </div>
          </div>
          <div class="range-row">
            <div class="range-item">
              <span class="range-icon">⚡</span>
              <span class="range-value">${evRange} km</span>
              <span class="range-label">Elektrisch</span>
            </div>
            <div class="range-item">
              <span class="range-icon">⛽</span>
              <span class="range-value">${fuelRange} km</span>
              <span class="range-label">Benzin</span>
            </div>
            <div class="range-item total">
              <span class="range-icon">🗺️</span>
              <span class="range-value">${totalRange} km</span>
              <span class="range-label">Gesamt</span>
            </div>
          </div>
        </div>

        <!-- Status Grid -->
        <div class="status-grid">
          <div class="status-item ${!locked ? 'warn' : ''}" @click="${() => this._callService('lock', locked ? 'unlock' : 'lock', 'turschloss')}" title="Schloss">
            <ha-icon icon="${locked ? 'mdi:car-door-lock' : 'mdi:car-door'}" style="--mdi-icon-size:22px;"></ha-icon>
            <span class="status-text">${locked ? "Abgeschlossen" : "Aufgeschlossen"}</span>
          </div>
          <div class="status-item ${climate ? 'active' : ''}" @click="${() => this._openMoreInfo(`climate.${this.config.entity_prefix}_klimaanlage`)}" title="Klimaanlage">
            <span class="status-icon">❄️</span>
            <span class="status-text">${climate ? `${targetTemp}°` : "Aus"}</span>
          </div>
          <div class="status-item location-item" title="Standort" @click="${() => mapsUrl && window.open(mapsUrl, '_blank')}">
            <span class="status-icon">${location === "home" ? "🏠" : "📍"}</span>
            ${addressLines
              ? html`<span class="status-text address">${addressLines[0]}<br/>${addressLines[1]}</span>`
              : html`<span class="status-text">${locationLabel}</span>`}
          </div>
          <div class="status-item ${vehicleStatus !== "OK" ? 'warn' : ''}" title="Fahrzeugstatus">
            <span class="status-icon">${vehicleStatus === "OK" ? "✅" : "⚠️"}</span>
            <span class="status-text">${vehicleStatus}</span>
          </div>
        </div>


        <!-- Footer -->
        <div class="footer">
          <span title="12V Batterie"><ha-icon icon="mdi:car-battery" style="--mdi-icon-size:16px; vertical-align:middle;"></ha-icon> 12V: ${battery12v}%</span>
          <div class="footer-actions">
            <span class="action-btn" @click="${() => this._callService('button', 'press', 'lichthupe')}" title="Lichthupe">
              <ha-icon icon="mdi:car-light-high" style="--mdi-icon-size:16px;"></ha-icon>
            </span>
            <span class="action-btn" @click="${() => this._callService('button', 'press', 'hupe')}" title="Hupen">
              <ha-icon icon="mdi:bugle" style="--mdi-icon-size:16px;"></ha-icon>
            </span>
            <span @click="${() => this._refresh()}" class="action-btn" title="Aktualisieren">
              <ha-icon icon="mdi:refresh" style="--mdi-icon-size:16px;"></ha-icon>
            </span>
          </div>
        </div>
      </ha-card>
    `;
  }

  static styles = css`
    ha-card {
      overflow: hidden;
      border-radius: 16px;
      background: var(--card-background-color, #1c1c1e);
      color: var(--primary-text-color, #fff);
      font-family: var(--font-family, system-ui, sans-serif);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 14px 16px 0;
    }

    .car-name {
      font-size: 1.1rem;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .status-badge {
      font-size: 0.8rem;
      padding: 4px 10px;
      border-radius: 20px;
      background: rgba(255,255,255,0.1);
    }
    .status-badge.charging { background: rgba(76,175,80,0.3); color: #4caf50; }
    .status-badge.plugged { background: rgba(33,150,243,0.3); color: #2196f3; }

    .car-container {
      position: relative;
      width: 100%;
      margin-top: 8px;
    }

    .car-image {
      width: 100%;
      display: block;
      object-fit: cover;
      max-height: 220px;
    }

    .license-plate {
      position: absolute;
      bottom: 18px;
      left: 50%;
      transform: translateX(-50%);
      background: #fff;
      border: 2px solid #003399;
      border-radius: 4px;
      display: flex;
      align-items: center;
      overflow: hidden;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      min-width: 140px;
    }

    .plate-eu {
      background: #003399;
      color: #fff;
      font-size: 0.55rem;
      font-weight: bold;
      padding: 2px 4px;
      writing-mode: horizontal-tb;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      min-width: 20px;
      letter-spacing: 0.5px;
    }

    .plate-text {
      color: #000;
      font-size: 0.95rem;
      font-weight: 800;
      padding: 3px 8px;
      letter-spacing: 1px;
      font-family: "FE-Schrift", "Arial Narrow", Arial, sans-serif;
    }

    .battery-section {
      padding: 12px 16px;
    }

    .battery-bar-wrap { margin-bottom: 10px; }

    .battery-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.9rem;
      margin-bottom: 6px;
      font-weight: 500;
    }

    .battery-bar {
      height: 10px;
      background: rgba(255,255,255,0.15);
      border-radius: 5px;
      overflow: hidden;
    }

    .battery-fill {
      height: 100%;
      border-radius: 5px;
      transition: width 0.5s ease;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }

    .range-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin-top: 8px;
    }

    .range-item {
      flex: 1;
      background: rgba(255,255,255,0.07);
      border-radius: 10px;
      padding: 8px;
      text-align: center;
    }
    .range-item.total {
      background: rgba(76,175,80,0.15);
    }

    .range-icon { display: block; font-size: 1.1rem; }
    .range-value { display: block; font-size: 0.95rem; font-weight: 700; }
    .range-label { display: block; font-size: 0.65rem; opacity: 0.6; margin-top: 2px; }

    .status-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      padding: 0 16px 12px;
    }

    .status-item {
      background: rgba(255,255,255,0.07);
      border-radius: 10px;
      padding: 10px 6px;
      text-align: center;
      cursor: pointer;
      transition: background 0.2s;
    }
    .status-item:hover { background: rgba(255,255,255,0.15); }
    .status-item.warn { background: rgba(244,67,54,0.2); }
    .status-item.active { background: rgba(33,150,243,0.25); }

    .status-icon { display: block; font-size: 1.3rem; }
    .status-text { display: block; font-size: 0.65rem; margin-top: 4px; opacity: 0.8; }
    .status-text.address { font-size: 0.58rem; line-height: 1.3; }
    .location-item { cursor: pointer; }

    .climate-item { grid-column: span 2; padding: 8px 10px; }
    .climate-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 4px;
    }
    .clim-temp {
      font-size: 1.1rem;
      font-weight: 700;
      flex: 1;
      text-align: center;
    }
    .clim-temp-btns { display: flex; gap: 4px; }
    .clim-btn {
      background: rgba(255,255,255,0.12);
      border: none;
      border-radius: 8px;
      color: inherit;
      cursor: pointer;
      font-size: 1rem;
      padding: 4px 10px;
      transition: background 0.2s;
    }
    .clim-btn:hover { background: rgba(255,255,255,0.25); }
    .clim-btn:disabled { opacity: 0.3; cursor: default; }

    .open-warning {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0 16px 10px;
      padding: 7px 12px;
      background: rgba(244,67,54,0.12);
      border: 1px solid rgba(244,67,54,0.3);
      border-radius: 10px;
      font-size: 0.72rem;
      color: #f44336;
    }

    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 16px;
      border-top: 1px solid rgba(255,255,255,0.08);
      font-size: 0.8rem;
      opacity: 0.7;
    }

    .footer-actions {
      display: flex;
      gap: 20px;
      align-items: center;
    }
    .action-btn {
      cursor: pointer;
      opacity: 0.6;
      transition: opacity 0.2s;
      display: flex;
      align-items: center;
    }
    .action-btn:hover { opacity: 1; }
  `;
}

(window as any).customCards = (window as any).customCards || [];
(window as any).customCards.push({
  type: "mitsubishi-outlander-card",
  name: "TomTuT Mitsubishi Outlander Card",
  description: "Dashboard Card für den Mitsubishi Outlander PHEV",
  preview: true,
});
