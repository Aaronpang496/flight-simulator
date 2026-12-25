// Canvas-painted instrument faces used by the original flight deck.
// These are generic, original layouts for the Skyline flight simulator.
import { makeCanvas, canvasTexture, rr, roundRect, line, screw, label, fitText } from "./canvas.js";

const CYAN = "#5fe6ff";
const GREEN = "#62ff9f";
const AMBER = "#ffbf4d";
const RED = "#ff6b61";
const WHITE = "#eef7fb";
const DIM = "#7c93a4";

function sevenSeg(ctx, text, x, y, size, color, { align = "center", glow = 10 } = {}) {
  ctx.save();
  ctx.font = `700 ${size}px "Courier New", ui-monospace, monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawGauge(ctx, cx, cy, r, value, max, title, color = CYAN) {
  // dark bezel
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.8)";
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#071018";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#3b4a58";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const start = Math.PI * 0.75, end = Math.PI * 2.25;
  ctx.lineCap = "butt";
  ctx.strokeStyle = "rgba(95,230,255,.18)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.82, start, end);
  ctx.stroke();
  const f = Math.max(0, Math.min(1, value / max));
  const g = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  g.addColorStop(0, "#34e08d");
  g.addColorStop(0.7, "#ffe066");
  g.addColorStop(1, "#ff6b61");
  ctx.strokeStyle = g;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.82, start, start + (end - start) * f);
  ctx.stroke();
  // ticks
  for (let i = 0; i <= 20; i++) {
    const a = start + (end - start) * (i / 20);
    const big = i % 5 === 0;
    ctx.strokeStyle = big ? WHITE : "rgba(220,235,245,.45)";
    ctx.lineWidth = big ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * (big ? 0.63 : 0.7), cy + Math.sin(a) * r * (big ? 0.63 : 0.7));
    ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
    ctx.stroke();
  }
  // needle
  const na = start + (end - start) * f;
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 4;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(na) * r * 0.18, cy - Math.sin(na) * r * 0.18);
  ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#dce8ef";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  // value and title
  sevenSeg(ctx, value.toFixed(1), cx, cy + r * 0.44, Math.max(18, r * 0.34), color);
  label(ctx, title, cx, cy - r * 0.3, Math.max(11, r * 0.16), DIM, "center", 800, 1.5);
  ctx.restore();
}

// ------------------------------------------------------------------ PFD
export function drawPFD(ctx, w, h, s = {}) {
  ctx.save();
  ctx.fillStyle = "#02080d";
  ctx.fillRect(0, 0, w, h);

  const pitch = s.pitch ?? 0;          // degrees, + nose up
  const bank = s.bank ?? 0;            // degrees, + right wing down
  const speed = s.speed ?? 0;          // knots
  const alt = s.alt ?? 0;              // feet
  const vs = s.vs ?? 0;                // feet per minute
  const hdg = ((s.heading ?? 0) % 360 + 360) % 360;
  const ap = s.ap ?? false;
  const approach = s.approach ?? false;
  const stall = s.stall ?? false;
  const gs = s.gs ?? 0;

  // Centre attitude area: circular, clipped
  const cx = w * 0.5, cy = h * 0.49, R = w * 0.335;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(bank * Math.PI / 180);
  const ppd = R / 26;
  const py = pitch * ppd;
  const sky = ctx.createLinearGradient(0, -R * 2, 0, 0);
  sky.addColorStop(0, "#0b5ca8");
  sky.addColorStop(1, "#37a7e8");
  ctx.fillStyle = sky;
  ctx.fillRect(-R * 2, -R * 4 + py, R * 4, R * 4);
  const gnd = ctx.createLinearGradient(0, 0, 0, R * 2);
  gnd.addColorStop(0, "#8a5a2a");
  gnd.addColorStop(1, "#43301a");
  ctx.fillStyle = gnd;
  ctx.fillRect(-R * 2, py, R * 4, R * 4);
  // horizon
  ctx.strokeStyle = "#f4fbff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-R * 1.5, py);
  ctx.lineTo(R * 1.5, py);
  ctx.stroke();
  // pitch ladder
  ctx.font = "700 14px ui-monospace, monospace";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f4fbff";
  ctx.strokeStyle = "#f4fbff";
  ctx.lineWidth = 2;
  for (let d = -30; d <= 30; d += 5) {
    if (d === 0) continue;
    const yy = py - d * ppd;
    if (Math.abs(yy) > R * 1.5) continue;
    const half = d % 10 === 0 ? R * 0.42 : R * 0.2;
    ctx.beginPath();
    ctx.moveTo(-half, yy);
    ctx.lineTo(-half * 0.35, yy);
    ctx.moveTo(half * 0.35, yy);
    ctx.lineTo(half, yy);
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillText(Math.abs(d), -half - 26, yy);
    if (d > 0) {
      ctx.textAlign = "right";
      ctx.fillText(Math.abs(d), half + 26, yy);
    }
  }
  ctx.restore();

  // Aircraft symbol
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#ffd23e";
  ctx.fillStyle = "#ffd23e";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.shadowColor = "#ffd23e";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(-R * 0.43, 0); ctx.lineTo(-R * 0.16, 0); ctx.lineTo(-R * 0.08, R * 0.08);
  ctx.moveTo(R * 0.43, 0); ctx.lineTo(R * 0.16, 0); ctx.lineTo(R * 0.08, R * 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Attitude circle bezel
  ctx.strokeStyle = "#5f6e7b";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#d9e5ed";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R - 5, 0, Math.PI * 2);
  ctx.stroke();

  // Bank scale and pointer
  for (let d = -60; d <= 60; d += 10) {
    const a = -Math.PI / 2 + d * Math.PI / 180;
    const big = d % 30 === 0;
    ctx.strokeStyle = big ? WHITE : DIM;
    ctx.lineWidth = big ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2));
    ctx.lineTo(cx + Math.cos(a) * (R + (big ? 15 : 9)), cy + Math.sin(a) * (R + (big ? 15 : 9)));
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-bank * Math.PI / 180);
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(0, -R - 3);
  ctx.lineTo(-8, -R - 18);
  ctx.lineTo(8, -R - 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Speed tape (left)
  const sx = w * 0.115, sy = h * 0.5, sh = h * 0.58;
  ctx.fillStyle = "rgba(7,16,24,.94)";
  ctx.fillRect(sx, sy - sh / 2, w * 0.135, sh);
  ctx.strokeStyle = "#8ba0b1";
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy - sh / 2, w * 0.135, sh);
  const pxPerKt = sh / 110;
  ctx.strokeStyle = WHITE;
  ctx.fillStyle = WHITE;
  ctx.lineWidth = 2;
  const baseSpd = Math.round(speed / 5) * 5;
  for (let d = -55; d <= 55; d += 5) {
    const sp = baseSpd + d;
    if (sp < 0) continue;
    const yy = sy - (sp - speed) * pxPerKt;
    if (Math.abs(yy - sy) > sh / 2) continue;
    const len = sp % 10 === 0 ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(sx, yy); ctx.lineTo(sx + len, yy); ctx.stroke();
    if (sp % 10 === 0) {
      ctx.font = "700 17px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(String(sp), sx + 20, yy);
    }
  }
  ctx.fillStyle = "#0a1118";
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 3;
  roundRect(ctx, sx - 28, sy - 21, 78, 42, 7, "#0a1118", "#ffd23e", 3);
  sevenSeg(ctx, String(Math.round(speed)), sx + 10, sy + 1, 30, WHITE, { glow: 7 });

  // Altitude tape (right)
  const ax = w * 0.745, ah = h * 0.58;
  ctx.fillStyle = "rgba(7,16,24,.94)";
  ctx.fillRect(ax, sy - ah / 2, w * 0.14, ah);
  ctx.strokeStyle = "#8ba0b1";
  ctx.lineWidth = 2;
  ctx.strokeRect(ax, sy - ah / 2, w * 0.14, ah);
  const pxPerFt = ah / 1100;
  for (let d = -500; d <= 500; d += 100) {
    const a = Math.round(alt / 100) * 100 + d;
    const yy = sy - (a - alt) * pxPerFt;
    if (Math.abs(yy - sy) > ah / 2) continue;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax + w * 0.14, yy); ctx.lineTo(ax + w * 0.14 - 12, yy); ctx.stroke();
    ctx.font = "700 17px ui-monospace, monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = WHITE;
    ctx.fillText(String(a), ax + w * 0.14 - 18, yy);
  }
  ctx.fillStyle = "#0a1118";
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 3;
  roundRect(ctx, ax + w * 0.14 - 76, sy - 24, 106, 48, 7, "#0a1118", "#ffd23e", 3);
  sevenSeg(ctx, String(Math.round(alt)), ax + w * 0.14 - 52, sy + 1, 30, WHITE, { glow: 7 });
  // ground tape shading
  if (alt < 2500) {
    const gy = sy + (alt - 0) * pxPerFt;
    ctx.fillStyle = "rgba(170,105,40,.35)";
    ctx.fillRect(ax, Math.min(sy + ah / 2, gy), w * 0.14, Math.max(0, Math.min(sy + ah / 2, gy + 400) - Math.min(sy + ah / 2, gy)));
  }

  // Vertical speed indicator
  const vx = w * 0.915;
  ctx.strokeStyle = "#8ba0b1";
  ctx.fillStyle = "rgba(7,16,24,.94)";
  ctx.lineWidth = 2;
  roundRect(ctx, vx - 25, sy - h * 0.24, 50, h * 0.48, 8, "rgba(7,16,24,.94)", "#8ba0b1", 2);
  for (let i = -4; i <= 4; i++) {
    const yy = sy + i * h * 0.05;
    ctx.strokeStyle = i === 0 ? WHITE : DIM;
    ctx.beginPath();
    ctx.moveTo(vx - (i % 2 === 0 ? 18 : 10), yy);
    ctx.lineTo(vx, yy);
    ctx.stroke();
  }
  const vy = sy - Math.max(-3.9, Math.min(3.9, vs / 1000)) * h * 0.05;
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(vx, sy); ctx.lineTo(vx + 17, vy); ctx.stroke();
  sevenSeg(ctx, (vs >= 0 ? "+" : "") + Math.round(vs / 10) * 10, vx, sy + h * 0.275, 17, WHITE, { glow: 4 });

  // Heading top strip
  ctx.fillStyle = "rgba(7,16,24,.94)";
  roundRect(ctx, w * 0.28, h * 0.03, w * 0.44, 44, 8, "rgba(7,16,24,.94)", "#8ba0b1", 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(w * 0.29, h * 0.03, w * 0.42, 44);
  ctx.clip();
  for (let d = -40; d <= 40; d += 5) {
    const hd = Math.round(hdg / 5) * 5 + d;
    const hx = w * 0.5 + (hd - hdg) * 6.2;
    const big = ((hd % 10) + 10) % 10 === 0;
    ctx.strokeStyle = big ? WHITE : DIM;
    ctx.lineWidth = big ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, 66); ctx.lineTo(hx, big ? 48 : 55); ctx.stroke();
    if (big) {
      ctx.font = "700 16px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = WHITE;
      ctx.fillText(String(((hd % 360) + 360) % 360).padStart(3, "0"), hx, 39);
    }
  }
  ctx.restore();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 73); ctx.lineTo(w * 0.5 - 7, 85); ctx.lineTo(w * 0.5 + 7, 85); ctx.closePath(); ctx.fill();
  sevenSeg(ctx, String(Math.round(hdg) % 360).padStart(3, "0"), w * 0.5, 100, 24, WHITE, { glow: 5 });

  // Flight mode annunciator
  ctx.fillStyle = "rgba(7,16,24,.88)";
  roundRect(ctx, w * 0.29, h * 0.77, w * 0.42, h * 0.065, 6, "rgba(7,16,24,.88)", "#506478", 1.5);
  sevenSeg(ctx, ap ? "CMD" : "FD", w * 0.35, h * 0.803, 18, GREEN, { glow: 5 });
  sevenSeg(ctx, approach ? "APP" : "HDG", w * 0.5, h * 0.803, 18, GREEN, { glow: 5 });
  sevenSeg(ctx, ap ? "ALT" : "MAN", w * 0.65, h * 0.803, 18, GREEN, { glow: 5 });

  // Bottom bar: G, AoA, speed trend, ILS hint
  ctx.fillStyle = "rgba(7,16,24,.92)";
  roundRect(ctx, w * 0.24, h * 0.86, w * 0.52, h * 0.105, 8, "rgba(7,16,24,.92)", "#506478", 1.5);
  sevenSeg(ctx, "GS " + gs.toFixed(1), w * 0.335, h * 0.912, 20, CYAN, { glow: 4 });
  sevenSeg(ctx, "AOA " + (s.aoa ?? 0).toFixed(1), w * 0.5, h * 0.912, 20, CYAN, { glow: 4 });
  sevenSeg(ctx, "G " + (s.gload ?? 1).toFixed(2), w * 0.662, h * 0.912, 20, CYAN, { glow: 4 });

  // Warnings
  if (stall) {
    ctx.save();
    ctx.shadowColor = RED; ctx.shadowBlur = 18;
    roundRect(ctx, w * 0.315, h * 0.71, w * 0.37, 42, 6, "#8b1617", RED, 3);
    label(ctx, "STALL", w * 0.5, h * 0.71 + 21, 28, "#fff2ee", "center", 900, 3);
    ctx.restore();
  }
  if (!(s.gear ?? true) && (s.alt ?? 0) < 800) {
    roundRect(ctx, w * 0.79, h * 0.77, w * 0.18, 38, 5, "rgba(170,105,10,.8)", AMBER, 2);
    label(ctx, "GEAR", w * 0.88, h * 0.77 + 19, 20, "#211403", "center", 900, 2);
  }
  // Subtle glass reflection
  const refl = ctx.createLinearGradient(0, 0, w, h);
  refl.addColorStop(0, "rgba(255,255,255,.08)");
  refl.addColorStop(0.35, "rgba(255,255,255,0)");
  refl.addColorStop(0.65, "rgba(255,255,255,0)");
  refl.addColorStop(1, "rgba(140,200,255,.05)");
  ctx.fillStyle = refl;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ------------------------------------------------------------------ ND
export function drawND(ctx, w, h, s = {}) {
  ctx.save();
  ctx.fillStyle = "#02080c";
  ctx.fillRect(0, 0, w, h);
  const hdg = ((s.heading ?? 0) % 360 + 360) % 360;
  const range = s.range ?? 20; // nautical miles full-scale radius
  const cx = w * 0.5, cy = h * 0.56, R = w * 0.41;

  // Compass arc (heading up, range rings)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // Range rings and radial ticks
  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = "rgba(110,160,185,.34)";
    ctx.lineWidth = i === 4 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * (i / 4), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 360; a += 10) {
    const ang = (a - hdg) * Math.PI / 180 - Math.PI / 2;
    const big = a % 30 === 0;
    ctx.strokeStyle = big ? "rgba(225,240,248,.8)" : "rgba(170,195,210,.4)";
    ctx.lineWidth = big ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * R * 0.94, cy + Math.sin(ang) * R * 0.94);
    ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
    ctx.stroke();
    if (big) {
      ctx.font = "700 16px ui-monospace, monospace";
      ctx.fillStyle = WHITE;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const card = { 0: "N", 90: "E", 180: "S", 270: "W" }[a] || String(a / 10);
      ctx.fillText(card, cx + Math.cos(ang) * R * 0.86, cy + Math.sin(ang) * R * 0.86);
    }
  }

  // Route line (from present position to the active waypoint)
  const wpBearing = (s.wpBearing ?? 25);
  const wpDist = s.wpDist ?? 14;
  const rPx = Math.min(R * 0.95, (wpDist / range) * R);
  const angB = (wpBearing - hdg) * Math.PI / 180 - Math.PI / 2;
  const wx = cx + Math.cos(angB) * rPx, wy = cy + Math.sin(angB) * rPx;
  ctx.strokeStyle = "#ff5bd8";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#ff5bd8";
  ctx.shadowBlur = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(wx, wy);
  ctx.stroke();
  ctx.shadowBlur = 0;
  // next leg
  const wp2Bearing = wpBearing + 8;
  ctx.setLineDash([12, 9]);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx + Math.cos((wp2Bearing - hdg) * Math.PI / 180 - Math.PI / 2) * R * 0.3,
    wy + Math.sin((wp2Bearing - hdg) * Math.PI / 180 - Math.PI / 2) * R * 0.3);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ff5bd8";
  ctx.beginPath();
  ctx.moveTo(wx, wy - 12); ctx.lineTo(wx + 12, wy); ctx.lineTo(wx, wy + 12); ctx.lineTo(wx - 12, wy);
  ctx.closePath(); ctx.fill();
  ctx.font = "700 15px ui-monospace, monospace";
  ctx.fillStyle = "#f5c7f0";
  ctx.textAlign = "left";
  ctx.fillText("SKY01", wx + 17, wy - 2);
  ctx.fillText(wpDist.toFixed(1) + "NM", wx + 17, wy + 17);

  // Runway symbol at destination bearing
  const rwBearing = s.rwyBearing ?? 110;
  const angR = (rwBearing - hdg) * Math.PI / 180 - Math.PI / 2;
  const rx = cx + Math.cos(angR) * R * 0.62, ry = cy + Math.sin(angR) * R * 0.62;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate((rwBearing - hdg) * Math.PI / 180);
  ctx.fillStyle = "#8fe9ff";
  ctx.fillRect(-9, -24, 18, 48);
  ctx.fillStyle = "#06202d";
  ctx.fillRect(-6, -20, 12, 40);
  ctx.strokeStyle = "#d8fbff";
  ctx.lineWidth = 2;
  ctx.strokeRect(-9, -24, 18, 48);
  ctx.restore();

  // Compass rose lettering in the lower half
  ctx.font = "700 22px ui-monospace, monospace";
  ctx.fillStyle = "rgba(130,180,205,.55)";
  ctx.textAlign = "center";
  ctx.fillText("N", cx, cy + R + 58);
  ctx.fillText("E", cx + R * 0.7, cy + R * 0.72);
  ctx.fillText("W", cx - R * 0.7, cy + R * 0.72);
  ctx.restore();

  // Compass circle bezel
  ctx.strokeStyle = "#607585";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Own-ship symbol
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#ffd23e";
  ctx.fillStyle = "#ffd23e";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.shadowColor = "#ffd23e";
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.moveTo(0, -28); ctx.lineTo(0, 22);
  ctx.moveTo(-13, -2); ctx.lineTo(0, -26); ctx.lineTo(13, -2);
  ctx.moveTo(-17, 13); ctx.lineTo(0, 2); ctx.lineTo(17, 13);
  ctx.stroke();
  ctx.restore();

  // Heading box and data blocks
  ctx.fillStyle = "rgba(7,16,24,.95)";
  roundRect(ctx, w * 0.36, 14, w * 0.28, 50, 7, "rgba(7,16,24,.95)", "#8ba0b1", 2);
  sevenSeg(ctx, String(Math.round(hdg) % 360).padStart(3, "0"), w * 0.5, 40, 31, WHITE, { glow: 5 });
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 78); ctx.lineTo(w * 0.5 - 8, 66); ctx.lineTo(w * 0.5 + 8, 66); ctx.closePath(); ctx.fill();

  // top corners: speed / altitude / wind
  ctx.fillStyle = "rgba(7,16,24,.94)";
  roundRect(ctx, 14, 14, 138, 68, 7, "rgba(7,16,24,.94)", "#607585", 1.5);
  sevenSeg(ctx, "GS " + Math.round(s.speed ?? 0), 78, 36, 23, CYAN, { glow: 4 });
  sevenSeg(ctx, "TAS " + Math.round((s.speed ?? 0) * 1.02), 78, 61, 18, WHITE, { glow: 3 });
  roundRect(ctx, w - 152, 14, 138, 68, 7, "rgba(7,16,24,.94)", "#607585", 1.5);
  sevenSeg(ctx, "WIND", w - 83, 33, 16, DIM, { glow: 2 });
  const wa = (s.windDir ?? 70) - hdg;
  ctx.save();
  ctx.translate(w - 112, 58);
  ctx.rotate(wa * Math.PI / 180);
  ctx.strokeStyle = CYAN; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -10); ctx.moveTo(-5, -3); ctx.lineTo(0, -10); ctx.lineTo(5, -3); ctx.stroke();
  ctx.restore();
  sevenSeg(ctx, (s.windSpeed ?? 12) + "KT", w - 72, 59, 17, CYAN, { glow: 3 });

  // Bottom data bar
  ctx.fillStyle = "rgba(7,16,24,.93)";
  roundRect(ctx, 14, h - 60, w - 28, 44, 7, "rgba(7,16,24,.93)", "#506478", 1.5);
  sevenSeg(ctx, (s.mode || "MAP") + "  " + range + "NM", w * 0.24, h - 38, 20, GREEN, { glow: 4 });
  sevenSeg(ctx, "APT " + String(Math.round(s.rwyBearing ?? 0)).padStart(3, "0") + "  " + (s.rwyDist ?? 8).toFixed(1) + "NM", w * 0.7, h - 38, 20, CYAN, { glow: 4 });

  // WX radar sweep hint
  ctx.save();
  ctx.globalAlpha = 0.14;
  const rad = ctx.createConicGradient(-0.6, cx, cy);
  rad.addColorStop(0, "rgba(80,255,170,0)");
  rad.addColorStop(0.05, "rgba(80,255,170,.9)");
  rad.addColorStop(0.1, "rgba(80,255,170,0)");
  ctx.fillStyle = rad;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ EICAS
export function drawEICAS(ctx, w, h, s = {}, { lower = false } = {}) {
  ctx.save();
  ctx.fillStyle = "#02080c";
  ctx.fillRect(0, 0, w, h);
  const n1L = s.n1L ?? 21, n1R = s.n1R ?? 21;
  const egtL = s.egtL ?? 420, egtR = s.egtR ?? 420;
  const n2L = s.n2L ?? 58, n2R = s.n2R ?? 58;
  const thr = s.throttle ?? 0;

  if (!lower) {
    // Upper EICAS: N1 primary, EGT secondary, fuel flow and warning messages
    ctx.fillStyle = "rgba(110,160,185,.28)";
    ctx.fillRect(0, 62, w, 2);
    label(ctx, "PRIMARY ENGINE DISPLAY", w * 0.5, 34, 22, CYAN, "center", 800, 2.4);

    drawGauge(ctx, w * 0.27, 205, 112, n1L, 110, "N1  %", GREEN);
    drawGauge(ctx, w * 0.73, 205, 112, n1R, 110, "N1  %", GREEN);
    drawGauge(ctx, w * 0.27, 438, 76, egtL, 1000, "EGT  °C", AMBER);
    drawGauge(ctx, w * 0.73, 438, 76, egtR, 1000, "EGT  °C", AMBER);

    // Engine identifiers and fuel flow strip
    roundRect(ctx, w * 0.08, 330, w * 0.34, 56, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    roundRect(ctx, w * 0.58, 330, w * 0.34, 56, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    sevenSeg(ctx, "ENG 1", w * 0.17, 358, 22, CYAN, { glow: 4 });
    sevenSeg(ctx, "FF " + (thr * 2.3 + 0.4).toFixed(2) + "T", w * 0.32, 358, 19, CYAN, { glow: 3 });
    sevenSeg(ctx, "ENG 2", w * 0.67, 358, 22, CYAN, { glow: 4 });
    sevenSeg(ctx, "FF " + (thr * 2.3 + 0.4).toFixed(2) + "T", w * 0.82, 358, 19, CYAN, { glow: 3 });

    // Fuel and totalisers
    roundRect(ctx, w * 0.08, 520, w * 0.84, 40, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    sevenSeg(ctx, "FUEL  " + (12.4 + (s.fuel ?? 0)).toFixed(1) + " T", w * 0.28, 541, 21, CYAN, { glow: 3 });
    sevenSeg(ctx, "N2  " + n2L.toFixed(0) + "% / " + n2R.toFixed(0) + "%", w * 0.72, 541, 21, CYAN, { glow: 3 });

    // Alert messages at the top
    const msg = [];
    if (s.stall) msg.push(["STALL WARNING", RED]);
    else if (s.gearWarn) msg.push(["GEAR DISAGREE", AMBER]);
    else if (s.parked) msg.push(["PARKING BRAKE SET", AMBER]);
    else msg.push(["ENGINES NORMAL", GREEN]);
    ctx.fillStyle = "#071119";
    roundRect(ctx, w * 0.2, 4, w * 0.6, 22, 4, "#071119", "rgba(100,130,150,.5)", 1);
    // message in top line overlaps title; draw compact at the very top
    sevenSeg(ctx, msg[0][0], w * 0.5, 15, 14, msg[0][1], { glow: 3 });
  } else {
    // Lower EICAS: system synoptic (gear, flaps, fuel, hydraulics, controls)
    label(ctx, "SYSTEMS SYNOPSIS", w * 0.5, 27, 20, CYAN, "center", 800, 2);
    ctx.fillStyle = "rgba(110,160,185,.28)";
    ctx.fillRect(0, 50, w, 2);
    // Landing gear schematic
    const gx = w * 0.27, gy = 168;
    ctx.strokeStyle = "#88a2b5"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 54); ctx.lineTo(gx, gy + 32);
    ctx.moveTo(gx - 56, gy + 52); ctx.lineTo(gx - 56, gy + 12); ctx.lineTo(gx - 22, gy - 4);
    ctx.moveTo(gx + 56, gy + 52); ctx.lineTo(gx + 56, gy + 12); ctx.lineTo(gx + 22, gy - 4);
    ctx.stroke();
    for (const [xx, yy, down] of [[gx, gy + 36, s.gear ?? true], [gx - 56, gy + 56, s.gear ?? true], [gx + 56, gy + 56, s.gear ?? true]]) {
      ctx.fillStyle = down ? GREEN : "rgba(95,230,255,.2)";
      ctx.shadowColor = down ? GREEN : "transparent"; ctx.shadowBlur = down ? 10 : 0;
      roundRect(ctx, xx - 11, yy, 22, 22, 4, down ? "#26d785" : "#13242f", down ? "#bfffe0" : "#5f7888", 2);
      ctx.shadowBlur = 0;
    }
    sevenSeg(ctx, (s.gear ?? true) ? "GEAR DOWN" : "GEAR UP", gx, 262, 18, (s.gear ?? true) ? GREEN : CYAN, { glow: 3 });

    // Flap position indicator (vertical scale)
    const fx = w * 0.67, fy0 = 92, fy1 = 282;
    ctx.strokeStyle = "#7e98aa"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy0); ctx.lineTo(fx, fy1); ctx.stroke();
    for (let i = 0; i <= 5; i++) {
      const yy = fy0 + (fy1 - fy0) * i / 5;
      ctx.beginPath(); ctx.moveTo(fx - 8, yy); ctx.lineTo(fx + 8, yy); ctx.stroke();
      ctx.font = "700 13px ui-monospace, monospace";
      ctx.fillStyle = DIM; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(String(i * 5), fx + 15, yy);
    }
    const flapPos = s.flaps ?? true;
    const fy = fy0 + (fy1 - fy0) * (flapPos ? 1 : 0);
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath(); ctx.moveTo(fx - 10, fy); ctx.lineTo(fx - 26, fy - 8); ctx.lineTo(fx - 26, fy + 8); ctx.closePath(); ctx.fill();
    label(ctx, "FLAPS", fx, 66, 16, CYAN, "center", 800, 1.5);
    sevenSeg(ctx, flapPos ? "30" : "0", fx, 310, 20, flapPos ? GREEN : CYAN, { glow: 3 });

    // Fuel bar and brake / control indicators
    roundRect(ctx, w * 0.1, 348, w * 0.8, 32, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    ctx.fillStyle = "rgba(95,230,255,.16)";
    ctx.fillRect(w * 0.13, 357, w * 0.74, 14);
    const fuelFill = w * 0.74 * Math.max(0.15, Math.min(1, (s.fuelPct ?? 74) / 100));
    const fg = ctx.createLinearGradient(w * 0.13, 0, w * 0.87, 0);
    fg.addColorStop(0, GREEN); fg.addColorStop(1, CYAN);
    ctx.fillStyle = fg;
    ctx.fillRect(w * 0.13, 357, fuelFill, 14);
    label(ctx, "FUEL", w * 0.15, 332, 14, DIM, "left", 800, 1.5);

    // Control column and wheel deflection indicators
    const bx = w * 0.25, by = 438;
    roundRect(ctx, w * 0.1, 398, w * 0.36, 92, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    ctx.strokeStyle = "#6d8799"; ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.16, 414, w * 0.24, 58);
    const dotX = w * 0.28 + (s.stickX ?? 0) * w * 0.1;
    const dotY = 443 - (s.stickY ?? 0) * 22;
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath(); ctx.arc(dotX, dotY, 7, 0, Math.PI * 2); ctx.fill();
    label(ctx, "CONTROL", w * 0.14, 409, 12, DIM, "left", 800, 1);

    roundRect(ctx, w * 0.54, 398, w * 0.36, 92, 6, "rgba(8,20,28,.92)", "#526878", 1.5);
    const brakeOn = s.brake ?? false, spoilers = s.spoilers ?? false;
    ctx.fillStyle = brakeOn ? "#e8a52c" : "#13242f";
    ctx.beginPath(); ctx.arc(w * 0.64, 442, 20, 0, Math.PI * 2); ctx.fill();
    label(ctx, "BRK", w * 0.64, 443, 13, brakeOn ? "#241704" : DIM, "center", 900, 0.5);
    ctx.fillStyle = spoilers ? "#e8a52c" : "#13242f";
    ctx.beginPath(); ctx.arc(w * 0.8, 442, 20, 0, Math.PI * 2); ctx.fill();
    label(ctx, "SPLR", w * 0.8, 443, 12, spoilers ? "#241704" : DIM, "center", 900, 0.5);
  }
  // Glass sheen
  const refl = ctx.createLinearGradient(0, 0, w, h);
  refl.addColorStop(0, "rgba(255,255,255,.06)");
  refl.addColorStop(0.4, "rgba(255,255,255,0)");
  refl.addColorStop(1, "rgba(120,200,255,.05)");
  ctx.fillStyle = refl;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ------------------------------------------------------------------ MCP / glareshield
export function drawMCP(ctx, w, h, s = {}) {
  ctx.save();
  ctx.fillStyle = "#10161c";
  ctx.fillRect(0, 0, w, h);
  // outer trim
  ctx.strokeStyle = "#44525e";
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  const spd = s.mcpSpeed ?? 250, hdg = s.mcpHeading ?? 100, alt = s.mcpAlt ?? 30000, vs = s.mcpVS ?? 0;
  const bays = [0.03, 0.15, 0.35, 0.56, 0.77];
  const titles = ["SPEED", "HEADING", "ALTITUDE", "VERT SPEED", "COURSE"];
  const vals = [String(spd), String(Math.round(hdg)).padStart(3, "0"), String(alt), (vs >= 0 ? "+" : "") + vs, String(s.course ?? 100).padStart(3, "0")];
  const bw = 0.105;
  bays.forEach((b, i) => {
    const x = b * w, y = h * 0.24, ww = bw * w, hh = h * 0.5;
    roundRect(ctx, x, y, ww, hh, 8, "#05090c", "#384854", 3);
    // internal ribs
    ctx.fillStyle = "rgba(255,255,255,.035)";
    ctx.fillRect(x + 6, y + 6, ww - 12, 6);
    sevenSeg(ctx, vals[i], x + ww / 2, y + hh / 2 + 2, h * 0.31, AMBER, { glow: 13 });
    label(ctx, titles[i], x + ww / 2, y - 8, 15, "#cfe0ea", "center", 800, 1.4);
  });
  // annunciator lamps
  const lamps = [
    ["N1", true], ["SPEED", true], ["LVL CHG", false], ["HDG SEL", true], ["LNAV", true],
    ["VNAV", false], ["ALT HLD", true], ["V/S", true], ["APP", s.approach ?? false], ["CMD A", s.ap ?? false]
  ];
  const lw = w * 0.086, lh = h * 0.13;
  lamps.forEach(([name, on], i) => {
    const x = w * 0.035 + (i % 10) * lw * 0.985, y = h * 0.05;
    roundRect(ctx, x, y, lw * 0.9, lh, 4, on ? "#1e572f" : "#1b232b", on ? "#4ef08b" : "#3e4b56", 1.5);
    label(ctx, name, x + lw * 0.45, y + lh / 2, 12, on ? "#a9ffcb" : "#6f8291", "center", 800, 0.6);
  });
  ctx.restore();
}

export function drawEFIS(ctx, w, h, side = "L") {
  ctx.save();
  ctx.fillStyle = "#131a20";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#435360"; ctx.lineWidth = 5; ctx.strokeRect(2, 2, w - 4, h - 4);
  label(ctx, "EFIS  " + side, w * 0.5, 18, 16, "#cddbe4", "center", 800, 1.4);
  const items = [["APP", true], ["VOR", false], ["MAP", true], ["CTR", true], ["TFC", false], ["WX", false]];
  items.forEach(([t, on], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = w * (0.12 + col * 0.46), y = 36 + row * 25;
    roundRect(ctx, x, y, w * 0.32, 20, 4, on ? "#1e572f" : "#1b232b", on ? "#4ef08b" : "#3e4b56", 1.2);
    label(ctx, t, x + w * 0.16, y + 10, 13, on ? "#a9ffcb" : "#758896", "center", 800, 0.8);
  });
  // baro readout
  for (const [x, val] of [[w * 0.18, "29.92"], [w * 0.68, "29.92"]]) {
    roundRect(ctx, x - 26, h - 56, 64, 30, 5, "#04090c", "#3b4a56", 1.5);
    sevenSeg(ctx, val, x + 6, h - 40, 21, AMBER, { glow: 5 });
  }
  label(ctx, "BARO", w * 0.18, h - 66, 13, DIM, "center", 800, 1);
  label(ctx, "RST", w * 0.68, h - 66, 13, DIM, "center", 800, 1);
  ctx.restore();
}

// ------------------------------------------------------------------ CDU and radios
export function drawCDU(ctx, w, h, s = {}, title = "FMC") {
  ctx.save();
  ctx.fillStyle = "#1b2228";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#52606c"; ctx.lineWidth = 5; ctx.strokeRect(3, 3, w - 6, h - 6);
  label(ctx, "SKYLINE  FMC", w * 0.5, 20, 18, "#c8d5de", "center", 800, 1.8);
  // CRT display
  roundRect(ctx, w * 0.1, 38, w * 0.8, h * 0.36, 6, "#04120c", "#3c4b57", 4);
  const lines = [
    ["IDENT", "SKY01"],
    ["ORIGIN", "JULIANA"],
    ["DEST", s.dest || "NORTHFLD"],
    ["FLT NO", "SL737"],
    ["CO ROUTE", "ACTIVE"],
    ["CRZ ALT", "FL" + String(Math.round((s.crzAlt ?? 30000) / 100))]
  ];
  lines.forEach(([a, b], i) => {
    const yy = 62 + i * 21;
    sevenSeg(ctx, a, w * 0.15, yy, 14, "#59ff9a", { align: "left", glow: 3 });
    sevenSeg(ctx, b, w * 0.86, yy, 14, "#d6ffe5", { align: "right", glow: 3 });
  });
  sevenSeg(ctx, "<SELECT>   <INDEX>", w * 0.5, 38 + h * 0.36 - 13, 12, "#8fe0ac", { glow: 2 });
  // side line-select keys
  for (let i = 0; i < 6; i++) {
    const yy = 52 + i * 21;
    roundRect(ctx, w * 0.035, yy - 7, w * 0.055, 15, 3, "#3d4b57", "#8495a3", 1);
    roundRect(ctx, w * 0.91, yy - 7, w * 0.055, 15, 3, "#3d4b57", "#8495a3", 1);
  }
  // function key row
  const row = ["INIT REF", "RTE", "CLB", "CRZ", "DES", "MENU"];
  const kw = w * 0.83 / 6;
  row.forEach((t, i) => {
    const x = w * 0.085 + i * kw, y = 38 + h * 0.36 + 15;
    roundRect(ctx, x + 2, y, kw - 4, 24, 4, "#333f49", "#7f8e9b", 1.2);
    label(ctx, t, x + kw / 2, y + 12, 11, "#dfe8ee", "center", 800, 0.3);
  });
  // keypad
  const keys = [
    ["A", "B", "C", "D", "E"],
    ["F", "G", "H", "I", "J"],
    ["K", "L", "M", "N", "O"],
    ["P", "Q", "R", "S", "T"],
    ["U", "V", "W", "X", "Y"],
    ["Z", " ", ".", "+/-", "CLR"],
    ["1", "2", "3", "4", "5"],
    ["6", "7", "8", "9", "0"],
    ["DEL", "/", "SP", "EXEC", "NEXT"]
  ];
  const gx = w * 0.1, gy = 38 + h * 0.36 + 52, cw = w * 0.8 / 5, ch = (h - gy - 14) / keys.length;
  keys.forEach((r, ri) => r.forEach((t, ci) => {
    const x = gx + ci * cw + 2, y = gy + ri * ch + 1;
    const accent = t === "EXEC" ? "#6e5a17" : t === "CLR" || t === "DEL" ? "#5a2727" : "#2c3740";
    roundRect(ctx, x, y, cw - 4, ch - 3, 3, accent, "#7d8d9a", 1);
    label(ctx, t, x + (cw - 4) / 2, y + (ch - 3) / 2, Math.min(15, ch * 0.52), "#edf4f8", "center", 800, 0);
  }));
  ctx.restore();
}

export function drawRadio(ctx, w, h, s = {}, kind = "VHF") {
  ctx.save();
  ctx.fillStyle = "#1a2127";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#4a5965"; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
  const freqs = kind === "VHF" ? ["118.100", "121.900"] : ["108.900", "110.500"];
  for (let i = 0; i < 2; i++) {
    const x = w * (0.06 + i * 0.5), y = h * 0.26;
    roundRect(ctx, x, y, w * 0.38, h * 0.36, 5, "#050a0d", "#3c4b57", 2);
    sevenSeg(ctx, freqs[i], x + w * 0.19, y + h * 0.18, Math.min(28, w * 0.065), AMBER, { glow: 8 });
    label(ctx, kind + (i + 1), x + w * 0.19, h * 0.78, 15, "#cfdce6", "center", 800, 1.2);
    roundRect(ctx, x + w * 0.12, h * 0.88, w * 0.14, 9, 4, i === 0 ? "#1e572f" : "#3d4b57");
  }
  ctx.restore();
}

// ------------------------------------------------------------------ overhead & misc
export function drawOverhead(ctx, w, h, s = {}) {
  ctx.save();
  ctx.fillStyle = "#1a2229";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#5d6d7b"; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  // panel divisions
  const cols = [0.02, 0.26, 0.5, 0.74, 0.98];
  for (let i = 0; i <= 4; i++) {
    const x = cols[i] * w;
    line(ctx, x, 8, x, h - 8, "rgba(8,13,18,.8)", 4);
    line(ctx, x + 3, 8, x + 3, h - 8, "rgba(140,160,175,.35)", 1.4);
  }
  const titles = ["FLT CONTROL", "FUEL", "ELEC / HYD", "AIR / ANTI-ICE"];
  for (let c = 0; c < 4; c++) {
    const x0 = cols[c] * w, x1 = cols[c + 1] * w, cw = x1 - x0;
    label(ctx, titles[c], (x0 + x1) / 2, 24, 17, "#e1ebf2", "center", 800, 1.4);
    // rows of guarded switches and indicator lights
    for (let row = 0; row < 5; row++) {
      const y = 58 + row * 52;
      for (let k = 0; k < 4; k++) {
        const xx = x0 + cw * (0.14 + k * 0.24);
        // switch base
        roundRect(ctx, xx - 14, y - 9, 28, 18, 4, "#3c4b57", "#92a2af", 1.6);
        ctx.fillStyle = "#0b1117";
        ctx.beginPath(); ctx.arc(xx, y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#d7e0e7";
        ctx.beginPath(); ctx.ellipse(xx + 2, y - 7, 5, 10, 0.25, 0, Math.PI * 2); ctx.fill();
        // indicator light
        const colors = ["#39d98a", "#ffbf4d", "#5fe6ff", "#ff6b61"];
        const on = ((row * 3 + k + c) % 4) !== 3;
        const col = colors[(row + k + c) % 4];
        ctx.save();
        ctx.shadowColor = on ? col : "transparent"; ctx.shadowBlur = on ? 10 : 0;
        ctx.fillStyle = on ? col : "#22303a";
        ctx.beginPath(); ctx.arc(xx, y + 21 > h - 16 ? y - 20 : y - 4, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // labels
        ctx.save();
        ctx.translate(xx, y + 25);
        label(ctx, ["GEN", "BUS", "HYD", "FUEL", "PACK", "BLEED", "WING", "ENG", "APU", "PROBE"][(row + k + c) % 10], 0, 0, 10, "#b9c8d3", "center", 800, 0.4);
        ctx.restore();
      }
    }
  }
  // small meters near the top of the center columns
  for (const c of [1, 2]) {
    for (let m = 0; m < 2; m++) {
      const cx = cols[c] * w + (cols[c + 1] - cols[c]) * w * (0.3 + m * 0.4);
      ctx.fillStyle = "#0a1117";
      ctx.beginPath(); ctx.arc(cx, 86, 23, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#91a4b4"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx, 86, 23, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffbf4d"; ctx.lineWidth = 2;
      const a = -Math.PI * 0.8 + ((s.throttle ?? 20) / 100) * Math.PI * 1.3 + m * 0.2;
      ctx.beginPath(); ctx.moveTo(cx, 86); ctx.lineTo(cx + Math.cos(a) * 18, 86 + Math.sin(a) * 18); ctx.stroke();
      ctx.fillStyle = "#e5edf2";
      ctx.beginPath(); ctx.arc(cx, 86, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPanelNoise(ctx, w, h, alpha = 0.05) {
  // Fine grain for large dark panels so they don't look flat
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = ((seed >>> 24) - 128) * alpha;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}
