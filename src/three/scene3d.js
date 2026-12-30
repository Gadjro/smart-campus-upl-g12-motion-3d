// Moteur 3D Studio Three.js PBR (repli procédural haute fidélité + support .glb Blender optionnel)
// Architecture strictement déterministe : renderFilm(state) est une fonction pure de t.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, easeInOutCubic, easeOutExpo, lerp } from '../lib/ease.js';

const COLOR_PRIMARY_DARK = 0x1e3a8a;
const COLOR_PRIMARY = 0x2563eb;
const COLOR_EMERALD = 0x10b981;
const COLOR_CORAL = 0xef4444;
const COLOR_SLATE = 0x0f172a;
const COLOR_ALUMINUM = 0xf1f5f9;
const COLOR_STEEL = 0xe2e8f0;

function makeCanvasTexture(width, height, drawFn) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  drawFn(c.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class NocScene3D {
  constructor(canvas, { interactive = false, width = 1920, height = 1080 } = {}) {
    this.canvas = canvas;
    this.interactive = interactive;
    this.ready = true;
    this.failed = false;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.warn('[NocScene3D] WebGL indisponible, repli 2D actif :', err.message);
      this.ready = false;
      this.failed = true;
      return;
    }

    this.renderer.setPixelRatio(interactive ? Math.min(window.devicePixelRatio || 1, 2) : 1);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    this.camera.position.set(5.4, 3.2, 8.8);
    this.cameraTarget = new THREE.Vector3(0, 0.3, 0);

    this.setupLights();
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.pickables = [];
    this.nodes = {};
    this.links = {};
    this.leds = {};
    this.phoneScreenCtx = null;
    this.phoneScreenTex = null;

    this.buildStage();
    this.buildRack();
    this.buildRouters();
    this.buildSwitch();
    this.buildServers();
    this.buildPhone();
    this.buildFibers();
    this.tryLoadOptionalGlbs();
  }

  setupLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(7, 10, 8);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.75);
    fill.position.set(-8, 4, 5);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(COLOR_PRIMARY, 0.55);
    rim.position.set(-3, 5, -9);
    this.scene.add(rim);
  }

  buildStage() {
    // Socle verre dépoli / grille architecturale flottante très subtile
    const plateGeo = new THREE.CylinderGeometry(7.2, 7.5, 0.14, 72);
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, -1.92, 0);
    this.root.add(plate);

    const ringGeo = new THREE.RingGeometry(5.1, 5.14, 96);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.16, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.84;
    this.root.add(ring);

    const grid = new THREE.GridHelper(12, 24, 0xcbd5e1, 0xe2e8f0);
    grid.position.y = -1.845;
    grid.material.transparent = true;
    grid.material.opacity = 0.42;
    this.root.add(grid);
  }

  makeChassis(w, h, d, color = COLOR_ALUMINUM, accent = COLOR_PRIMARY_DARK) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 4, 0.06),
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.45,
        clearcoatRoughness: 0.22,
      })
    );
    g.add(body);

    const bezel = new THREE.Mesh(
      new RoundedBoxGeometry(w * 0.94, h * 0.72, 0.05, 3, 0.025),
      new THREE.MeshStandardMaterial({ color: COLOR_SLATE, roughness: 0.35, metalness: 0.45 })
    );
    bezel.position.z = d / 2 + 0.005;
    g.add(bezel);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.94, 0.04, 0.02),
      new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.18, roughness: 0.3 })
    );
    stripe.position.set(0, h / 2 - 0.09, d / 2 + 0.025);
    g.add(stripe);

    return g;
  }

  makeLed(radius = 0.055, color = COLOR_EMERALD) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 18), mat);
    return mesh;
  }

  buildRack() {
    const rack = new THREE.Group();
    rack.position.set(0, 0.05, -0.4);

    // 4 montants 19" en aluminium brossé
    const postGeo = new RoundedBoxGeometry(0.12, 3.85, 0.12, 2, 0.02);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.26 });
    for (const sx of [-1.45, 1.45]) {
      for (const sz of [-0.85, 0.85]) {
        const p = new THREE.Mesh(postGeo, postMat);
        p.position.set(sx, 0, sz);
        rack.add(p);
      }
    }

    // Capot haut & base
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.15, clearcoat: 0.5 });
    const top = new THREE.Mesh(new RoundedBoxGeometry(3.08, 0.14, 1.88, 3, 0.04), capMat);
    top.position.y = 1.92;
    rack.add(top);
    const base = new THREE.Mesh(new RoundedBoxGeometry(3.16, 0.18, 1.96, 3, 0.04), capMat);
    base.position.y = -1.86;
    rack.add(base);

    // Porte vitrée subtile (sans transmission pour ne pas masquer les étiquettes transparentes en façade)
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(2.86, 3.65, 0.025),
      new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.07,
        roughness: 0.1,
        metalness: 0.0,
        depthWrite: false,
      })
    );
    glass.position.set(0, 0.02, 0.91);
    rack.add(glass);

    this.nodes.rack = rack;
    this.root.add(rack);
  }

  buildDeviceUnit(id, label, sublabel, { y, x = 0, z = 0, accent = COLOR_PRIMARY, w = 2.66, h = 0.56, d = 1.38 } = {}) {
    const unit = this.makeChassis(w, h, d, 0xf8fafc, accent);
    unit.position.set(x, y, z);
    unit.userData = { id, kind: 'node', label };

    // Étiquette sérigraphiée nette en façade
    const tex = makeCanvasTexture(512, 96, (ctx, tw, th) => {
      ctx.clearRect(0, 0, tw, th);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 24, 38);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(sublabel, 24, 68);
    });
    const labelPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.62, h * 0.52),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    labelPlane.position.set(-w * 0.14, -0.02, d / 2 + 0.052);
    labelPlane.renderOrder = 3;
    unit.add(labelPlane);

    // Ports RJ45 / SFP+
    const portGeo = new THREE.BoxGeometry(0.09, 0.11, 0.03);
    const portMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.4 });
    const count = id.startsWith('SW') ? 8 : 4;
    for (let i = 0; i < count; i++) {
      const pm = new THREE.Mesh(portGeo, portMat);
      pm.position.set(w * 0.11 + i * 0.12, -0.04, d / 2 + 0.033);
      unit.add(pm);
    }

    // LED principale + LED secondaire
    const led = this.makeLed(0.055, COLOR_EMERALD);
    led.position.set(w * 0.41, 0.08, d / 2 + 0.042);
    unit.add(led);
    const led2 = this.makeLed(0.035, COLOR_PRIMARY);
    led2.position.set(w * 0.34, 0.08, d / 2 + 0.042);
    unit.add(led2);

    this.leds[id] = { main: led, sec: led2 };
    this.nodes[id] = unit;

    // Zone pickable pour mode interactif
    unit.traverse((child) => {
      if (child.isMesh) {
        child.userData = { id, kind: 'node', label };
      }
    });
    this.pickables.push(unit);
    return unit;
  }

  buildRouters() {
    const coreA = this.buildDeviceUnit('CORE-A', 'CORE-A-Master', 'FRR OSPF/VRRP · 10.10.68.2', {
      y: 1.25, z: -0.36, accent: COLOR_PRIMARY,
    });
    const coreB = this.buildDeviceUnit('CORE-B', 'CORE-B-Backup', 'FRR OSPF/VRRP · 10.10.68.3', {
      y: 0.56, z: -0.36, accent: COLOR_PRIMARY_DARK,
    });
    this.root.add(coreA, coreB);
  }

  buildSwitch() {
    const sw = this.buildDeviceUnit('SW-VLAN150', 'SW-VLAN150', 'L2 24P · 10.10.68.4', {
      y: -0.14, z: -0.36, accent: COLOR_EMERALD, h: 0.48,
    });
    this.root.add(sw);
  }

  buildServers() {
    // Stack Docker Zabbix 7.0 LTS : PostgreSQL 16 + Zabbix Server + Web Nginx + Agent 2
    const zbx = this.buildDeviceUnit('ZABBIX-NOC', 'g12-nms-01', 'Zabbix 7.0 LTS · 10.10.68.11', {
      y: -0.80, z: -0.36, accent: COLOR_PRIMARY, h: 0.50,
    });
    const pg = this.buildDeviceUnit('PG-DB', 'g12-zabbix-db', 'PostgreSQL 16 · 10.10.68.10', {
      y: -1.40, z: -0.36, accent: COLOR_PRIMARY_DARK, h: 0.44,
    });
    this.root.add(zbx, pg);
  }

  buildPhone() {
    const phone = new THREE.Group();
    phone.position.set(3.25, -0.1, 0.7);

    const chassis = new THREE.Mesh(
      new RoundedBoxGeometry(1.16, 2.28, 0.12, 4, 0.13),
      new THREE.MeshPhysicalMaterial({ color: COLOR_SLATE, roughness: 0.18, metalness: 0.78, clearcoat: 0.8 })
    );
    phone.add(chassis);

    const texCanvas = document.createElement('canvas');
    texCanvas.width = 420;
    texCanvas.height = 840;
    this.phoneScreenCtx = texCanvas.getContext('2d');
    this.phoneScreenTex = new THREE.CanvasTexture(texCanvas);
    this.phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
    this.drawPhoneScreen({ status: 'UP', title: 'NOC Smart Campus UPL', body: 'Tous les systèmes répondent.', detail: 'SLA 99,98% · 22/22 UP' });

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 2.12),
      new THREE.MeshBasicMaterial({ map: this.phoneScreenTex, toneMapped: false })
    );
    screen.position.z = 0.066;
    phone.add(screen);

    this.nodes.phone = phone;
    this.root.add(phone);
  }

  drawPhoneScreen({ status = 'UP', title = 'Bot Telegram NOC', body = '22/22 hôtes en ligne', detail = 'Latence 0,8 ms' } = {}) {
    const ctx = this.phoneScreenCtx;
    if (!ctx) return;
    const w = 420;
    const h = 840;
    const isDown = status === 'DOWN';
    const accent = isDown ? '#EF4444' : '#10B981';

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, w, h);

    // Header
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(0, 0, w, 128);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Smart Campus NOC', 28, 72);
    ctx.fillStyle = '#BFDBFE';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText('G12 · Bot Temps Réel', 28, 102);

    // Carte alerte / statut
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(24, 152, w - 48, 326, 26);
    ctx.fill();
    ctx.strokeStyle = isDown ? '#FECACA' : '#A7F3D0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = isDown ? '#FEF2F2' : '#ECFDF5';
    ctx.beginPath();
    ctx.roundRect(44, 176, 156, 40, 999);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = '800 17px "JetBrains Mono", monospace';
    ctx.fillText(isDown ? 'INCIDENT CRIT.' : 'NOMINAL UP', 58, 202);

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 44, 262);

    ctx.fillStyle = '#475569';
    ctx.font = '500 18px "Inter", sans-serif';
    const words = body.split(' ');
    let line = '';
    let yy = 300;
    for (const wd of words) {
      const test = line ? `${line} ${wd}` : wd;
      if (ctx.measureText(test).width > w - 92 && line) {
        ctx.fillText(line, 44, yy);
        line = wd;
        yy += 26;
        if (yy > 406) break;
      } else {
        line = test;
      }
    }
    if (line && yy <= 406) ctx.fillText(line, 44, yy);

    ctx.fillStyle = accent;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(detail, 44, 452);

    // Mini barre de diagnostic
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(24, 504, w - 48, 166, 24);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText('ANALYSE GNS3 · 2s', 44, 548);
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 19px "Inter", sans-serif';
    ctx.fillText(isDown ? 'Bascule VRRP -> CORE-B' : 'OSPF / VRRP stabilisé', 44, 594);
    ctx.fillStyle = isDown ? '#EF4444' : '#10B981';
    ctx.fillRect(44, 626, w - 88, 10);

    this.phoneScreenTex.needsUpdate = true;
  }

  makeFiber(id, points, { label = id, radius = 0.042, packets = 3 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, 36, radius, 12, false);
    const mat = new THREE.MeshStandardMaterial({
      color: COLOR_EMERALD,
      emissive: COLOR_EMERALD,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData = { id, kind: 'link', label };
    this.root.add(mesh);
    this.pickables.push(mesh);

    // Particules lumineuses le long de la fibre
    const spheres = [];
    for (let i = 0; i < packets; i++) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 12),
        new THREE.MeshBasicMaterial({ color: COLOR_EMERALD })
      );
      this.root.add(s);
      spheres.push(s);
    }

    this.links[id] = { mesh, mat, curve, spheres, id, label };
  }

  buildFibers() {
    // CORE-A <-> SW-VLAN150 (flanc gauche dégagé, étiquettes 100 % lisibles)
    this.makeFiber('LNK-CORE-A-SW', [
      [-1.30, 1.24, 0.20],
      [-2.02, 1.12, 0.56],
      [-2.05, 0.05, 0.58],
      [-1.30, -0.14, 0.20],
    ], { label: 'Fibre CORE-A ↔ SW-VLAN150' });

    // CORE-B <-> SW-VLAN150 (flanc gauche interne)
    this.makeFiber('LNK-CORE-B-SW', [
      [-1.30, 0.56, 0.20],
      [-1.72, 0.48, 0.46],
      [-1.74, -0.04, 0.44],
      [-1.30, -0.14, 0.30],
    ], { label: 'Fibre CORE-B ↔ SW-VLAN150' });

    // CORE-A <-> CORE-B (liaison OSPF / VRRP)
    this.makeFiber('LNK-CORE-AB', [
      [1.08, 1.24, 0.36],
      [1.68, 1.12, 0.72],
      [1.68, 0.64, 0.72],
      [1.08, 0.56, 0.36],
    ], { label: 'Heartbeat OSPF/VRRP CORE-A ↔ CORE-B', radius: 0.036 });

    // SW-VLAN150 <-> ZABBIX-NOC (pont NOC-Zabbix-G12)
    this.makeFiber('LNK-SW-ZABBIX', [
      [1.08, -0.14, 0.36],
      [1.82, -0.26, 0.82],
      [1.82, -0.72, 0.82],
      [1.08, -0.80, 0.36],
    ], { label: 'Pont NOC-Zabbix-G12 ↔ g12-nms-01' });

    // ZABBIX-NOC <-> Smartphone Telegram
    this.makeFiber('LNK-ZABBIX-PHONE', [
      [1.36, -0.80, 0.30],
      [2.15, -0.92, 0.92],
      [2.68, -0.45, 0.88],
      [2.72, -0.15, 0.68],
    ], { label: 'Webhook Bot Telegram', radius: 0.032 });
  }

  async tryLoadOptionalGlbs() {
    const loader = new GLTFLoader();
    const mapping = [
      ['rack_noc.glb', 'rack'],
      ['router_core.glb', 'CORE-A'],
      ['switch_l2.glb', 'SW-VLAN150'],
      ['phone_noc.glb', 'phone'],
    ];
    for (const [file] of mapping) {
      try {
        const res = await fetch(`./public/models/${file}`, { method: 'HEAD' });
        if (!res.ok) continue;
        await new Promise((resolve) => loader.load(`./public/models/${file}`, resolve, undefined, resolve));
      } catch {
        // Repli procédural natif Three.js déjà actif — aucune erreur
      }
    }
  }

  setLinkVisual(id, status, t, { speed = 0.62, pulse = true } = {}) {
    const lnk = this.links[id];
    if (!lnk) return;
    const isDown = status === 'DOWN';
    const isWarn = status === 'FAILOVER';
    const hex = isDown ? COLOR_CORAL : isWarn ? COLOR_PRIMARY : COLOR_EMERALD;
    lnk.mat.color.setHex(hex);
    lnk.mat.emissive.setHex(hex);
    lnk.mat.emissiveIntensity = isDown ? 0.85 : isWarn ? 0.72 : 0.42;

    lnk.spheres.forEach((sp, i) => {
      sp.visible = !isDown && pulse;
      if (!sp.visible) return;
      const u = ((t * speed + i / lnk.spheres.length) % 1 + 1) % 1;
      lnk.curve.getPointAt(u, sp.position);
      sp.material.color.setHex(hex);
      const sc = isWarn ? 1.28 : 1.0;
      sp.scale.setScalar(sc);
    });
  }

  setNodeLed(id, status, t = 0) {
    const entry = this.leds[id];
    if (!entry) return;
    const isDown = status === 'DOWN';
    const isStandby = status === 'STANDBY';
    const hex = isDown ? COLOR_CORAL : isStandby ? COLOR_PRIMARY : COLOR_EMERALD;
    entry.main.material.color.setHex(hex);
    entry.main.material.emissive.setHex(hex);
    entry.main.material.emissiveIntensity = isDown
      ? 0.9 + 0.9 * (0.5 + 0.5 * Math.sin(t * 7))
      : 1.25 + 0.25 * Math.sin(t * 2.5);
  }

  setExplode(amount = 0) {
    const k = clamp(amount);
    this.nodes['CORE-A'].position.y = lerp(1.25, 1.56, k);
    this.nodes['CORE-B'].position.y = lerp(0.56, 0.70, k);
    this.nodes['SW-VLAN150'].position.y = lerp(-0.14, -0.14, k);
    this.nodes['ZABBIX-NOC'].position.y = lerp(-0.80, -0.96, k);
    this.nodes['PG-DB'].position.y = lerp(-1.40, -1.72, k);
  }

  // Rendu déterministe piloté par la scène active du film
  renderFilm(state) {
    if (!this.ready) return;
    const { t, sceneId, lt, p } = state;

    // Valeurs par défaut (caméra à droite pour libérer l'espace typo à gauche)
    let cx = 5.4;
    let cy = 2.4;
    let cz = 8.4;
    let tx = -1.65;
    let ty = 0.05;
    let tz = 0;
    let rootRotY = -0.35 + Math.sin(t * 0.25) * 0.08;
    let explode = 0;
    let phoneVis = true;
    let phonePos = [3.15, -0.15, 0.75];
    let phoneRotY = -0.25;
    let opacityScale = 1;

    // États par défaut nominal UP
    let coreAStatus = 'UP';
    let coreBStatus = 'UP';
    let swStatus = 'UP';
    let zbxStatus = 'UP';
    let lnkA = 'UP';
    let lnkB = 'UP';
    let lnkAB = 'UP';
    let lnkSw = 'UP';
    let lnkPh = 'UP';

    if (sceneId === 1) {
      // Campus vivant puis coupure brutale
      const out = lt > 5.8;
      cx = lerp(5.0, 5.8, easeInOutCubic(p));
      cy = 2.8;
      cz = 8.6;
      tx = -1.8;
      rootRotY = -0.45 + p * 0.3;
      if (out) {
        coreAStatus = 'DOWN';
        lnkA = 'DOWN';
        lnkAB = 'DOWN';
      }
      phoneVis = false;
    } else if (sceneId === 2) {
      // Cadre épuré arrière pour laisser la jauge SLA en héros
      cx = 6.2;
      cy = 2.0;
      cz = 10.6;
      tx = -2.8;
      rootRotY = -0.55 + p * 0.25;
      phoneVis = false;
      opacityScale = 0.85;
    } else if (sceneId === 3) {
      // Vue orbitale VLAN 150
      const ang = -0.8 + easeInOutCubic(p) * 1.15;
      cx = Math.sin(ang) * 7.8;
      cz = Math.cos(ang) * 7.8;
      cy = 3.1 - p * 0.6;
      tx = -1.4;
      explode = 0.25 + 0.25 * Math.sin(p * Math.PI);
      phoneVis = false;
    } else if (sceneId === 4) {
      // Assemblage Docker Rack éclaté
      cx = 4.6;
      cy = 1.6;
      cz = 7.6;
      tx = -1.9;
      rootRotY = -0.22 + Math.sin(p * Math.PI) * 0.14;
      explode = 1 - easeOutExpo(clamp(lt / 4.2));
      phoneVis = false;
    } else if (sceneId === 5) {
      // Discret en arrière-plan pour les 4 cartes protocoles
      cx = 6.8;
      cy = 2.8;
      cz = 11.4;
      tx = 0.0;
      rootRotY = p * 0.4;
      phoneVis = false;
    } else if (sceneId === 6) {
      // Gros plan CORE-A / CORE-B / SW-VLAN150 / pont GNS3
      cx = lerp(4.2, 2.8, easeInOutCubic(p));
      cy = lerp(1.5, 1.1, easeInOutCubic(p));
      cz = lerp(7.1, 6.2, easeInOutCubic(p));
      tx = -1.75;
      rootRotY = -0.18 + Math.sin(lt * 0.4) * 0.12;
      lnkAB = 'FAILOVER';
      phoneVis = false;
    } else if (sceneId === 7) {
      // Zoom fluide vers le smartphone Telegram
      cx = lerp(4.4, 3.8, easeInOutCubic(p));
      cy = 0.6;
      cz = lerp(7.4, 5.1, easeInOutCubic(p));
      tx = lerp(1.0, 2.25, easeInOutCubic(p));
      phonePos = [3.1, -0.05, 0.9];
      phoneRotY = -0.2 + Math.sin(lt * 0.6) * 0.08;
      this.drawPhoneScreen({
        status: 'UP',
        title: 'Diagnostic 2 s',
        body: 'Corrélation Zabbix + GNS3 active en continu.',
        detail: '22/22 hôtes · 0 alerte',
      });
    } else if (sceneId === 8) {
      // Moment fort : coupure CORE-A -> fibre corail -> bascule VRRP CORE-B -> rétablissement vert
      const cut = lt >= 1.6 && lt < 12.2;
      const recovered = lt >= 12.2;
      cx = 4.4;
      cy = 1.6;
      cz = 7.6;
      tx = -0.15;
      rootRotY = -0.16 + Math.sin(lt * 0.35) * 0.08;
      phonePos = [3.15, -0.05, 0.85];
      phoneRotY = -0.28;
      if (cut) {
        coreAStatus = 'DOWN';
        lnkA = 'DOWN';
        lnkB = 'FAILOVER';
        lnkAB = 'DOWN';
        this.drawPhoneScreen({
          status: 'DOWN',
          title: 'Câble coupé détecté',
          body: 'CORE-A ↔ SW-VLAN150 interrompu. VRRP basculé sur CORE-B.',
          detail: 'Cause exacte en 1,8 s',
        });
      } else if (recovered) {
        this.drawPhoneScreen({
          status: 'UP',
          title: 'Lien rétabli (OK)',
          body: 'CORE-A ↔ SW-VLAN150 de nouveau actif. SLA intact.',
          detail: 'Retour nominal · 0,8 ms',
        });
      } else {
        this.drawPhoneScreen({
          status: 'UP',
          title: 'Topologie nominale',
          body: 'CORE-A Master actif, CORE-B Backup prêt.',
          detail: 'SLA 99,98 % · UP',
        });
      }
    } else if (sceneId === 9) {
      cx = 6.2;
      cy = 2.6;
      cz = 10.8;
      tx = -0.5;
      rootRotY = 0.25 + p * 0.25;
      phoneVis = false;
    } else if (sceneId === 10) {
      cx = 5.4;
      cy = 2.0;
      cz = 9.8;
      tx = 0.0;
      rootRotY = p * 0.6;
      phoneVis = false;
    }

    this.root.rotation.y = rootRotY;
    this.root.scale.setScalar(opacityScale);
    this.setExplode(explode);
    this.nodes.phone.visible = phoneVis;
    this.nodes.phone.position.set(phonePos[0], phonePos[1], phonePos[2]);
    this.nodes.phone.rotation.y = phoneRotY;

    this.setNodeLed('CORE-A', coreAStatus, t);
    this.setNodeLed('CORE-B', coreBStatus, t);
    this.setNodeLed('SW-VLAN150', swStatus, t);
    this.setNodeLed('ZABBIX-NOC', zbxStatus, t);
    this.setNodeLed('PG-DB', zbxStatus, t);

    this.setLinkVisual('LNK-CORE-A-SW', lnkA, t);
    this.setLinkVisual('LNK-CORE-B-SW', lnkB, t, { speed: lnkB === 'FAILOVER' ? 1.15 : 0.6 });
    this.setLinkVisual('LNK-CORE-AB', lnkAB, t);
    this.setLinkVisual('LNK-SW-ZABBIX', lnkSw, t);
    if (this.links['LNK-ZABBIX-PHONE']) {
      this.links['LNK-ZABBIX-PHONE'].mesh.visible = phoneVis;
      this.setLinkVisual('LNK-ZABBIX-PHONE', lnkPh, t, { pulse: phoneVis });
    }

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(tx, ty, tz);
    this.renderer.render(this.scene, this.camera);
  }

  // Rendu pour le Labo Pratique Interactif 3D
  renderLab(labState, t, orbit = { yaw: -0.25, pitch: 0.26, dist: 8.6 }) {
    if (!this.ready) return;
    const dist = clamp(orbit.dist, 5.2, 13.0);
    const pitch = clamp(orbit.pitch, 0.05, 0.72);
    this.camera.position.set(
      Math.sin(orbit.yaw) * Math.cos(pitch) * dist,
      Math.sin(pitch) * dist + 0.4,
      Math.cos(orbit.yaw) * Math.cos(pitch) * dist
    );
    this.camera.lookAt(0.25, -0.05, 0);

    this.root.rotation.y = 0;
    this.root.scale.setScalar(1);
    this.setExplode(0.18);
    this.nodes.phone.visible = true;
    this.nodes.phone.position.set(3.0, -0.08, 0.55);
    this.nodes.phone.rotation.y = -0.22;

    const s = labState.effective;
    this.setNodeLed('CORE-A', s.nodes['CORE-A'], t);
    this.setNodeLed('CORE-B', s.nodes['CORE-B'], t);
    this.setNodeLed('SW-VLAN150', s.nodes['SW-VLAN150'], t);
    this.setNodeLed('ZABBIX-NOC', 'UP', t);
    this.setNodeLed('PG-DB', 'UP', t);

    this.setLinkVisual('LNK-CORE-A-SW', s.links['LNK-CORE-A-SW'], t);
    this.setLinkVisual('LNK-CORE-B-SW', s.links['LNK-CORE-B-SW'], t, { speed: s.links['LNK-CORE-B-SW'] === 'FAILOVER' ? 1.15 : 0.6 });
    this.setLinkVisual('LNK-CORE-AB', s.links['LNK-CORE-AB'], t);
    this.setLinkVisual('LNK-SW-ZABBIX', s.links['LNK-SW-ZABBIX'], t);
    this.setLinkVisual('LNK-ZABBIX-PHONE', labState.incidents.length ? 'FAILOVER' : 'UP', t);

    const topIncident = labState.incidents[0];
    this.drawPhoneScreen({
      status: topIncident ? 'DOWN' : 'UP',
      title: topIncident ? topIncident.shortTitle : 'Campus nominal',
      body: topIncident ? topIncident.cause : 'CORE-A, CORE-B et SW-VLAN150 sont opérationnels.',
      detail: topIncident ? topIncident.diagTime : 'SLA 99,98% · 0 alerte',
    });

    this.renderer.render(this.scene, this.camera);
  }

  pick(clientX, clientY) {
    if (!this.ready) return null;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hits = ray.intersectObjects(this.pickables, true);
    if (!hits.length) return null;
    return hits[0].object.userData || null;
  }

  resize(width, height) {
    if (!this.ready) return;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  dispose() {
    if (this.renderer) this.renderer.dispose();
  }
}
