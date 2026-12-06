// kit.js — the film's thin layer over the papercraft kit: one paper stock, card makers, outlines, boxes and text.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';

export { THREE, P2 };
export const K = { paper: null, renderer: null, rimLight: [-0.55, 0.83] };

export function initKit(renderer) {
  K.renderer = renderer;
  // one quiet stock for the whole serial: little mottle and grain (faces are seen in big close-ups)
  const sheet = P2.paperSheet({ size: 512, color: '#f7efe0', seed: 7, fibres: 0.5, mottle: 0.03, grain: 0.015, tooth: 0.035, inclusions: 0.3 });
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = aniso; map.repeat.set(1 / 4, 1 / 4);
  const nrm = new THREE.CanvasTexture(P2.normalMap(sheet, 1.4)); nrm.wrapS = nrm.wrapT = THREE.RepeatWrapping; nrm.anisotropy = aniso; nrm.repeat.set(1 / 4, 1 / 4);
  K.paper = { sheet, map, normalMap: nrm, unitsPerTile: 4 };
}

// ---- outlines (y up) -----------------------------------------------------------------------------------------
export function ellipse(cx, cy, rx, ry, n = 48, a0 = 0, a1 = Math.PI * 2) {
  const out = [];
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const m = full ? n : n + 1;
  for (let i = 0; i < m; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  return out;
}
export function rrect(x0, y0, x1, y1, r = 0.1, n = 6) {
  r = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2);
  const out = [];
  const corner = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  corner(x1 - r, y0 + r, -Math.PI / 2); corner(x1 - r, y1 - r, 0); corner(x0 + r, y1 - r, Math.PI / 2); corner(x0 + r, y0 + r, Math.PI);
  return out;
}
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** An arch-topped panel: x0..x1, from y0 up to the springing line ys, a half-ellipse above (or a pointed arch). */
export function arch(x0, y0, x1, ys, rise = null, pointed = 0, n = 24) {
  const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2, ry = rise ?? rx;
  const out = [[x0, y0], [x1, y0], [x1, ys]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI * i / n;
    let y = ys + Math.sin(a) * ry;
    if (pointed) y += pointed * ry * Math.max(0, 1 - Math.abs(a - Math.PI / 2) / (Math.PI / 2)) ** 4;   // an ogee tip
    out.push([cx + Math.cos(a) * rx, y]);
  }
  out.push([x0, ys]);
  return out;
}
/** A tiny SVG-path sampler (M L C Q Z, absolute, numbers separated by spaces / commas), y up as written. */
export function path(d, step = 12) {
  const tok = d.replace(/([MLCQZ])/g, ' $1 ').replace(/,/g, ' ').trim().split(/\s+/);
  const out = []; let i = 0, cmd = 'M', x = 0, y = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[MLCQZ]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'Z') { continue; }
    if (cmd === 'M' || cmd === 'L') { x = num(); y = num(); out.push([x, y]); if (cmd === 'M') cmd = 'L'; }
    else if (cmd === 'Q') {
      const cx = num(), cy = num(), ex = num(), ey = num();
      for (let k = 1; k <= step; k++) { const t = k / step, m = 1 - t; out.push([m * m * x + 2 * m * t * cx + t * t * ex, m * m * y + 2 * m * t * cy + t * t * ey]); }
      x = ex; y = ey;
    } else if (cmd === 'C') {
      const c1x = num(), c1y = num(), c2x = num(), c2y = num(), ex = num(), ey = num();
      for (let k = 1; k <= step; k++) {
        const t = k / step, m = 1 - t;
        out.push([m * m * m * x + 3 * m * m * t * c1x + 3 * m * t * t * c2x + t * t * t * ex, m * m * m * y + 3 * m * m * t * c1y + 3 * m * t * t * c2y + t * t * t * ey]);
      }
      x = ex; y = ey;
    }
  }
  // drop a closing duplicate
  if (out.length > 2) { const a = out[0], b = out[out.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) out.pop(); }
  return out;
}
export const mirrorX = (pts) => pts.map(([x, y]) => [-x, y]).reverse();
export const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
export const scalePts = (pts, sx, sy = sx) => pts.map(([x, y]) => [x * sx, y * sy]);
/** A symmetric outline from its right half (top to bottom, x >= 0). */
export function symmetric(rightHalf) {
  const left = rightHalf.slice().reverse().map(([x, y]) => [-x, y]);
  return rightHalf.concat(left.filter(([x]) => Math.abs(x) > 1e-9 || true));
}
export function p2d(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }

// ---- cards ----------------------------------------------------------------------------------------------------
let SEED = 1;
/** A printed card standing in XY facing +z (outline y up). opts: paint(P), res (px per unit), edge, back, effects. */
export function card(pts, paint, { res = 64, edge = 0.04, back = 'kraft', effects = 1, folds = [], thickness = 0.05, contact = 0, name = '', holes = null, glow, tooth = 0.3 } = {}) {
  const m = makeCard(pts, {
    paper: K.paper, paint, pxPerUnit: res, edgeWidth: edge, back, effects, folds, thickness, seed: SEED++, rimLight: K.rimLight,
    contact: contact ? { amount: contact, height: 0.5 } : null, holes, tooth, ...(glow !== undefined ? { glow } : {}),
  });
  m.name = name;
  return m;
}
/** Lay a card flat on the floor (its +y becomes -z: the top of the print points away from the camera). */
export function flat(m, y = 0.002) { const g = new THREE.Group(); m.rotation.x = -Math.PI / 2; g.add(m); g.position.y = y; return g; }

/** A box made of cards: front, top, two sides (what the camera sees of furniture), each printed by its own paint. */
export function box({ w, h, d, front, top = null, side = null, res = 48, edge = 0.04, frontHoles = null, sides = true }) {
  const g = new THREE.Group();
  const f = card(rect(-w / 2, 0, w / 2, h), front, { res, edge, folds: ['bottom'], holes: frontHoles });
  f.position.z = d / 2; g.add(f);
  if (top !== false) {
    const t = card(rect(-w / 2, -d / 2, w / 2, d / 2), top || ((P) => { P.fill('#b89a6e'); }), { res: res * 0.7, edge });
    t.rotation.x = -Math.PI / 2; t.position.y = h; g.add(t);
  }
  if (sides) for (const s of [-1, 1]) {
    const c = card(rect(-d / 2, 0, d / 2, h), side || front, { res: res * 0.5, edge, effects: 0 });
    c.rotation.y = s * Math.PI / 2; c.position.x = s * w / 2; g.add(c);
  }
  const bk = card(rect(-w / 2, 0, w / 2, h), (P) => P.fill('#8a6a48'), { res: 8, edge: 0, effects: 0, back: false });
  bk.rotation.y = Math.PI; bk.position.z = -d / 2; g.add(bk);
  return g;
}

// ---- printing helpers -----------------------------------------------------------------------------------------
/** Text printed upright on a card (the print space is y-up). */
export function text(g, str, x, y, size, { font = 'Baloo 2', weight = 700, color = '#3a1d10', align = 'center', stroke = null, strokeW = 0.08 } = {}) {
  g.save();
  // fonts below ~1 px misbehave: draw at 100 px in a space scaled down to shape units
  g.translate(x, y); g.scale(size / 100, -size / 100);
  g.font = `${weight} 100px "${font}"`;
  g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = strokeW * 100 / size; g.strokeStyle = stroke; g.strokeText(str, 0, 0); }
  g.fillStyle = color; g.fillText(str, 0, 0);
  g.restore();
}
export const shade = P2.shade, mix = P2.mix;
/** A ring of small marigold flowers (a garland) along a list of points, printed as one layer. */
export function marigolds(P, pts, r = 0.12, colors = ['#f0a020', '#e8741c', '#f5c23a']) {
  P.layer((g) => {
    pts.forEach(([x, y], i) => {
      g.fillStyle = colors[i % colors.length];
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, rr = r * (k % 2 ? 0.78 : 1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
    });
  }, '#f0a020', { depth: 0.6 });
  P.layer((g) => { pts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.fill(); }); }, '#b4400f', { depth: 0.3, lip: 0 });
}
export function along(x0, y0, x1, y1, n, sag = 0) {
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * sag]); }
  return out;
}
export { paperMaterial };
