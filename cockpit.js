// Original procedural flight deck for Skyline Flight. Every surface, screen
// and control here is generated in-project: no downloaded cockpit model or
// third-party instrument artwork is used.
//
// Coordinates are the aircraft flight frame: forward is -Z, up is +Y, right
// is +X, and the origin sits on the ground under the aircraft centre.
import * as THREE from "three";
import { makeCanvas, canvasTexture, rr, roundRect, line, label, screw, fitText } from "./canvas.js";
import {
  drawPFD, drawND, drawEICAS, drawMCP, drawEFIS, drawCDU, drawRadio,
  drawOverhead, drawPanelNoise
} from "./canvas-instruments.js";

const PI = Math.PI;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Pilot eye point of the captain. The yoke is placed so that the original
// calibrateEye() helper arrives at the same position.
export const PILOT_EYE = V3(-0.50, 1.78, 0.30);

// ------------------------------------------------------------------ helpers
function M(color, roughness = 0.56, metalness = 0.3, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}
function box(parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function cyl(parent, rTop, rBot, height, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, height, seg), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function plane(parent, w, h, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function tubeBetween(parent, a, b, radius, material, radial = 8) {
  const d = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, d.length(), radial), material);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  parent.add(m);
  return m;
}

// Canvas textures for planes need the default Y flip so screen text is upright.
function planeTexture(canvas, { nearest = false } = {}) {
  const tex = canvasTexture(canvas, { clamp: true, anisotropy: 8 });
  tex.flipY = true;
  if (nearest) {
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
  }
  tex.needsUpdate = true;
  return tex;
}

// Small 3D panel knob (axis pointing out of a vertical panel, i.e. along +Z).
function panelKnob(parent, x, y, z, r, len, material, pointerMat) {
  const g = new THREE.Group();
  g.name = "panel.knob";
  g.position.set(x, y, z);
  parent.add(g);
  cyl(g, r, r * 0.92, len, material, 0, 0, len / 2, PI / 2, 0, 0, 16);
  cyl(g, r * 0.72, r * 0.72, 0.004, pointerMat, 0, 0, len + 0.002, PI / 2, 0, 0, 16);
  box(g, r * 0.22, r * 0.95, 0.005, pointerMat, 0, r * 0.28, len + 0.005);
  return g;
}

// A bat-handle toggle switch on the main panel.
function toggleSwitch(parent, x, y, z, material, tipped = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  cyl(g, 0.012, 0.014, 0.012, material, 0, 0, 0.006, PI / 2, 0, 0, 12);
  const lever = cyl(g, 0.005, 0.007, 0.045, material, 0, tipped * 0.009, 0.026, PI / 2 + tipped * 0.5, 0, 0, 10);
  lever.name = "toggle";
  g.name = "toggle.switch";
  return g;
}

// An illuminated push-button that sits on the panel.
function pushButton(parent, x, y, z, w, h, colorMat) {
  const g = new THREE.Group();
  g.name = "push.button";
  g.position.set(x, y, z);
  parent.add(g);
  box(g, w + 0.012, h + 0.012, 0.008, parent.userData.bezelMat || colorMat, 0, 0, 0.004);
  box(g, w, h, 0.012, colorMat, 0, 0, 0.01);
  return g;
}

// ------------------------------------------------------------------ builder
export function buildCockpit() {
  const root = new THREE.Group();
  root.name = "Skyline original procedural flight deck";

  // Palette of interior finishes
  const shell = M(0x2a323b, 0.72, 0.18);
  const shellDark = M(0x1b2128, 0.7, 0.22);
  const trim = M(0x3b4652, 0.55, 0.35);
  const panelMat = M(0x1d252d, 0.62, 0.3);
  const panelMat2 = M(0x262f38, 0.6, 0.3);
  const bezelMat = M(0x0b0f14, 0.5, 0.45);
  const black = M(0x080b0f, 0.55, 0.25);
  const rubber = M(0x0c0f13, 0.94, 0.03);
  const metal = M(0x9aa6b0, 0.28, 0.9);
  const darkMetal = M(0x4a545e, 0.36, 0.78);
  const knurl = M(0x2d353e, 0.45, 0.7);
  const white = M(0xd9e2e8, 0.45, 0.1);
  const red = M(0xc22b2e, 0.45, 0.2);
  const redCap = M(0xd83a34, 0.42, 0.15, { emissive: 0x2a0503, emissiveIntensity: 0.4 });
  const amber = M(0xe0a13a, 0.45, 0.2);
  const green = M(0x2f9d68, 0.45, 0.2);
  const fabric = M(0x2c3038, 0.96, 0.02);
  const fabricTrim = M(0x424955, 0.92, 0.02);
  const leather = M(0x191d23, 0.8, 0.05);
  const paper = M(0xd8d2c0, 0.9, 0.0);

  // Window glass: a single shared material so the hidden glass toggle controls
  // the whole flight deck.
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa9d4ee, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.12,
    side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 1.4
  });
  glassMat.name = "window-transparent-original";
  const glassMaterials = [{ material: glassMat, visible: true }];

  function addGlassPane(corners) {
    // corners: four Vector3 in order bottom-left, bottom-right, top-right, top-left
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(12);
    corners.forEach((c, i) => c.toArray(pos, i * 3));
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, glassMat);
    m.name = "window-glass";
    root.add(m);
    return m;
  }

  // ================================================================ shell
  // Floor and sub-floor structure
  box(root, 2.72, 0.07, 2.35, shell, 0, -0.035, 0.16);
  // Anti-slip strips and floor seams
  for (const x of [-0.62, 0.62]) {
    box(root, 0.46, 0.008, 2.1, M(0x20262d, 0.95, 0.05), x, 0.004, 0.2);
  }
  box(root, 0.10, 0.012, 2.15, trim, 0, 0.006, 0.18);

  // Forward nose structure (avionics bay under the main panel)
  box(root, 2.7, 0.74, 0.34, shellDark, 0, 0.42, -0.97);
  box(root, 2.7, 0.9, 0.06, shellDark, 0, 0.47, -0.83);
  box(root, 2.5, 0.09, 0.09, trim, 0, 0.79, -0.80);
  // Rudder pedal bays
  for (const s of [-1, 1]) {
    box(root, 0.34, 0.05, 0.30, black, s * 0.50, 0.02, -0.52);
    for (const d of [-1, 1]) {
      const px = s * 0.50 + d * 0.10;
      tubeBetween(root, V3(px, 0.10, -0.66), V3(px, 0.52, -0.74), 0.014, darkMetal);
      box(root, 0.11, 0.16, 0.022, darkMetal, px, 0.16, -0.65, -0.25, 0, 0);
    }
  }

  // Side walls with a window opening in each
  for (const s of [-1, 1]) {
    const x = s * 1.33;
    box(root, 0.09, 1.22, 2.35, shell, x, 0.67, 0.16);          // below window
    box(root, 0.09, 0.67, 0.43, shell, x, 1.615, -0.745);       // forward of window
    box(root, 0.09, 0.67, 0.67, shell, x, 1.615, 0.945);        // aft of window
    box(root, 0.09, 0.19, 1.10, shell, x, 1.955, 0.03);         // above window
    // Window surround trim, slightly proud of the wall
    const xi = s * 1.275;
    box(root, 0.035, 0.05, 1.18, trim, xi, 1.895, 0.03);
    box(root, 0.035, 0.05, 1.18, trim, xi, 1.245, 0.03);
    box(root, 0.035, 0.68, 0.05, trim, xi, 1.57, -0.555);
    box(root, 0.035, 0.68, 0.05, trim, xi, 1.57, 0.615);
    // Lower dado panel and armrest rail
    box(root, 0.02, 0.36, 1.72, panelMat2, s * 1.272, 0.86, 0.30);
    box(root, 0.05, 0.045, 1.42, darkMetal, s * 1.255, 1.02, 0.25);
    // Window frame rivet row and small latch
    box(root, 0.03, 0.03, 0.10, metal, s * 1.27, 1.30, 0.48);
    // Side window glass
    const m = plane(root, 1.14, 0.60, glassMat, s * 1.335, 1.57, 0.03, 0, -s * PI / 2, 0);
    m.name = "window-glass";
  }

  // Roof and ceiling panels
  box(root, 2.74, 0.08, 2.35, shell, 0, 2.065, 0.16);
  box(root, 2.5, 0.05, 0.10, trim, 0, 2.02, -0.45);
  for (const z of [0.78, 1.02, 1.24]) {
    box(root, 2.3, 0.045, 0.07, panelMat2, 0, 2.0, z);
  }
  // Rear bulkhead with a door and a small jump seat
  box(root, 2.74, 2.08, 0.09, shellDark, 0, 1.04, 1.32);
  box(root, 0.58, 1.72, 0.045, panelMat2, 0.86, 0.92, 1.265);
  box(root, 0.05, 1.75, 0.06, trim, 0.55, 0.93, 1.26);
  box(root, 0.05, 1.75, 0.06, trim, 1.17, 0.93, 1.26);
  box(root, 0.66, 0.06, 0.06, trim, 0.86, 1.79, 1.26);
  cyl(root, 0.028, 0.028, 0.06, metal, 0.60, 1.02, 1.235, PI / 2, 0, 0, 14);
  box(root, 0.20, 0.035, 0.03, metal, 0.67, 1.02, 1.225);

  // ================================================================ glareshield
  // Shelf on top of the instrument panel; it overhangs the displays.
  // The shelf sits in a deliberately narrow band: its underside (y 1.552) is
  // just above the bezel tops (1.549) and its top (1.591) just under the MCP's
  // lower edge (1.594). Its aft lip stops at z=-0.66 so the ray from PILOT_EYE
  // grazing the lip lands exactly on the top edge of the PFD/ND screens.
  box(root, 2.72, 0.030, 0.27, shellDark, 0, 1.571, -0.815, 0.030, 0, 0);
  box(root, 2.6, 0.010, 0.24, panelMat, 0, 1.584, -0.81, 0.030, 0, 0);
  // Boomerang-shaped side cheeks
  for (const s of [-1, 1]) {
    box(root, 0.05, 0.070, 0.28, trim, s * 1.36, 1.571, -0.81, 0.030, 0, 0);
    box(root, 0.14, 0.05, 0.24, trim, s * 1.30, 1.565, -0.74, 0.030, s * 0.25, 0);
  }
  // Instrument panel floodlight strips under the glareshield lip
  const floodMat = new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xfff0d0, emissiveIntensity: 0.55, roughness: 0.4 });
  for (const x of [-0.86, 0, 0.86]) box(root, 0.36, 0.010, 0.028, floodMat, x, 1.551, -0.76);

  // ================================================================ main panel
  const panel = new THREE.Group();
  panel.name = "main-instrument-panel";
  root.add(panel);
  panel.userData.bezelMat = bezelMat;

  // Painted panel backdrop
  const panelCanvas = makeCanvas(1024, 320);
  (function paintPanel() {
    const ctx = panelCanvas.getContext("2d");
    const w = 1024, h = 320;
    ctx.fillStyle = "#1c242c";
    ctx.fillRect(0, 0, w, h);
    drawPanelNoise(ctx, w, h, 0.09);
    // panel seams
    for (const x of [0, 148, 262, 356, 432, 520, 600, 690, 762, 876, 1024]) {
      line(ctx, x, 0, x, h, "rgba(5,9,13,.85)", 3);
      line(ctx, x + 2, 0, x + 2, h, "rgba(140,160,175,.22)", 1);
    }
    for (const y of [0, 86, 224, 320]) {
      line(ctx, 0, y, w, y, "rgba(5,9,13,.8)", 3);
      line(ctx, 0, y + 2, w, y + 2, "rgba(140,160,175,.2)", 1);
    }
    // nameplate
    roundRect(ctx, 448, 8, 128, 26, 4, "#0c1116", "#4a5a68", 1.5);
    label(ctx, "SKYLINE  FLIGHT DECK", 512, 21, 11, "#b8c7d3", "center", 800, 0.8);
    // Zone captions for the lower switch bands
    const zones = [
      [14, 134, "CAPTAIN  EFIS"], [270, 84, "GEAR"], [366, 56, "BRAKE"],
      [606, 74, "AUTOBRAKE"], [882, 132, "FIRST  OFFICER"]
    ];
    zones.forEach(([x, ww, t]) => label(ctx, t, x + ww / 2, 236, 12, "#aab9c5", "center", 800, 0.2));
    // Tiny white legend strokes either side of lower panels
    ctx.fillStyle = "rgba(220,232,240,.55)";
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(18 + (i % 3) * 44, 252 + Math.floor(i / 3) * 15, 26, 3);
      ctx.fillRect(888 + (i % 3) * 42, 252 + Math.floor(i / 3) * 15, 24, 3);
    }
    label(ctx, "MASTER  CAUTION", 70, 304, 11, "#e2c36a", "center", 800, 0.5);
    label(ctx, "MASTER  WARNING", 70, 294, 11, "#e58b7a", "center", 800, 0.5);
    label(ctx, "FIRE  WARN", 954, 300, 11, "#e58b7a", "center", 800, 0.5);
    label(ctx, "GPWS  FLAP  OVHT", 430, 300, 11, "#9fb1bf", "center", 700, 0.5);
  })();
  const panelTex = planeTexture(panelCanvas);
  plane(panel, 2.72, 0.78, new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.66, metalness: 0.28 }),
    0, 1.16, -0.81);

  // Bezel backing board (dark frame around the six screens)
  box(panel, 2.66, 0.79, 0.03, panelMat, 0, 1.155, -0.835);

  // ---------------------------------------------------------------- screens
  const screens = {};
  function makeScreen(name, { wPx, hPx, width, height, x, y, z = -0.774, rx = 0, ry = 0, rz = 0, bezel = 0.024, draw, live = true, parent = panel }) {
    const canvas = makeCanvas(wPx, hPx);
    const ctx = canvas.getContext("2d");
    const tex = planeTexture(canvas, { nearest: false });
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    mat.name = "screen-" + name;
    const mesh = plane(parent, width, height, mat, x, y, z, rx, ry, rz);
    mesh.name = "screen." + name;
    if (bezel > 0) {
      // Place the bezel directly behind the screen along its own normal.
      const n = V3(0, 0, 1).applyEuler(new THREE.Euler(rx, ry, rz));
      const back = box(parent, width + bezel * 2, height + bezel * 2, 0.022, bezelMat,
        x - n.x * 0.014, y - n.y * 0.014, z - n.z * 0.014, rx, ry, rz);
      back.name = "bezel." + name;
    }
    const s = { name, canvas, ctx, tex, mat, mesh, wPx, hPx, draw, live, last: -10 };
    screens[name] = s;
    return s;
  }

  function drawScreens(state, force = false, now = 0) {
    for (const s of Object.values(screens)) {
      if (!s.live && !force) continue;
      if (!force && now - s.last < 0.11) continue;
      s.last = now;
      try {
        s.ctx.save();
        s.ctx.clearRect(0, 0, s.wPx, s.hPx);
        s.draw(s.ctx, s.wPx, s.hPx, state);
        s.ctx.restore();
      } catch (err) {
        s.ctx.restore();
        console.error("Screen draw failed:", s.name, err);
      }
      s.tex.needsUpdate = true;
    }
  }

  // Captain PFD + ND
  makeScreen("pfdCapt", {
    wPx: 512, hPx: 512, width: 0.40, height: 0.40, x: -0.90, y: 1.305,
    draw: (ctx, w, h, s) => drawPFD(ctx, w, h, s)
  });
  makeScreen("ndCapt", {
    wPx: 512, hPx: 512, width: 0.40, height: 0.40, x: -0.45, y: 1.305,
    draw: (ctx, w, h, s) => drawND(ctx, w, h, { ...s, range: 20, wpBearing: (s.heading + 28) % 360, wpDist: 14, rwyBearing: (s.heading + 38) % 360, rwyDist: 8.2 })
  });
  // Center EICAS (upper and lower)
  makeScreen("eicasUpper", {
    wPx: 512, hPx: 512, width: 0.33, height: 0.33, x: 0, y: 1.31,
    draw: (ctx, w, h, s) => drawEICAS(ctx, w, h, s, { lower: false })
  });
  makeScreen("eicasLower", {
    wPx: 448, hPx: 448, width: 0.27, height: 0.27, x: 0, y: 0.945,
    draw: (ctx, w, h, s) => drawEICAS(ctx, w, h, s, { lower: true })
  });
  // First officer ND + PFD
  makeScreen("ndFO", {
    wPx: 512, hPx: 512, width: 0.40, height: 0.40, x: 0.45, y: 1.305,
    draw: (ctx, w, h, s) => drawND(ctx, w, h, { ...s, range: 10, wpBearing: (s.heading + 22) % 360, wpDist: 6.4, rwyBearing: (s.heading + 38) % 360, rwyDist: 8.2, mode: "APP" })
  });
  makeScreen("pfdFO", {
    wPx: 512, hPx: 512, width: 0.40, height: 0.40, x: 0.90, y: 1.305,
    draw: (ctx, w, h, s) => drawPFD(ctx, w, h, { ...s, bank: s.bank, pitch: s.pitch })
  });

  // ---------------------------------------------------------------- standby instruments
  function drawStandby(ctx, w, h, kind, value) {
    ctx.fillStyle = "#05090d";
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = w * 0.42;
    ctx.strokeStyle = "#5e6e7c"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, PI * 2); ctx.stroke();
    ctx.fillStyle = "#0b131b";
    ctx.beginPath(); ctx.arc(cx, cy, R - 5, 0, PI * 2); ctx.fill();
    if (kind === "attitude") {
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, R - 6, 0, PI * 2); ctx.clip();
      ctx.fillStyle = "#2079bd"; ctx.fillRect(0, 0, w, cy);
      ctx.fillStyle = "#6a4a25"; ctx.fillRect(0, cy, w, h - cy);
      ctx.strokeStyle = "#f3f8fb"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
      for (const d of [-10, 10]) {
        const yy = cy - d * 2.4;
        ctx.beginPath(); ctx.moveTo(cx - 22, yy); ctx.lineTo(cx + 22, yy); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 9, cy); ctx.lineTo(cx, cy + 8);
      ctx.moveTo(cx + 30, cy); ctx.lineTo(cx + 9, cy); ctx.lineTo(cx, cy + 8); ctx.stroke();
    } else {
      const start = PI * 0.75, end = PI * 2.25;
      for (let i = 0; i <= 24; i++) {
        const a = start + (end - start) * i / 24;
        const big = i % 4 === 0;
        ctx.strokeStyle = big ? "#e8f1f6" : "rgba(190,210,225,.5)";
        ctx.lineWidth = big ? 2.5 : 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R * (big ? 0.66 : 0.76), cy + Math.sin(a) * R * (big ? 0.66 : 0.76));
        ctx.lineTo(cx + Math.cos(a) * R * 0.93, cy + Math.sin(a) * R * 0.93);
        ctx.stroke();
      }
      const a = start + (end - start) * Math.max(0, Math.min(1, value));
      ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9);
      ctx.lineTo(cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76); ctx.stroke();
      ctx.fillStyle = "#e4edf2"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, PI * 2); ctx.fill();
      label(ctx, kind === "alt" ? "ALT" : kind === "speed" ? "IAS" : "V/S", cx, cy + R * 0.46, 12, "#aebdc9", "center", 800, 1);
    }
  }
  let standbyAttitude = screens.pfdCapt;
  makeScreen("stbyAtt", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: -1.205, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "attitude", 0)
  });
  makeScreen("stbySpeed", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: -1.045, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "speed", Math.min(1, (s.speed ?? 0) / 450))
  });
  makeScreen("stbyAlt", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: -0.885, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "alt", Math.min(1, Math.max(0, (s.alt ?? 0)) / 40000))
  });
  makeScreen("stbyVS", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: 0.885, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "vs", Math.min(1, Math.abs(s.vs ?? 0) / 4000))
  });
  makeScreen("stbyAlt2", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: 1.045, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "alt", Math.min(1, Math.max(0, (s.alt ?? 0)) / 40000))
  });
  makeScreen("stbyAtt2", {
    wPx: 160, hPx: 160, width: 0.13, height: 0.13, x: 1.205, y: 0.945, z: -0.768, bezel: 0.010, live: true,
    draw: (ctx, w, h, s) => drawStandby(ctx, w, h, "attitude", 0)
  });
  // blank out the unused reference
  void standbyAttitude;

  // EFIS control panels, one per pilot, in the lower switch band
  makeScreen("efisL", {
    wPx: 256, hPx: 256, width: 0.175, height: 0.175, x: -0.60, y: 0.975, z: -0.768, bezel: 0.012, live: false,
    draw: (ctx, w, h) => drawEFIS(ctx, w, h, "L")
  });
  makeScreen("efisR", {
    wPx: 256, hPx: 256, width: 0.175, height: 0.175, x: 0.60, y: 0.975, z: -0.768, bezel: 0.012, live: false,
    draw: (ctx, w, h) => drawEFIS(ctx, w, h, "R")
  });
  // Small clock and brake pressure display framing the lower EICAS
  const clockCanvas = makeCanvas(200, 200);
  (function paintClock() {
    const ctx = clockCanvas.getContext("2d");
    ctx.fillStyle = "#060b10"; ctx.fillRect(0, 0, 200, 200);
    ctx.strokeStyle = "#6d7f8f"; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(100, 100, 82, 0, PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6;
      ctx.strokeStyle = i % 3 === 0 ? "#eaf2f7" : "#8a9cab"; ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
      ctx.beginPath(); ctx.moveTo(100 + Math.cos(a) * 64, 100 + Math.sin(a) * 64);
      ctx.lineTo(100 + Math.cos(a) * 76, 100 + Math.sin(a) * 76); ctx.stroke();
    }
    ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(100, 100); ctx.lineTo(138, 72); ctx.stroke();
    ctx.strokeStyle = "#eaf2f7"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(100, 100); ctx.lineTo(72, 148); ctx.stroke();
    ctx.fillStyle = "#eaf2f7"; ctx.beginPath(); ctx.arc(100, 100, 7, 0, PI * 2); ctx.fill();
  })();
  plane(panel, 0.115, 0.115,
    new THREE.MeshBasicMaterial({ map: planeTexture(clockCanvas), toneMapped: false }),
    -0.36, 0.975, -0.77).name = "standby.clock";
  box(panel, 0.14, 0.14, 0.02, bezelMat, -0.36, 0.975, -0.785);
  const brakeCanvas = makeCanvas(260, 150);
  (function paintBrakePress() {
    const ctx = brakeCanvas.getContext("2d");
    ctx.fillStyle = "#070c11"; ctx.fillRect(0, 0, 260, 150);
    ctx.strokeStyle = "#516271"; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 252, 142);
    label(ctx, "BRAKE PRESS", 130, 26, 17, "#a9b9c6", "center", 800, 1.2);
    ctx.font = "700 46px 'Courier New', monospace"; ctx.textAlign = "center"; ctx.fillStyle = "#62ff9f";
    ctx.fillText("2.9", 130, 98);
    label(ctx, "×1000 PSI", 130, 128, 14, "#7d92a3", "center", 700, 1);
  })();
  plane(panel, 0.15, 0.087,
    new THREE.MeshBasicMaterial({ map: planeTexture(brakeCanvas), toneMapped: false }),
    0.36, 0.975, -0.77).name = "standby.brake";
  box(panel, 0.172, 0.108, 0.02, bezelMat, 0.36, 0.975, -0.785);

  // 3D knobs and switches on the lower band
  for (let i = 0; i < 4; i++) {
    panelKnob(panel, -1.238 + i * 0.056, 1.045, -0.797, 0.018, 0.024, knurl, white);
    panelKnob(panel, 1.07 + i * 0.056, 1.045, -0.797, 0.018, 0.024, knurl, white);
  }
  // Three bat-handle toggles per side fit the 13 cm strip between each PFD
  // bezel and the cockpit side wall, so none sit in front of a display.
  for (let i = 0; i < 3; i++) {
    toggleSwitch(panel, -1.257 + i * 0.038, 1.105, -0.797, metal, i % 2 ? 1 : -1);
    toggleSwitch(panel, 1.181 + i * 0.038, 1.105, -0.797, metal, i % 2 ? 1 : -1);
  }
  for (let i = 0; i < 7; i++) {
    pushButton(panel, -1.205 + i * 0.049, 0.836, -0.797, 0.036, 0.022,
      i === 2 ? redCap : i === 5 ? amber : white);
    pushButton(panel, 0.911 + i * 0.049, 0.836, -0.797, 0.036, 0.022,
      i === 1 ? redCap : i === 4 ? amber : white);
  }
  // Lower bezel edge and kick strip (below the painted backdrop, which ends at
  // y 0.77, so they never cover the bottom bezel of the lower EICAS)
  box(panel, 2.72, 0.03, 0.05, trim, 0, 0.762, -0.785);
  box(panel, 2.72, 0.04, 0.07, shellDark, 0, 0.725, -0.79);
  // Screws along panel edges
  for (let i = 0; i < 13; i++) {
    const x = -1.26 + i * 0.21;
    addScrew(panel, x, 1.575, -0.806);
    addScrew(panel, x, 0.773, -0.806);
  }
  function addScrew(parent, x, y, z) {
    cyl(parent, 0.008, 0.008, 0.006, metal, x, y, z, PI / 2, 0, 0, 10);
    box(parent, 0.009, 0.002, 0.003, black, x, y, z + 0.004, 0, 0, 0.6);
  }

  // ================================================================ MCP
  // The mode control panel sits on the angled glareshield facing the pilots.
  makeScreen("mcp", {
    wPx: 1024, hPx: 200, width: 1.10, height: 0.215, x: 0, y: 1.630, z: -0.735,
    rx: -PI * 0.36, bezel: 0.022, live: true, parent: root,
    draw: (ctx, w, h, s) => drawMCP(ctx, w, h, s)
  });
  // MCP rotary knobs sit in the free strip along the bottom of the panel face
  // and stick out along the panel normal (up and aft toward the pilots).
  for (const [i, x] of [-0.48, -0.29, -0.08, 0.12, 0.33, 0.5].entries()) {
    const k = cyl(root, 0.017, 0.019, 0.03, knurl, x, 1.611, -0.661, 0.44, 0, 0, 16);
    k.name = "mcp-knob-" + i;
    cyl(root, 0.018, 0.018, 0.007, white, x, 1.627, -0.653, 0.44, 0, 0, 16);
    box(root, 0.006, 0.016, 0.004, black, x, 1.635, -0.649, 0.44, 0, 0);
  }

  // ================================================================ windshield
  // Sill, header, pillars and glass panes.
  // Sill top at 1.60 means the eye at 1.78 sees the horizon 45% up the glass.
  // It is deliberately thin (2.2 cm): its lower-aft edge is the highest edge
  // that can cut across the view of the main panel.
  box(root, 2.58, 0.022, 0.11, trim, 0, 1.589, -0.63);
  box(root, 2.58, 0.008, 0.035, rubber, 0, 1.602, -0.582);
  box(root, 2.46, 0.075, 0.14, trim, 0, 2.035, -0.335);
  // Sloped centre post and A-pillars (0.665 rad tilts the top aft)
  box(root, 0.055, 0.50, 0.085, trim, 0, 1.845, -0.478, 0.66, 0, 0);
  for (const s of [-1, 1]) {
    box(root, 0.10, 0.50, 0.11, trim, s * 1.175, 1.845, -0.478, 0.66, s * -0.10, 0);
    // Side frame closing the gap between A-pillar and side wall
    box(root, 0.14, 0.48, 0.10, shell, s * 1.285, 1.845, -0.455, 0.55, s * -0.35, 0);
    // Small handhold / chart clip on the pillar
    box(root, 0.035, 0.15, 0.03, darkMetal, s * 1.115, 1.87, -0.42, 0.66, 0, 0);
  }
  // Windshield glass: two trapezoid panes
  for (const s of [-1, 1]) {
    addGlassPane([
      V3(s * 0.035, 1.60, -0.60), V3(s * 1.12, 1.60, -0.60),
      V3(s * 1.04, 2.00, -0.36), V3(s * 0.035, 2.00, -0.36)
    ]);
  }
  // Eyebrow panes above the header, angled down into the cockpit
  for (const s of [-1, 1]) {
    addGlassPane([
      V3(s * 0.06, 1.955, -0.45), V3(s * 1.0, 1.955, -0.45),
      V3(s * 0.98, 2.03, -0.12), V3(s * 0.06, 2.03, -0.12)
    ]);
    box(root, 0.055, 0.40, 0.06, trim, s * 0.035, 1.995, -0.285, 1.35, 0, 0);
    box(root, 0.085, 0.30, 0.07, trim, s * 1.01, 1.995, -0.30, 1.35, 0, 0);
  }
  // Wiper arms and blades parked on the windshield
  for (const s of [-1, 1]) {
    const pivot = V3(s * 0.86, 1.612, -0.632);
    const elbow = V3(s * 0.62, 1.86, -0.535);
    const tip = V3(s * 0.42, 1.94, -0.49);
    cyl(root, 0.026, 0.03, 0.035, darkMetal, pivot.x, pivot.y - 0.015, pivot.z + 0.02, 0.66, 0, 0, 14);
    tubeBetween(root, pivot, elbow, 0.011, black, 8);
    tubeBetween(root, elbow, tip, 0.011, black, 8);
    tubeBetween(root, V3(s * 0.46, 1.955, -0.47), V3(s * 0.74, 1.845, -0.515), 0.017, rubber, 8);
  }

  // ================================================================ overhead
  const overheadBacking = box(root, 1.24, 0.045, 0.82, panelMat, 0, 2.035, 0.30);
  overheadBacking.name = "overhead-backing";
  box(root, 1.32, 0.03, 0.90, trim, 0, 2.062, 0.30);
  makeScreen("overhead", {
    wPx: 1024, hPx: 640, width: 1.16, height: 0.72, x: 0, y: 2.009, z: 0.30,
    rx: PI / 2, bezel: 0, live: false, parent: root,
    draw: (ctx, w, h, s) => drawOverhead(ctx, w, h, s)
  });
  // Overhead 3D guarded switches and tiny lamps for depth
  for (let i = 0; i < 12; i++) {
    const x = -0.44 + (i % 4) * 0.29;
    const z = 0.06 + Math.floor(i / 4) * 0.20;
    toggleSwitch(root, x, 2.0, z, metal, i % 2 ? 1 : -1).rotation.x = PI / 2;
    for (let k = 0; k < 2; k++) {
      cyl(root, 0.01, 0.01, 0.012, i % 3 ? green : amber, x + 0.06 + k * 0.035, 2.0, z + 0.02, 0, 0, 0, 10);
    }
  }

  // ================================================================ pedestal
  // Sloped center pedestal between the two seats.
  const ped = new THREE.Group();
  ped.name = "centre-pedestal";
  root.add(ped);
  box(ped, 0.50, 0.70, 0.76, shell, 0, 0.36, -0.40);          // forward pedestal riser
  box(ped, 0.54, 0.055, 0.76, panelMat, 0, 0.705, -0.40);     // forward top surface
  box(ped, 0.46, 0.66, 0.92, shell, 0, 0.35, 0.44);           // aft pedestal body
  box(ped, 0.50, 0.05, 0.90, panelMat, 0, 0.755, 0.43);       // aft top surface
  box(ped, 0.54, 0.04, 0.06, trim, 0, 0.70, -0.78);

  // Throttle quadrant base plate with slots
  box(ped, 0.44, 0.035, 0.30, bezelMat, 0, 0.755, -0.44);
  box(ped, 0.44, 0.012, 0.05, darkMetal, 0, 0.775, -0.575);
  box(ped, 0.44, 0.012, 0.05, darkMetal, 0, 0.775, -0.305);
  for (const s of [-1, 1]) box(ped, 0.028, 0.012, 0.25, black, s * 0.075 + 0.0, 0.776, -0.44);
  // Speedbrake and flap slot
  box(ped, 0.03, 0.012, 0.24, black, 0.165, 0.776, -0.44);

  // Throttle lever builder. Each lever is a Group whose origin is its hinge on
  // the quadrant; installCockpit() rotates it around the X axis.
  function makeThrottle(name, x) {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, 0.765, -0.44);
    ped.add(g);
    // stem from hinge up to the knob
    cyl(g, 0.017, 0.02, 0.20, darkMetal, 0, 0.10, 0, 0, 0, 0, 14);
    // curved lever head
    box(g, 0.085, 0.05, 0.075, black, 0, 0.215, 0.012);
    box(g, 0.10, 0.024, 0.045, darkMetal, 0, 0.217, 0.038);
    // thumb button + white position stripe
    cyl(g, 0.018, 0.018, 0.02, black, 0, 0.247, 0.015, 0, 0, 0, 14);
    box(g, 0.034, 0.008, 0.035, redCap, 0, 0.261, 0.016);
    box(g, 0.012, 0.05, 0.004, white, 0, 0.205, -0.028);
    box(g, 0.036, 0.02, 0.02, knurl, 0, 0.16, 0.025);
    return g;
  }
  const throttle1 = makeThrottle("pd.n1", -0.075);
  const throttle2 = makeThrottle("pd.n2", 0.075);
  throttle1.userData.flightControl = "throttle";
  throttle2.userData.flightControl = "throttle";

  // Flap lever
  const flapLever = new THREE.Group();
  flapLever.name = "pd.flaps";
  flapLever.position.set(0.165, 0.765, -0.35);
  ped.add(flapLever);
  cyl(flapLever, 0.016, 0.02, 0.19, darkMetal, 0, 0.095, 0, 0, 0, 0, 14);
  box(flapLever, 0.075, 0.045, 0.07, black, 0, 0.20, 0.01);
  box(flapLever, 0.06, 0.018, 0.032, white, 0, 0.208, -0.025);
  box(flapLever, 0.02, 0.02, 0.05, metal, 0, 0.228, 0.01);
  // Flap gate notches along the lever slot
  for (let i = 0; i < 6; i++) box(ped, 0.034, 0.012, 0.008, metal, 0.165, 0.775, -0.55 + i * 0.043);

  // Parking brake lever
  const parkBrake = new THREE.Group();
  parkBrake.name = "pd.parking-brake";
  parkBrake.position.set(0.205, 0.742, -0.16);
  ped.add(parkBrake);
  cyl(parkBrake, 0.015, 0.018, 0.17, darkMetal, 0, 0.085, 0, 0, 0, 0, 14);
  box(parkBrake, 0.065, 0.04, 0.06, redCap, 0, 0.18, 0.008);
  box(parkBrake, 0.07, 0.012, 0.03, darkMetal, 0, 0.18, -0.025);
  box(ped, 0.07, 0.02, 0.12, bezelMat, 0.205, 0.742, -0.12);
  // small lamp above parking brake
  cyl(ped, 0.011, 0.011, 0.012, amber, 0.145, 0.748, -0.2, 0, 0, 0, 12);
  labelCell(ped, "PARK", 0.215, 0.738, -0.235, 0.0025);

  function labelCell(parent, text, x, y, z, size = 0.003, color = "#c8d6e0") {
    const c = makeCanvas(128, 40);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 128, 40);
    ctx.font = "800 22px Arial, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = color; ctx.fillText(text, 64, 21);
    const m = new THREE.MeshBasicMaterial({ map: planeTexture(c), transparent: true, toneMapped: false, depthWrite: false });
    const p = plane(parent, 0.075 * (size / 0.003), 0.024 * (size / 0.003), m, x, y, z, -PI / 2, 0, 0);
    return p;
  }

  // Stabiliser trim wheel on the captain side of the pedestal
  for (const s of [-1, 1]) {
    const wheel = cyl(ped, 0.10, 0.10, 0.03, knurl, s * 0.212, 0.60, 0.20, 0, 0, PI / 2, 28);
    wheel.name = "trim-wheel";
    cyl(ped, 0.038, 0.038, 0.042, metal, s * 0.212, 0.60, 0.20, 0, 0, PI / 2, 18);
    box(ped, 0.04, 0.12, 0.022, white, s * 0.224, 0.60, 0.243, 0.5, 0, 0);
  }

  // Radio / audio panels on the aft pedestal top (lying flat, reading forward)
  makeScreen("radioVHF", {
    wPx: 512, hPx: 320, width: 0.17, height: 0.105, x: -0.095, y: 0.784, z: 0.035, rx: -PI / 2, bezel: 0.006, live: false, parent: ped,
    draw: (ctx, w, h, s) => drawRadio(ctx, w, h, s, "VHF")
  });
  makeScreen("radioNAV", {
    wPx: 512, hPx: 320, width: 0.17, height: 0.105, x: 0.095, y: 0.784, z: 0.035, rx: -PI / 2, bezel: 0.006, live: false, parent: ped,
    draw: (ctx, w, h, s) => drawRadio(ctx, w, h, s, "NAV")
  });
  // Tuning knobs along the aft edge of each radio panel (clear of the glass)
  for (const cx of [-0.095, 0.095]) {
    for (let i = 0; i < 3; i++) {
      const kx = cx + (i - 1) * 0.052;
      cyl(ped, 0.012, 0.014, 0.022, knurl, kx, 0.790, 0.104, 0, 0, 0, 14);
      cyl(ped, 0.012, 0.012, 0.005, white, kx, 0.803, 0.104, 0, 0, 0, 12);
    }
  }

  // Two flight management computers ahead of the crew's knee line, tilted up
  // toward the pilots. Their foot sits on the aft pedestal top (y 0.78) and the
  // centre (z 0.245) is forward of PILOT_EYE.z, so both are in view.
  function makeCDU(name, x, title) {
    return makeScreen(name, {
      wPx: 512, hPx: 700, width: 0.19, height: 0.27, x, y: 0.826, z: 0.245,
      rx: -PI * 0.39, bezel: 0.012, live: true, parent: ped,
      draw: (ctx, w, h, st) => drawCDU(ctx, w, h, st, title)
    });
  }
  makeCDU("cduCapt", -0.112, "CAPT FMC");
  makeCDU("cduFO", 0.112, "FO FMC");

  // Aft pedestal trim panel, cup holder and chart stowage (visual detail)
  labelCell(ped, "STAB TRIM", 0, 0.783, 0.71, 0.0025);
  box(ped, 0.14, 0.03, 0.09, black, -0.13, 0.786, 0.72);
  for (let i = 0; i < 3; i++) cyl(ped, 0.018, 0.020, 0.016, knurl, 0.02 + i * 0.05, 0.79, 0.76, 0, 0, 0, 14);

  // ================================================================ side consoles
  for (const s of [-1, 1]) {
    box(root, 0.30, 0.42, 1.30, shell, s * 1.09, 0.34, -0.05);
    box(root, 0.32, 0.045, 1.34, panelMat, s * 1.09, 0.585, -0.05, 0, 0, s * -0.05);
    box(root, 0.24, 0.035, 1.16, panelMat2, s * 1.085, 0.615, -0.05, 0, 0, s * -0.05);
    // rows of switches and knobs on the side console top
    for (let i = 0; i < 9; i++) {
      const z = -0.56 + i * 0.13;
      const kx = s * (1.02 + (i % 2) * 0.07);
      cyl(root, 0.017, 0.019, 0.03, knurl, kx, 0.645, z, 0, 0, 0, 14);
      cyl(root, 0.017, 0.017, 0.005, i % 3 === 0 ? redCap : white, kx, 0.662, z, 0, 0, 0, 12);
      if (i % 2 === 0) {
        box(root, 0.022, 0.016, 0.036, i % 4 === 0 ? amber : white, s * (1.11 + (i % 3) * 0.025), 0.648, z + 0.04);
      }
      // tiny label plate
      labelCell(root, ["LIGHTS", "APU", "FUEL", "HYD", "ELEC", "BLEED", "ANTI-ICE", "TRIM", "TEST"][i],
        kx, 0.638, z + 0.064, 0.0016, "#9fb0bd");
    }
    // slide-out table edge / document pocket
    box(root, 0.035, 0.20, 0.44, shellDark, s * 1.262, 0.86, 0.62);
    box(root, 0.012, 0.15, 0.30, paper, s * 1.24, 0.87, 0.62);
    // side stick (captain) / control column base on the outer side
    if (s === -1) {
      box(root, 0.09, 0.03, 0.26, bezelMat, -1.055, 0.648, -0.58);
      cyl(root, 0.022, 0.03, 0.16, rubber, -1.055, 0.73, -0.62, 0, 0, 0, 16);
      box(root, 0.05, 0.08, 0.06, black, -1.055, 0.835, -0.63, -0.15, 0, 0);
      cyl(root, 0.014, 0.014, 0.018, redCap, -1.055, 0.88, -0.65, 0, 0, 0, 12);
    }
  }

  // ================================================================ seats
  function makeSeat(name, x) {
    const seat = new THREE.Group();
    seat.name = name;
    seat.position.set(x, 0.32, 0);
    root.add(seat);
    // support plinth bridging the raised seat frame to the floor
    box(root, 0.38, 0.30, 0.34, shellDark, x, 0.15, 0.34);
    box(root, 0.42, 0.05, 0.38, trim, x, 0.30, 0.34);
    // stowed life jacket pouch under the pan
    box(seat, 0.26, 0.07, 0.20, fabricTrim, 0, 0.41, 0.30);
    // base rails and pedestal
    for (const s of [-1, 1]) {
      box(seat, 0.05, 0.035, 0.62, darkMetal, s * 0.19, 0.075, 0.36);
      box(seat, 0.03, 0.05, 0.62, metal, s * 0.19, 0.05, 0.36);
    }
    box(seat, 0.40, 0.26, 0.36, shellDark, 0, 0.22, 0.34);
    box(seat, 0.34, 0.06, 0.04, trim, 0, 0.10, 0.53);
    // pan with side bolsters
    box(seat, 0.50, 0.11, 0.50, leather, 0, 0.53, 0.30, -0.04, 0, 0);
    box(seat, 0.50, 0.05, 0.48, fabric, 0, 0.60, 0.30, -0.04, 0, 0);
    for (const s of [-1, 1]) {
      box(seat, 0.06, 0.07, 0.42, leather, s * 0.225, 0.615, 0.34, -0.04, 0, s * -0.18);
    }
    // backrest frame leaning aft 12 degrees
    const back = new THREE.Group();
    back.position.set(0, 0.61, 0.56);
    back.rotation.x = -0.20;
    seat.add(back);
    box(back, 0.50, 0.74, 0.10, leather, 0, 0.37, -0.02);
    box(back, 0.42, 0.66, 0.06, fabric, 0, 0.37, 0.045);
    for (const s of [-1, 1]) {
      box(back, 0.075, 0.60, 0.16, leather, s * 0.245, 0.32, 0.015, 0, 0, s * -0.08);
    }
    // headrest
    box(back, 0.30, 0.20, 0.11, leather, 0, 0.86, 0.0);
    box(back, 0.24, 0.14, 0.05, fabric, 0, 0.86, 0.06);
    // belt / harness straps
    for (const s of [-1, 1]) {
      box(back, 0.045, 0.52, 0.012, fabricTrim, s * 0.10, 0.46, 0.085, 0, 0, s * 0.33);
      box(back, 0.045, 0.26, 0.012, fabricTrim, s * 0.11, 0.15, 0.085, 0, 0, s * -0.90);
    }
    cyl(back, 0.030, 0.030, 0.018, metal, 0, 0.22, 0.095, PI / 2, 0, 0, 14);
    // armrests (kept narrow and slightly outboard so the inboard one never
    // blocks the line of sight from the eye to the FMC keypad)
    for (const s of [-1, 1]) {
      box(seat, 0.042, 0.040, 0.30, leather, s * 0.245, 0.69, 0.36, -0.02, 0, 0);
      cyl(seat, 0.014, 0.014, 0.14, darkMetal, s * 0.245, 0.635, 0.24, 0, 0, 0, 12);
    }
    return seat;
  }
  makeSeat("seat-captain", -0.50);
  makeSeat("seat-first-officer", 0.50);
  // Jump seat against the rear bulkhead
  box(root, 0.36, 0.06, 0.32, leather, 0, 0.58, 1.10);
  box(root, 0.36, 0.62, 0.07, leather, 0, 0.90, 1.23);
  cyl(root, 0.03, 0.03, 0.56, darkMetal, 0, 0.29, 1.10, 0, 0, 0, 12);

  // ================================================================ yokes
  // Control columns from the floor up to the yoke hubs. The two yoke groups
  // are symmetric about their hubs so installCockpit() pivots them cleanly.
  function makeColumn(x) {
    const a = V3(x, 0.03, -0.388), b = V3(x, 0.50, -0.358), c = V3(x, 0.925, -0.305);
    tubeBetween(root, a, b, 0.050, darkMetal, 18);
    tubeBetween(root, b, c, 0.038, black, 16);
    tubeBetween(root, V3(x, 0.485, -0.359), V3(x, 0.525, -0.355), 0.056, trim, 18);
    // rubber boot at the floor
    cyl(root, 0.07, 0.11, 0.11, rubber, x, 0.07, -0.388, 0.07, 0, 0, 18);
    box(root, 0.16, 0.025, 0.20, bezelMat, x, 0.014, -0.39);
  }
  function makeYoke(name, x) {
    makeColumn(x);
    const g = new THREE.Group();
    g.name = name;
    // Raised column: yoke hub sits at chest height, about 0.68 m below the eye.
    g.position.set(x, 0.951, -0.297);
    root.add(g);
    // hub
    box(g, 0.115, 0.105, 0.10, black, 0, 0, 0);
    box(g, 0.085, 0.075, 0.022, darkMetal, 0, 0, 0.06);
    cyl(g, 0.022, 0.022, 0.02, metal, 0, 0.0, 0.075, PI / 2, 0, 0, 16);
    box(g, 0.04, 0.028, 0.012, redCap, -0.014, 0.048, 0.052);
    box(g, 0.04, 0.028, 0.012, redCap, 0.014, 0.048, 0.052);
    // horizontal horns sweeping out and slightly up
    for (const s of [-1, 1]) {
      box(g, 0.11, 0.055, 0.06, black, s * 0.105, 0.012, 0.02, 0, 0, s * 0.22);
      box(g, 0.06, 0.11, 0.065, black, s * 0.165, 0.062, 0.02, 0, 0, s * 0.52);
      // vertical grips with rounded caps
      cyl(g, 0.040, 0.040, 0.19, rubber, s * 0.205, 0.105, 0.02, 0, 0, 0, 18);
      cyl(g, 0.042, 0.035, 0.03, rubber, s * 0.205, 0.215, 0.02, 0, 0, 0, 18);
      cyl(g, 0.041, 0.043, 0.03, black, s * 0.205, 0.0, 0.02, 0, 0, 0, 18);
      // grip ribs
      for (let k = 0; k < 4; k++) {
        cyl(g, 0.0425, 0.0425, 0.008, knurl, s * 0.205, 0.045 + k * 0.035, 0.02, 0, 0, 0, 18);
      }
      // thumb buttons on the inboard face
      box(g, 0.02, 0.035, 0.03, darkMetal, s * 0.163, 0.15, 0.035);
      box(g, 0.012, 0.018, 0.012, redCap, s * 0.152, 0.185, 0.04);
      box(g, 0.012, 0.018, 0.012, white, s * 0.152, 0.145, 0.04);
      // trim hat
      box(g, 0.022, 0.012, 0.022, black, s * 0.158, 0.11, 0.04);
      // metal collar where the horn meets the hub
      cyl(g, 0.038, 0.038, 0.022, metal, s * 0.085, 0.012, 0.0, 0, 0, PI / 2, 16);
    }
    box(g, 0.05, 0.03, 0.012, white, 0, -0.035, 0.055);
    return g;
  }
  const yokeCapt = makeYoke("yoke.capt", -0.50);
  const yokeFO = makeYoke("yoke.FO", 0.50);

  // ================================================================ interior lights
  const amb = new THREE.PointLight(0xbfd8ff, 0.55, 4.5, 2);
  amb.position.set(0, 1.85, 0.25);
  root.add(amb);
  const floodL = new THREE.PointLight(0xffe6c2, 0.85, 3.4, 2);
  floodL.position.set(-0.5, 1.56, -0.35);
  root.add(floodL);
  const floodR = new THREE.PointLight(0xffe6c2, 0.85, 3.4, 2);
  floodR.position.set(0.5, 1.56, -0.35);
  root.add(floodR);
  const panelGlow = new THREE.PointLight(0x6bc8ff, 0.35, 2.2, 2);
  panelGlow.position.set(0, 1.25, -0.58);
  root.add(panelGlow);

  // ================================================================ defaults + state
  const initialState = {
    pitch: 0, bank: 0, speed: 0, alt: 0, vs: 0, heading: 0, aoa: 0, gload: 1,
    throttle: 0, n1: 21, n1L: 21, n1R: 21, egtL: 420, egtR: 420, n2L: 58, n2R: 58,
    flaps: true, gearDown: true, gear: true, brake: false, brakes: false, parked: false,
    ap: false, approach: false, stall: false, spoilers: false, stickX: 0, stickY: 0,
    mcpSpeed: 250, mcpHeading: 0, mcpAlt: 30000, mcpVS: 0, course: 0, fuelPct: 74, fuel: 0
  };

  let lastScreenTime = -10;
  let lastState = { ...initialState };

  function normalizeState(input = {}) {
    const s = { ...initialState, ...lastState, ...input };
    s.speed = Number.isFinite(s.speed) ? s.speed : 0;
    s.alt = Number.isFinite(s.alt) ? s.alt : 0;
    s.vs = Number.isFinite(s.vs) ? s.vs : 0;
    s.heading = ((s.heading % 360) + 360) % 360;
    // Engine values follow throttle/altitude when no per-engine data is given.
    const thr = Math.max(0, Math.min(1, (s.throttle ?? 0) / 100));
    if (input.n1 === undefined) {
      const base = 21 + thr * 79 + Math.min(2, s.alt / 20000) * 2;
      s.n1L = base; s.n1R = base;
    } else {
      s.n1L = s.n1R = s.n1;
    }
    s.egtL = s.egtR = 380 + (s.n1L - 18) * 6.2;
    s.n2L = s.n2R = 57 + (s.n1L - 18) * 0.42;
    s.gear = s.gearDown;
    s.brake = s.brakes || s.brake;
    s.parked = s.brake && s.speed < 3;
    s.spoilers = s.spoilers || (s.ground && s.brake);
    s.gload = s.gload ?? 1;
    s.stickX = s.stickX ?? 0;
    s.stickY = s.stickY ?? 0;
    // Autopilot bug defaults reflect the current flight state when the MCP has
    // no explicit target.
    if (input.mcpSpeed === undefined) s.mcpSpeed = Math.round(Math.max(140, Math.min(340, s.speed || 250)) / 5) * 5;
    if (input.mcpHeading === undefined) s.mcpHeading = Math.round(s.heading);
    if (input.mcpAlt === undefined) s.mcpAlt = Math.max(1000, Math.round(s.alt / 100) * 100 + (s.ap ? 0 : 0));
    if (input.course === undefined) s.course = s.mcpHeading;
    s.fuelPct = Math.max(8, Math.min(100, 78 - (s.throttle ?? 0) * 0.12));
    return s;
  }

  function update(input = {}) {
    const now = input.time ?? 0;
    const s = normalizeState(input);
    lastState = s;
    const force = lastScreenTime < 0 || input.forceScreens === true;
    if (force || now - lastScreenTime >= 0.1) {
      lastScreenTime = now;
      drawScreens(s, force, now);
      // update standby altimeters / attitude etc. through the live screen map
    }
  }

  // First paint (so screens are never blank, even before the first frame).
  update({ time: 0, forceScreens: true });

  function dispose() {
    const geos = new Set(), mats = new Set(), texs = new Set();
    root.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      list.forEach(m => {
        mats.add(m);
        if (m.map) texs.add(m.map);
      });
    });
    geos.forEach(g => g.dispose());
    mats.forEach(m => m.dispose());
    texs.forEach(t => t.dispose());
  }

  return {
    root,
    pilotEye: PILOT_EYE.clone(),
    glassMaterials,
    screens,
    update,
    dispose
  };
}
