// Original liveries, panel maps and markings for the procedural aircraft.
// No bitmaps are loaded from disk or the network: every texture is painted here.
import * as THREE from "three";
import { makeCanvas, canvasTexture, rr, roundRect, line, rivets, fitText, label } from "./canvas.js";

const cache = new Map();

function textVertical(ctx, side, text, xCenter, yCenter, size, color, weight = 800) {
  ctx.save();
  // Draw text as if looking at the real outside of the fuselage. The unwrapped
  // cylindrical map is mirrored relative to an outside view, hence the transform.
  ctx.translate(xCenter, yCenter);
  if (side === 0) ctx.transform(0, -1, -1, 0, 0, 0);
  else ctx.transform(0, 1, 1, 0, 0, 0);
  fitText(ctx, text, 0, 0, 1500, size, color, "center", weight);
  ctx.restore();
}

function fuselageShell(ctx, w, h, top, bottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.55, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function windowBand(ctx, w, h, { start, end, step, width, height, radius = null }) {
  for (const side of [0.25, 0.75]) {
    for (let v = start; v <= end; v += step) {
      const x = side * w - width / 2;
      const y = v * h - height / 2;
      ctx.save();
      roundRect(ctx, x - 1.6, y - 1.6, width + 3.2, height + 3.2, radius ?? width * 0.36,
        "rgba(170,178,186,.9)", "rgba(60,72,84,.8)", 1);
      const g = ctx.createLinearGradient(x, y, x + width, y + height);
      g.addColorStop(0, "#15202d");
      g.addColorStop(0.45, "#35516b");
      g.addColorStop(0.7, "#0c1520");
      g.addColorStop(1, "#26364a");
      roundRect(ctx, x, y, width, height, radius ?? width * 0.36, g, "#070d14", 1.2);
      line(ctx, x + width * 0.18, y + height * 0.2, x + width * 0.55, y + height * 0.2,
        "rgba(180,220,255,.4)", 1);
      ctx.restore();
    }
  }
}

function skinLines(ctx, w, h, vStep, alpha = 0.2, rivet = true) {
  // Circumferential frame seams
  for (let v = vStep * 0.5; v < 1; v += vStep) {
    const y = v * h;
    line(ctx, 0, y, w, y, `rgba(35,48,62,${alpha})`, 1.2);
    line(ctx, 0, y + 2, w, y + 2, "rgba(255,255,255,.2)", 1);
    if (rivet) {
      rivets(ctx, 0, y - 4, w, y - 4, 15, 0.9, "rgba(30,42,55,.22)");
      rivets(ctx, 0, y + 5, w, y + 5, 15, 0.9, "rgba(30,42,55,.16)");
    }
  }
  // Longitudinal stringers
  for (let u = 0.0625; u < 1; u += 0.125) {
    line(ctx, u * w, 0, u * w, h, `rgba(35,48,62,${alpha * 0.6})`, 1);
    if (rivet) rivets(ctx, u * w + 3, 0, u * w + 3, h, 26, 0.8, "rgba(30,42,55,.16)");
  }
}

function door(ctx, w, h, side, vCenter, heightV, widthU, title = "EXIT") {
  const x = side * w;
  const hw = widthU * w;
  const hh = heightV * h;
  roundRect(ctx, x - hw, vCenter * h - hh, hw * 2, hh * 2, hw * 0.35,
    "rgba(245,248,250,.3)", "rgba(30,43,58,.72)", 2.6);
  roundRect(ctx, x - hw + 4, vCenter * h - hh + 4, hw * 2 - 8, hh * 2 - 8, hw * 0.3,
    null, "rgba(255,255,255,.5)", 1.1);
  roundRect(ctx, x - hw * 0.58, vCenter * h - 5, hw * 1.16, 10, 4,
    "rgba(20,30,42,.72)", "rgba(210,220,230,.45)", 1);
  ctx.save();
  ctx.translate(x, vCenter * h);
  ctx.rotate(side < 0.5 ? -Math.PI / 2 : Math.PI / 2);
  label(ctx, title, 0, -hh * 0.58, 13, "rgba(32,44,58,.85)", "center", 800, 1.5);
  ctx.restore();
  // tiny door status window + handle
  roundRect(ctx, x - 8, vCenter * h - hh * 0.3, 16, 9, 3, "rgba(15,24,34,.9)");
  ctx.fillStyle = "#35d6a4";
  ctx.beginPath();
  ctx.arc(x, vCenter * h - hh * 0.3 + 4.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function wingSkin(ctx, w, h, o) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, o.rootColor || "#b7c0c7");
  g.addColorStop(0.7, o.midColor || "#cdd4d9");
  g.addColorStop(1, o.tipColor || "#d7dce0");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Bare-metal leading edge with a soft highlight
  const le = ctx.createLinearGradient(0, 0, w * 0.11, 0);
  le.addColorStop(0, "#eef2f4");
  le.addColorStop(0.3, "#8f9ba6");
  le.addColorStop(0.65, "#d9e0e5");
  le.addColorStop(1, "rgba(190,200,208,0)");
  ctx.fillStyle = le;
  ctx.fillRect(0, 0, w * 0.11, h);
  line(ctx, w * 0.105, 0, w * 0.105, h, "rgba(30,42,54,.45)", 2);

  // Spanwise spars
  for (const x of o.spars || [0.26, 0.56, 0.77]) {
    line(ctx, w * x, 0, w * x, h, "rgba(26,38,50,.34)", 2);
    line(ctx, w * x + 2, 0, w * x + 2, h, "rgba(255,255,255,.35)", 1);
    rivets(ctx, w * x - 5, 0, w * x - 5, h, 17, 1, "rgba(20,32,45,.25)");
  }
  // Ribs
  for (let v = 0.08; v < 1; v += 0.085) {
    line(ctx, 4, h * v, w, h * v, "rgba(26,38,50,.2)", 1.3);
    rivets(ctx, 0, h * v + 4, w, h * v + 4, 18, 0.9, "rgba(20,32,45,.17)");
  }

  // Moveable trailing-edge surfaces
  ctx.fillStyle = "rgba(90,104,118,.14)";
  for (const panel of o.panels || []) {
    const [u0, v0, u1, v1, title] = panel;
    roundRect(ctx, u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h, 3,
      "rgba(100,116,132,.18)", "rgba(22,34,46,.68)", 2.2);
    line(ctx, u0 * w + 4, v0 * h + 4, u1 * w - 4, v0 * h + 4, "rgba(255,255,255,.5)", 1);
    if (title) {
      ctx.save();
      ctx.translate((u0 + 0.02) * w, (v0 + v1) * 0.5 * h);
      ctx.rotate(Math.PI / 2);
      label(ctx, title, 0, 0, Math.max(9, w * 0.012), "rgba(200,45,40,.9)", "center", 800, 1);
      ctx.restore();
    }
    // Hinge fairings
    for (let v = v0 + 0.04; v < v1; v += 0.1) {
      roundRect(ctx, (u0 - 0.012) * w, v * h - 4, 10, 8, 3, "rgba(52,64,76,.8)");
    }
  }

  // Rivet rows across the whole skin
  for (let v = 0.02; v < 1; v += 0.04) {
    rivets(ctx, w * 0.12, h * v, w, h * v, 22, 0.8, "rgba(20,32,45,.13)");
  }

  // Livery and stencils
  if (o.stripe) {
    const grad = ctx.createLinearGradient(0, h * 0.7, 0, h);
    grad.addColorStop(0, o.stripe[0]);
    grad.addColorStop(0.55, o.stripe[1]);
    grad.addColorStop(1, o.stripe[2] || o.stripe[1]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h * 0.69);
    ctx.lineTo(w, h * 0.73);
    ctx.lineTo(w, h * 0.77);
    ctx.lineTo(w * 0.15, h * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = o.stripe[2] || "#f0a33a";
    ctx.beginPath();
    ctx.moveTo(w * 0.15, h * 0.725);
    ctx.lineTo(w, h * 0.775);
    ctx.lineTo(w, h * 0.787);
    ctx.lineTo(w * 0.15, h * 0.736);
    ctx.closePath();
    ctx.fill();
  }
  if (o.marking) {
    ctx.save();
    ctx.translate(w * 0.9, h * 0.9);
    ctx.rotate(-Math.PI / 2);
    label(ctx, o.marking, 0, 0, Math.max(14, w * 0.028), "rgba(26,58,92,.86)", "center", 800, 2);
    ctx.restore();
  }
  if (o.walkway) {
    ctx.fillStyle = "rgba(28,36,44,.26)";
    for (let v = 0.04; v < 0.32; v += 0.028) {
      ctx.fillRect(w * 0.29, h * v, w * 0.1, h * 0.012);
    }
    ctx.save();
    ctx.translate(w * 0.345, h * 0.2);
    ctx.rotate(Math.PI / 2);
    label(ctx, "NO STEP", 0, 0, 12, "rgba(185,35,32,.9)", "center", 800, 1.4);
    ctx.restore();
  }
  // Fuel filler caps
  for (const [fx, fy] of o.fuelCaps || [[0.19, 0.2], [0.13, 0.55], [0.42, 0.78]]) {
    ctx.strokeStyle = "rgba(22,34,46,.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * fx, h * fy, w * 0.012, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(228,232,235,.85)";
    ctx.beginPath();
    ctx.arc(w * fx, h * fy, w * 0.008, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle edge darkening
  const edge = ctx.createLinearGradient(0, 0, w, 0);
  edge.addColorStop(0, "rgba(255,255,255,.25)");
  edge.addColorStop(0.08, "rgba(255,255,255,0)");
  edge.addColorStop(0.92, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(10,18,28,.32)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
}

function engineSkin(ctx, w, h, o) {
  ctx.fillStyle = o.base || "#e7ecef";
  ctx.fillRect(0, 0, w, h);
  // u = around cowl, v = front lip to rear. Painted band near the rear third.
  if (o.band) {
    const g = ctx.createLinearGradient(0, h * 0.62, 0, h * 0.88);
    g.addColorStop(0, o.band[0]);
    g.addColorStop(0.5, o.band[1]);
    g.addColorStop(1, o.band[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.62, w, h * 0.25);
    line(ctx, 0, h * 0.62, w, h * 0.62, "rgba(255,255,255,.6)", 2);
  }
  // Panel seams around and along the cowl
  for (let v = 0.1; v < 1; v += 0.17) {
    line(ctx, 0, h * v, w, h * v, "rgba(40,52,64,.38)", 1.5);
    rivets(ctx, 0, h * v + 4, w, h * v + 4, 16, 0.9, "rgba(35,45,58,.28)");
  }
  for (let u = 0; u < 1; u += 0.0625) {
    line(ctx, w * u, 0, w * u, h, "rgba(40,52,64,.2)", 1);
  }
  // Fan-cowl fasteners
  ctx.fillStyle = "rgba(35,46,58,.72)";
  for (let u = 0.03; u < 1; u += 0.055) {
    ctx.beginPath();
    ctx.arc(w * u, h * 0.07, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Latch details and oil door
  for (const u of [0.18, 0.68]) {
    roundRect(ctx, w * u, h * 0.22, w * 0.09, h * 0.035, 4, "#9ca8b2", "#2d3b48", 1.5);
    roundRect(ctx, w * u + w * 0.015, h * 0.232, w * 0.06, h * 0.012, 3, "#3a4754");
  }
  // Warning band around intake lip
  ctx.fillStyle = "rgba(225,170,35,.85)";
  ctx.fillRect(0, h * 0.015, w, h * 0.012);
}

function build737Textures() {
  const set = {};

  // Fuselage: 1024 x 2048. u=0 is belly, .25 starboard, .5 roof, .75 port.
  {
    const w = 1024, h = 2048, c = makeCanvas(w, h), x = c.getContext("2d");
    fuselageShell(x, w, h, "#f4f6f7", "#d7dde2");
    // Belly paint wraps around u=0 and u=1
    const belly = x.createLinearGradient(0, 0, w * 0.12, 0);
    belly.addColorStop(0, "#9aa6b0");
    belly.addColorStop(0.55, "#aeb9c2");
    belly.addColorStop(1, "rgba(190,200,208,0)");
    x.fillStyle = belly;
    x.fillRect(0, 0, w * 0.12, h);
    x.save();
    x.translate(w, 0);
    x.scale(-1, 1);
    x.fillStyle = belly;
    x.fillRect(0, 0, w * 0.12, h);
    x.restore();

    // Main livery: flowing navy / teal / amber ribbons along each lower flank
    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1;
      const base = (side === 0 ? 0.25 : 0.75) * w;
      const band = (offset0, offset1, color) => {
        x.fillStyle = color;
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const v = i / 40;
          const wave = Math.sin(v * Math.PI * 2.2 + (side ? 1.1 : 0)) * 10;
          const px = base + dir * (offset0 * w + wave * 0.35);
          if (i === 0) x.moveTo(px, v * h);
          else x.lineTo(px, v * h);
        }
        for (let i = 40; i >= 0; i--) {
          const v = i / 40;
          const wave = Math.sin(v * Math.PI * 2.2 + (side ? 1.1 : 0)) * 10;
          x.lineTo(base + dir * (offset1 * w + wave * 0.6), v * h);
        }
        x.closePath();
        x.fill();
      };
      band(0.235, 0.16, "#0c2742");
      band(0.162, 0.135, "#0b7fa3");
      band(0.137, 0.123, "#f0a23b");
      // Thin pin stripe high on the flank
      x.strokeStyle = "rgba(12,39,66,.5)";
      x.lineWidth = 3;
      x.beginPath();
      for (let i = 0; i <= 40; i++) {
        const v = i / 40;
        const px = base + dir * (0.105 * w + Math.sin(v * 6.2) * 4);
        if (i === 0) x.moveTo(px, v * h);
        else x.lineTo(px, v * h);
      }
      x.stroke();
    }

    // Subtle roof highlight
    const roof = x.createLinearGradient(w * 0.4, 0, w * 0.6, 0);
    roof.addColorStop(0, "rgba(255,255,255,0)");
    roof.addColorStop(0.5, "rgba(255,255,255,.36)");
    roof.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = roof;
    x.fillRect(w * 0.4, 0, w * 0.2, h);

    skinLines(x, w, h, 1 / 30, 0.2);

    // Cheek panel seams and radome ring
    for (const side of [0.25, 0.75]) {
      line(x, side * w - 0.04 * w, 0, side * w - 0.04 * w, h, "rgba(35,48,62,.24)", 1.4);
      line(x, side * w + 0.04 * w, 0, side * w + 0.04 * w, h, "rgba(35,48,62,.24)", 1.4);
      rivets(x, side * w - 0.044 * w, 0, side * w - 0.044 * w, h, 17, 0.9, "rgba(25,38,50,.22)");
      rivets(x, side * w + 0.044 * w, 0, side * w + 0.044 * w, h, 17, 0.9, "rgba(25,38,50,.22)");
    }
    line(x, 0, 0.022 * h, w, 0.022 * h, "rgba(25,38,50,.6)", 3);
    line(x, 0, 0.026 * h, w, 0.026 * h, "rgba(255,255,255,.5)", 1.2);

    // Cockpit glazing (painted dark glass with frame lines on both forward flanks)
    for (const side of [0.25, 0.75]) {
      const dir = side < 0.5 ? 1 : -1;
      const cx = side * w;
      x.save();
      x.fillStyle = "#122333";
      x.strokeStyle = "#5d6d7b";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(cx - dir * 0.012 * w, 0.033 * h);
      x.lineTo(cx + dir * 0.062 * w, 0.04 * h);
      x.lineTo(cx + dir * 0.068 * w, 0.061 * h);
      x.lineTo(cx - dir * 0.006 * w, 0.067 * h);
      x.closePath();
      x.fill();
      x.stroke();
      // side window and centre post
      x.beginPath();
      x.moveTo(cx - dir * 0.022 * w, 0.036 * h);
      x.lineTo(cx + dir * 0.052 * w, 0.031 * h);
      x.lineTo(cx + dir * 0.06 * w, 0.046 * h);
      x.lineTo(cx - dir * 0.002 * w, 0.061 * h);
      x.lineTo(cx - dir * 0.025 * w, 0.057 * h);
      x.closePath();
      x.fill();
      x.stroke();
      const gl = x.createLinearGradient(cx, 0.03 * h, cx + dir * 0.06 * w, 0.06 * h);
      gl.addColorStop(0, "rgba(130,190,235,.45)");
      gl.addColorStop(0.5, "rgba(255,255,255,.12)");
      gl.addColorStop(1, "rgba(180,220,245,.2)");
      x.fillStyle = gl;
      x.beginPath();
      x.moveTo(cx, 0.036 * h);
      x.lineTo(cx + dir * 0.05 * w, 0.033 * h);
      x.lineTo(cx + dir * 0.055 * w, 0.045 * h);
      x.lineTo(cx - dir * 0.002 * w, 0.058 * h);
      x.closePath();
      x.fill();
      x.restore();
    }

    windowBand(x, w, h, { start: 0.112, end: 0.86, step: 0.0168, width: 18, height: 17 });

    // Doors: forward, overwing exits, aft
    for (const side of [0.25, 0.75]) {
      door(x, w, h, side, 0.086, 0.037, 0.048, "EXIT");
      door(x, w, h, side, 0.79, 0.036, 0.046, "EXIT");
      // Overwing exit pair
      door(x, w, h, side, 0.47, 0.027, 0.036, "EXIT");
      door(x, w, h, side, 0.555, 0.027, 0.036, "EXIT");
    }
    // Cargo doors on the starboard belly flank
    for (const v of [0.105, 0.69]) {
      roundRect(x, w * 0.148, v * h - 0.036 * h, w * 0.085, h * 0.072, 10,
        "rgba(230,235,239,.35)", "rgba(28,42,56,.68)", 2.4);
      for (let k = 0; k < 4; k++) roundRect(x, w * 0.152, v * h - 0.022 * h + k * h * 0.011, 8, h * 0.006, 2, "#aab4bd");
      label(x, "CARGO", w * 0.192, v * h + h * 0.023, 11, "rgba(85,98,112,.85)", "center", 800);
    }

    // Titles and registrations
    for (const [side, xc] of [[0, 0.25 * w], [1, 0.75 * w]]) {
      textVertical(x, side, "SKYLINE", xc, 0.31 * h, 76, "#0b2744", 900);
      textVertical(x, side, "AIR", xc, 0.42 * h, 44, "#0b7fa3", 800);
      textVertical(x, side, "N737SL", xc, 0.89 * h, 34, "#142b42", 700);
      textVertical(x, side, "737 MAX 8", xc, 0.935 * h, 21, "#415569", 700);
    }
    // Small technical stencils
    for (let i = 0; i < 28; i++) {
      const sx = (i % 2 ? 0.17 : 0.33) * w + (i % 2 ? 0 : 0.5 * w) - (i % 2 ? 0 : 0.0);
      const sy = (0.09 + i * 0.031) * h;
      x.fillStyle = "rgba(40,60,80,.42)";
      x.fillRect(sx - 10, sy, 20, 2);
      x.fillRect(sx - 6, sy + 5, 12, 2);
    }
    // Row number ticks beside the doors
    for (let i = 0; i < 26; i++) {
      const vy = (0.14 + i * 0.027) * h;
      label(x, String(1 + i), 0.206 * w, vy, 8, "rgba(40,60,80,.55)");
      label(x, String(1 + i), 0.794 * w, vy, 8, "rgba(40,60,80,.55)");
    }
    set.fuselage = canvasTexture(c);
  }

  // Wing: u = chord, v = span. Root at top.
  {
    const w = 1024, h = 1024, c = makeCanvas(w, h), x = c.getContext("2d");
    wingSkin(x, w, h, {
      rootColor: "#aab4bc", midColor: "#c9d0d6", tipColor: "#dfe3e6",
      spars: [0.24, 0.52, 0.72],
      panels: [
        [0.72, 0.05, 0.99, 0.36, "FLAP"],
        [0.72, 0.62, 0.99, 0.9, "FLAP"],
        [0.72, 0.4, 0.99, 0.59, "AILERON"],
        [0.58, 0.11, 0.7, 0.24, "SPOILER"],
        [0.58, 0.3, 0.7, 0.42, "SPOILER"],
        [0.58, 0.64, 0.7, 0.76, "SPOILER"],
        [0.58, 0.8, 0.7, 0.9, "SPOILER"]
      ],
      stripe: ["#0c2742", "#0b7fa3", "#f0a23b"],
      marking: "N737SL",
      walkway: true
    });
    // Winglet fairing base and tip cap
    x.fillStyle = "rgba(11,39,66,.9)";
    x.fillRect(0, h * 0.972, w, h * 0.028);
    set.wing = canvasTexture(c);
  }

  // Tail fin: symmetric emblem only (so both sides read naturally)
  {
    const w = 768, h = 1024, c = makeCanvas(w, h), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#071b31");
    g.addColorStop(0.55, "#0d3555");
    g.addColorStop(1, "#0b6c8d");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // Sunburst / soaring wing emblem
    const cx = w * 0.52, cy = h * 0.52;
    for (let i = 0; i < 9; i++) {
      x.strokeStyle = `rgba(240,162,59,${0.5 - i * 0.04})`;
      x.lineWidth = 12 - i;
      x.beginPath();
      x.arc(cx - w * 0.08, cy + h * 0.12, w * (0.16 + i * 0.035), Math.PI * 1.05, Math.PI * 1.95);
      x.stroke();
    }
    x.fillStyle = "#f3a73e";
    x.beginPath();
    x.arc(cx - w * 0.06, cy + h * 0.04, w * 0.095, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#eef4f7";
    x.beginPath();
    x.moveTo(cx - w * 0.35, cy + h * 0.22);
    x.quadraticCurveTo(cx - w * 0.05, cy - h * 0.02, cx + w * 0.4, cy - h * 0.18);
    x.quadraticCurveTo(cx + w * 0.04, cy + h * 0.08, cx - w * 0.08, cy + h * 0.29);
    x.quadraticCurveTo(cx - w * 0.16, cy + h * 0.12, cx - w * 0.35, cy + h * 0.22);
    x.fill();
    // Rib seams and rudder hinges
    for (let v = 0.1; v < 1; v += 0.14) {
      line(x, 0, h * v, w, h * v, "rgba(255,255,255,.12)", 1.5);
      rivets(x, 0, h * v + 4, w, h * v + 4, 18, 0.9, "rgba(210,230,245,.13)");
    }
    for (const u of [0.18, 0.42, 0.62, 0.75]) {
      line(x, w * u, 0, w * u, h, "rgba(255,255,255,.1)", 1.5);
    }
    line(x, w * 0.76, 0, w * 0.76, h, "rgba(3,12,22,.65)", 3);
    line(x, w * 0.775, 0, w * 0.775, h, "rgba(255,255,255,.18)", 1.2);
    x.fillStyle = "rgba(240,162,59,.95)";
    x.fillRect(0, h * 0.955, w, h * 0.045);
    set.fin = canvasTexture(c);
  }

  // Engine cowl
  {
    const w = 768, h = 512, c = makeCanvas(w, h), x = c.getContext("2d");
    engineSkin(x, w, h, { base: "#eef1f3", band: ["#0c2742", "#0e6789", "#18a5b8"] });
    for (let i = 0; i < 10; i++) {
      const u = 0.08 + i * 0.1;
      label(x, "LEAP-1B", w * u, h * 0.53, 15, "rgba(20,40,60,.8)");
      label(x, "N737SL", w * u, h * 0.95, 12, "rgba(235,242,246,.8)");
    }
    set.engine = canvasTexture(c);
  }

  // High-bypass fan face and spinner
  {
    const w = 512, h = 512, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#0b1118";
    x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.5);
    g.addColorStop(0, "#3d4c5d");
    g.addColorStop(0.25, "#1c2835");
    g.addColorStop(1, "#05090e");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      x.save();
      x.translate(w * 0.5, h * 0.5);
      x.rotate((i / 22) * Math.PI * 2);
      const fg = x.createLinearGradient(0, 30, 0, h * 0.5);
      fg.addColorStop(0, "#738397");
      fg.addColorStop(0.6, "#313e4c");
      fg.addColorStop(1, "#111922");
      x.fillStyle = fg;
      x.beginPath();
      x.moveTo(-9, 34);
      x.quadraticCurveTo(-35, 140, -22, h * 0.49);
      x.quadraticCurveTo(8, h * 0.46, 26, h * 0.48);
      x.quadraticCurveTo(20, 140, 9, 34);
      x.closePath();
      x.fill();
      x.restore();
    }
    // Spinner with painted spiral
    const sg = x.createRadialGradient(w * 0.45, h * 0.43, 2, w * 0.5, h * 0.5, 70);
    sg.addColorStop(0, "#f7f9fa");
    sg.addColorStop(0.7, "#c6cdd4");
    sg.addColorStop(1, "#4e5c69");
    x.fillStyle = sg;
    x.beginPath();
    x.arc(w * 0.5, h * 0.5, 68, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#0c2742";
    x.lineWidth = 10;
    x.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = i * 0.24, r = 8 + i * 1.45;
      const px = w * 0.5 + Math.cos(a) * r, py = h * 0.5 + Math.sin(a) * r;
      if (!i) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.stroke();
    set.fan = canvasTexture(c, { clamp: true });
  }

  // Tyre sidewall with embossed lettering
  {
    const w = 512, h = 128, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#12161b";
    x.fillRect(0, 0, w, h);
    for (const u of [0.25, 0.75]) {
      x.save();
      x.translate(w * u, h * 0.5);
      label(x, "SKYLINE  AERO  H44.5/17.5  RADIAL", 0, 0, 15, "rgba(185,195,205,.44)", "center", 800, 2.5);
      x.restore();
    }
    x.fillStyle = "rgba(255,255,255,.08)";
    x.fillRect(0, 8, w, 4);
    x.fillRect(0, h - 12, w, 4);
    set.tyre = canvasTexture(c);
  }
  return set;
}

function buildLearjetTextures() {
  const set = {};
  // Learjet fuselage: u=0 belly, .25 starboard, .5 roof, .75 port
  {
    const w = 1024, h = 1536, c = makeCanvas(w, h), x = c.getContext("2d");
    fuselageShell(x, w, h, "#f7f8f9", "#dfe4e8");
    const belly = x.createLinearGradient(0, 0, w * 0.13, 0);
    belly.addColorStop(0, "#8e99a3");
    belly.addColorStop(0.6, "#a7b1ba");
    belly.addColorStop(1, "rgba(210,216,220,0)");
    x.fillStyle = belly;
    x.fillRect(0, 0, w * 0.13, h);
    x.save();
    x.translate(w, 0);
    x.scale(-1, 1);
    x.fillStyle = belly;
    x.fillRect(0, 0, w * 0.13, h);
    x.restore();

    // Sweeping graphite / copper speed ribbon
    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1;
      const base = (side === 0 ? 0.25 : 0.75) * w;
      const ribbon = (off0, off1, color) => {
        x.fillStyle = color;
        x.beginPath();
        for (let i = 0; i <= 30; i++) {
          const v = i / 30;
          const px = base + dir * (off0 * w + Math.sin(v * 4.2 + (side ? 0.7 : 0)) * 14 - v * 16);
          if (!i) x.moveTo(px, v * h); else x.lineTo(px, v * h);
        }
        for (let i = 30; i >= 0; i--) {
          const v = i / 30;
          x.lineTo(base + dir * (off1 * w + Math.sin(v * 4.2 + (side ? 0.7 : 0)) * 20 - v * 16), v * h);
        }
        x.closePath();
        x.fill();
      };
      ribbon(0.238, 0.155, "#18222d");
      ribbon(0.155, 0.136, "#b9773f");
      ribbon(0.136, 0.128, "#e3b077");
    }
    // Roof highlight
    const roof = x.createLinearGradient(w * 0.4, 0, w * 0.6, 0);
    roof.addColorStop(0, "rgba(255,255,255,0)");
    roof.addColorStop(0.5, "rgba(255,255,255,.42)");
    roof.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = roof;
    x.fillRect(w * 0.4, 0, w * 0.2, h);

    skinLines(x, w, h, 1 / 20, 0.19);
    line(x, 0, 0.032 * h, w, 0.032 * h, "rgba(24,34,45,.6)", 3);

    // Glazing: cockpit windscreen and side windows
    for (const side of [0.25, 0.75]) {
      const dir = side < 0.5 ? 1 : -1;
      const cx = side * w;
      for (const [o0, o1, v0, v1] of [[-0.028, 0.06, 0.04, 0.072], [0.012, 0.064, 0.027, 0.043]]) {
        x.fillStyle = "#12202d";
        x.strokeStyle = "#5d6a76";
        x.lineWidth = 4;
        x.beginPath();
        x.moveTo(cx + dir * o0 * w, v0 * h);
        x.lineTo(cx + dir * o1 * w, (v0 - 0.003) * h);
        x.lineTo(cx + dir * (o1 + 0.004) * w, v1 * h);
        x.lineTo(cx + dir * o0 * w, (v1 + 0.004) * h);
        x.closePath();
        x.fill();
        x.stroke();
      }
      const gl = x.createLinearGradient(cx, 0.03 * h, cx + dir * 0.06 * w, 0.07 * h);
      gl.addColorStop(0, "rgba(140,195,235,.45)");
      gl.addColorStop(0.6, "rgba(255,255,255,.12)");
      gl.addColorStop(1, "rgba(170,210,235,.18)");
      x.fillStyle = gl;
      x.beginPath();
      x.moveTo(cx, 0.04 * h);
      x.lineTo(cx + dir * 0.055 * w, 0.038 * h);
      x.lineTo(cx + dir * 0.058 * w, 0.042 * h);
      x.lineTo(cx, 0.063 * h);
      x.closePath();
      x.fill();
    }

    // Oval cabin windows
    windowBand(x, w, h, { start: 0.138, end: 0.67, step: 0.034, width: 27, height: 22, radius: 11 });

    // Doors and baggage bay
    for (const side of [0.25, 0.75]) door(x, w, h, side, 0.108, 0.045, 0.05, "EXIT");
    roundRect(x, w * 0.186, 0.84 * h - 0.026 * h, w * 0.072, h * 0.052, 7,
      "rgba(225,230,235,.35)", "rgba(28,42,56,.66)", 2.2);
    label(x, "BAGGAGE", w * 0.222, 0.862 * h, 10, "rgba(40,55,70,.8)");

    for (const [side, xc] of [[0, 0.25 * w], [1, 0.75 * w]]) {
      textVertical(x, side, "SKYLINE", xc, 0.29 * h, 82, "#17232f", 900);
      textVertical(x, side, "LEARJET 60", xc, 0.435 * h, 34, "#a16837", 700);
      textVertical(x, side, "N60SL", xc, 0.775 * h, 36, "#1c2b3a", 700);
    }
    // Technical stencils
    for (let i = 0; i < 20; i++) {
      const sx = (i % 2 ? 0.165 : 0.335) * w + (i % 2 ? 0 : 0.5 * w);
      const sy = (0.12 + i * 0.035) * h;
      x.fillStyle = "rgba(40,60,80,.42)";
      x.fillRect(sx - 10, sy, 20, 2);
      x.fillRect(sx - 6, sy + 5, 12, 2);
    }
    set.fuselage = canvasTexture(c);
  }

  {
    const w = 1024, h = 1024, c = makeCanvas(w, h), x = c.getContext("2d");
    wingSkin(x, w, h, {
      rootColor: "#bcc5cc", midColor: "#d2d8dd", tipColor: "#eef1f3",
      spars: [0.22, 0.48, 0.74],
      panels: [
        [0.7, 0.72, 0.99, 0.89, "FLAP"],
        [0.7, 0.46, 0.99, 0.65, "FLAP"],
        [0.7, 0.25, 0.99, 0.42, "AILERON"],
        [0.57, 0.12, 0.68, 0.23, "SPOILER"],
        [0.57, 0.52, 0.68, 0.63, "SPOILER"]
      ],
      stripe: ["#18222d", "#b9773f", "#e3b077"],
      marking: "N60SL",
      walkway: true
    });
    // De-ice boot leading edge (matte black strip)
    x.fillStyle = "rgba(26,30,34,.9)";
    x.fillRect(0, 0, w * 0.06, h);
    line(x, w * 0.06, 0, w * 0.06, h, "rgba(230,235,240,.55)", 2);
    // Tip tank interface
    x.fillStyle = "#e9edf0";
    x.fillRect(0, h * 0.94, w, h * 0.06);
    set.wing = canvasTexture(c);
  }

  {
    const w = 640, h = 768, c = makeCanvas(w, h), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#151f2a");
    g.addColorStop(0.6, "#203242");
    g.addColorStop(1, "#b9773f");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // Stylised twin chevrons (symmetric)
    x.fillStyle = "#e7edf1";
    x.beginPath();
    x.moveTo(w * 0.08, h * 0.62);
    x.lineTo(w * 0.56, h * 0.12);
    x.lineTo(w * 0.72, h * 0.12);
    x.lineTo(w * 0.28, h * 0.66);
    x.lineTo(w * 0.72, h * 0.92);
    x.lineTo(w * 0.52, h * 0.92);
    x.lineTo(w * 0.08, h * 0.7);
    x.closePath();
    x.fill();
    x.fillStyle = "#d79a5d";
    x.beginPath();
    x.moveTo(w * 0.27, h * 0.62);
    x.lineTo(w * 0.67, h * 0.2);
    x.lineTo(w * 0.76, h * 0.2);
    x.lineTo(w * 0.39, h * 0.65);
    x.lineTo(w * 0.75, h * 0.9);
    x.lineTo(w * 0.64, h * 0.9);
    x.closePath();
    x.fill();
    for (let v = 0.12; v < 1; v += 0.13) {
      line(x, 0, h * v, w, h * v, "rgba(255,255,255,.14)", 1.4);
      rivets(x, 0, h * v + 4, w, h * v + 4, 18, 0.9, "rgba(225,235,245,.18)");
    }
    for (const u of [0.17, 0.36, 0.62, 0.78]) line(x, w * u, 0, w * u, h, "rgba(255,255,255,.1)", 1.4);
    line(x, w * 0.76, 0, w * 0.76, h, "rgba(0,0,0,.65)", 3);
    set.fin = canvasTexture(c);
  }

  {
    const w = 512, h = 384, c = makeCanvas(w, h), x = c.getContext("2d");
    ctxBase(x, w, h, "#e9edf0");
    // Rear fuselage engine pod, v = front to rear
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#cdd4da");
    g.addColorStop(0.25, "#eef1f3");
    g.addColorStop(0.65, "#dfe4e8");
    g.addColorStop(1, "#3a4652");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#18222d";
    x.fillRect(0, h * 0.62, w, h * 0.14);
    x.fillStyle = "#b9773f";
    x.fillRect(0, h * 0.76, w, h * 0.035);
    for (let v = 0.12; v < 1; v += 0.18) {
      line(x, 0, h * v, w, h * v, "rgba(35,48,60,.45)", 1.5);
      rivets(x, 0, h * v + 4, w, h * v + 4, 16, 0.9, "rgba(30,42,55,.28)");
    }
    for (let u = 0; u < 1; u += 0.084) line(x, w * u, 0, w * u, h, "rgba(35,48,60,.25)", 1);
    for (let i = 0; i < 8; i++) label(x, "N60SL", w * (0.06 + i * 0.125), h * 0.86, 11, "rgba(235,240,245,.8)");
    set.engine = canvasTexture(c);
  }

  {
    const w = 256, h = 256, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#111820";
    x.fillRect(0, 0, w, h);
    const g = x.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.5);
    g.addColorStop(0, "#5f6f80");
    g.addColorStop(0.3, "#2a3949");
    g.addColorStop(1, "#080d13");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      x.save();
      x.translate(w * 0.5, h * 0.5);
      x.rotate((i / 18) * Math.PI * 2);
      x.fillStyle = i % 2 ? "#5c6d80" : "#3c4b5c";
      x.beginPath();
      x.moveTo(-5, 20);
      x.lineTo(-18, w * 0.48);
      x.lineTo(14, w * 0.48);
      x.lineTo(6, 20);
      x.closePath();
      x.fill();
      x.restore();
    }
    x.fillStyle = "#d5dce2";
    x.beginPath();
    x.arc(w * 0.5, h * 0.5, 27, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "#18222d";
    x.lineWidth = 5;
    x.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = i * 0.3, r = 3 + i * 0.9;
      const px = w * 0.5 + Math.cos(a) * r, py = h * 0.5 + Math.sin(a) * r;
      if (!i) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.stroke();
    set.fan = canvasTexture(c, { clamp: true });
  }

  // Tip tank texture (u around, v nose->tail)
  {
    const w = 512, h = 512, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#eef1f4";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#18222d";
    x.fillRect(0, h * 0.3, w, h * 0.1);
    x.fillStyle = "#b9773f";
    x.fillRect(0, h * 0.4, w, h * 0.025);
    for (let v = 0.08; v < 1; v += 0.12) {
      line(x, 0, h * v, w, h * v, "rgba(35,48,60,.4)", 1.4);
      rivets(x, 0, h * v + 4, w, h * v + 4, 16, 0.9, "rgba(30,42,55,.25)");
    }
    label(x, "NO STEP", w * 0.5, h * 0.7, 16, "rgba(180,35,32,.85)");
    set.tank = canvasTexture(c);
  }
  return set;
}

function ctxBase(x, w, h, color) {
  x.fillStyle = color;
  x.fillRect(0, 0, w, h);
}

function buildF20Textures() {
  const set = {};
  // F-20 fuselage wrap: 1024 x 1024, nose at v=0
  {
    const w = 1024, h = 1024, c = makeCanvas(w, h), x = c.getContext("2d");
    fuselageShell(x, w, h, "#aab4bb", "#8f9ba4");
    // Splinter aggressor camouflage shapes (four-tone grey)
    const patches = [
      ["#7f8d97", 0.02, 0.04, 0.23, 0.2], ["#c9d0d4", 0.23, 0.12, 0.5, 0.26],
      ["#6d7c87", 0.5, 0.03, 0.76, 0.2], ["#b8c1c7", 0.76, 0.1, 1.01, 0.3],
      ["#c5ccd1", 0.0, 0.34, 0.2, 0.55], ["#65747f", 0.2, 0.28, 0.47, 0.48],
      ["#d0d6da", 0.47, 0.36, 0.72, 0.58], ["#77858f", 0.72, 0.3, 1.0, 0.5],
      ["#8f9ba4", 0.02, 0.62, 0.3, 0.86], ["#5d6b76", 0.3, 0.52, 0.52, 0.72],
      ["#aeb8bf", 0.52, 0.6, 0.8, 0.85], ["#7b8892", 0.8, 0.56, 1.01, 0.8],
      ["#687782", 0.05, 0.84, 0.36, 1.0], ["#bcc5ca", 0.36, 0.74, 0.64, 1.0],
      ["#5b6974", 0.64, 0.82, 1.0, 1.0]
    ];
    for (const [col, u0, v0, u1, v1] of patches) {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(u0 * w, v0 * h);
      x.lineTo((u0 + (u1 - u0) * 0.52) * w, v0 * h);
      x.lineTo(u1 * w, (v0 + (v1 - v0) * 0.34) * h);
      x.lineTo((u0 + (u1 - u0) * 0.82) * w, v1 * h);
      x.lineTo((u0 + (u1 - u0) * 0.24) * w, v1 * h);
      x.lineTo(u0 * w, (v0 + (v1 - v0) * 0.62) * h);
      x.closePath();
      x.fill();
    }
    // Soft wear / fading
    const wear = x.createLinearGradient(0, 0, 0, h);
    wear.addColorStop(0, "rgba(255,255,255,.12)");
    wear.addColorStop(0.5, "rgba(255,255,255,0)");
    wear.addColorStop(1, "rgba(10,18,25,.24)");
    x.fillStyle = wear;
    x.fillRect(0, 0, w, h);

    skinLines(x, w, h, 1 / 19, 0.28);
    // Nose radome
    x.fillStyle = "#3e4a55";
    x.fillRect(0, 0, w, h * 0.022);
    line(x, 0, h * 0.022, w, h * 0.022, "rgba(220,228,234,.4)", 2);

    // Shark mouth on both forward flanks (u=.25 and .75 columns)
    for (const side of [0.25, 0.75]) {
      const dir = side < 0.5 ? 1 : -1;
      const cx = side * w;
      x.save();
      x.fillStyle = "#b6202b";
      x.beginPath();
      x.moveTo(cx + dir * 0.01 * w, 0.07 * h);
      x.lineTo(cx + dir * 0.10 * w, 0.105 * h);
      x.lineTo(cx + dir * 0.085 * w, 0.155 * h);
      x.lineTo(cx - dir * 0.015 * w, 0.14 * h);
      x.closePath();
      x.fill();
      // white teeth zig-zag along the upper lip
      x.fillStyle = "#f1f3f2";
      for (let i = 0; i < 8; i++) {
        const t0 = i / 8, t1 = (i + 0.58) / 8, t2 = (i + 1) / 8;
        const p0x = cx + dir * (0.01 + (0.1 - 0.01) * t0) * w, p0y = (0.07 + 0.035 * t0) * h;
        const p1x = cx + dir * (0.01 + (0.1 - 0.01) * t0) * w, p1y = (0.098 + 0.035 * t0) * h;
        const p2x = cx + dir * (0.01 + (0.1 - 0.01) * t2) * w, p2y = (0.07 + 0.035 * t2) * h;
        x.beginPath();
        x.moveTo(p0x + dir * 0.0, p0y);
        x.lineTo(p1x + dir * 0.02 * w, p1y);
        x.lineTo(p2x, p2y);
        x.closePath();
        x.fill();
      }
      // angular eye
      x.fillStyle = "#f0f2f1";
      x.beginPath();
      x.moveTo(cx + dir * 0.06 * w, 0.075 * h);
      x.lineTo(cx + dir * 0.105 * w, 0.088 * h);
      x.lineTo(cx + dir * 0.08 * w, 0.102 * h);
      x.lineTo(cx + dir * 0.058 * w, 0.09 * h);
      x.closePath();
      x.fill();
      x.fillStyle = "#0d141b";
      x.beginPath();
      x.ellipse(cx + dir * 0.08 * w, 0.088 * h, w * 0.011, h * 0.007, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }

    // Panel hinges, access hatches and gun bay outlines
    for (const [u, v, rw, rh] of [[0.25, 0.3, 0.055, 0.04], [0.75, 0.3, 0.055, 0.04], [0.25, 0.52, 0.075, 0.055], [0.75, 0.52, 0.075, 0.055]]) {
      roundRect(x, (u - rw / 2) * w, (v - rh / 2) * h, rw * w, rh * h, 8,
        null, "rgba(20,30,40,.55)", 2.2);
    }
    // Maintenance stencils along the spines
    for (let i = 0; i < 16; i++) {
      const vy = (0.2 + i * 0.044) * h;
      label(x, i % 2 ? "NO STEP" : "RESCUE", 0.12 * w, vy, 12, "rgba(185,40,36,.9)", "center", 800, 1);
      label(x, i % 2 ? "DANGER" : "JET FUEL", 0.38 * w, vy, 11, "rgba(25,38,50,.72)", "center", 800, 1);
      label(x, i % 2 ? "NO STEP" : "RESCUE", 0.62 * w, vy, 12, "rgba(185,40,36,.9)", "center", 800, 1);
      label(x, i % 2 ? "DANGER" : "JET FUEL", 0.88 * w, vy, 11, "rgba(25,38,50,.72)", "center", 800, 1);
    }
    // Red tail band and serial
    x.fillStyle = "#a91f28";
    x.fillRect(0, h * 0.93, w, h * 0.035);
    for (const [side, xc] of [[0, 0.25 * w], [1, 0.75 * w]]) {
      textVertical(x, side, "NX20TS", xc, 0.885 * h, 34, "#e8edf0", 800);
      textVertical(x, side, "TIGERSHARK", xc, 0.45 * h, 40, "#e8edf0", 800);
    }
    set.fuselage = canvasTexture(c);
  }

  // F-20 wing: delta planform with LERX, span root->tip
  {
    const w = 1024, h = 1024, c = makeCanvas(w, h), x = c.getContext("2d");
    wingSkin(x, w, h, {
      rootColor: "#7e8b95", midColor: "#9da8b0", tipColor: "#b6c0c6",
      spars: [0.24, 0.5, 0.76],
      panels: [
        [0.7, 0.32, 0.99, 0.54, "FLAP"],
        [0.7, 0.62, 0.99, 0.86, "FLAP"],
        [0.7, 0.89, 0.99, 0.985, "AILERON"]
      ],
      marking: "NX20TS",
      fuelCaps: [[0.2, 0.25], [0.15, 0.62], [0.55, 0.8]]
    });
    // Splinter patches on wing
    x.fillStyle = "rgba(65,80,92,.55)";
    x.beginPath();
    x.moveTo(w * 0.28, 0); x.lineTo(w * 0.56, 0); x.lineTo(w * 0.68, h * 0.23); x.lineTo(w * 0.32, h * 0.16);
    x.closePath(); x.fill();
    x.fillStyle = "rgba(205,212,216,.42)";
    x.beginPath();
    x.moveTo(w * 0.2, h * 0.46); x.lineTo(w * 0.64, h * 0.5); x.lineTo(w * 0.74, h * 0.68); x.lineTo(w * 0.26, h * 0.62);
    x.closePath(); x.fill();
    // Wingtip missile rail
    x.fillStyle = "#2b3239";
    x.fillRect(0, h * 0.975, w, h * 0.025);
    // Yellow leading edge warning strip near root
    x.fillStyle = "rgba(226,178,48,.9)";
    x.fillRect(w * 0.018, h * 0.02, w * 0.015, h * 0.96);
    set.wing = canvasTexture(c);
  }

  // Fin
  {
    const w = 640, h = 768, c = makeCanvas(w, h), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#7e8d98");
    g.addColorStop(1, "#9aa6af");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // Bold aggressor tail flash
    x.fillStyle = "#202b36";
    x.beginPath();
    x.moveTo(0, h * 0.08); x.lineTo(w * 0.74, h * 0.08); x.lineTo(w, h * 0.34); x.lineTo(w, h * 0.48);
    x.lineTo(w * 0.38, h * 0.48); x.closePath(); x.fill();
    x.fillStyle = "#b7202b";
    x.beginPath();
    x.moveTo(0, h * 0.12); x.lineTo(w * 0.66, h * 0.12); x.lineTo(w, h * 0.38); x.lineTo(w, h * 0.41);
    x.lineTo(w * 0.64, h * 0.18); x.lineTo(0, h * 0.18); x.closePath(); x.fill();
    // Star roundel (symmetric five-point star in ring)
    const cx = w * 0.42, cy = h * 0.62, R = w * 0.17;
    x.strokeStyle = "#e4e9ec";
    x.lineWidth = 8;
    x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#e4e9ec";
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.42 : R * 0.86;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (!i) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath(); x.fill();
    x.fillStyle = "#b7202b";
    x.beginPath(); x.arc(cx, cy, R * 0.24, 0, Math.PI * 2); x.fill();
    // Panel lines
    for (let v = 0.16; v < 1; v += 0.14) {
      line(x, 0, h * v, w, h * v, "rgba(25,38,50,.34)", 1.6);
      rivets(x, 0, h * v + 4, w, h * v + 4, 17, 0.9, "rgba(20,32,45,.24)");
    }
    for (const u of [0.2, 0.42, 0.62, 0.77]) line(x, w * u, 0, w * u, h, "rgba(25,38,50,.26)", 1.4);
    line(x, w * 0.77, 0, w * 0.77, h, "rgba(5,10,16,.7)", 3);
    set.fin = canvasTexture(c);
  }

  // Engine nozzle and intake interior
  {
    const w = 512, h = 256, c = makeCanvas(w, h), x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#59636b");
    g.addColorStop(0.45, "#2b3238");
    g.addColorStop(1, "#171c21");
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    for (let u = 0; u < 1; u += 0.03125) {
      const xx = u * w;
      line(x, xx, 0, xx, h, "rgba(8,12,16,.8)", 3);
      line(x, xx + 5, 0, xx + 5, h, "rgba(150,160,170,.25)", 1.5);
      rivets(x, xx + 10, h * 0.1, xx + 10, h * 0.92, 18, 1.1, "rgba(10,14,18,.6)");
    }
    x.fillStyle = "rgba(160,110,55,.35)";
    x.fillRect(0, h * 0.38, w, h * 0.1);
    x.fillStyle = "#c7a14a";
    x.fillRect(0, h * 0.06, w, h * 0.025);
    set.nozzle = canvasTexture(c);
  }

  // Ejection seat cushion / harness hint (used inside canopy)
  {
    const w = 256, h = 256, c = makeCanvas(w, h), x = c.getContext("2d");
    x.fillStyle = "#2c343d";
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) {
      line(x, 0, h + i * 16, w, i * 16, "rgba(0,0,0,.2)", 1);
    }
    x.fillStyle = "rgba(210,170,45,.8)";
    for (let i = 0; i < 8; i++) x.fillRect(w * 0.2, h * 0.42 + i * 10, w * 0.12, 5);
    x.fillStyle = "#1b2128";
    x.fillRect(w * 0.55, 0, w * 0.12, h);
    set.seat = canvasTexture(c);
  }
  return set;
}

export function aircraftTextures(key) {
  if (!cache.has(key)) {
    if (key === "boeing737") cache.set(key, build737Textures());
    else if (key === "learjet") cache.set(key, buildLearjetTextures());
    else cache.set(key, buildF20Textures());
  }
  return cache.get(key);
}

export function disposeAircraftTextureCache() {
  for (const set of cache.values()) {
    for (const tex of Object.values(set)) tex.dispose?.();
  }
  cache.clear();
}
