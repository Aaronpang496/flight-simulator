// Public entry point for the original, fully procedural aircraft fleet.
import { makePalette } from "./aircraft-kit.js";
import { aircraftTextures } from "./aircraft-textures.js";
import { build737 } from "./aircraft-b737.js";
import { buildLearjet } from "./aircraft-learjet.js";
import { buildF20 } from "./aircraft-f20.js";

export const AIRCRAFT_INFO = {
  boeing737: {
    name: "Skyline 737",
    subtitle: "Twin-engine narrow-body airliner",
    file: "procedural://skyline-737",
    defaultYaw: 0, defaultPitch: 0, modelRotation: 0
  },
  learjet: {
    name: "Skyline 60",
    subtitle: "Twin-engine business jet",
    file: "procedural://skyline-60",
    defaultYaw: 0, defaultPitch: 0, modelRotation: 0
  },
  f20: {
    name: "Skyline 20 Tigershark",
    subtitle: "Single-engine lightweight fighter",
    file: "procedural://skyline-20",
    defaultYaw: 0, defaultPitch: 0, modelRotation: 0
  }
};

const BUILDERS = {
  boeing737: build737,
  learjet: buildLearjet,
  f20: buildF20
};

export function createAircraft(key) {
  const builder = BUILDERS[key] || BUILDERS.boeing737;
  const palette = makePalette();
  const textures = aircraftTextures(key);
  const built = builder(palette, textures);
  const api = {
    key,
    ...AIRCRAFT_INFO[key] || AIRCRAFT_INFO.boeing737,
    ...built,
    dispose() {
      // Geometry and materials are unique to this instance. Canvas textures are
      // cached and shared between the menu preview and the flight model.
      const geos = new Set(), mats = new Set();
      built.root.traverse(o => {
        if (o.geometry) geos.add(o.geometry);
        const list = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        list.forEach(m => mats.add(m));
      });
      geos.forEach(g => g.dispose());
      mats.forEach(m => m.dispose());
    }
  };
  built.root.userData.aircraftApi = api;
  return api;
}
