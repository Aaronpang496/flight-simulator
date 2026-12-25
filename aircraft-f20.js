// Original Skyline 20 "Tigershark" lightweight fighter. A procedural airframe
// with LERX, blended canopy, single afterburning engine and underwing stores.
import * as THREE from "three";
import {
  PI, V, add, box, strut, tube, texMat, buildLoftGeometry, buildWingGeometry,
  buildVerticalGeometry, buildRevolveZ, makeWheel, makeBladeAntenna, makeStaticWick,
  makeLamp, rad, clamp, lerp
} from "./aircraft-kit.js";

function buildCanopyFrame(P, pts, radius = 0.035) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 8, false), P.darkGray);
}

export function buildF20(P, tex) {
  const root = new THREE.Group();
  root.name = "Skyline 20 Tigershark original procedural model";
  const fanRoots = [], wheelSpinners = [];

  // ---------------------------------------------------------------- fuselage
  const fuselageMat = texMat(tex.fuselage, { roughness: 0.42, metalness: 0.32 });
  const fuselageStations = [
    { z: -7.42, rx: 0.02, ry: 0.02, cy: -0.03 },
    { z: -7.2, rx: 0.1, ry: 0.1, cy: -0.03 },
    { z: -6.8, rx: 0.24, ry: 0.25, cy: -0.02 },
    { z: -6.3, rx: 0.42, ry: 0.43, cy: 0.0 },
    { z: -5.75, rx: 0.58, ry: 0.58, cy: 0.02 },
    { z: -5.2, rx: 0.69, ry: 0.68, cy: 0.03 },
    { z: -4.82, rx: 0.75, ry: 0.66, cy: 0.02 },
    { z: -4.35, rx: 0.8, ry: 0.62, cy: 0.0 },
    { z: -3.8, rx: 0.84, ry: 0.63, cy: 0.01 },
    { z: -3.25, rx: 0.86, ry: 0.7, cy: 0.03 },
    { z: -2.5, rx: 0.87, ry: 0.8, cy: 0.05 },
    { z: -1.5, rx: 0.88, ry: 0.83, cy: 0.05 },
    { z: -0.3, rx: 0.88, ry: 0.85, cy: 0.04 },
    { z: 0.9, rx: 0.86, ry: 0.84, cy: 0.02 },
    { z: 2.1, rx: 0.82, ry: 0.82, cy: 0.0 },
    { z: 3.2, rx: 0.74, ry: 0.75, cy: 0.0 },
    { z: 4.2, rx: 0.63, ry: 0.65, cy: 0.02 },
    { z: 5.1, rx: 0.52, ry: 0.54, cy: 0.04 },
    { z: 5.85, rx: 0.43, ry: 0.45, cy: 0.05 },
    { z: 6.35, rx: 0.38, ry: 0.39, cy: 0.05 },
    { z: 6.5, rx: 0.36, ry: 0.36, cy: 0.05 }
  ];
  add(root, buildLoftGeometry(fuselageStations, 52), fuselageMat);
  // Nose radome seam ring and pitot boom
  add(root, new THREE.TorusGeometry(0.225, 0.014, 8, 32), P.darkGray, 0, -0.02, -6.82);
  strut(root, V(0, -0.03, -7.34), V(0, -0.03, -8.08), 0.024, P.steel, 8, 0.008);
  add(root, new THREE.CylinderGeometry(0.026, 0.026, 0.14, 10), P.chrome, 0, -0.03, -7.38, PI / 2, 0, 0);

  // ---------------------------------------------------------------- canopy & cockpit
  const canopyStations = [
    { z: -5.12, rx: 0.03, ry: 0.04, cy: 0.67 },
    { z: -4.85, rx: 0.25, ry: 0.23, cy: 0.67 },
    { z: -4.35, rx: 0.44, ry: 0.47, cy: 0.67 },
    { z: -3.82, rx: 0.51, ry: 0.58, cy: 0.67 },
    { z: -3.35, rx: 0.42, ry: 0.47, cy: 0.68 },
    { z: -3.0, rx: 0.11, ry: 0.14, cy: 0.69 }
  ];
  // Far-side inner shell gives the glass depth and a believable bubble shape
  add(root, buildLoftGeometry(canopyStations, 28), P.tintedGlass);
  // Canopy bow frames
  root.add(buildCanopyFrame(P, [[0, 0.7, -5.1], [0, 1.02, -4.62], [0, 1.235, -4.1], [0, 1.3, -3.75], [0, 1.22, -3.38], [0, 0.86, -3.02]], 0.032));
  for (const side of [-1, 1]) {
    root.add(buildCanopyFrame(P, [[side * 0.56, 0.67, -5.02], [side * 0.52, 0.88, -4.6], [side * 0.51, 1.0, -4.1], [side * 0.5, 1.0, -3.72], [side * 0.43, 0.86, -3.3], [side * 0.2, 0.71, -3.02]], 0.034));
    // canopy arch
    root.add(buildCanopyFrame(P, [[side * 0.515, 0.69, -3.82], [side * 0.47, 0.96, -3.82], [side * 0.28, 1.19, -3.82], [0, 1.285, -3.8]], 0.03));
    root.add(buildCanopyFrame(P, [[side * 0.53, 0.72, -4.55], [side * 0.44, 0.93, -4.55], [side * 0.2, 1.07, -4.55]], 0.024));
  }
  // Cockpit tub, glareshield and side consoles
  box(root, 0.86, 0.06, 2.0, P.panelDark, 0, 0.64, -3.95);
  const glare = box(root, 0.78, 0.2, 0.52, P.panel, 0, 0.93, -4.48, rad(-16), 0, 0);
  box(root, 0.72, 0.06, 0.1, P.panelDark, 0, 1.02, -4.28, rad(-16), 0, 0);
  for (const side of [-1, 1]) {
    box(root, 0.16, 0.14, 1.5, P.panel, side * 0.38, 0.7, -3.85, 0, 0, side * rad(8));
    box(root, 0.23, 0.04, 0.66, P.panelDark, side * 0.3, 0.62, -3.8);
  }
  // Instrument MFD glow panels (emissive only, clearly visible through the canopy)
  const mfdMat = new THREE.MeshStandardMaterial({ color: 0x0b2220, emissive: 0x18b78a, emissiveIntensity: 0.85, roughness: 0.4 });
  const mfdMatAmber = new THREE.MeshStandardMaterial({ color: 0x241b08, emissive: 0xe8a52c, emissiveIntensity: 0.7, roughness: 0.4 });
  add(root, new THREE.PlaneGeometry(0.2, 0.17), mfdMat, -0.14, 1.0, -4.265, rad(-16), 0, 0);
  add(root, new THREE.PlaneGeometry(0.2, 0.17), mfdMatAmber, 0.14, 1.0, -4.265, rad(-16), 0, 0);
  add(root, new THREE.PlaneGeometry(0.17, 0.12), mfdMat, 0.0, 1.085, -4.2, rad(-16), 0, 0);
  // Ejection seat with headbox, rails and harness
  box(root, 0.36, 0.1, 0.44, P.panelDark, 0, 0.72, -3.72);
  box(root, 0.38, 0.68, 0.12, P.panelDark, 0, 1.02, -3.48, rad(-14), 0, 0);
  box(root, 0.3, 0.22, 0.17, P.panel, 0, 1.3, -3.5, rad(-10), 0, 0);
  box(root, 0.38, 0.05, 0.08, P.yellow, 0, 1.45, -3.54, rad(-10), 0, 0);
  for (const side of [-1, 1]) {
    box(root, 0.05, 0.06, 0.55, P.steel, side * 0.24, 0.78, -3.68);
    tube(root, [[side * 0.15, 1.29, -3.42], [side * 0.13, 1.05, -3.36], [side * 0.06, 0.82, -3.5]], 0.015, P.black, 10, 5);
  }
  // HUD combiner glass
  add(root, new THREE.PlaneGeometry(0.28, 0.24), new THREE.MeshPhysicalMaterial({
    color: 0x8fe4c9, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false
  }), 0, 1.22, -4.2, rad(-20), 0, 0);
  box(root, 0.3, 0.035, 0.04, P.darkGray, 0, 1.1, -4.24);

  // ---------------------------------------------------------------- LERX and wings
  const lerxMat = new THREE.MeshStandardMaterial({ color: 0x8d9aa4, roughness: 0.5, metalness: 0.36, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    add(root, buildWingGeometry([
      { x: 0.7, y: 0.08, zLE: -4.75, chord: 2.15, t: 0.04 },
      { x: 0.95, y: 0.08, zLE: -3.9, chord: 2.6, t: 0.045 },
      { x: 1.35, y: 0.07, zLE: -2.65, chord: 3.2, t: 0.055 },
      { x: 1.85, y: 0.05, zLE: -1.75, chord: 3.7, t: 0.06 }
    ], { side, chordSeg: 10, spanSeg: 8 }), lerxMat);
  }
  const wingSections = [
    { x: 0.62, y: -0.05, zLE: -2.2, chord: 5.55, t: 0.065, camber: -0.015 },
    { x: 1.15, y: -0.03, zLE: -1.35, chord: 4.95, t: 0.065, camber: -0.015 },
    { x: 1.9, y: 0.0, zLE: -0.35, chord: 4.15, t: 0.066, camber: -0.012 },
    { x: 2.75, y: 0.03, zLE: 0.55, chord: 3.35, t: 0.068, camber: -0.01 },
    { x: 3.55, y: 0.07, zLE: 1.35, chord: 2.45, t: 0.068, camber: -0.008 },
    { x: 4.22, y: 0.11, zLE: 2.02, chord: 1.42, t: 0.06, camber: -0.006 }
  ];
  const wingMat = texMat(tex.wing, { roughness: 0.44, metalness: 0.38 });
  for (const side of [-1, 1]) {
    add(root, buildWingGeometry(wingSections, { side, chordSeg: 18, spanSeg: 22 }), wingMat);

    // Boundary-layer bleed slots and walkway anti-slip strips near the root
    for (const z of [-1.2, -0.6, 0.0]) {
      box(root, 0.5, 0.025, 0.08, P.black, side * 1.1, 0.085, z, 0, side * rad(-14), 0);
    }
    // Wingtip launch rail + original generic short-range missile
    box(root, 0.09, 0.1, 2.7, P.midGray, side * 4.36, 0.14, 0.95);
    const missile = new THREE.Group();
    missile.position.set(side * 4.46, 0.17, 0.7);
    root.add(missile);
    add(missile, new THREE.CylinderGeometry(0.075, 0.075, 2.45, 18), P.white, 0, 0, 0.25, PI / 2, 0, 0);
    add(missile, new THREE.ConeGeometry(0.075, 0.36, 18), P.white, 0, 0, -1.15, -PI / 2, 0, 0);
    add(missile, new THREE.SphereGeometry(0.076, 16, 10), P.tintedGlass, 0, 0, -1.3).scale.z = 1.45;
    add(missile, new THREE.CylinderGeometry(0.078, 0.078, 0.08, 18), P.yellow, 0, 0, -0.7, PI / 2, 0, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4;
      const fin = box(missile, 0.035, 0.3, 0.42, P.lightGray,
        Math.cos(a) * 0.16, Math.sin(a) * 0.16, 1.15, 0, 0, a - PI / 2);
      fin.rotation.y = 0;
    }
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + PI / 4;
      box(missile, 0.025, 0.16, 0.28, P.lightGray, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.5, 0, 0, a - PI / 2);
    }
    // Diligent detail: umbilical connector and rail hangers
    box(missile, 0.06, 0.05, 0.16, P.copper, 0, 0.08, 0.35);
    box(root, 0.06, 0.12, 0.22, P.midGray, side * 4.36, 0.2, 0.2);
    box(root, 0.06, 0.12, 0.22, P.midGray, side * 4.36, 0.2, 1.65);

    // Underwing pylon and drop tank
    const tankX = side * 2.45;
    box(root, 0.11, 0.36, 1.25, P.lightGray, tankX, -0.22, 0.55, rad(2), 0, 0);
    const tank = new THREE.Group();
    tank.position.set(tankX, -0.55, 0.5);
    root.add(tank);
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xc4ccd1, roughness: 0.42, metalness: 0.42 });
    add(tank, buildRevolveZ([
      { z: -1.35, r: 0.02 }, { z: -1.2, r: 0.1 }, { z: -0.95, r: 0.21 },
      { z: -0.55, r: 0.275 }, { z: 0.1, r: 0.29 }, { z: 0.7, r: 0.26 },
      { z: 1.1, r: 0.17 }, { z: 1.34, r: 0.035 }
    ], 28), tankMat);
    add(tank, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), P.steel, 0, 0.0, 0.05);
    for (let i = 0; i < 3; i++) {
      const a = i * PI * 2 / 3 + PI / 6;
      box(tank, 0.025, 0.24, 0.3, tankMat, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 1.08, 0, 0, a - PI / 2);
    }
    add(tank, new THREE.CylinderGeometry(0.29, 0.29, 0.06, 28), P.darkGray, 0, 0, -0.2, PI / 2, 0, 0);
    add(tank, new THREE.CylinderGeometry(0.285, 0.285, 0.03, 28), P.orange, 0, 0, -0.46, PI / 2, 0, 0);

    // Static wicks and wingtip nav/strobe
    for (const [x, z, y] of [[3.4, 3.85, 0.05], [3.95, 3.5, 0.09]]) {
      const wk = makeStaticWick(P, 0.3);
      wk.position.set(side * x, y, z);
      root.add(wk);
    }
    const nav = makeLamp(P, side < 0 ? "red" : "green", 0.07, 0.85);
    nav.position.set(side * 4.33, 0.16, 2.95);
    root.add(nav);
    const strobe = makeLamp(P, "white", 0.06, 1.0);
    strobe.position.set(side * 4.33, 0.2, 3.28);
    root.add(strobe);
  }

  // ---------------------------------------------------------------- intakes
  const intakeMat = new THREE.MeshStandardMaterial({ color: 0x84919b, roughness: 0.48, metalness: 0.4, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const intake = new THREE.Group();
    intake.position.set(side * 1.02, -0.08, -2.35);
    root.add(intake);
    add(intake, buildRevolveZ([
      { z: -0.85, r: 0.34 }, { z: -0.88, r: 0.4 }, { z: -0.72, r: 0.44 },
      { z: -0.2, r: 0.45 }, { z: 0.8, r: 0.43 }, { z: 1.55, r: 0.34 }, { z: 1.75, r: 0.24 }
    ], 32), intakeMat);
    add(intake, new THREE.TorusGeometry(0.37, 0.035, 10, 32), P.lightGray, 0, 0, -0.87);
    add(intake, new THREE.CircleGeometry(0.36, 32), P.black, 0, 0, -0.865, 0, PI, 0);
    // Inlet guide vanes
    for (const yy of [-0.13, 0, 0.13]) {
      box(intake, 0.62, 0.025, 0.04, P.darkGray, 0, yy, -0.88);
    }
    // Splitter plate between fuselage and intake
    box(root, 0.06, 0.58, 2.1, P.gray, side * 0.67, -0.1, -2.25, 0, 0, side * rad(-12));
    // Intake ramp seam
    add(intake, new THREE.TorusGeometry(0.452, 0.015, 8, 32), P.panelDark, 0, 0, -0.25);
  }

  // ---------------------------------------------------------------- tail
  const finMat = texMat(tex.fin, { roughness: 0.42, metalness: 0.35 });
  const finSections = [
    { y: 0.45, zLE: 3.05, chord: 4.45, t: 0.075 },
    { y: 1.4, zLE: 3.75, chord: 3.85, t: 0.075 },
    { y: 2.5, zLE: 4.7, chord: 3.1, t: 0.07 },
    { y: 3.5, zLE: 5.65, chord: 2.38, t: 0.065 },
    { y: 4.25, zLE: 6.32, chord: 1.82, t: 0.06 }
  ];
  add(root, buildVerticalGeometry(finSections, { chordSeg: 16, spanSeg: 20 }), finMat);
  // Dorsal spine blending fin into fuselage
  add(root, new THREE.BoxGeometry(0.22, 0.75, 3.3), finMat, 0, 0.85, 3.55, rad(-26), 0, 0);
  add(root, new THREE.SphereGeometry(1, 20, 12), finMat, 0, 0.56, 6.72).scale.set(0.2, 0.22, 1.55);
  // Rudder
  const rudderMat = new THREE.MeshStandardMaterial({ color: 0x7b8994, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const rudderPivot = new THREE.Group();
  rudderPivot.name = "rudder-pivot";
  rudderPivot.position.set(0, 0, 6.85);
  root.add(rudderPivot);
  const rudderGeo = buildVerticalGeometry([
    { y: 0.8, zLE: 6.78, chord: 0.86, t: 0.055 },
    { y: 2.5, zLE: 6.92, chord: 0.92, t: 0.055 },
    { y: 4.12, zLE: 7.35, chord: 0.82, t: 0.05 }
  ], { chordSeg: 8, spanSeg: 12 });
  rudderGeo.translate(0, 0, -6.85);
  add(rudderPivot, rudderGeo, rudderMat);
  const tailLight = makeLamp(P, "white", 0.065, 0.75);
  tailLight.position.set(0, 3.68, 8.23);
  root.add(tailLight);

  // All-moving stabilators, animated with the longitudinal stick
  const stabPivot = new THREE.Group();
  stabPivot.position.set(0, 0.12, 5.35);
  root.add(stabPivot);
  const stabSections = [
    { x: 0.3, y: 0.0, zLE: 4.9, chord: 2.35, t: 0.07 },
    { x: 1.0, y: 0.02, zLE: 5.18, chord: 2.02, t: 0.068 },
    { x: 1.8, y: 0.04, zLE: 5.62, chord: 1.55, t: 0.064 },
    { x: 2.55, y: 0.05, zLE: 6.08, chord: 1.05, t: 0.058 }
  ];
  for (const side of [-1, 1]) {
    const g = buildWingGeometry(stabSections, { side, chordSeg: 14, spanSeg: 12 });
    g.translate(0, -0.12, -5.35);
    add(stabPivot, g, wingMat);
  }
  // Ventral fins
  for (const side of [-1, 1]) {
    const vf = box(root, 0.07, 0.75, 1.45, finMat, side * 0.72, -0.55, 5.2, rad(24), 0, side * rad(-22));
    box(root, 0.085, 0.1, 1.2, P.steel, side * 0.72, -0.9, 5.4, rad(24), 0, side * rad(-22));
  }

  // ---------------------------------------------------------------- engine
  const engine = new THREE.Group();
  engine.position.set(0, 0.05, 6.25);
  root.add(engine);
  const nozzleMat = texMat(tex.nozzle, { roughness: 0.35, metalness: 0.86 });
  add(engine, buildRevolveZ([
    { z: -0.4, r: 0.4 }, { z: -0.55, r: 0.52 }, { z: -0.3, r: 0.58 },
    { z: 0.25, r: 0.58 }, { z: 0.9, r: 0.53 }, { z: 1.55, r: 0.47 }, { z: 1.85, r: 0.44 }
  ], 44, { vStart: 0, vEnd: 1 }), nozzleMat);
  // Individual convergent-divergent petals
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2;
    const group = new THREE.Group();
    group.rotation.z = a;
    const petal = box(group, 0.15, 0.055, 0.78, P.titanium, 0, 0.53, 1.15, rad(7), 0, 0);
    petal.scale.set(1.0, 1, 1);
    engine.add(group);
    box(group, 0.035, 0.035, 0.5, P.steel, 0, 0.59, 0.55);
  }
  add(engine, new THREE.TorusGeometry(0.59, 0.035, 10, 44), P.darkGray, 0, 0, -0.02);
  add(engine, new THREE.TorusGeometry(0.555, 0.022, 8, 44), P.steel, 0, 0, 0.35);
  add(engine, new THREE.TorusGeometry(0.45, 0.024, 8, 44), P.titanium, 0, 0, 1.82);
  // Inner liner and flame holder
  add(engine, buildRevolveZ([
    { z: 0.3, r: 0.5 }, { z: 1.2, r: 0.43 }, { z: 1.82, r: 0.4 }
  ], 36), new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.42, metalness: 0.8, side: THREE.DoubleSide }));
  add(engine, new THREE.CircleGeometry(0.4, 36), P.black, 0, 0, 0.55, 0, PI, 0);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffb04a, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide
  });
  const flame = add(engine, new THREE.ConeGeometry(0.38, 5.4, 22, 1, true), flameMat, 0, 0, 3.2, PI / 2, 0, 0);
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff1c9, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const flameCore = add(engine, new THREE.ConeGeometry(0.2, 3.2, 18, 1, true), flameCoreMat, 0, 0, 2.55, PI / 2, 0, 0);
  const shockDiamonds = [];
  for (let i = 0; i < 4; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x9fc7ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    const d = add(engine, new THREE.SphereGeometry(0.13 - i * 0.018, 14, 8), mat, 0, 0, 2.3 + i * 0.7);
    d.scale.set(1, 1, 2.2);
    shockDiamonds.push(d);
  }
  const heat = new THREE.MeshStandardMaterial({ color: 0x2a1a0d, emissive: 0xff6a18, emissiveIntensity: 0.08, roughness: 0.45, side: THREE.DoubleSide });
  add(engine, new THREE.CircleGeometry(0.39, 32), heat, 0, 0, 1.6);

  // ---------------------------------------------------------------- landing gear
  const gearNose = new THREE.Group();
  gearNose.position.set(0, -1.05, -5.55);
  root.add(gearNose);
  strut(root, V(0, -0.68, -5.55), V(0, -1.08, -5.55), 0.075, P.lightGray, 10);
  strut(gearNose, V(0, 0, 0), V(0, -0.52, 0.03), 0.07, P.lightGray, 12, 0.06);
  strut(gearNose, V(0, -0.48, 0.03), V(0, -1.18, 0.09), 0.048, P.chrome, 12);
  strut(gearNose, V(0, -0.3, 0), V(0, -0.68, 0.2), 0.034, P.steel, 8);
  strut(gearNose, V(0, -0.68, 0.2), V(0, -1.04, 0.08), 0.032, P.steel, 8);
  strut(gearNose, V(0, -0.08, 0.7), V(0, -0.72, 0.08), 0.044, P.lightGray, 10);
  add(gearNose, new THREE.CylinderGeometry(0.043, 0.043, 0.38, 12), P.steel, 0, -1.18, 0.09, 0, 0, PI / 2);
  for (const side of [-1, 1]) {
    const w = makeWheel(0.32, 0.2, P, { bolts: 8 });
    w.position.set(side * 0.17, -1.18, 0.09);
    gearNose.add(w);
    wheelSpinners.push({ wheel: w, radius: 0.32 });
    strut(gearNose, V(0, -1.03, 0.09), V(side * 0.15, -0.98, 0.09), 0.028, P.steel, 8);
  }
  const noseLight = makeLamp(P, "white", 0.055, 0.65);
  noseLight.position.set(0, -0.86, -0.11);
  gearNose.add(noseLight);
  const noseDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.1, -0.9, -5.6);
    box(hinge, 0.34, 0.05, 1.3, fuselageMat, side * 0.18, -0.02, 0.16);
    box(hinge, 0.025, 0.07, 0.9, P.lightGray, side * 0.02, -0.04, 0.16);
    strut(hinge, V(side * 0.04, 0, -0.2), V(side * 0.2, -0.14, 0.38), 0.024, P.chrome, 8);
    root.add(hinge);
    noseDoors.push({ hinge, side });
  }

  const mains = [];
  for (const side of [-1, 1]) {
    const gear = new THREE.Group();
    gear.position.set(side * 1.12, -0.72, 1.45);
    root.add(gear);
    const ox = side * 0.15;
    strut(gear, V(0, 0, 0), V(ox * 0.5, -0.64, 0.1), 0.085, P.lightGray, 12, 0.075);
    strut(gear, V(ox * 0.5, -0.6, 0.1), V(ox, -1.36, 0.16), 0.058, P.chrome, 12);
    strut(gear, V(ox * 0.5, -0.58, -0.08), V(ox * 0.8, -0.98, -0.26), 0.036, P.steel, 8);
    strut(gear, V(ox * 0.8, -0.98, -0.26), V(ox, -1.28, -0.04), 0.033, P.steel, 8);
    strut(gear, V(0, -0.1, 0), V(side * 0.75, -0.9, 0.15), 0.05, P.lightGray, 10);
    strut(gear, V(0, -0.04, 0.75), V(ox, -0.95, 0.15), 0.045, P.lightGray, 10);
    tube(gear, [[side * 0.09, -0.08, 0.03], [side * 0.13, -0.6, 0.07], [side * 0.16, -1.1, 0.12]], 0.02, P.black, 16, 5);
    box(gear, 0.26, 0.11, 0.48, P.midGray, ox, -1.38, 0.16);
    const w = makeWheel(0.4, 0.28, P, { bolts: 8 });
    w.position.set(ox + side * 0.14, -1.38, 0.16);
    gear.add(w);
    wheelSpinners.push({ wheel: w, radius: 0.4 });
    add(gear, new THREE.CylinderGeometry(0.18, 0.18, 0.1, 20), P.titanium, ox - side * 0.02, -1.38, 0.16, 0, 0, PI / 2);
    add(gear, new THREE.CylinderGeometry(0.12, 0.12, 0.14, 16), P.steel, ox - side * 0.12, -1.38, 0.16, 0, 0, PI / 2);
    mains.push({ gear, side });
  }
  const mainDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.82, -0.8, 1.36);
    box(hinge, 0.48, 0.05, 1.55, fuselageMat, side * 0.24, -0.02, 0.05);
    add(hinge, new THREE.CylinderGeometry(0.03, 0.03, 1.25, 8), P.steel, side * 0.02, 0, 0.05, PI / 2, 0, 0);
    strut(hinge, V(side * 0.04, 0, -0.25), V(side * 0.28, -0.14, 0.3), 0.026, P.chrome, 8);
    root.add(hinge);
    mainDoors.push({ hinge, side });
  }

  // ---------------------------------------------------------------- smaller details
  const topBeacon = makeLamp(P, "red", 0.065, 0.95);
  topBeacon.position.set(0, 0.9, 1.0);
  root.add(topBeacon);
  const bellyBeacon = makeLamp(P, "red", 0.065, 0.85);
  bellyBeacon.position.set(0, -0.82, 2.2);
  root.add(bellyBeacon);
  for (const [z, h, top] of [[-3.2, 0.32, 1], [-1.8, 0.26, -1], [4.15, 0.3, 1]]) {
    const a = makeBladeAntenna(P, h);
    a.position.set(0, top > 0 ? (z < -2.5 ? 0.64 : 0.88) : -0.64, z);
    if (top < 0) a.rotation.x = PI;
    root.add(a);
  }
  // Gun port, gun-gas vents and sensor windows on the nose
  for (const side of [-1, 1]) {
    add(root, new THREE.BoxGeometry(0.06, 0.08, 0.35), P.black, side * 0.58, 0.35, -5.0);
    add(root, new THREE.BoxGeometry(0.035, 0.035, 0.12), P.steel, side * 0.615, 0.35, -5.25);
    for (const z of [-4.75, -4.55, -4.35]) {
      add(root, new THREE.BoxGeometry(0.035, 0.035, 0.1), P.panelDark, side * 0.6, 0.35, z);
    }
    add(root, new THREE.BoxGeometry(0.035, 0.075, 0.21), P.steel, side * 0.63, -0.28, -5.6);
    add(root, new THREE.SphereGeometry(0.045, 10, 8), P.tintedGlass, side * 0.55, -0.22, -6.25);
  }
  add(root, new THREE.CylinderGeometry(0.085, 0.085, 0.035, 18), P.steel, 0, 0.55, -2.75, rad(8), 0, 0);
  // In-flight refuelling receptacle door and formation light strips
  box(root, 0.3, 0.035, 0.46, P.lightGray, 0, 0.9, -2.4);
  for (const side of [-1, 1]) {
    box(root, 0.025, 0.035, 0.7, new THREE.MeshStandardMaterial({ color: 0x7fa891, emissive: 0x2f8b69, emissiveIntensity: 0.35 }), side * 0.862, 0.3, 2.6);
  }
  // Tail hook / arrestor stinger housing
  box(root, 0.12, 0.1, 1.2, P.darkGray, 0, -0.36, 5.55, rad(-8), 0, 0);

  // ---------------------------------------------------------------- animation
  const flameBase = flame.scale.clone();
  function setGear(g) {
    const v = clamp(g, 0, 1);
    const down = v > 0.025;
    gearNose.visible = down;
    gearNose.rotation.x = (1 - v) * 1.42;
    gearNose.scale.setScalar(0.58 + 0.42 * v);
    noseDoors.forEach(({ hinge, side }) => { hinge.rotation.z = side * (0.95 - v * 0.95); });
    mains.forEach(({ gear, side }) => {
      gear.visible = down;
      gear.rotation.z = -side * (1 - v) * 1.2;
      gear.scale.setScalar(0.6 + 0.4 * v);
    });
    mainDoors.forEach(({ hinge, side }) => {
      hinge.rotation.z = side * (v - 1) * 1.25;
      hinge.visible = v < 0.985;
    });
  }
  function setFlaps() { /* fighter uses flaperons; not separately articulated here */ }
  let lastT = null;
  function update(state = {}) {
    const t = state.time ?? 0;
    const dt = lastT === null ? 0 : clamp(t - lastT, 0, 0.25);
    lastT = t;
    const thr = clamp((state.throttle ?? 0) / 100, 0, 1);
    // Tyres roll at ground speed (metres per second) and stop when parked
    const gs = Math.max(0, state.speed ?? 0);
    wheelSpinners.forEach(({ wheel, radius }) => { wheel.rotation.x -= dt * gs / radius; });
    // Rudder follows lateral stick / rudder input
    rudderPivot.rotation.y = clamp(state.stickX ?? 0, -1, 1) * rad(24);
    // All-moving stabilator follows the pitch command
    stabPivot.rotation.x = -(state.stickY ?? 0) * 0.25;
    // Beacons
    const ph = t % 1.05;
    const pulse = ph < 0.065 || (ph > 0.16 && ph < 0.225) ? 1 : 0.06;
    for (const lamp of [topBeacon, bellyBeacon]) {
      lamp.userData.lampMaterial.emissiveIntensity = 1.2 * pulse + 0.1;
      lamp.userData.glow.material.opacity = 0.2 + 0.8 * pulse;
    }
    // Afterburner: flickering flame appears above 55% throttle
    const ab = clamp((thr - 0.5) * 2.2, 0, 1);
    const flicker = 0.92 + 0.08 * Math.sin(t * 47) + 0.04 * Math.sin(t * 73.3);
    flame.visible = flameCore.visible = ab > 0.02;
    flame.scale.set(flicker, flicker, Math.max(0.25, ab) * flicker);
    flameCore.scale.set(flicker, flicker, Math.max(0.2, ab) * 0.85);
    flameMat.opacity = 0.18 + ab * 0.58;
    flameCoreMat.opacity = 0.2 + ab * 0.72;
    flameMat.color.setHex(ab > 0.75 ? 0xffb04a : 0xff8238);
    shockDiamonds.forEach((d, i) => {
      d.visible = ab > 0.35 + i * 0.1;
      d.material.opacity = (0.15 + 0.55 * ab) * (0.8 + 0.2 * Math.sin(t * 30 + i));
      d.scale.z = 1.8 + ab * 1.4;
    });
    heat.emissiveIntensity = 0.08 + thr * 2.1;
  }
  setGear(1);
  update({ time: 0, throttle: 0 });
  return { root, setGear, setFlaps, update };
}
