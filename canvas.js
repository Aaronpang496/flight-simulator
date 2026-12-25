// Shared helpers for the original procedural artwork used by Skyline Flight.
// Everything drawn here is generated at runtime from plain Canvas 2D calls.
import * as THREE from "three";

export function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function canvasTexture(canvas, { repeat = null, clamp = false, anisotropy = 8 } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = anisotropy;
  if (clamp || repeat) {
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  } else {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
  }
  if (repeat) texture.repeat.set(repeat[0], repeat[1]);
  texture.needsUpdate = true;
  return texture;
}

export function rr(ctx, x, y, w, h, r = 0) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function roundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
  rr(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function rivets(ctx, x1, y1, x2, y2, spacing, radius, color = "rgba(20,30,40,.28)") {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const count = Math.max(2, Math.floor(len / spacing));
  ctx.fillStyle = color;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    ctx.beginPath();
    ctx.arc(x1 + dx * t, y1 + dy * t, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function screw(ctx, x, y, r, color = "#0b0f14", highlight = "#8994a0") {
  ctx.fillStyle = "rgba(0,0,0,.45)";
  ctx.beginPath();
  ctx.arc(x, y, r + 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = highlight;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, r * 0.42);
  ctx.beginPath();
  ctx.moveTo(x - r * 0.65, y - r * 0.65);
  ctx.lineTo(x + r * 0.65, y + r * 0.65);
  ctx.stroke();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 0, x, y, r);
  g.addColorStop(0, "rgba(255,255,255,.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function label(ctx, text, x, y, size = 12, color = "#dbe7f2", align = "center", weight = 700, spacing = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Arial Narrow", Arial, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  if (spacing) {
    const chars = [...text];
    const widths = chars.map(c => ctx.measureText(c).width + spacing);
    const total = widths.reduce((a, b) => a + b, 0) - spacing;
    let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
    ctx.textAlign = "left";
    chars.forEach((c, i) => {
      ctx.fillText(c, cursor, y);
      cursor += widths[i];
    });
  } else {
    ctx.fillText(text, x, y);
  }
  ctx.restore();
}

export function fitText(ctx, text, x, y, maxWidth, size, color, align = "center", weight = 800) {
  ctx.save();
  let s = size;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  do {
    ctx.font = `${weight} ${s}px "Arial Narrow", Arial, sans-serif`;
    s -= 1;
  } while (ctx.measureText(text).width > maxWidth && s > 6);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}
