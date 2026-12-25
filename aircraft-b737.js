// Original Skyline 737-style narrow-body airliner. Built entirely from
// procedural geometry and the project's own canvas-painted textures.
import * as THREE from "three";
import {
  PI, V, add, box, strut, tube, texMat, buildLoftGeometry, buildWingGeometry,
  buildVerticalGeometry, buildRevolveZ, makeWheel, makeBladeAntenna, makeStaticWick,
  makeLamp, glowSprite, rad, lerp, clamp, airfoilThickness
} from "./aircraft-kit.js";

export function build737(P, tex) {
  const root = new THREE.Group();
  root.name = "Skyline 737 original procedural model";
  const fanRoots = [], wheelSpinners = [];

  // ---------------------------------------------------------------- fuselage
  const fuselageStations = [
    [-19.78, 0.03, -0.06], [-19.55, 0.24, -0.05], [-19.1, 0.56, -0.04],
    [-18.45, 0.95, -0.02], [-17.65, 1.3, -0.01], [-16.7, 1.6, 0],
    [-15.5, 1.83, 0], [-14.0, 1.94, 0], [-11.0, 1.98, 0], [-7.0, 1.98, 0],
    [-3.0, 1.98, 0], [1.0, 1.98, 0], [5.0, 1.98, 0], [8.0, 1.98, 0],
    [10.2, 1.94, 0.08], [11.8, 1.86, 0.18], [13.2, 1.72, 0.3],
    [14.6, 1.54, 0.46], [16.0, 1.3, 0.66], [17.3, 1.03, 0.9],
    [18.35, 0.76, 1.13], [19.15, 0.5, 1.32], [19.65, 0.25, 1.43], [19.8, 0.08, 1.47]
  ].map(([z, r, cy]) => ({ z, r, cy, rx: r, ry: r * 1.015 }));
  const fuselageMat = texMat(tex.fuselage, { roughness: 0.34, metalness: 0.28 });
  add(root, buildLoftGeometry(fuselageStations, 56), fuselageMat);

  // Belly wing-to-body fairing
  const fairing = add(root, new THREE.SphereGeometry(1, 32, 18), P.offWhite, 0, -1.72, -0.2);
  fairing.scale.set(1.95, 0.48, 7.2);
  const fairingSideL = add(root, new THREE.SphereGeometry(1, 24, 14), P.offWhite, -1.35, -1.42, -0.6);
  fairingSideL.scale.set(1.05, 0.5, 5.6);
  const fairingSideR = fairingSideL.clone();
  fairingSideR.position.x = 1.35;
  root.add(fairingSideR);

  // APU exhaust and tail cone cap
  add(root, new THREE.CylinderGeometry(0.2, 0.25, 0.7, 24), P.titanium, 0, 1.49, 19.86, PI / 2, 0, 0);
  add(root, new THREE.CircleGeometry(0.17, 24), P.black, 0, 1.49, 20.22, 0, PI, 0);

  // ---------------------------------------------------------------- wings
  const wingSections = [
    { x: 1.8, y: -0.9, zLE: -4.4, chord: 8.0, t: 0.145, camber: -0.03 },
    { x: 3.2, y: -0.78, zLE: -4.15, chord: 7.55, t: 0.14, camber: -0.03 },
    { x: 5.6, y: -0.5, zLE: -3.45, chord: 6.75, t: 0.132, camber: -0.025 },
    { x: 8.6, y: -0.12, zLE: -2.45, chord: 5.65, t: 0.122, camber: -0.02 },
    { x: 11.6, y: 0.34, zLE: -1.2, chord: 4.5, t: 0.112, camber: -0.018 },
    { x: 14.4, y: 0.86, zLE: 0.15, chord: 3.35, t: 0.1, camber: -0.015 },
    { x: 16.5, y: 1.3, zLE: 1.42, chord: 2.45, t: 0.092, camber: -0.01 },
    { x: 17.75, y: 1.6, zLE: 2.4, chord: 1.85, t: 0.085, camber: -0.01 }
  ];
  const wingMat = texMat(tex.wing, { roughness: 0.42, metalness: 0.42 });
  for (const side of [-1, 1]) {
    add(root, buildWingGeometry(wingSections, { side, chordSeg: 18, spanSeg: 22 }), wingMat);
    // Winglet: swept, blended and canted outward
    const wlMat = new THREE.MeshStandardMaterial({ color: 0x0b2742, roughness: 0.32, metalness: 0.35, side: THREE.DoubleSide });
    const wl = add(root, buildVerticalGeometry([
      { y: 0, zLE: 2.7, chord: 1.65, t: 0.085, xOffset: side * 17.9 },
      { y: 1.15, zLE: 3.05, chord: 1.18, t: 0.08, xOffset: side * 18.15 },
      { y: 2.25, zLE: 3.62, chord: 0.68, t: 0.07, xOffset: side * 18.42 }
    ], { chordSeg: 12, spanSeg: 8 }), wlMat);
    wl.position.y = 1.56;
    add(root, new THREE.BoxGeometry(0.08, 0.14, 0.72), P.orange, side * 18.42, 3.8, 4.05, 0, 0, 0);
    // Static wicks along the trailing edge
    for (const [x, y, z] of [[9.2, 0.1, 4.6], [12.2, 0.62, 4.9], [15.2, 1.2, 5.1], [16.8, 1.55, 5.05]]) {
      const wick = makeStaticWick(P, 0.34);
      wick.position.set(side * x, y, z);
      root.add(wick);
    }
    // Navigation and strobe lamps at the wingtip
    const nav = makeLamp(P, side < 0 ? "red" : "green", 0.11, 1.0);
    nav.position.set(side * 18.08, 1.72, 3.1);
    root.add(nav);
    const strobe = makeLamp(P, "white", 0.085, 1.25);
    strobe.position.set(side * 18.1, 1.68, 3.55);
    root.add(strobe);
  }

  // Flap assemblies on the trailing edge (rotate down when flaps are extended)
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.6, 4.7);
  root.add(flapPivot);
  const flapSections = [
    { x: 2.0, y: -0.86, zLE: 2.05, chord: 1.72, t: 0.075 },
    { x: 5.6, y: -0.47, zLE: 1.68, chord: 1.86, t: 0.075 },
    { x: 8.6, y: -0.1, zLE: 1.62, chord: 1.52, t: 0.07 },
    { x: 11.6, y: 0.36, zLE: 1.72, chord: 1.25, t: 0.07 },
    { x: 14.4, y: 0.88, zLE: 2.02, chord: 1.0, t: 0.065 },
    { x: 16.4, y: 1.3, zLE: 2.55, chord: 0.85, t: 0.06 }
  ];
  for (const side of [-1, 1]) {
    const g = buildWingGeometry(flapSections, { side, chordSeg: 10, spanSeg: 14 });
    g.translate(0, -0.6, -4.7);
    add(flapPivot, g, P.lightGray);
  }
  // Flap track fairings under the wing
  for (const side of [-1, 1]) {
    for (const x of [4.6, 8.8, 12.6]) {
      const t = (x - 1.8) / (17.75 - 1.8);
      const y = -0.86 + t * 2.4 - 0.28;
      const z = 2.4 + t * 2.0;
      const can = add(root, new THREE.SphereGeometry(1, 18, 10), P.lightGray, side * x, y, z);
      can.scale.set(0.15, 0.26, 1.55);
    }
  }

  // ---------------------------------------------------------------- tail
  const stabSections = [
    { x: 1.0, y: 1.42, zLE: 15.65, chord: 4.4, t: 0.105 },
    { x: 3.3, y: 1.56, zLE: 16.25, chord: 3.55, t: 0.1 },
    { x: 5.5, y: 1.74, zLE: 16.95, chord: 2.65, t: 0.095 },
    { x: 7.25, y: 1.9, zLE: 17.7, chord: 1.8, t: 0.085 }
  ];
  for (const side of [-1, 1]) add(root, buildWingGeometry(stabSections, { side, chordSeg: 14, spanSeg: 10 }), wingMat);

  const finSections = [
    { y: 1.25, zLE: 14.55, chord: 6.35, t: 0.11 },
    { y: 2.8, zLE: 15.1, chord: 5.6, t: 0.105 },
    { y: 4.8, zLE: 16.2, chord: 4.35, t: 0.1 },
    { y: 6.7, zLE: 17.4, chord: 3.25, t: 0.092 },
    { y: 8.25, zLE: 18.35, chord: 2.45, t: 0.085 }
  ];
  const finMat = texMat(tex.fin, { roughness: 0.34, metalness: 0.32 });
  add(root, buildVerticalGeometry(finSections, { chordSeg: 16, spanSeg: 20 }), finMat);
  // Dorsal fin and bullet fairing
  add(root, new THREE.BoxGeometry(0.28, 0.72, 3.9), finMat, 0, 3.0, 15.3, rad(-24), 0, 0);
  add(root, new THREE.SphereGeometry(1, 20, 12), finMat, 0, 1.72, 17.9).scale.set(0.24, 0.3, 2.9);
  // Rudder
  const rudderSections = [
    { y: 1.7, zLE: 19.25, chord: 1.45, t: 0.07 },
    { y: 4.8, zLE: 19.3, chord: 1.25, t: 0.065 },
    { y: 7.9, zLE: 19.65, chord: 1.12, t: 0.06 }
  ];
  const rudderPivot = new THREE.Group();
  rudderPivot.name = "rudder-pivot";
  rudderPivot.position.set(0, 0, 19.25);
  root.add(rudderPivot);
  const rudderGeo = buildVerticalGeometry(rudderSections, { chordSeg: 8, spanSeg: 12 });
  rudderGeo.translate(0, 0, -19.25);
  add(rudderPivot, rudderGeo, new THREE.MeshStandardMaterial({ color: 0x0b2742, roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide }));
  // Tail navigation light, APU beacon and antennas
  const tailLight = makeLamp(P, "white", 0.09, 0.9);
  tailLight.position.set(0, 4.4, 20.55);
  root.add(tailLight);
  const topBeacon = makeLamp(P, "red", 0.1, 1.2);
  topBeacon.position.set(0, 2.06, -3.2);
  root.add(topBeacon);
  const bellyBeacon = makeLamp(P, "red", 0.1, 1.1);
  bellyBeacon.position.set(0, -2.02, 3.4);
  root.add(bellyBeacon);
  for (const [z, h, top] of [[-7.8, 0.5, 1], [-0.6, 0.42, 1], [7.0, 0.48, 1], [11.8, 0.4, 1], [-3.8, 0.36, -1], [6.0, 0.34, -1]]) {
    const a = makeBladeAntenna(P, h);
    a.position.set(0, top > 0 ? 1.98 : -1.98, z);
    if (top < 0) a.rotation.x = PI;
    root.add(a);
  }
  // SATCOM radome
  const dome = add(root, new THREE.SphereGeometry(0.48, 20, 12, 0, PI * 2, 0, PI / 2), P.white, 0, 1.92, 8.6);
  dome.scale.set(1, 0.55, 3.0);
  // Pitot probes and static ports near the nose
  for (const side of [-1, 1]) {
    strut(root, V(side * 0.82, -0.28, -18.9), V(side * 1.18, -0.3, -19.25), 0.035, P.steel, 8);
    add(root, new THREE.SphereGeometry(0.045, 8, 6), P.black, side * 0.93, -0.18, -18.7);
    add(root, new THREE.SphereGeometry(0.045, 8, 6), P.black, side * 0.93, 0.02, -18.65);
  }

  // ---------------------------------------------------------------- engines
  const fanFaceMat = new THREE.MeshStandardMaterial({ map: tex.fan, roughness: 0.38, metalness: 0.72, side: THREE.DoubleSide });
  const engineCowlMat = texMat(tex.engine, { roughness: 0.3, metalness: 0.42 });
  const exhausts = [];
  for (const side of [-1, 1]) {
    const eng = new THREE.Group();
    eng.position.set(side * 5.65, -1.62, -1.15);
    root.add(eng);
    // Outer cowl
    add(eng, buildRevolveZ([
      { z: -2.38, r: 1.12 }, { z: -2.4, r: 1.23 }, { z: -2.26, r: 1.33 },
      { z: -1.8, r: 1.39 }, { z: -1.0, r: 1.43 }, { z: 0.0, r: 1.39 },
      { z: 0.9, r: 1.2 }, { z: 1.45, r: 1.04 }, { z: 1.62, r: 0.98 }
    ], 48), engineCowlMat);
    // Polished intake lip and dark inner duct
    add(eng, new THREE.TorusGeometry(1.155, 0.075, 12, 48), P.chrome, 0, 0, -2.4, 0, 0, 0);
    add(eng, buildRevolveZ([
      { z: -2.37, r: 1.09 }, { z: -1.95, r: 1.03 }, { z: -1.62, r: 0.86 }
    ], 40), new THREE.MeshStandardMaterial({ color: 0x353f49, roughness: 0.5, metalness: 0.55, side: THREE.DoubleSide }));
    // Fan disc and spinner
    const fanDisc = add(eng, new THREE.CircleGeometry(0.98, 48), fanFaceMat, 0, 0, -1.72, 0, PI, 0);
    fanDisc.name = "fanDisc";
    add(eng, new THREE.ConeGeometry(0.27, 0.72, 24), P.chrome, 0, 0, -2.05, -PI / 2, 0, 0);
    // Physical fan blades for close-up depth
    const bladeRoot = new THREE.Group();
    bladeRoot.position.z = -1.93;
    eng.add(bladeRoot);
    for (let i = 0; i < 24; i++) {
      const b = add(bladeRoot, new THREE.BoxGeometry(0.075, 0.74, 0.035), P.titanium, 0, 0.56, 0);
      const holder = new THREE.Group();
      holder.rotation.z = (i / 24) * PI * 2;
      holder.rotation.y = 0.45;
      b.position.set(0, 0.56, 0);
      holder.add(b);
      bladeRoot.add(holder);
      b.rotation.x = 0.38;
    }
    fanRoots.push(bladeRoot);
    // Rear exhaust nozzle, plug and chevrons
    add(eng, buildRevolveZ([
      { z: 1.55, r: 0.98 }, { z: 1.72, r: 0.86 }, { z: 2.05, r: 0.78 }
    ], 40), new THREE.MeshStandardMaterial({ color: 0x4e565d, roughness: 0.36, metalness: 0.82, side: THREE.DoubleSide }));
    add(eng, new THREE.ConeGeometry(0.52, 1.3, 28), P.titanium, 0, 0, 2.3, PI / 2, 0, 0);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      const chev = add(eng, new THREE.BoxGeometry(0.22, 0.2, 0.2), P.darkGray,
        Math.cos(a) * 0.985, Math.sin(a) * 0.985, 1.62, 0, 0, a);
      chev.scale.set(1, 0.62, 1);
    }
    // Exhaust heat glow disc (strength tied to thrust in update)
    const heat = new THREE.MeshStandardMaterial({ color: 0x2b1a0d, emissive: 0xff6a16, emissiveIntensity: 0.05, roughness: 0.5, side: THREE.DoubleSide });
    add(eng, new THREE.CircleGeometry(0.71, 32), heat, 0, 0, 2.06);
    exhausts.push(heat);
    // Pylon, diagonal brace and strut fairing
    const pylon = new THREE.Group();
    pylon.position.set(0, 1.05, 0.4);
    eng.add(pylon);
    box(pylon, 0.26, 1.05, 3.6, P.lightGray, 0, 0, 0, rad(-4), 0, 0);
    box(pylon, 0.5, 0.26, 4.1, P.offWhite, 0, 0.32, 0.25, rad(-6), 0, 0);
    box(pylon, 0.36, 0.52, 1.5, P.offWhite, 0, 0.35, -1.4, rad(-18), 0, 0);
    // Accessory gearbox and plumbing under the cowl
    box(eng, 0.5, 0.3, 0.9, P.midGray, 0, -1.16, -0.2);
    tube(eng, [[0.3, -1.05, -1.3], [0.5, -1.0, -0.4], [0.44, -0.95, 0.4], [0.2, -1.05, 1.0]], 0.035, P.titanium, 20, 6);
    tube(eng, [[-0.25, -1.12, -1.3], [-0.5, -1.05, -0.4], [-0.4, -1.0, 0.5]], 0.028, P.copper, 18, 6);
    // Ignition leads
    for (const k of [-0.5, 0, 0.5]) {
      tube(eng, [[k, -1.22, -1.6], [k * 0.8, -1.5, -0.6], [k * 0.6, -1.5, 0.4]], 0.022, P.black, 12, 5);
    }
  }

  // ---------------------------------------------------------------- landing gear
  const gearNose = new THREE.Group();
  gearNose.position.set(0, -2.3, -15.1);
  root.add(gearNose);
  strut(root, V(0, -1.72, -15.1), V(0, -2.34, -15.1), 0.16, P.lightGray, 12, 0.15);
  strut(gearNose, V(0, 0, 0), V(0, -0.85, 0.04), 0.15, P.lightGray, 14, 0.13);
  strut(gearNose, V(0, -0.8, 0.04), V(0, -1.72, 0.14), 0.095, P.chrome, 14);
  strut(gearNose, V(0, -0.5, 0.02), V(0, -1.02, 0.3), 0.055, P.steel, 10);
  strut(gearNose, V(0, -1.02, 0.3), V(0, -1.47, 0.12), 0.05, P.steel, 10);
  strut(gearNose, V(0, -0.16, 0.95), V(0, -0.95, 0.12), 0.075, P.lightGray, 10);
  strut(gearNose, V(0, -0.13, 0.7), V(0, -0.6, 0.06), 0.06, P.steel, 10);
  tube(gearNose, [[0.16, -0.2, 0.05], [0.19, -0.8, 0.1], [0.12, -1.3, 0.13]], 0.028, P.black, 16, 6);
  tube(gearNose, [[-0.16, -0.2, 0.05], [-0.19, -0.8, 0.1], [-0.12, -1.3, 0.13]], 0.028, P.black, 16, 6);
  add(gearNose, new THREE.CylinderGeometry(0.075, 0.075, 0.68, 16), P.steel, 0, -1.72, 0.14, 0, 0, PI / 2);
  for (const side of [-1, 1]) {
    const w = makeWheel(0.5, 0.34, P, { bolts: 8 });
    w.position.set(side * 0.27, -1.72, 0.14);
    gearNose.add(w);
    wheelSpinners.push({ wheel: w, radius: 0.5 });
    add(gearNose, new THREE.SphereGeometry(0.11, 12, 8), P.steel, side * 0.27, -1.38, 0.14);
    strut(gearNose, V(0, -1.42, 0.14), V(side * 0.24, -1.38, 0.14), 0.045, P.steel, 8);
  }
  // Nose gear doors with actuators
  const noseDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 0.18, -1.82, -15.3);
    const door = box(hinge, 0.58, 0.07, 1.9, P.offWhite, side * 0.28, -0.04, 0.25);
    door.rotation.y = side * rad(-4);
    box(hinge, 0.05, 0.1, 1.3, P.lightGray, side * 0.04, -0.05, 0.2);
    strut(hinge, V(side * 0.05, 0.02, -0.1), V(side * 0.36, -0.2, 0.6), 0.035, P.chrome, 8);
    root.add(hinge);
    noseDoors.push({ hinge, side });
  }
  // Nose taxi lights
  for (const side of [-0.16, 0.16]) {
    const light = makeLamp(P, "white", 0.065, 0.7);
    light.position.set(side, -1.33, -0.18);
    light.rotation.x = -0.2;
    gearNose.add(light);
  }

  const mains = [];
  for (const side of [-1, 1]) {
    const gear = new THREE.Group();
    gear.position.set(side * 2.55, -1.72, 1.05);
    root.add(gear);
    const ox = side * 0.22;
    strut(gear, V(0, 0, 0), V(ox * 0.6, -1.05, 0.18), 0.17, P.lightGray, 14, 0.15);
    strut(gear, V(ox * 0.6, -1.0, 0.18), V(ox, -2.12, 0.3), 0.11, P.chrome, 14);
    // Torque links
    strut(gear, V(ox * 0.7, -1.02, -0.12), V(ox * 0.85, -1.56, -0.42), 0.06, P.steel, 10);
    strut(gear, V(ox * 0.85, -1.56, -0.42), V(ox, -1.98, -0.08), 0.055, P.steel, 10);
    // Side stay and drag brace
    strut(gear, V(0, -0.25, 0), V(side * 1.05, -1.62, 0.3), 0.085, P.lightGray, 12);
    strut(gear, V(0, -0.15, 1.25), V(ox, -1.55, 0.28), 0.08, P.lightGray, 10);
    strut(gear, V(0, -0.05, 0.65), V(side * 0.65, -0.7, 0.15), 0.055, P.steel, 8);
    // Hydraulic and brake lines
    tube(gear, [[0.2 * side, -0.2, 0.05], [0.25 * side, -0.9, 0.1], [0.32 * side, -1.7, 0.16], [0.4 * side, -1.9, -0.25]], 0.032, P.black, 22, 6);
    tube(gear, [[-0.13 * side, -0.2, 0.05], [-0.12 * side, -0.9, 0.1], [-0.08 * side, -1.55, 0.15]], 0.025, P.copper, 18, 6);
    // Bogie beam, axle and brake units
    box(gear, 0.5, 0.19, 1.62, P.midGray, ox, -2.14, 0.28);
    add(gear, new THREE.CylinderGeometry(0.1, 0.1, 1.75, 16), P.steel, ox, -2.14, 0.28, PI / 2, 0, 0);
    for (const zz of [-0.48, 1.04]) {
      const wheelX = ox + side * 0.18;
      const w = makeWheel(0.68, 0.46, P, { bolts: 10 });
      w.position.set(wheelX, -2.14, zz);
      gear.add(w);
      wheelSpinners.push({ wheel: w, radius: 0.68 });
      add(gear, new THREE.CylinderGeometry(0.3, 0.3, 0.16, 22), P.titanium, ox - side * 0.06, -2.14, zz, 0, 0, PI / 2);
      add(gear, new THREE.CylinderGeometry(0.21, 0.21, 0.22, 18), P.steel, ox - side * 0.2, -2.14, zz, 0, 0, PI / 2);
      add(gear, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), P.lightGray, ox, -1.98, zz + 0.12, 0, 0, 0);
    }
    // Landing light on the leg
    const lamp = makeLamp(P, "white", 0.085, 0.8);
    lamp.position.set(ox - side * 0.2, -1.38, -0.22);
    lamp.rotation.x = -0.15;
    gear.add(lamp);
    mains.push({ gear, side });
  }
  const mainDoors = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 2.1, -1.88, 0.9);
    const door = box(hinge, 0.95, 0.07, 2.8, P.offWhite, side * 0.48, -0.02, 0.1);
    box(hinge, 0.55, 0.045, 2.2, P.lightGray, side * 0.46, 0.02, 0.1);
    add(hinge, new THREE.CylinderGeometry(0.045, 0.045, 2.2, 8), P.steel, side * 0.02, 0, 0.1, PI / 2, 0, 0);
    root.add(hinge);
    mainDoors.push({ hinge, side });
  }

  // ---------------------------------------------------------------- detail bits
  // Recessed cabin-door handles and external power receptacle
  for (const side of [-1, 1]) {
    box(root, 0.05, 0.2, 0.42, P.lightGray, side * 1.96, 0.28, -16.2);
    box(root, 0.04, 0.09, 0.14, P.steel, side * 1.99, 0.28, -16.2);
  }
  // Wing root inspection panels and drain masts
  for (const side of [-1, 1]) {
    box(root, 0.06, 0.24, 0.8, P.lightGray, side * 1.96, -0.75, -3.6);
    strut(root, V(side * 1.2, -1.7, 0.5), V(side * 1.24, -2.02, 0.62), 0.035, P.steel, 8);
  }

  // ---------------------------------------------------------------- animation
  let gearValue = 1, flapValue = 1;
  function setGear(g) {
    gearValue = clamp(g, 0, 1);
    const down = gearValue > 0.025;
    gearNose.visible = down;
    gearNose.rotation.x = (1 - gearValue) * 1.42;
    gearNose.scale.setScalar(0.55 + 0.45 * gearValue);
    noseDoors.forEach(({ hinge, side }) => {
      hinge.rotation.z = side * (0.95 - gearValue * 0.95);
      // close doors as the gear comes up, but keep them slightly open with gear down
    });
    mains.forEach(({ gear, side }) => {
      gear.visible = down;
      gear.rotation.z = -side * (1 - gearValue) * 1.15;
      gear.scale.setScalar(0.58 + 0.42 * gearValue);
    });
    mainDoors.forEach(({ hinge, side }) => {
      hinge.rotation.z = side * (gearValue - 1) * 1.25;
      hinge.visible = gearValue < 0.985;
    });
  }
  function setFlaps(f) {
    flapValue = clamp(f, 0, 1);
    flapPivot.rotation.x = (1 - flapValue) * rad(30);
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
    // Anti-collision beacon double flash
    const ph = t % 1.25;
    const pulse = ph < 0.08 || (ph > 0.18 && ph < 0.26) ? 1 : 0.08;
    for (const lamp of [topBeacon, bellyBeacon]) {
      const mat = lamp.userData.lampMaterial;
      if (mat) mat.emissiveIntensity = 1.2 * pulse + 0.15;
      lamp.userData.glow.material.opacity = 0.25 + 0.75 * pulse;
    }
    // Engine exhaust glow
    exhausts.forEach(m => {
      m.emissiveIntensity = 0.04 + thr * 1.45;
      m.color.setHex(thr > 0.55 ? 0x6b2a0c : 0x2b1a0d);
    });
  }
  setGear(1);
  setFlaps(1);
  return { root, setGear, setFlaps, update };
}
