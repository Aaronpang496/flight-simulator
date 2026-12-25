// Geometry and material helpers shared by the original procedural aircraft.
import * as THREE from "three";
import { makeCanvas, canvasTexture } from "./canvas.js";

export const PI = Math.PI;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function smooth(t) {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
}
export function rad(d) {
  return d * PI / 180;
}

export function makePalette() {
  const M = (color, roughness = 0.5, metalness = 0.15, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  return {
    white: M(0xe8edf0, 0.42, 0.18),
    offWhite: M(0xd5dde2, 0.5, 0.15),
    lightGray: M(0xaeb9c1, 0.48, 0.25),
    gray: M(0x77838c, 0.55, 0.3),
    midGray: M(0x55616b, 0.55, 0.35),
    darkGray: M(0x333d46, 0.62, 0.35),
    panel: M(0x28323c, 0.58, 0.38),
    panelDark: M(0x151c23, 0.62, 0.3),
    black: M(0x0c1117, 0.72, 0.2),
    rubber: M(0x1b2128, 0.9, 0.06),
    steel: M(0x9ba7b1, 0.27, 0.92),
    chrome: M(0xdce3e8, 0.14, 1),
    titanium: M(0x8a8378, 0.32, 0.86),
    copper: M(0xb87840, 0.3, 0.9),
    red: M(0xc22b2e, 0.42, 0.25),
    darkRed: M(0x6f1619, 0.5, 0.2),
    orange: M(0xe07b2f, 0.45, 0.2),
    yellow: M(0xe6b53a, 0.45, 0.25),
    green: M(0x2b9765, 0.45, 0.2),
    blue: M(0x1b6f9b, 0.42, 0.3),
    navy: M(0x0c2742, 0.4, 0.28),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x9fd4ee, roughness: 0.06, metalness: 0.05, transparent: true, opacity: 0.24,
      side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03
    }),
    tintedGlass: new THREE.MeshPhysicalMaterial({
      color: 0x304c61, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.46,
      side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03
    }),
    lampRed: new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2418, emissiveIntensity: 1.6, roughness: 0.25 }),
    lampGreen: new THREE.MeshStandardMaterial({ color: 0x4dff9a, emissive: 0x21ff7a, emissiveIntensity: 1.6, roughness: 0.25 }),
    lampWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: 0.2 }),
    lampAmber: new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8a00, emissiveIntensity: 1.7, roughness: 0.25 }),
    lampBlue: new THREE.MeshStandardMaterial({ color: 0x7cc8ff, emissive: 0x3b9eff, emissiveIntensity: 1.5, roughness: 0.25 })
  };
}

export function texMat(texture, { roughness = 0.38, metalness = 0.25, side = THREE.DoubleSide, color = 0xffffff, extra = {} } = {}) {
  return new THREE.MeshStandardMaterial({ map: texture, color, roughness, metalness, side, ...extra });
}

export function add(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export function box(parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return add(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
}

export function strut(parent, a, b, radius, material, seg = 8, radiusB = radius) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-5) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radiusB, radius, len, seg, 1), material);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
  return m;
}

export function tube(parent, points, radius, material, segments = 20, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => Array.isArray(p) ? V(...p) : p));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, radial, false), material);
  parent.add(m);
  return m;
}

// Closed airfoil contour helper: returns [{u, sign}], from trailing edge around
// the leading edge and back to the trailing edge. The duplicated TE point is
// intentional: it keeps a crisp, realistic trailing-edge crease.
export function airfoilContour(n = 14) {
  const out = [];
  for (let q = 0; q <= n; q++) {
    const u = 0.5 * (1 + Math.cos(PI * q / n));
    out.push({ u, sign: 1 });
  }
  for (let q = 1; q <= n; q++) {
    const u = 0.5 * (1 - Math.cos(PI * q / n));
    out.push({ u, sign: -1 });
  }
  return out;
}

export function airfoilThickness(u, t) {
  const x = clamp(u, 0, 1);
  return 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
}

function sampleSections(sections, t) {
  const n = sections.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const k = f - i;
  const a = sections[i], b = sections[i + 1];
  const out = {};
  for (const key of Object.keys(a)) {
    if (typeof a[key] === "number") out[key] = lerp(a[key], b[key], k);
  }
  return out;
}

// Span along X, chord along Z, thickness along Y. Nose is at zLE, TE at zLE+chord.
export function buildWingGeometry(sections, { side = 1, chordSeg = 14, spanSeg = 10, thickness = 0.12, flip = false } = {}) {
  const contour = airfoilContour(chordSeg);
  const cols = contour.length;
  const rows = spanSeg + 1;
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < rows; k++) {
    const tSpan = k / spanSeg;
    const s = sampleSections(sections, tSpan);
    const t = s.t ?? thickness;
    for (let j = 0; j < cols; j++) {
      const { u, sign } = contour[j];
      const half = airfoilThickness(u, t) * s.chord;
      const camber = s.camber ? s.camber * Math.sin(PI * u) : 0;
      pos.push(side * s.x, s.y + camber + sign * half, s.zLE + u * s.chord);
      uv.push(u, tSpan);
    }
  }
  for (let k = 0; k < rows - 1; k++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = k * cols + j, b = a + cols, c = b + 1, d = a + 1;
      if (side > 0) idx.push(a, b, d, b, c, d);
      else idx.push(a, d, b, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Span along Y, chord along Z, thickness along X. Nose at zLE.
export function buildVerticalGeometry(sections, { chordSeg = 12, spanSeg = 12, thickness = 0.09 } = {}) {
  const contour = airfoilContour(chordSeg);
  const cols = contour.length;
  const rows = spanSeg + 1;
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < rows; k++) {
    const tSpan = k / spanSeg;
    const s = sampleSections(sections, tSpan);
    const t = s.t ?? thickness;
    for (let j = 0; j < cols; j++) {
      const { u, sign } = contour[j];
      const half = airfoilThickness(u, t) * s.chord;
      pos.push(s.xOffset ? s.xOffset : 0, s.y, s.zLE + u * s.chord);
      pos[pos.length - 3] = sign * half + (s.xOffset || 0);
      uv.push(u, tSpan);
    }
  }
  for (let k = 0; k < rows - 1; k++) {
    for (let j = 0; j < cols - 1; j++) {
      const a = k * cols + j, b = a + cols, c = b + 1, d = a + 1;
      idx.push(a, d, b, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Fuselage-style loft around the Z axis. u=0 is the belly, .25 +X, .5 roof, .75 -X.
export function buildLoftGeometry(stations, radial = 40) {
  const pos = [], uv = [], idx = [];
  const rows = stations.length;
  for (let i = 0; i < rows; i++) {
    const s = stations[i];
    const rx = s.rx ?? s.r, ry = s.ry ?? s.r;
    const cy = s.cy ?? 0, cx = s.cx ?? 0;
    for (let j = 0; j <= radial; j++) {
      const a = -PI / 2 + (j / radial) * PI * 2;
      pos.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, s.z);
      uv.push(j / radial, i / (rows - 1));
    }
  }
  const cols = radial + 1;
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * cols + j, b = a + cols, c = b + 1, d = a + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Revolution around the Z axis. Profile is [{z, r}] in front-to-rear order.
export function buildRevolveZ(profile, radial = 40, { vStart = 0, vEnd = 1, phase = -PI / 2 } = {}) {
  const pos = [], uv = [], idx = [];
  const rows = profile.length;
  for (let i = 0; i < rows; i++) {
    const s = profile[i];
    for (let j = 0; j <= radial; j++) {
      const a = phase + (j / radial) * PI * 2;
      pos.push(Math.cos(a) * s.r, Math.sin(a) * s.r + (s.cy || 0), s.z);
      uv.push(j / radial, lerp(vStart, vEnd, i / (rows - 1)));
    }
  }
  const cols = radial + 1;
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * cols + j, b = a + cols, c = b + 1, d = a + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildDiscZ(radius, z, material, { segments = 48, flip = false } = {}) {
  const g = new THREE.CircleGeometry(radius, segments);
  if (flip) g.rotateY(PI);
  g.translate(0, 0, z);
  return g;
}

let glowTexture = null;
export function glowSprite(color = 0xffffff, size = 1, opacity = 0.9) {
  if (!glowTexture) {
    const c = makeCanvas(64, 64), x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,.8)");
    g.addColorStop(0.45, "rgba(255,255,255,.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    glowTexture = canvasTexture(c, { clamp: true });
  }
  const mat = new THREE.SpriteMaterial({
    map: glowTexture, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}

export function makeWheel(radius, width, P, { hubMat = null, bolts = 10 } = {}) {
  const g = new THREE.Group();
  const tubeR = width * 0.46;
  const ringR = Math.max(radius - tubeR, radius * 0.5);
  const tire = add(g, new THREE.TorusGeometry(ringR, tubeR, 12, 30), P.rubber, 0, 0, 0, 0, PI / 2, 0);
  tire.name = "tyre";
  // subtle tread ribs
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    add(g, new THREE.BoxGeometry(width * 0.8, radius * 0.055, radius * 0.11), P.black,
      0, Math.cos(a) * radius, Math.sin(a) * radius, a, 0, 0);
  }
  add(g, new THREE.CylinderGeometry(ringR * 0.86, ringR * 0.86, width * 0.76, 28), hubMat || P.steel, 0, 0, 0, 0, 0, PI / 2);
  add(g, new THREE.CylinderGeometry(ringR * 0.42, ringR * 0.5, width * 0.9, 22), P.gray, 0, 0, 0, 0, 0, PI / 2);
  add(g, new THREE.CylinderGeometry(ringR * 0.18, ringR * 0.18, width * 1.08, 16), P.chrome, 0, 0, 0, 0, 0, PI / 2);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < bolts; i++) {
      const a = (i / bolts) * PI * 2;
      add(g, new THREE.CylinderGeometry(radius * 0.035, radius * 0.035, width * 0.1, 6), P.panelDark,
        sx * width * 0.42, Math.cos(a) * ringR * 0.62, Math.sin(a) * ringR * 0.62, 0, 0, PI / 2);
    }
  }
  return g;
}

export function makeBladeAntenna(P, height = 0.55) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-height * 0.12, height);
  shape.lineTo(height * 0.1, height);
  shape.lineTo(height * 0.36, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  geo.translate(0, 0, -0.025);
  add(g, geo, P.white, 0, 0, 0);
  add(g, new THREE.BoxGeometry(height * 0.42, 0.06, 0.16), P.lightGray, height * 0.11, 0.02, 0);
  return g;
}

export function makeStaticWick(P, len = 0.45) {
  const g = new THREE.Group();
  strut(g, V(0, 0, 0), V(0, -len, len * 0.45), 0.018, P.black, 5);
  return g;
}

export function makeLamp(P, color, size = 0.12, glow = 1.1) {
  const g = new THREE.Group();
  const mat = color === "red" ? P.lampRed : color === "green" ? P.lampGreen : color === "amber" ? P.lampAmber : color === "blue" ? P.lampBlue : P.lampWhite;
  const bulb = add(g, new THREE.SphereGeometry(size, 12, 8), mat, 0, 0, 0);
  bulb.scale.set(1, 0.7, 1.2);
  const base = add(g, new THREE.CylinderGeometry(size * 0.85, size * 0.65, size * 0.7, 12), P.lightGray, 0, -size * 0.5, 0);
  base.rotation.x = PI / 2;
  const s = glowSprite(color === "red" ? 0xff3a2e : color === "green" ? 0x38ff8a : color === "amber" ? 0xffa52e : 0xd9f1ff, glow, 0.95);
  s.position.set(0, 0, 0.02);
  s.userData.isGlow = true;
  g.add(s);
  g.userData.lampMaterial = mat;
  g.userData.glow = s;
  return g;
}

// Tiny instanced screw dots for instrument panels (kept out of the way of text).
export function instancedBolts(parent, positions, radius, material) {
  const geo = new THREE.CylinderGeometry(radius, radius, radius * 0.8, 8);
  const inst = new THREE.InstancedMesh(geo, material, positions.length);
  const m = new THREE.Matrix4();
  positions.forEach((p, i) => {
    m.makeTranslation(p[0], p[1], p[2]);
    inst.setMatrixAt(i, m);
  });
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
  return inst;
}
