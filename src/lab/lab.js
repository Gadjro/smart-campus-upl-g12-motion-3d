// Mode Labo Pratique Interactif 3D — Smart Campus UPL Groupe 12
// Clic sur CORE-A, CORE-B, SW-VLAN150 ou câble fibre 3D -> diagnostic exact Zabbix + Telegram
// Bascule Simulation autonome <-> Connexion réelle (Zabbix localhost:8088 + GNS3 localhost:3080 via proxy)
import { NocScene3D } from '../three/scene3d.js';

export class InteractiveLabController {
  constructor({ canvas, statusHost, zabbixHost, telegramHost, logHost, onSfx }) {
    this.canvas = canvas;
    this.statusHost = statusHost;
    this.zabbixHost = zabbixHost;
    this.telegramHost = telegramHost;
    this.logHost = logHost;
    this.onSfx = onSfx || (() => {});

    this.mode = 'sim'; // 'sim' | 'live'
    this.liveTimer = null;
    this.orbit = { yaw: -0.22, pitch: 0.28, dist: 8.6 };
    this.dragging = false;
    this.dragMoved = false;
    this.lastPtr = { x: 0, y: 0 };

    this.rawNodes = {
      'CORE-A': 'UP',
      'CORE-B': 'UP',
      'SW-VLAN150': 'UP',
    };
    this.rawLinks = {
      'LNK-CORE-A-SW': 'UP',
      'LNK-CORE-B-SW': 'UP',
      'LNK-CORE-AB': 'UP',
      'LNK-SW-ZABBIX': 'UP',
    };

    this.liveConnected = { zabbix: false, gns3: false };
    this.liveAlerts = [];
    this.events = [
      { ts: this.nowLabel(), kind: 'ok', text: 'NOC initialisé — 22/22 hôtes en ligne (SLA 99,98 %).' },
    ];

    this.scene3d = new NocScene3D(canvas, {
      interactive: true,
      width: canvas.clientWidth || 960,
      height: canvas.clientHeight || 560,
    });

    this.bindEvents();
    this.recomputeAndRenderUI();
  }

  nowLabel() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.dragMoved = false;
      this.lastPtr = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
      this.orbit.yaw -= dx * 0.008;
      this.orbit.pitch += dy * 0.006;
      this.lastPtr = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      if (!this.dragMoved && e.target === this.canvas) {
        const hit = this.scene3d.pick(e.clientX, e.clientY);
        if (hit?.id && (hit.id in this.rawNodes || hit.id in this.rawLinks)) {
          this.toggleTarget(hit.id);
        }
      }
    });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.orbit.dist = Math.min(13, Math.max(5.2, this.orbit.dist + e.deltaY * 0.004));
    }, { passive: false });
  }

  toggleTarget(id) {
    if (this.mode === 'live') {
      this.pushEvent('warn', `Mode réel actif : utilisez la simulation autonome pour couper ${id} sans impacter GNS3.`);
      this.recomputeAndRenderUI();
      return;
    }
    if (id in this.rawNodes) {
      const next = this.rawNodes[id] === 'UP' ? 'DOWN' : 'UP';
      this.rawNodes[id] = next;
      this.pushEvent(next === 'DOWN' ? 'down' : 'ok', next === 'DOWN' ? `Équipement ${id} arrêté manuellement.` : `Équipement ${id} rallumé et opérationnel.`);
      this.onSfx(next === 'DOWN' ? 'alert' : 'recovery');
    } else if (id in this.rawLinks) {
      const next = this.rawLinks[id] === 'UP' ? 'DOWN' : 'UP';
      this.rawLinks[id] = next;
      this.pushEvent(next === 'DOWN' ? 'down' : 'ok', next === 'DOWN' ? `Câble ${id} coupé.` : `Câble ${id} rebranché.`);
      this.onSfx(next === 'DOWN' ? 'alert' : 'recovery');
    }
    this.recomputeAndRenderUI();
  }

  resetAll() {
    Object.keys(this.rawNodes).forEach((k) => { this.rawNodes[k] = 'UP'; });
    Object.keys(this.rawLinks).forEach((k) => { this.rawLinks[k] = 'UP'; });
    this.pushEvent('ok', 'Topologie restaurée — tous les routeurs, switch et câbles sont UP.');
    this.onSfx('recovery');
    this.recomputeAndRenderUI();
  }

  pushEvent(kind, text) {
    this.events.unshift({ ts: this.nowLabel(), kind, text });
    this.events = this.events.slice(0, 7);
  }

  setMode(mode) {
    this.mode = mode;
    if (this.liveTimer) {
      clearInterval(this.liveTimer);
      this.liveTimer = null;
    }
    if (mode === 'live') {
      this.pushEvent('info', 'Connexion en cours vers Zabbix (localhost:8088) et GNS3 (localhost:3080)…');
      this.pollRealServices();
      this.liveTimer = setInterval(() => this.pollRealServices(), 4000);
    } else {
      this.liveConnected = { zabbix: false, gns3: false };
      this.pushEvent('ok', 'Mode Simulation autonome actif.');
    }
    this.recomputeAndRenderUI();
  }

  async pollRealServices() {
    try {
      const r = await fetch('/proxy/zabbix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', method: 'apiinfo.version', params: {}, id: 1 }),
      });
      if (r.ok) {
        const data = await r.json();
        this.liveConnected.zabbix = Boolean(data?.result);
      } else {
        this.liveConnected.zabbix = false;
      }
    } catch {
      this.liveConnected.zabbix = false;
    }

    try {
      const g = await fetch('/proxy/gns3/status');
      this.liveConnected.gns3 = g.ok;
    } catch {
      this.liveConnected.gns3 = false;
    }
    this.recomputeAndRenderUI();
  }

  // Moteur de diagnostic intelligent (copie exacte de la logique Bot G12 : câble vs routeur vs cascade)
  computeState() {
    const nodes = { ...this.rawNodes };
    const links = { ...this.rawLinks };
    const incidents = [];

    // 1. Panne en cascade : SW-VLAN150 éteint
    if (nodes['SW-VLAN150'] === 'DOWN') {
      links['LNK-CORE-A-SW'] = 'DOWN';
      links['LNK-CORE-B-SW'] = 'DOWN';
      links['LNK-SW-ZABBIX'] = 'DOWN';
      incidents.push({
        severity: 'DISASTER',
        shortTitle: 'Panne en cascade (SW-VLAN150)',
        cause: 'Switch SW-VLAN150 éteint. Zabbix ne voit plus ni CORE-A ni CORE-B derrière ce switch.',
        zabbixKey: 'icmpping[10.10.68.4] = 0',
        diagTime: 'Cause racine · 1,6 s',
      });
    } else {
      // 2. Pont vers Zabbix coupé
      if (links['LNK-SW-ZABBIX'] === 'DOWN') {
        incidents.push({
          severity: 'HIGH',
          shortTitle: 'Pont NOC-Zabbix-G12 coupé',
          cause: 'Liaison entre SW-VLAN150 et g12-nms-01 interrompue. Télémétrie GNS3 suspendue.',
          zabbixKey: 'gns3.bridge.state = 0',
          diagTime: 'Liaison critique · 1,9 s',
        });
      }
      // 3. Routeurs éteints
      if (nodes['CORE-A'] === 'DOWN') {
        links['LNK-CORE-A-SW'] = 'DOWN';
        links['LNK-CORE-AB'] = 'DOWN';
        if (nodes['CORE-B'] === 'UP' && links['LNK-CORE-B-SW'] === 'UP') {
          links['LNK-CORE-B-SW'] = 'FAILOVER';
        }
        incidents.push({
          severity: 'HIGH',
          shortTitle: 'Routeur CORE-A éteint',
          cause: 'CORE-A-Master ne répond plus en ICMP ni SNMPv3. VRRP basculé automatiquement sur CORE-B.',
          zabbixKey: 'icmpping[10.10.68.2] = 0',
          diagTime: 'Nœud arrêté · 1,8 s',
        });
      }
      if (nodes['CORE-B'] === 'DOWN') {
        links['LNK-CORE-B-SW'] = 'DOWN';
        links['LNK-CORE-AB'] = 'DOWN';
        incidents.push({
          severity: 'AVERAGE',
          shortTitle: 'Routeur CORE-B éteint',
          cause: 'CORE-B-Backup arrêté. Perte de redondance VRRP — CORE-A assure seul le trafic.',
          zabbixKey: 'icmpping[10.10.68.3] = 0',
          diagTime: 'Redondance perdue · 2,0 s',
        });
      }
      // 4. Câble coupé spécifique (sans éteindre le routeur)
      if (nodes['CORE-A'] === 'UP' && links['LNK-CORE-A-SW'] === 'DOWN') {
        if (nodes['CORE-B'] === 'UP' && links['LNK-CORE-B-SW'] === 'UP') {
          links['LNK-CORE-B-SW'] = 'FAILOVER';
        }
        incidents.push({
          severity: 'HIGH',
          shortTitle: 'Câble CORE-A ↔ SW-VLAN150',
          cause: 'Routeur CORE-A toujours allumé, mais câble fibre coupé vers SW-VLAN150. Bascule VRRP vers CORE-B.',
          zabbixKey: 'gns3.link[core-a-sw150] = DOWN',
          diagTime: 'Câble coupé · 1,7 s',
        });
      }
      if (nodes['CORE-B'] === 'UP' && links['LNK-CORE-B-SW'] === 'DOWN') {
        incidents.push({
          severity: 'AVERAGE',
          shortTitle: 'Câble CORE-B ↔ SW-VLAN150',
          cause: 'Câble coupé entre CORE-B et SW-VLAN150. Secours VRRP indisponible.',
          zabbixKey: 'gns3.link[core-b-sw150] = DOWN',
          diagTime: 'Câble coupé · 1,9 s',
        });
      }
      if (nodes['CORE-A'] === 'UP' && nodes['CORE-B'] === 'UP' && links['LNK-CORE-AB'] === 'DOWN') {
        incidents.push({
          severity: 'WARNING',
          shortTitle: 'Lien OSPF/VRRP rompu',
          cause: 'Heartbeat coupé entre CORE-A et CORE-B. Risque de split-brain VRRP détecté.',
          zabbixKey: 'vrrp.peer.state = LOST',
          diagTime: 'Lien inter-core · 2,0 s',
        });
      }
    }

    return { effective: { nodes, links }, incidents };
  }

  recomputeAndRenderUI() {
    this.currentState = this.computeState();
    const { incidents, effective } = this.currentState;
    const isDown = incidents.length > 0;

    if (this.statusHost) {
      const connText = this.mode === 'live'
        ? `Zabbix ${this.liveConnected.zabbix ? 'CONNECTÉ' : 'HORS LIGNE'} · GNS3 ${this.liveConnected.gns3 ? 'CONNECTÉ' : 'HORS LIGNE'}`
        : (isDown ? `${incidents.length} INCIDENT(S) ACTIF(S)` : 'TOUT EST OPÉRATIONNEL (UP)');
      this.statusHost.textContent = connText;
      this.statusHost.className = `lab-pill ${isDown ? 'down' : 'up'}`;
    }

    if (this.zabbixHost) {
      const items = Object.entries(effective.nodes).map(([k, v]) => `
        <div class="zbx-row">
          <span class="zbx-host">${k}</span>
          <span class="zbx-badge ${v === 'UP' ? 'up' : 'down'}">${v === 'UP' ? 'ZBX / SNMP OK' : 'DOWN'}</span>
        </div>`).join('');
      const alertsHtml = incidents.length
        ? incidents.map((inc) => `
          <div class="zbx-alert">
            <div class="zbx-alert-top"><strong>${inc.shortTitle}</strong><span>${inc.severity}</span></div>
            <div class="zbx-alert-key">${inc.zabbixKey}</div>
          </div>`).join('')
        : '<div class="zbx-clean">Aucune alerte active · Latence ICMP 0,8 ms · SLA 99,98 %</div>';
      this.zabbixHost.innerHTML = `<div class="zbx-grid">${items}</div>${alertsHtml}`;
    }

    if (this.telegramHost) {
      const top = incidents[0];
      this.telegramHost.innerHTML = top
        ? `
          <div class="tg-card down">
            <div class="tg-tag">ALERTE NOC · G12 BOT</div>
            <div class="tg-title">${top.shortTitle}</div>
            <p class="tg-body">${top.cause}</p>
            <div class="tg-meta">${top.diagTime}</div>
          </div>`
        : `
          <div class="tg-card up">
            <div class="tg-tag">NOMINAL · G12 BOT</div>
            <div class="tg-title">Campus UPL stable</div>
            <p class="tg-body">CORE-A Master, CORE-B Backup et SW-VLAN150 répondent normalement.</p>
            <div class="tg-meta">Analyse GNS3 · 2 s · 0 incident</div>
          </div>`;
    }

    if (this.logHost) {
      this.logHost.innerHTML = this.events
        .map((ev) => `<div class="lab-log ${ev.kind}"><span class="ts">${ev.ts}</span><span>${ev.text}</span></div>`)
        .join('');
    }
  }

  renderFrame(t) {
    if (!this.scene3d?.ready) return;
    if (!this.currentState) this.currentState = this.computeState();
    this.scene3d.renderLab(this.currentState, t, this.orbit);
  }

  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w > 0 && h > 0) this.scene3d.resize(w, h);
  }
}
