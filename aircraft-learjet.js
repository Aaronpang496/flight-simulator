// Original Skyline 60-style business jet with tip tanks, T-tail and rear
// fuselage engines. All geometry and textures are generated in this project.
import * as THREE from "three";
import {
  PI, V, add, box, strut, tube, texMat, buildLoftGeometry, buildWingGeometry,
  buildVerticalGeometry, buildRevolveZ, makeWheel, makeBladeAntenna, makeStaticWick,
  makeLamp, rad, clamp, lerp
} from "./aircraft-kit.js";

export function buildLearjet(P, tex) {
  const root = new THREE.Group();
  root.name = "Skyline 60 original procedural model";
  const fanRoots = [], wheelSpinners = [];

  // ---------------------------------------------------------------- fuselage
  const stations = [
    [-8.98, 0.03, -0.05], [-8.8, 0.15, -0.04], [-8.5, 0.3, -0.03],
    [-8.05, 0.5, -0.02], [-7.4, 0.69, -0.01], [-6.5, 0.8, 0],
    [-5.2, 0.86, 0], [-3.0, 0.86, 0], [0, 0.86, 0], [2.5, 0.85, 0],
    [4.2, 0.83, 0.05], [5.3, 0.77, 0.12], [6.3, 0.67, 0.2],
    [7.2, 0.54, 0.3], [8.0, 0.38, 0.4], [8.6, 0.2, 0.5], [8.95, 0.04, 0.55]
  ].map(([z, r, cy]) => ({ z, r, cy, rx: r, ry: r * 1.08 }));
  const fuselageMat = texMat(tex.fuselage, { roughness: 0.3, metalness: 0.32 });
  add(root, buildLoftGeometry(stations, 52), fuselageMat);

  // Tail cone and APU exhaust
  add(root, new THREE.CylinderGeometry(0.12, 0.15, 0.48, 20), P.titanium, 0, 0.56, 9.0, PI / 2, 0, 0);
  add(root, new THREE.CircleGeometry(0.105, 20), P.black, 0, 0.56, 9.26, 0, PI, 0);
  // Belly wing root fairings
  const rootFair = add(root, new THREE.SphereGeometry(1, 30, 16), P.offWhite, 0, -0.67, 0.1);
  rootFair.scale.set(1.02, 0.3, 3.4);

  // ---------------------------------------------------------------- wings
  const wingSections = [
    { x: 0.55, y: -0.22, zLE: -1.7, chord: 4.0, t: 0.13, camber: -0.02 },
    { x: 1.9, y: -0.13, zLE: -1.2, chord: 3.65, t: 0.125, camber: -0.02 },
    { x: 3.4, y: 0.0, zLE: -0.45, chord: 3.2, t: 0.12, camber: -0.02 },
    { x: 5.2, y: 0.2, zLE: 0.62, chord: 2.62, t: 0.11, camber: -0.015 },
    { x: 6.9, y: 0.42, zLE: 1.62, chord: 2.02, t: 0.1, camber: -0.012 },
    { x: 8.05, y: 0.58, zLE: 2.35, chord: 1.62, t: 0.095, camber: -0.01 }
  ];
  const wingMat = texMat(tex.wing, { roughness: 0.36, metalness: 0.46 });
  for (const side of [-1, 1]) {
    add(root, buildWingGeometry(wingSections, { side, chordSeg: 18, spanSeg: 22 }), wingMat);

    // Tip tank: blended, pointed at both ends, painted with its own panel map
    const tank = new THREE.Group();
    tank.position.set(side * 8.5, 0.6, 2.85);
    root.add(tank);
    add(tank, buildRevolveZ([
      { z: -1.72, r: 0.02 }, { z: -1.55, r: 0.13 }, { z: -1.25, r: 0.25 },
      { z: -0.85, r: 0.33 }, { z: -0.2, r: 0.37 }, { z: 0.55, r: 0.37 },
      { z: 1.05, r: 0.31 }, { z: 1.42, r: 0.2 }, { z: 1.68, r: 0.03 }
    ], 36), texMat(tex.tank, { roughness: 0.32, metalness: 0.38 }));
    // fuel cap, static wick and tip light
    add(tank, new THREE.CylinderGeometry(0.07, 0.07, 0.045, 14), P.steel, 0, 0.36, 0.1);
    const wick = makeStaticWick(P, 0.38);
    wick.position.set(0, -0.03, 1.58);
    tank.add(wick);
    const tipLight = makeLamp(P, side < 0 ? "red" : "green", 0.075, 0.8);
    tipLight.position.set(0, 0.03, -1.68);
    tank.add(tipLight);

    // Swept winglet rising from the tip tank junction
    const wlMat = new THREE.MeshStandardMaterial({ color: 0x19232e, roughness: 0.34, metalness: 0.42, side: THREE.DoubleSide });
    const wl = buildVerticalGeometry([
      { y: 0, zLE: 2.95, chord: 1.22, t: 0.085, xOffset: side * 8.42 },
      { y: 0.95, zLE: 3.35, chord: 0.86, t: 0.075, xOffset: side * 8.55 },
      { y: 1.75, zLE: 3.82, chord: 0.5, t: 0.065, xOffset: side * 8.65 }
    ], { chordSeg: 12, spanSeg: 8 });
    add(root, wl, wlMat).position.y = 0.62;
    add(root, new THREE.BoxGeometry(0.065, 0.1, 0.45), P.orange, side * 8.65, 2.44, 4.06);
    // Strobes at tip
    const strobe = makeLamp(P, "white", 0.06, 1.05);
    strobe.position.set(side * 8.65, 2.38, 4.12);
    root.add(strobe);
    // De-icing boot leading edge (thin dark strip mesh)
    const bootPoints = wingSections.map(s => V(side * (s.x + 0.035), s.y - 0.002, s.zLE + 0.012));
    const bootCurve = new THREE.CatmullRomCurve3(bootPoints);
    add(root, new THREE.TubeGeometry(bootCurve, 28, 0.055, 6, false), P.rubber);
    // More static wicks on the trailing edge
    for (const [x, y, z] of [[4.1, 0.1, 3.0], [6.1, 0.36, 3.75]]) {
      const wk = makeStaticWick(P, 0.3);
      wk.position.set(side * x, y, z);
      root.add(wk);
    }
  }

  // Electrically actuated flaps on the trailing edge
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.2, 3.15);
  root.add(flapPivot);
  const flapSections = [
    { x: 0.7, y: -0.23, zLE: 1.42, chord: 0.94, t: 0.065 },
    { x: 1.9, y: -0.14, zLE: 1.5, chord: 0.9, t: 0.065 },
    { x: 3.4, y: 0.0, zLE: 1.76, chord: 0.86, t: 0.06 },
    { x: 5.2, y: 0.2, zLE: 2.3, chord: 0.74, t: 0.06 },
    { x: 6.8, y: 0.42, zLE: 2.9, chord: 0.6, t: 0.055 }
  ];
  for (const side of [-1, 1]) {
    const g = buildWingGeometry(flapSections, { side, chordSeg: 8, spanSeg: 12 });
    g.translate(0, -0.2, -3.15);
    add(flapPivot, g, P.lightGray);
  }

  // ---------------------------------------------------------------- T-tail
  const finMat = texMat(tex.fin, { roughness: 0.34, metalness: 0.38 });
  const finSections = [
    { y: 0.55, zLE: 5.0, chord: 4.0, t: 0.1 },
    { y: 1.4, zLE: 5.55, chord: 3.55, t: 0.1 },
    { y: 2.4, zLE: 6.35, chord: 2.95, t: 0.095 },
    { y: 3.35, zLE: 7.15, chord: 2.38, t: 0.09 },
    { y: 4.1, zLE: 7.82, chord: 1.82, t: 0.082 }
  ];
  add(root, buildVerticalGeometry(finSections, { chordSeg: 16, spanSeg: 20 }), finMat);
  // Dorsal fillet
  add(root, new THREE.BoxGeometry(0.22, 0.6, 2.7), finMat, 0, 1.16, 5.1, rad(-20), 0, 0);
  // Rudder
  const rudderPivot = new THREE.Group();
  rudderPivot.name = "rudder-pivot";
  rudderPivot.position.set(0, 0, 8.2);
  root.add(rudderPivot);
  const rudderGeo = buildVerticalGeometry([
    { y: 0.95, zLE: 8.05, chord: 0.92, t: 0.065 },
    { y: 2.45, zLE: 8.45, chord: 0.82, t: 0.06 },
    { y: 3.9, zLE: 9.02, chord: 0.62, t: 0.055 }
  ], { chordSeg: 8, spanSeg: 12 });
  rudderGeo.translate(0, 0, -8.2);
  add(rudderPivot, rudderGeo, new THREE.MeshStandardMaterial({ color: 0x19232e, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide }));

  const stabSections = [
    { x: 0.12, y: 4.02, zLE: 7.35, chord: 2.35, t: 0.1 },
    { x: 1.45, y: 4.08, zLE: 7.72, chord: 1.92, t: 0.095 },
    { x: 2.8, y: 4.15, zLE: 8.25, chord: 1.45, t: 0.085 },
    { x: 4.0, y: 4.22, zLE: 8.72, chord: 1.02, t: 0.078 }
  ];
  for (const side of [-1, 1]) add(root, buildWingGeometry(stabSections, { side, chordSeg: 14, spanSeg: 12 }), wingMat);
  // Bullet fairing and elevator actuator covers at the T-tail junction
  const bullet = add(root, new THREE.SphereGeometry(1, 24, 14), finMat, 0, 4.05, 8.0);
  bullet.scale.set(0.2, 0.22, 2.2);
  add(root, new THREE.SphereGeometry(1, 16, 10), finMat, 0, 4.08, 9.55).scale.set(0.14, 0.14, 0.95);
  for (const x of [-0.9, 0.9]) {
    add(root, new THREE.BoxGeometry(0.16, 0.16, 0.7), P.lightGray, x, 4.2, 8.65);
  }
  const tailLight = makeLamp(P, "white", 0.07, 0.7);
  tailLight.position.set(0, 4.15, 10.42);
  root.add(tailLight);

  // ---------------------------------------------------------------- engines
  const fanMat = new THREE.MeshStandardMaterial({ map: tex.fan, roughness: 0.36, metalness: 0.72, side: THREE.DoubleSide });
  const podMat = texMat(tex.engine, { roughness: 0.3, metalness: 0.46 });
  const exhausts = [];
  for (const side of [-1, 1]) {
    const eng = new THREE.Group();
    eng.position.set(side * 1.12, 0.64, 5.95);
    root.add(eng);
    add(eng, buildRevolveZ([
      { z: -1.95, r: 0.3 }, { z: -2.02, r: 0.37 }, { z: -1.92, r: 0.42 },
      { z: -1.5, r: 0.46 }, { z: -0.5, r: 0.5 }, { z: 0.6, r: 0.49 },
      { z: 1.45, r: 0.4 }, { z: 1.95, r: 0.3 }, { z: 2.08, r: 0.25 }
    ], 44), podMat);
    add(eng, new THREE.TorusGeometry(0.385, 0.045, 10, 40), P.chrome, 0, 0, -2.02);
    add(eng, buildRevolveZ([{ z: -2.0, r: 0.36 }, { z: -1.55, r: 0.31 }], 36),
      new THREE.MeshStandardMaterial({ color: 0x2e3944, roughness: 0.5, metalness: 0.55, side: THREE.DoubleSide }));
    add(eng, new THREE.CircleGeometry(0.33, 36), fanMat, 0, 0, -1.58, 0, PI, 0);
    add(eng, new THREE.ConeGeometry(0.11, 0.34, 20), P.chrome, 0, 0, -1.78, -PI / 2, 0, 0);
    // physical fan blades on a spinner root so they turn with thrust
    const bladeRoot = new THREE.Group();
    bladeRoot.position.z = -1.7;
    eng.add(bladeRoot);
    fanRoots.push(bladeRoot);
    for (let i = 0; i < 20; i++) {
      const holder = new THREE.Group();
      holder.rotation.z = (i / 20) * PI * 2;
      const blade = add(holder, new THREE.BoxGeometry(0.045, 0.28, 0.025), P.titanium, 0, 0.2, 0);
      blade.rotation.x = 0.42;
      bladeRoot.add(holder);
    }
    // Hot section and exhaust plug
    add(eng, buildRevolveZ([{ z: 1.9, r: 0.31 }, { z: 2.16, r: 0.25 }, { z: 2.32, r: 0.2 }], 36), P.titanium);
    add(eng, new THREE.ConeGeometry(0.15, 0.75, 24), P.titanium, 0, 0, 2.52, PI / 2, 0, 0);
    const heat = new THREE.MeshStandardMaterial({ color: 0x2c1b0e, emissive: 0xff6a18, emissiveIntensity: 0.05, roughness: 0.5, side: THREE.DoubleSide });
    add(eng, new THREE.CircleGeometry(0.2, 28), heat, 0, 0, 2.32);
    exhausts.push(heat);
    // Pylon blends into the rear fuselage and fin root
    const py = new THREE.Group();
    py.position.set(-side * 0.18, 0.44, 0.15);
    eng.add(py);
    box(py, 0.18, 0.72, 2.9, finMat, 0, 0, 0, rad(-7), 0, 0);
    box(py, 0.32, 0.22, 3.2, P.offWhite, 0, 0.3, 0, rad(-8), 0, 0);
    box(py, 0.2, 0.3, 1.1, P.offWhite, 0, 0.05, -1.6, rad(-20), 0, 0);
    // Thrust reverser seam rings and latches
    for (const z of [0.2, 0.95]) {
      add(eng, new THREE.TorusGeometry(z === 0.2 ? 0.503 : 0.46, 0.018, 8, 36), P.darkGray, 0, 0, z);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      add(eng, new THREE.BoxGeometry(0.06, 0.035, 0.2), P.steel, Math.cos(a) * 0.495, Math.sin(a) * 0.495, 0.58, 0, 0, a);
    }
    tube(eng, [[0.3, -0.36, -1.3], [0.42, -0.44, -0.3], [0.36, -0.46, 0.7]], 0.026, P.black, 18, 6);
    tube(eng, [[-0.3, -0.36, -1.3], [-0.42, -0.44, -0.3], [-0.34, -0.46, 0.8]], 0.023, P.copper, 18, 6);
  }

  // ---------------------------------------------------------------- landing gear
  const gearNose = new THREE.Group();
  gearNose.position.set(0, -0.95, -6.5);
  root.add(gearNose);
  strut(root, V(0, -0.74, -6.5), V(0, -0.98, -6.5), 0.1, P.lightGray, 12);
  strut(gearNose, V(0, 0, 0), V(0, -0.55, 0.03), 0.09, P.lightGray, 12, 0.08);
  strut(gearNose, V(0, -0.5, 0.03), V(0, -1.52, 0.12), 0.06, P.chrome, 12);
  strut(gearNose, V(0, -0.34, 0.0), V(0, -0.78, 0.24), 0.04, P.steel, 8);
  strut(gearNose, V(0, -0.78, 0.24), V(0, -1.28, 0.1), 0.036, P.steel, 8);
  strut(gearNose, V(0, -0.1, 0.68), V(0, -0.84, 0.1), 0.052, P.lightGray, 10);
  tube(gearNose, [[0.11, -0.1, 0.04], [0.12, -0.7, 0.08], [0.08, -1.2, 0.11]], 0.02, P.black, 14, 5);
  tube(gearNose, [[-0.11, -0.1, 0.04], [-0.12, -0.7, 0.08], [-0.08, -1.2, 0.11]], 0.02, P.black, 14, 5);
  add(gearNose, new THREE.CylinderGeometry(0.052, 0.052, 0.48, 14), P.steel, 0, -1.52, 0.12, 0, 0, PI / 2);
  for (const side of [-1, 1]) {
    const w = makeWheel(0.345, 0.24, P, { bolts: 8 });
    w.position.set(side * 0.2, -1.52, 0.12);
    gearNose.add(w);
    wheelSpinners.push({ wheel: w, radius: 0.345 });
    strut(gearNose, V(0, -1.28, 0.12), V(side * 0.18, -1.22, 0.12), 0.032, P.steel, 8);
    add(gearNose, new THREE.SphereGeometry(0.075, 10, 8), P.steel, side * 0.2, -1.22, 0.12);
  }
  const noseLight = makeLamp(P, "white", 0.06, 0.65);
  noseLight.position.set(0, -1.08, -0.15);
  noseLight.rotation.x = -0.2;
  gearNose.add(noseLight);
  const noseDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.14, -0.86, -6.55);
    box(hinge, 0.4, 0.055, 1.45, P.offWhite, side * 0.2, -0.02, 0.16);
    box(hinge, 0.03, 0.08, 1.0, P.lightGray, side * 0.02, -0.04, 0.16);
    strut(hinge, V(side * 0.04, 0, -0.2), V(side * 0.25, -0.16, 0.45), 0.028, P.chrome, 8);
    root.add(hinge);
    noseDoors.push({ hinge, side });
  }

  const mains = [];
  for (const side of [-1, 1]) {
    const gear = new THREE.Group();
    gear.position.set(side * 0.98, -0.76, 1.95);
    root.add(gear);
    const ox = side * 0.12;
    strut(gear, V(0, 0, 0), V(ox * 0.5, -0.72, 0.1), 0.1, P.lightGray, 12, 0.09);
    strut(gear, V(ox * 0.5, -0.68, 0.1), V(ox, -1.6, 0.16), 0.065, P.chrome, 12);
    strut(gear, V(ox * 0.5, -0.66, -0.08), V(ox * 0.8, -1.12, -0.3), 0.04, P.steel, 8);
    strut(gear, V(ox * 0.8, -1.12, -0.3), V(ox, -1.48, -0.06), 0.038, P.steel, 8);
    strut(gear, V(0, -0.15, 0), V(side * 0.68, -1.1, 0.16), 0.058, P.lightGray, 10);
    strut(gear, V(0, -0.05, 0.8), V(ox, -1.1, 0.16), 0.052, P.lightGray, 10);
    strut(gear, V(0, -0.02, 0.42), V(side * 0.38, -0.45, 0.08), 0.04, P.steel, 8);
    tube(gear, [[side * 0.12, -0.12, 0.03], [side * 0.16, -0.75, 0.07], [side * 0.2, -1.3, 0.1]], 0.022, P.black, 18, 5);
    box(gear, 0.3, 0.12, 0.52, P.midGray, ox, -1.63, 0.16);
    add(gear, new THREE.CylinderGeometry(0.06, 0.06, 0.66, 14), P.steel, ox, -1.63, 0.16, PI / 2, 0, 0);
    const w = makeWheel(0.45, 0.32, P, { bolts: 10 });
    w.position.set(ox + side * 0.16, -1.63, 0.16);
    gear.add(w);
    wheelSpinners.push({ wheel: w, radius: 0.45 });
    add(gear, new THREE.CylinderGeometry(0.2, 0.2, 0.11, 20), P.titanium, ox - side * 0.02, -1.63, 0.16, 0, 0, PI / 2);
    add(gear, new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), P.steel, ox - side * 0.13, -1.63, 0.16, 0, 0, PI / 2);
    add(gear, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), P.lightGray, ox, -1.48, 0.3);
    mains.push({ gear, side });
  }
  const mainDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.72, -0.82, 1.82);
    box(hinge, 0.5, 0.055, 1.75, P.offWhite, side * 0.25, -0.02, 0.06);
    add(hinge, new THREE.CylinderGeometry(0.035, 0.035, 1.4, 8), P.steel, side * 0.02, 0, 0.06, PI / 2, 0, 0);
    strut(hinge, V(side * 0.04, 0.0, -0.3), V(side * 0.3, -0.16, 0.35), 0.03, P.chrome, 8);
    root.add(hinge);
    mainDoors.push({ hinge, side });
  }

  // ---------------------------------------------------------------- smaller details
  const topBeacon = makeLamp(P, "red", 0.075, 1.0);
  topBeacon.position.set(0, 0.94, -0.8);
  root.add(topBeacon);
  const bellyBeacon = makeLamp(P, "red", 0.075, 0.9);
  bellyBeacon.position.set(0, -0.9, 1.2);
  root.add(bellyBeacon);
  // Blade antennas, ADF and GPS pucks
  for (const [z, h, top] of [[-2.5, 0.4, 1], [0.6, 0.34, 1], [3.0, 0.38, -1], [6.3, 0.3, 1]]) {
    const a = makeBladeAntenna(P, h);
    a.position.set(0, top > 0 ? 0.86 : -0.86, z);
    if (top < 0) a.rotation.x = PI;
    root.add(a);
  }
  add(root, new THREE.CylinderGeometry(0.12, 0.14, 0.05, 18), P.white, 0, 0.93, -3.9);
  add(root, new THREE.CylinderGeometry(0.1, 0.12, 0.05, 18), P.white, 0, 0.92, 2.0);
  // Pitot probes and AoA vanes on the nose
  for (const side of [-1, 1]) {
    strut(root, V(side * 0.33, -0.12, -8.6), V(side * 0.52, -0.12, -8.92), 0.022, P.steel, 8);
    add(root, new THREE.BoxGeometry(0.045, 0.1, 0.16), P.steel, side * 0.49, 0.0, -8.55);
    add(root, new THREE.SphereGeometry(0.028, 8, 6), P.black, side * 0.48, -0.13, -8.3);
    add(root, new THREE.SphereGeometry(0.028, 8, 6), P.black, side * 0.48, 0.05, -8.25);
  }
  // Wing-to-fuselage fuel lines / flap actuator fairings
  for (const side of [-1, 1]) {
    for (const [x, y, z] of [[2.4, -0.34, 1.9], [5.2, 0.02, 3.2]]) {
      const f = add(root, new THREE.SphereGeometry(1, 16, 8), P.lightGray, side * x, y, z);
      f.scale.set(0.1, 0.16, 0.85);
    }
    // Door handle and external power door
    box(root, 0.045, 0.14, 0.3, P.lightGray, side * 0.855, 0.2, -7.25);
    box(root, 0.03, 0.06, 0.1, P.steel, side * 0.878, 0.2, -7.25);
    box(root, 0.04, 0.22, 0.36, P.lightGray, side * 0.855, -0.32, -3.1);
  }

  // ---------------------------------------------------------------- animation
  function setGear(g) {
    const v = clamp(g, 0, 1);
    const down = v > 0.025;
    gearNose.visible = down;
    gearNose.rotation.x = (1 - v) * 1.42;
    gearNose.scale.setScalar(0.58 + 0.42 * v);
    noseDoors.forEach(({ hinge, side }) => {
      hinge.rotation.z = side * (0.95 - v * 0.95);
    });
    mains.forEach(({ gear, side }) => {
      gear.visible = down;
      gear.rotation.z = -side * (1 - v) * 1.18;
      gear.scale.setScalar(0.6 + 0.4 * v);
    });
    mainDoors.forEach(({ hinge, side }) => {
      hinge.rotation.z = side * (v - 1) * 1.25;
      hinge.visible = v < 0.985;
    });
  }
  function setFlaps(f) {
    flapPivot.rotation.x = (1 - clamp(f, 0, 1)) * rad(32);
  }
  let lastT = null;
  function update(state = {}) {
    const t = state.time ?? 0;
    const dt = lastT === null ? 0 : clamp(t - lastT, 0, 0.25);
    lastT = t;
    const thr = clamp((state.throttle ?? 0) / 100, 0, 1);
    // Fans spool with thrust
    fanRoots.forEach(r => { r.rotation.z -= dt * (2 + thr * 58); });
    // Tyres roll at ground speed (metres per second) and stop when parked
    const gs = Math.max(0, state.speed ?? 0);
    wheelSpinners.forEach(({ wheel, radius }) => { wheel.rotation.x -= dt * gs / radius; });
    // Rudder follows lateral stick / rudder input
    rudderPivot.rotation.y = clamp(state.stickX ?? 0, -1, 1) * rad(24);
    const ph = t % 1.15;
    const pulse = ph < 0.07 || (ph > 0.17 && ph < 0.24) ? 1 : 0.07;
    for (const lamp of [topBeacon, bellyBeacon]) {
      lamp.userData.lampMaterial.emissiveIntensity = 1.15 * pulse + 0.12;
      lamp.userData.glow.material.opacity = 0.22 + 0.78 * pulse;
    }
    exhausts.forEach(m => {
      m.emissiveIntensity = 0.04 + thr * 1.3;
      m.color.setHex(thr > 0.6 ? 0x6b2a0c : 0x2b1a0d);
    });
  }
  setGear(1);
  setFlaps(1);
  return { root, setGear, setFlaps, update };
}
