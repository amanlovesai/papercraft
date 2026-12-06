// characters.js — the family, each one a paper puppet with its own prints. Designs are fixed here so every shot of the
// episode (and later episodes) shows the same people.
import { THREE, card, ellipse, rrect, path, shade, mix, marigolds } from './kit.js';
import { buildPuppet } from './puppet.js';

const sym = (right) => right.concat(right.slice(1, -1).reverse().map(([x, y]) => [-x, y]));

// ---- shared costume pieces ---------------------------------------------------------------------------------------
function sareeTorso({ top, sh, waist, hip, hem, color, pleat, border, border2, pallu, palluBorder, motif, skin, neckV = 0.2, feet = '#c23a2a' }) {
  // right half from the neck base down to the hem, feet peeking under it
  const right = [[0, top], [0.14, top], [sh * 0.82, top - 0.08], [sh * 1.08, top - 0.2], [sh * 1.08, top - 0.42], [waist, top - 0.85],
    [hip, top - 1.25], [hem * 0.96, 0.6], [hem, 0.13], [0.34, 0.13], [0.36, 0.05], [0.3, 0], [0.07, 0], [0.05, 0.13], [0, 0.13]];
  const pts = sym(right);
  const paint = (P) => {
    P.fill(color);
    // pleats: alternating strips down the front
    P.layer((g) => { for (let i = -4; i <= 4; i++) { g.fillRect(i * 0.085 - 0.02, 0.13, 0.04, top - 1.12); } }, pleat, { depth: 0.5, shadow: 0.6 });
    // the hem border
    P.layer((g) => { g.fillRect(-2, 0.13, 4, 0.2); }, border, { depth: 0.8 });
    P.layer((g) => { g.fillRect(-2, 0.29, 4, 0.035); g.fillRect(-2, 0.155, 4, 0.03); }, border2, { depth: 0.4, lip: 0.5 });
    // feet with alta
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.19, 0.065, 0.15, 0.075, 0, 0, 7); g.fill(); } }, skin, { depth: 0.6 });
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.19, 0.03, 0.155, 0.035, 0, 0, 7); g.fill(); } }, feet, { depth: 0.3, lip: 0 });
    // the pallu: a broad band from the left shoulder across to the right hip
    P.layer((g) => {
      g.beginPath(); g.moveTo(-sh * 1.15, top - 0.05); g.lineTo(-sh * 0.35, top + 0.02); g.lineTo(hip * 1.05, top - 1.2); g.lineTo(hip * 1.05, top - 1.62); g.closePath(); g.fill();
    }, pallu, { depth: 1.2, shadow: 1.2 });
    P.layer((g) => {
      g.lineWidth = 0.09; g.strokeStyle = palluBorder; g.beginPath(); g.moveTo(-sh * 0.35, top + 0.02); g.lineTo(hip * 1.05, top - 1.2); g.stroke();
      g.beginPath(); g.moveTo(-sh * 1.15, top - 0.05); g.lineTo(hip * 1.05, top - 1.62); g.stroke();
    }, palluBorder, { depth: 0.6 });
    // the neckline
    P.layer((g) => { g.beginPath(); g.moveTo(-0.16, top + 0.01); g.lineTo(0.16, top + 0.01); g.lineTo(0.02, top - neckV); g.closePath(); g.fill(); }, skin, { depth: 0.5 });
    if (motif) P.marks('dot', { color: motif, alpha: 0.9, size: 0.035, units: true, density: 0.55, region: { x0: -0.8, x1: 0.8, y0: 0.35, y1: top - 0.1 } });
    P.innerShade('#2a1408', { alpha: 0.35, blurPx: 16 });
  };
  return { pts, paint };
}

function glassesCard(rx, ry, gap, color = '#b88a2e', w = 0.035) {
  // two rims joined by a bridge, cut as one simple outline; the lenses are holes inside the rims
  const n = 40, Rx = rx + w, Ry = ry + w, yoff = ry * 0.22, hb = Math.min(ry * 0.16, w * 0.9);
  const yt = yoff + hb, yb = yoff - hb, at = Math.asin(yt / Ry), ab = Math.asin(yb / Ry);
  const out = [];
  // right rim: from its inner-bottom attach, round the bottom, the outer side and the top, to its inner-top attach
  const arc = (cx, a0, a1) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; out.push([cx + Math.cos(a) * Rx, Math.sin(a) * Ry]); } };
  arc(gap, Math.PI - ab, 3 * Math.PI - at);      // right rim, counter-clockwise
  arc(-gap, at, 2 * Math.PI + ab);               // left rim, counter-clockwise
  return card(out, (P) => { P.fill(color); }, { res: 600, edge: 0, thickness: 0.01, back: false, holes: [ellipse(-gap, 0, rx, ry, n), ellipse(gap, 0, rx, ry, n)] });
}

function bindi(P, x, y, r, color) { P.layer((g) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, color, { depth: 0.3 }); }

// ---- the family --------------------------------------------------------------------------------------------------

export function makeSaas() {
  const skin = '#d6a07a', green = '#2f6a4c', gold = '#d8a531';
  const top = 2.36;
  const torso = sareeTorso({ top, sh: 0.5, waist: 0.56, hip: 0.66, hem: 0.76, color: green, pleat: '#245a3e', border: gold, border2: '#a3271f',
    pallu: '#3c7d59', palluBorder: gold, motif: '#e7c35a', skin, neckV: 0.16 });
  const tp = torso.paint;
  torso.paint = (P) => {
    tp(P);
    // a gold necklace and the bunch of keys at the waist
    P.layer((g) => { for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.15 + 0.7 * i / 12); g.beginPath(); g.arc(Math.cos(a) * 0.2, top - 0.02 + Math.sin(a) * 0.2, 0.028, 0, 7); g.fill(); } g.beginPath(); g.arc(0, top - 0.25, 0.05, 0, 7); g.fill(); }, gold, { depth: 0.5 });
    P.layer((g) => { g.lineWidth = 0.03; g.strokeStyle = gold; g.beginPath(); g.arc(0.38, top - 0.92, 0.07, 0, 7); g.stroke();
      for (let k = 0; k < 4; k++) { const x = 0.31 + k * 0.05; g.fillRect(x, top - 1.2 - (k % 2) * 0.04, 0.024, 0.22); g.fillRect(x - 0.015, top - 1.2 - (k % 2) * 0.04, 0.05, 0.035); } }, '#c9962a', { depth: 0.6 });
  };
  const rx = 0.44, ry = 0.5;
  return buildPuppet({
    name: 'saas', skin, neck: 2.36, shoulder: [0.5, 2.2], torso,
    arm: { upper: 0.66, fore: 0.6, w0: 0.13, w1: 0.075, sleeve: '#8a2230', sleeveLen: 0.4, bangles: [gold, gold, '#a3271f', gold] },
    head: {
      rx, ry, chin: 0.12, jaw: 0.94,
      hairBack: { // the pallu drawn over the head, falling to the shoulders
        pts: path(`M 0 ${ry * 1.32} C ${rx * 1.05} ${ry * 1.32} ${rx * 1.45} ${ry * 0.6} ${rx * 1.5} ${-ry * 0.2} L ${rx * 1.62} ${-ry * 1.0} L ${rx * 1.1} ${-ry * 1.1} L ${-rx * 1.1} ${-ry * 1.1} L ${-rx * 1.62} ${-ry * 1.0} L ${-rx * 1.5} ${-ry * 0.2} C ${-rx * 1.45} ${ry * 0.6} ${-rx * 1.05} ${ry * 1.32} 0 ${ry * 1.32}`),
        paint: (P) => { P.fill('#3c7d59'); P.layer((g) => { g.lineWidth = 0.1; g.strokeStyle = gold; g.beginPath(); g.moveTo(-rx * 1.55, -ry * 1.0); g.bezierCurveTo(-rx * 1.4, ry * 0.7, -rx * 1.0, ry * 1.25, 0, ry * 1.27); g.bezierCurveTo(rx * 1.0, ry * 1.25, rx * 1.4, ry * 0.7, rx * 1.55, -ry * 1.0); g.stroke(); }, gold, { depth: 0.6 }); P.marks('dot', { color: '#e7c35a', size: 0.03, units: true, density: 0.5 }); P.innerShade('#12301f', { alpha: 0.4, blurPx: 12 }); },
      },
      hairFront: { // grey hair with a centre parting and a line of sindoor
        pts: path(`M 0 ${ry * 1.02} C ${rx * 0.6} ${ry * 1.04} ${rx * 1.0} ${ry * 0.75} ${rx * 1.04} ${ry * 0.25} C ${rx * 0.85} ${ry * 0.55} ${rx * 0.45} ${ry * 0.62} 0.02 ${ry * 0.6} L -0.02 ${ry * 0.6} C ${-rx * 0.45} ${ry * 0.62} ${-rx * 0.85} ${ry * 0.55} ${-rx * 1.04} ${ry * 0.25} C ${-rx * 1.0} ${ry * 0.75} ${-rx * 0.6} ${ry * 1.04} 0 ${ry * 1.02}`),
        paint: (P) => { P.fill('#6d6a6c'); P.layer((g) => { g.lineWidth = 0.025; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 0.06, ry * 1.0); g.quadraticCurveTo(i * 0.11, ry * 0.8, i * 0.2, ry * 0.45); g.stroke(); } }, '#c9c6c4', { depth: 0.3, lip: 0.3 }); P.layer((g) => { g.fillRect(-0.018, ry * 0.6, 0.036, ry * 0.45); }, '#c81e1e', { depth: 0.3 }); },
      },
      extras: (p, faceG) => {
        const gl = glassesCard(0.13, 0.1, 0.18, '#8c5e14'); gl.position.set(0, p.design.face.eyeY - 0.005, 0.11); faceG.add(gl); p.extras.glasses = gl;
      },
    },
    face: { eyeX: 0.18, eyeY: 0.04, eyeRx: 0.09, eyeRy: 0.066, iris: '#3a2214', lash: '#2a1810', brow: '#5a5050', browW: 0.045, browLen: 0.19, lip: '#9a3a32', mouthY: -0.27, mouthW: 0.2,
      facePaint: (P) => { bindi(P, 0, 0.24, 0.058, '#8c1220'); P.layer((g) => { g.beginPath(); g.ellipse(0, 0.25, 0.022, 0.03, 0, 0, 7); g.fill(); }, '#f0c64a', { depth: 0.2 });
        // laugh lines: the matriarch's age
        P.draw((g) => { g.strokeStyle = shade(skin, -0.3); g.lineWidth = 0.012; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.12, -0.12); g.quadraticCurveTo(s * 0.17, -0.22, s * 0.15, -0.3); g.stroke(); } }); },
    },
  });
}

export function makeGauri() {
  const skin = '#e2b289', red = '#c0262c', gold = '#e0aa36';
  const top = 2.3;
  const torso = sareeTorso({ top, sh: 0.47, waist: 0.48, hip: 0.6, hem: 0.7, color: red, pleat: '#a51d24', border: gold, border2: '#2c7a3a',
    pallu: '#d43a36', palluBorder: gold, motif: '#f3cf62', skin, neckV: 0.2 });
  const tp = torso.paint;
  torso.paint = (P) => {
    tp(P);
    // mangalsutra: black beads with a gold pendant
    P.layer((g) => { for (let i = 0; i <= 16; i++) { const a = Math.PI * (1.12 + 0.76 * i / 16); g.beginPath(); g.arc(Math.cos(a) * 0.24, top + 0.02 + Math.sin(a) * 0.3, 0.02, 0, 7); g.fill(); } }, '#1a1414', { depth: 0.4 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, top - 0.3, 0.045, 0.06, 0, 0, 7); g.fill(); }, gold, { depth: 0.5 });
  };
  const rx = 0.42, ry = 0.48;
  return buildPuppet({
    name: 'gauri', skin, neck: 2.3, shoulder: [0.47, 2.15], torso,
    arm: { upper: 0.64, fore: 0.58, w0: 0.12, w1: 0.07, sleeve: '#e0a43a', sleeveLen: 0.38, bangles: ['#2e8a3e', '#c0262c', '#2e8a3e', gold, '#2e8a3e', '#c0262c'] },
    head: {
      rx, ry, chin: 0.16, jaw: 0.9,
      hairBack: { // long black hair with a braid down one side and a white gajra
        pts: path(`M 0 ${ry * 1.22} C ${rx * 1.2} ${ry * 1.22} ${rx * 1.3} ${ry * 0.2} ${rx * 1.25} ${-ry * 0.5} C ${rx * 1.35} ${-ry * 1.4} ${rx * 1.6} ${-ry * 2.6} ${rx * 1.3} ${-ry * 3.1} L ${rx * 0.95} ${-ry * 3.0} C ${rx * 1.1} ${-ry * 2.4} ${rx * 0.9} ${-ry * 1.4} ${rx * 0.6} ${-ry * 0.9} L ${-rx * 1.1} ${-ry * 0.8} C ${-rx * 1.3} ${-ry * 0.2} ${-rx * 1.25} ${ry * 1.22} 0 ${ry * 1.22}`),
        paint: (P) => { P.fill('#1e1414'); P.layer((g) => { for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(rx * (1.05 + 0.04 * Math.sin(k)), -ry * (1.0 + k * 0.28), 0.1, 0.075, 0.4, 0, 7); g.fill(); } }, '#2c2020', { depth: 0.6 });
          P.layer((g) => { for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(rx * 0.9 + Math.sin(k * 0.8) * 0.12, ry * 0.2 - k * 0.12, 0.045, 0, 7); g.fill(); } }, '#fbf7ee', { depth: 0.6 }); P.innerShade('#000', { alpha: 0.3, blurPx: 10 }); },
      },
      hairFront: {
        pts: path(`M 0 ${ry * 1.06} C ${rx * 0.7} ${ry * 1.08} ${rx * 1.08} ${ry * 0.7} ${rx * 1.08} ${ry * 0.1} C ${rx * 0.9} ${ry * 0.5} ${rx * 0.5} ${ry * 0.62} 0.025 ${ry * 0.66} L -0.025 ${ry * 0.66} C ${-rx * 0.5} ${ry * 0.62} ${-rx * 0.9} ${ry * 0.5} ${-rx * 1.08} ${ry * 0.1} C ${-rx * 1.08} ${ry * 0.7} ${-rx * 0.7} ${ry * 1.08} 0 ${ry * 1.06}`),
        paint: (P) => { P.fill('#221616'); P.layer((g) => { g.lineWidth = 0.02; for (let i = -3; i <= 3; i++) { if (!i) continue; g.beginPath(); g.moveTo(i * 0.05, ry * 1.02); g.quadraticCurveTo(i * 0.12, ry * 0.85, i * 0.22, ry * 0.5); g.stroke(); } }, '#3a2a28', { depth: 0.3, lip: 0.4 }); P.layer((g) => { g.fillRect(-0.022, ry * 0.66, 0.044, ry * 0.42); }, '#e0141c', { depth: 0.3 });
          // maang tikka
          P.layer((g) => { g.beginPath(); g.arc(0, ry * 0.68, 0.045, 0, 7); g.fill(); }, gold, { depth: 0.5 }); },
      },
      extras: (p, faceG) => {
        const nath = card(ellipse(0, 0, 0.06, 0.06, 24), (P) => P.fill(gold), { res: 600, edge: 0.004, thickness: 0.008, back: false, holes: [ellipse(0, 0, 0.042, 0.042, 24)] });
        nath.position.set(-0.07, p.design.face.eyeY - 0.2, 0.06); faceG.add(nath);
        for (const s of [-1, 1]) { const e = card(ellipse(0, 0, 0.05, 0.065, 20), (P) => { P.fill(gold); P.layer((g) => { g.beginPath(); g.arc(0, 0, 0.025, 0, 7); g.fill(); }, '#c0262c', { depth: 0.3 }); }, { res: 600, edge: 0.004, thickness: 0.01, back: false }); e.position.set(s * rx * 1.12, -0.12, 0.02); faceG.add(e); }
      },
    },
    face: { eyeX: 0.17, eyeY: 0.03, eyeRx: 0.1, eyeRy: 0.074, iris: '#3c2010', lash: '#140a08', lashW: 0.026, lashFlick: true, brow: '#1e1410', browW: 0.036, browLen: 0.18, lip: '#c23a46', mouthY: -0.26, mouthW: 0.18,
      facePaint: (P) => { bindi(P, 0, 0.2, 0.035, '#d0141c'); } },
  });
}

export function makePinky() {
  const skin = '#e6b892', mag = '#c2307c', purple = '#6a2f8a', yellow = '#f2c230';
  const top = 2.25;
  const right = [[0, top], [0.13, top], [0.38, top - 0.08], [0.48, top - 0.2], [0.47, top - 0.45], [0.42, top - 0.8], [0.5, top - 1.15], [0.6, 0.78],
    [0.36, 0.78], [0.3, 0.12], [0.34, 0.05], [0.3, 0], [0.08, 0], [0.06, 0.1], [0, 0.1]];
  const pts = sym(right);
  const torso = { pts, paint: (P) => {
    P.fill(mag);
    // salwar legs and feet
    P.layer((g) => { g.fillRect(-0.4, 0.08, 0.8, 0.76); }, '#efe2f2', { depth: 0.6 });
    P.layer((g) => { g.fillRect(-0.05, 0.08, 0.1, 0.72); }, '#d8c6dc', { depth: 0.3, lip: 0 });
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.19, 0.05, 0.15, 0.06, 0, 0, 7); g.fill(); } }, '#c82a6a', { depth: 0.5 });
    // the kameez: panels, a purple hem band and neck yoke with mirror work
    P.layer((g) => { g.beginPath(); g.moveTo(-0.62, 0.78); g.lineTo(0.62, 0.78); g.lineTo(0.62, 0.98); g.lineTo(-0.62, 0.98); g.fill(); }, purple, { depth: 0.8 });
    P.layer((g) => { g.beginPath(); g.moveTo(-0.3, top); g.lineTo(0.3, top); g.lineTo(0.22, top - 0.5); g.lineTo(-0.22, top - 0.5); g.closePath(); g.fill(); }, purple, { depth: 0.8 });
    P.layer((g) => { for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-0.2 + i * 0.05, top - 0.42, 0.018, 0, 7); g.fill(); } for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-0.55 + i * 0.1, 0.88, 0.022, 0, 7); g.fill(); } }, '#e8e4f0', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.moveTo(-0.13, top + 0.01); g.lineTo(0.13, top + 0.01); g.lineTo(0, top - 0.2); g.closePath(); g.fill(); }, skin, { depth: 0.5 });
    // the yellow dupatta: around the neck in a U, both ends falling behind the shoulders
    P.layer((g) => { g.lineWidth = 0.17; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.44, top - 0.1); g.quadraticCurveTo(0, top - 0.75, 0.44, top - 0.1); g.stroke(); g.fillRect(0.36, top - 1.2, 0.17, 1.1); g.fillRect(-0.53, top - 1.2, 0.17, 1.1); }, yellow, { depth: 1.1, shadow: 1.1 });
    P.layer((g) => { g.fillRect(0.36, top - 1.25, 0.17, 0.07); g.fillRect(-0.53, top - 1.25, 0.17, 0.07); }, '#d0601e', { depth: 0.4 });
    P.marks('dot', { color: '#f7d8ea', alpha: 0.8, size: 0.03, units: true, density: 0.6, region: { x0: -0.6, x1: 0.6, y0: 1.0, y1: top - 0.5 } });
    P.innerShade('#2a0818', { alpha: 0.35, blurPx: 14 });
  } };
  const rx = 0.41, ry = 0.47;
  return buildPuppet({
    name: 'pinky', skin, neck: 2.25, shoulder: [0.46, 2.1], torso,
    arm: { upper: 0.62, fore: 0.58, w0: 0.12, w1: 0.068, sleeve: mag, sleeveLen: 0.5, bangles: ['#f2c230', '#c2307c'] },
    head: {
      rx, ry, chin: 0.2, jaw: 0.88,
      hairBack: { pts: ellipse(0, ry * 0.3, rx * 1.12, ry * 0.92, 40), paint: (P) => { P.fill('#2a1a16'); P.innerShade('#000', { alpha: 0.3, blurPx: 10 }); } },
      hairFront: { // a side-swept fringe
        pts: path(`M 0 ${ry * 1.08} C ${rx * 0.75} ${ry * 1.1} ${rx * 1.1} ${ry * 0.7} ${rx * 1.08} ${ry * 0.1} C ${rx * 0.9} ${ry * 0.55} ${rx * 0.2} ${ry * 0.5} ${-rx * 0.3} ${ry * 0.82} C ${-rx * 0.6} ${ry * 0.6} ${-rx * 0.95} ${ry * 0.45} ${-rx * 1.08} ${ry * 0.15} C ${-rx * 1.05} ${ry * 0.75} ${-rx * 0.7} ${ry * 1.1} 0 ${ry * 1.08}`),
        paint: (P) => { P.fill('#2e1c18'); P.layer((g) => { g.lineWidth = 0.02; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-rx * 0.2 + i * 0.08, ry * 1.04); g.quadraticCurveTo(rx * 0.5, ry * 0.8, rx * (0.7 + i * 0.07), ry * 0.3); g.stroke(); } }, '#4e3028', { depth: 0.3, lip: 0.3 }); },
      },
      extras: (p, faceG) => {
        // a high ponytail swinging out behind, tied with a pink scrunchie
        const pony = card(path(`M 0 0 C 0.25 0.12 0.55 0.0 0.62 -0.3 C 0.68 -0.6 0.55 -0.95 0.42 -1.1 C 0.48 -0.8 0.4 -0.5 0.25 -0.32 C 0.15 -0.2 0.05 -0.12 -0.05 -0.1 Z`), (P) => { P.fill('#2a1a16'); P.layer((g) => { g.lineWidth = 0.022; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0.05, -0.02); g.quadraticCurveTo(0.5 + i * 0.03, -0.15, 0.45 + i * 0.02, -0.95); g.stroke(); } }, '#4a2e26', { depth: 0.3, lip: 0.3 }); P.layer((g) => { g.beginPath(); g.ellipse(0.02, -0.04, 0.08, 0.06, 0.4, 0, 7); g.fill(); }, '#e0207a', { depth: 0.6 }); }, { res: 300, edge: 0.016, thickness: 0.02, back: 'mirror' });
        pony.position.set(rx * 0.55, ry * 1.05, -0.1); faceG.add(pony); p.extras.pony = pony;
        // big gold jhumkas
        for (const s of [-1, 1]) {
          const jh = card(path(`M 0 0.04 L 0.03 0.0 C 0.11 -0.05 0.13 -0.16 0.12 -0.2 L -0.12 -0.2 C -0.13 -0.16 -0.11 -0.05 -0.03 0.0 Z`), (P) => { P.fill('#e8b030'); P.marks('dot', { color: '#a8401a', size: 0.02, units: true, density: 1.2 }); P.layer((g) => { g.fillRect(-0.13, -0.2, 0.26, 0.03); }, '#c0262c', { depth: 0.3 }); }, { res: 600, edge: 0.005, thickness: 0.01, back: false });
          jh.position.set(s * rx * 1.12, -0.14, 0.015); faceG.add(jh); p.extras['jhumka' + s] = jh;
        }
      },
    },
    face: { eyeX: 0.165, eyeY: 0.04, eyeRx: 0.1, eyeRy: 0.072, iris: '#2e1a10', lash: '#100808', lashW: 0.03, lashFlick: true, brow: '#2a1814', browW: 0.032, browLen: 0.18, lip: '#d82a7a', mouthY: -0.25, mouthW: 0.18,
      facePaint: (P) => { bindi(P, 0, 0.21, 0.025, '#7a1a9a'); } },
  });
}

export function makeRaghav() {
  const skin = '#cc9468', blue = '#7fb2d6';
  const top = 2.6;
  const right = [[0, top], [0.15, top], [0.5, top - 0.08], [0.64, top - 0.22], [0.63, top - 0.6], [0.56, top - 1.0], [0.6, top - 1.6], [0.62, 0.82],
    [0.36, 0.82], [0.33, 0.12], [0.4, 0.05], [0.36, 0], [0.06, 0], [0.04, 0.1], [0, 0.1]];
  const pts = sym(right);
  const torso = { pts, paint: (P) => {
    P.fill(blue);
    P.layer((g) => { g.fillRect(-0.36, 0.08, 0.72, 0.8); }, '#f4efe6', { depth: 0.6 });
    P.layer((g) => { g.fillRect(-0.04, 0.08, 0.08, 0.74); }, '#ddd6ca', { depth: 0.3, lip: 0 });
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.2, 0.05, 0.17, 0.06, 0, 0, 7); g.fill(); } }, '#6a3a1c', { depth: 0.5 });
    // placket, buttons, collar, a pocket and side slits
    P.layer((g) => { g.fillRect(-0.06, top - 0.75, 0.12, 0.75); }, '#6aa0c8', { depth: 0.5 });
    P.layer((g) => { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, top - 0.15 - i * 0.17, 0.025, 0, 7); g.fill(); } }, '#f6f0e0', { depth: 0.3 });
    P.layer((g) => { g.fillRect(-0.16, top - 0.08, 0.32, 0.1); }, '#5a90bc', { depth: 0.5 });
    P.layer((g) => { g.fillRect(0.22, top - 0.82, 0.22, 0.24); }, '#72a8d0', { depth: 0.5 });
    P.marks('hatch', { color: '#6aa0c8', alpha: 0.35, size: 0.04, units: true, width: 1 });
    P.innerShade('#1a2a40', { alpha: 0.35, blurPx: 14 });
  } };
  const rx = 0.44, ry = 0.5;
  return buildPuppet({
    name: 'raghav', skin, neck: 2.6, shoulder: [0.6, 2.42], torso,
    arm: { upper: 0.76, fore: 0.68, w0: 0.14, w1: 0.08, sleeve: blue, sleeveLen: 0.76, cuff: blue, cuffLen: 0.5, sleevePaint: null },
    head: {
      rx, ry, chin: 0.1, jaw: 0.94,
      hairBack: { pts: ellipse(0, ry * 0.25, rx * 1.08, ry * 0.95, 40), paint: (P) => { P.fill('#1c1210'); } },
      hairFront: { // a puffy side-parted hero hairstyle
        pts: path(`M ${-rx * 1.05} ${ry * 0.3} C ${-rx * 1.15} ${ry * 1.1} ${-rx * 0.5} ${ry * 1.45} ${rx * 0.2} ${ry * 1.38} C ${rx * 0.9} ${ry * 1.32} ${rx * 1.15} ${ry * 0.95} ${rx * 1.06} ${ry * 0.3} C ${rx * 0.9} ${ry * 0.7} ${rx * 0.4} ${ry * 0.78} ${-rx * 0.35} ${ry * 0.68} C ${-rx * 0.7} ${ry * 0.62} ${-rx * 0.95} ${ry * 0.5} ${-rx * 1.05} ${ry * 0.3} Z`),
        paint: (P) => { P.fill('#1e1412'); P.layer((g) => { g.lineWidth = 0.03; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-rx * 0.6 + i * 0.12, ry * 0.75); g.quadraticCurveTo(-rx * 0.2 + i * 0.12, ry * 1.4, rx * 0.4 + i * 0.08, ry * 1.25); g.stroke(); } }, '#3a2a26', { depth: 0.3, lip: 0.4 }); },
      },
      extras: (p, faceG) => {
        const m = card(path('M 0 0.02 C 0.06 0.05 0.12 0.03 0.15 -0.02 C 0.1 0.0 0.05 -0.01 0 -0.005 C -0.05 -0.01 -0.1 0.0 -0.15 -0.02 C -0.12 0.03 -0.06 0.05 0 0.02 Z'), (P) => P.fill('#1a100c'), { res: 600, edge: 0.004, thickness: 0.01, back: false });
        m.position.set(0, p.design.face.mouthY + 0.075, 0.065); faceG.add(m);
      },
    },
    face: { eyeX: 0.175, eyeY: 0.04, eyeRx: 0.088, eyeRy: 0.064, iris: '#2e1a10', lash: '#140c08', brow: '#18100c', browW: 0.05, browLen: 0.2, lip: '#9a4a3e', mouthY: -0.27, mouthW: 0.2, cheeks: mix(skin, '#d0606a', 0.18) },
  });
}

export function makeBabuji() {
  const skin = '#c58c64', cream = '#efe6cf', vest = '#7a4a2a';
  const top = 2.44;
  const right = [[0, top], [0.15, top], [0.48, top - 0.08], [0.62, top - 0.22], [0.66, top - 0.6], [0.74, top - 1.0], [0.78, top - 1.35], [0.66, 0.78],
    [0.38, 0.78], [0.35, 0.12], [0.42, 0.05], [0.38, 0], [0.06, 0], [0.04, 0.1], [0, 0.1]];
  const pts = sym(right);
  const torso = { pts, paint: (P) => {
    P.fill(cream);
    P.layer((g) => { g.fillRect(-0.38, 0.08, 0.76, 0.76); }, '#f7f2e6', { depth: 0.6 });
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.21, 0.05, 0.17, 0.06, 0, 0, 7); g.fill(); } }, '#4a2a16', { depth: 0.5 });
    // the vest: two front panels over the round belly, buttons, a pocket with a pen
    P.layer((g) => { g.beginPath(); g.moveTo(-0.5, top - 0.1); g.lineTo(-0.12, top - 0.05); g.lineTo(-0.02, top - 0.55); g.lineTo(-0.04, top - 1.45); g.quadraticCurveTo(-0.5, top - 1.5, -0.74, top - 1.3); g.quadraticCurveTo(-0.78, top - 0.7, -0.5, top - 0.1); g.fill();
      g.beginPath(); g.moveTo(0.5, top - 0.1); g.lineTo(0.12, top - 0.05); g.lineTo(0.06, top - 0.55); g.lineTo(0.04, top - 1.45); g.quadraticCurveTo(0.5, top - 1.5, 0.74, top - 1.3); g.quadraticCurveTo(0.78, top - 0.7, 0.5, top - 0.1); g.fill(); }, vest, { depth: 1.0 });
    P.layer((g) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0.08, top - 0.5 - i * 0.2, 0.028, 0, 7); g.fill(); } }, '#e0b050', { depth: 0.3 });
    P.layer((g) => { g.fillRect(-0.5, top - 0.85, 0.24, 0.05); g.fillRect(-0.43, top - 0.85, 0.035, 0.22); }, '#2a4a8a', { depth: 0.4 });
    P.marks('dot', { color: '#8a5a38', alpha: 0.6, size: 0.025, units: true, density: 0.5, region: { x0: -0.78, x1: 0.78, y0: top - 1.5, y1: top - 0.1 } });
    P.innerShade('#3a200c', { alpha: 0.35, blurPx: 14 });
  } };
  const rx = 0.46, ry = 0.5;
  return buildPuppet({
    name: 'babuji', skin, neck: 2.44, shoulder: [0.6, 2.28], torso,
    arm: { upper: 0.72, fore: 0.64, w0: 0.14, w1: 0.08, sleeve: cream, sleeveLen: 0.72, cuff: cream, cuffLen: 0.45 },
    head: {
      rx, ry, chin: 0.08, jaw: 0.96,
      hairBack: { // white tufts over the ears; the top is bald
        pts: path(`M ${-rx * 1.18} ${ry * 0.35} C ${-rx * 1.35} ${ry * 0.1} ${-rx * 1.3} ${-ry * 0.3} ${-rx * 1.05} ${-ry * 0.35} L ${rx * 1.05} ${-ry * 0.35} C ${rx * 1.3} ${-ry * 0.3} ${rx * 1.35} ${ry * 0.1} ${rx * 1.18} ${ry * 0.35} C ${rx * 1.1} ${ry * 0.6} ${-rx * 1.1} ${ry * 0.6} ${-rx * 1.18} ${ry * 0.35} Z`),
        paint: (P) => { P.fill('#ecebe6'); P.marks('tick', { color: '#b8b6b0', alpha: 0.6, size: 0.06, units: true, width: 1.2 }); },
      },
      extras: (p, faceG) => {
        const F = p.design.face;
        // a big white handlebar moustache, round glasses and a shine on the bald top
        const m = card(path('M 0 0.05 C 0.08 0.1 0.18 0.08 0.25 0.0 C 0.3 -0.04 0.33 0.0 0.34 0.05 C 0.33 -0.06 0.25 -0.1 0.17 -0.06 C 0.1 -0.03 0.05 -0.04 0 -0.03 C -0.05 -0.04 -0.1 -0.03 -0.17 -0.06 C -0.25 -0.1 -0.33 -0.06 -0.34 0.05 C -0.33 0.0 -0.3 -0.04 -0.25 0.0 C -0.18 0.08 -0.08 0.1 0 0.05 Z'),
          (P) => { P.fill('#f3f1ea'); P.layer((g) => { g.lineWidth = 0.012; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * 0.025, 0.04); g.lineTo(i * 0.05, -0.04); g.stroke(); } }, '#c9c6bc', { depth: 0.2, lip: 0 }); P.innerShade('#8a8478', { alpha: 0.4, blurPx: 6 }); },
          { res: 520, edge: 0.006, thickness: 0.012, back: false });
        m.position.set(0, F.mouthY + 0.09, 0.075); faceG.add(m); p.extras.moustache = m;
        const crumbs = new THREE.Group();
        for (let i = 0; i < 7; i++) { const c = card(ellipse(0, 0, 0.022 + 0.008 * (i % 3), 0.02, 10), (P) => P.fill(i % 2 ? '#f2a21a' : '#e88a12'), { res: 600, edge: 0.003, thickness: 0.008, back: false }); c.position.set(-0.17 + i * 0.055, Math.sin(i * 2.3) * 0.025, 0); crumbs.add(c); }
        crumbs.position.set(0, F.mouthY + 0.1, 0.09); crumbs.visible = false; faceG.add(crumbs); p.extras.crumbs = crumbs;
        const gl = glassesCard(0.12, 0.12, 0.18, '#2a2420'); gl.position.set(0, F.eyeY, 0.11); faceG.add(gl);
        const shine = card(ellipse(0, 0, 0.12, 0.05, 20), (P) => P.fill(mix(p.design.skin, '#ffffff', 0.35)), { res: 300, edge: 0, thickness: 0.008, back: false });
        shine.position.set(-0.12, p.design.head.ry * 0.78, 0.03); shine.rotation.z = 0.3; faceG.add(shine);
      },
    },
    face: { eyeX: 0.18, eyeY: 0.05, eyeRx: 0.085, eyeRy: 0.064, iris: '#3a2416', lash: '#2a1c14', brow: '#e6e4de', browW: 0.055, browLen: 0.2, lip: '#8a4a3a', mouthY: -0.27, mouthW: 0.19,
      facePaint: (P) => { P.draw((g) => { g.strokeStyle = shade('#c58c64', -0.3); g.lineWidth = 0.012; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-0.2, 0.3 + i * 0.05); g.quadraticCurveTo(0, 0.33 + i * 0.05, 0.2, 0.3 + i * 0.05); g.stroke(); } }); } },
  });
}

export function makeCast() {
  return { saas: makeSaas(), gauri: makeGauri(), raghav: makeRaghav(), pinky: makePinky(), babuji: makeBabuji() };
}
