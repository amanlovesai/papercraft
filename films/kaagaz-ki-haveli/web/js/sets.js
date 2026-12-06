// sets.js — the haveli: its exterior (a pop-up that folds out of the page), the hall (baithak with the mandir, the
// sofa, the ancestor's portrait and the dining table) and the kitchen (rasoi). Every piece is a printed card.
import { THREE, card, rect, rrect, ellipse, arch, path, flat, box, text, marigolds, along, shade, mix, P2 } from './kit.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------
// shared pieces
// ---------------------------------------------------------------------------------------------------------------
function garlandCard(width, drops, sag) {
  // the garland's outline follows its flowers (a strip along the sag with leaf drops)
  const pts = [];
  const n = 40;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([-width / 2 + width * t, 0.16 - Math.sin(Math.PI * t) * sag]); }
  for (let i = n; i >= 0; i--) {
    const t = i / n, x = -width / 2 + width * t, y = -Math.sin(Math.PI * t) * sag;
    const k = (t * drops) % 1, drop = Math.abs(k - 0.5) < 0.12 ? (0.12 - Math.abs(k - 0.5)) / 0.12 : 0;
    pts.push([x, y - 0.16 - drop * 0.75]);
  }
  return card(pts, (P) => {
    P.fill('#3f7a32');
    marigolds(P, along(-width / 2 + 0.15, 0, width / 2 - 0.15, 0, Math.round(width / 0.2), sag), 0.14);
  }, { res: 70, edge: 0.02, back: 'mirror', tooth: 0.2 });
}

function pottedPlant(seed = 1, h = 3.2) {
  // a slotted cross of leafy cards in a clay pot
  const g = new THREE.Group();
  const r = P2.rng(seed);
  const leafy = (P) => {
    P.fill('#3d7a3a');
    P.layer((gg) => { for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 1.8, y = 0.9 + r() * (h - 1.4); gg.save(); gg.translate(x, y); gg.rotate((r() - 0.5) * 2); gg.beginPath(); gg.ellipse(0, 0, 0.32, 0.13, 0, 0, TAU); gg.fill(); gg.restore(); } }, '#5c9a48', { depth: 0.6 });
    P.layer((gg) => { for (let i = 0; i < 14; i++) { const x = (r() - 0.5) * 1.6, y = 1.0 + r() * (h - 1.6); gg.beginPath(); gg.ellipse(x, y, 0.22, 0.09, r() * 3, 0, TAU); gg.fill(); } }, '#86b85a', { depth: 0.4 });
  };
  const leaves = P2.shape.radial(r, { cx: 0, cy: h * 0.6, rx: 1.0, ry: h * 0.42, lobes: 9, depth: 0.2, stalk: { w: 0.14, base: 0 } });
  for (const yaw of [0.6, 0.6 + Math.PI / 2]) { const c = card(leaves, leafy, { res: 50, edge: 0.03, back: 'mirror' }); c.rotation.y = yaw; g.add(c); }
  const pot = card(path('M -0.6 1.0 L 0.6 1.0 L 0.45 0 L -0.45 0 Z'), (P) => { P.fill('#b8582e'); P.layer((gg) => { gg.fillRect(-1, 0.82, 2, 0.12); }, '#8a3a1c', { depth: 0.4 }); P.marks('dot', { color: '#f0d090', size: 0.08, units: true, density: 0.4 }); }, { res: 60, edge: 0.025 });
  pot.position.z = 0.25; g.add(pot);
  return g;
}

function lampStand(h = 3.4) {
  // a brass deepa stand: a tall stem with stacked dishes; the flames glow
  const r = P2.rng(5);
  const pts = [[-0.5, 0], [0.5, 0], [0.18, 0.25], [0.1, h - 0.6], [0.55, h - 0.5], [0.45, h - 0.38], [0.08, h - 0.38], [0.08, h - 0.15], [0.02, h + 0.25], [-0.02, h + 0.25], [-0.08, h - 0.15], [-0.08, h - 0.38], [-0.45, h - 0.38], [-0.55, h - 0.5], [-0.1, h - 0.6], [-0.18, 0.25]];
  return card(pts, (P) => {
    P.fill('#c99a3a');
    P.layer((g) => { for (let k = 1; k < 6; k++) g.fillRect(-0.12, k * (h - 0.6) / 6, 0.24, 0.06); }, '#8a6418', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, h, 0.06, 0.2, 0, 0, TAU); g.fill(); }, '#ffb020', { lip: 0, shadow: 0 });
    P.glow((g) => { g.beginPath(); g.ellipse(0, h, 0.06, 0.2, 0, 0, TAU); g.fill(); });
  }, { res: 90, edge: 0.03, back: 'mirror' });
}

function portrait() {
  // the garlanded ancestor: Dada-ji in a turban, in a carved frame
  const W = 2.4, H = 3.0;
  return card(rrect(-W / 2, 0, W / 2, H, 0.12), (P) => {
    P.fill('#6a3a1a');
    P.layer((g) => { g.fillRect(-W / 2 + 0.22, 0.22, W - 0.44, H - 0.44); }, '#d8c8a0', { depth: 0.8 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, 1.05, 0.75, 0.75, 0, Math.PI, TAU); g.fill(); g.fillRect(-0.75, 0.22, 1.5, 0.83); }, '#5a4a3a', { depth: 0.6 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, 1.55, 0.42, 0.5, 0, 0, TAU); g.fill(); }, '#b88660', { depth: 0.6 });
    P.layer((g) => { g.beginPath(); g.ellipse(0, 2.05, 0.55, 0.3, 0, 0, TAU); g.fill(); }, '#e8e0d0', { depth: 0.6 });
    P.layer((g) => { g.beginPath(); g.moveTo(-0.35, 1.32); g.quadraticCurveTo(0, 1.5, 0.35, 1.32); g.quadraticCurveTo(0, 1.38, -0.35, 1.32); g.lineWidth = 0.08; g.stroke(); }, '#f4f0e8', { depth: 0.3 });
    P.draw((g) => { g.fillStyle = '#2a1a10'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.15, 1.62, 0.04, 0, TAU); g.fill(); } });
    P.marks('dot', { color: '#e0b050', alpha: 0.9, size: 0.06, units: true, density: 0.8, region: { x0: -W / 2, x1: W / 2, y0: 0, y1: 0.2 } });
    marigolds(P, along(-W / 2 + 0.15, H - 0.15, W / 2 - 0.15, H - 0.15, 14, 1.9), 0.13);
    // a sandalwood tilak smudge: the frame is worshipped
    P.layer((g) => { g.beginPath(); g.ellipse(0, 2.0 - 0.25, 0.04, 0.1, 0, 0, TAU); g.fill(); }, '#c8281c', { depth: 0.2 });
  }, { res: 110, edge: 0.04, back: 'kraft' });
}

function clock() {
  return card(ellipse(0, 0, 0.75, 0.75, 40), (P) => {
    P.fill('#7a4a22');
    P.layer((g) => { g.beginPath(); g.arc(0, 0, 0.6, 0, TAU); g.fill(); }, '#f4ead2', { depth: 0.6 });
    P.draw((g) => { g.fillStyle = '#3a2210'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.035, 0, TAU); g.fill(); } g.lineWidth = 0.05; g.strokeStyle = '#3a2210'; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 0.38); g.moveTo(0, 0); g.lineTo(0.26, -0.1); g.stroke(); });
  }, { res: 110, edge: 0.03 });
}

// ---------------------------------------------------------------------------------------------------------------
// THE HALL
// ---------------------------------------------------------------------------------------------------------------
export function buildHall() {
  const G = new THREE.Group(); G.name = 'hall';
  const props = {};
  const lamps = [];
  // floor: warm terracotta and cream tiles, a red rug in the middle of the room
  const floor = flat(card(rect(-20, -20, 20, 9), (P) => {
    P.fill('#d8bc8c');
    P.layer((g) => { for (let x = -20; x < 20; x += 1.6) for (let y = -20; y < 9; y += 1.6) if (((x + y) / 1.6 + 100) % 2 < 1) g.fillRect(x + 0.04, y + 0.04, 1.52, 1.52); }, '#c9a070', { depth: 0.3, shadow: 0.2, lip: 0.3 });
    P.layer((g) => { for (let x = -20; x < 20; x += 1.6) for (let y = -20; y < 9; y += 1.6) { g.beginPath(); g.moveTo(x + 0.8, y + 0.55); g.lineTo(x + 1.05, y + 0.8); g.lineTo(x + 0.8, y + 1.05); g.lineTo(x + 0.55, y + 0.8); g.fill(); } }, '#a85a32', { depth: 0.2, shadow: 0, lip: 0.2 });
    // the rug (under the sofa area)
    P.layer((g) => { g.fillRect(-8.5, 1.2, 11, 6.2); }, '#9a2a2a', { depth: 0.8 });
    P.layer((g) => { g.fillRect(-8.1, 1.6, 10.2, 5.4); }, '#c8452e', { depth: 0.5 });
    P.layer((g) => { g.lineWidth = 0.16; g.strokeStyle = '#e8b040'; g.strokeRect(-7.7, 2.0, 9.4, 4.6); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.ellipse(-3 + Math.cos(a) * 1.2, 4.3 + Math.sin(a) * 1.2, 0.5, 0.22, a, 0, TAU); g.fill(); } g.beginPath(); g.arc(-3, 4.3, 0.55, 0, TAU); g.fill(); }, '#e8b040', { depth: 0.4 });
  }, { res: 26, edge: 0 }));
  G.add(floor);
  // back wall: turmeric plaster over a terracotta dado, a frieze of paisleys, arched niches, a window and the
  // doorway to the kitchen
  const wall = card(rect(-20, 0, 20, 15), (P) => {
    P.fill('#e9b65a');
    P.marks('dab', { color: '#d9a24a', alpha: 0.35, size: 0.5, units: true, density: 0.5 });
    P.layer((g) => { g.fillRect(-20, 0, 40, 1.7); }, '#b4552e', { depth: 0.8 });
    P.layer((g) => { g.fillRect(-20, 1.62, 40, 0.14); g.fillRect(-20, 9.4, 40, 0.16); g.fillRect(-20, 10.6, 40, 0.16); }, '#f6e8c8', { depth: 0.4 });
    P.layer((g) => { for (let x = -19.5; x < 20; x += 1.0) { g.beginPath(); g.ellipse(x, 10.0, 0.28, 0.2, 0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 0.25, 10.18, 0.09, 0, TAU); g.fill(); } }, '#a8402a', { depth: 0.4 });
    // niches with a brass pot and a lamp
    for (const x of [-16.6, 2.4]) {
      P.layer((g) => { const a = arch(x - 0.9, 2.6, x + 0.9, 5.0, 0.9, 0.5); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#8a4a22', { depth: 1.2, shadow: 1.3 });
      P.layer((g) => { g.beginPath(); g.ellipse(x, 3.2, 0.42, 0.5, 0, 0, TAU); g.fill(); g.fillRect(x - 0.18, 3.6, 0.36, 0.3); }, '#d8a030', { depth: 0.6 });
    }
    // the window (left)
    P.layer((g) => { const a = arch(-10.4, 3.6, -6.6, 6.6, 1.9, 0.5); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#7a3c1c', { depth: 1.0 });
    P.layer((g) => { const a = arch(-10.0, 3.9, -7.0, 6.6, 1.5, 0.5); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#9cc8e0', { depth: 0.6, shadow: 0.8 });
    P.glow((g) => { const a = arch(-10.0, 3.9, -7.0, 6.6, 1.5, 0.5); g.globalAlpha = 0.5; g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); });
    P.layer((g) => { g.fillRect(-8.55, 3.9, 0.1, 4.2); g.fillRect(-10, 5.6, 3, 0.1); }, '#7a3c1c', { depth: 0.4 });
    P.layer((g) => { g.beginPath(); g.moveTo(-10.3, 8.4); g.quadraticCurveTo(-9.6, 6.0, -10.1, 3.7); g.lineTo(-10.6, 3.7); g.lineTo(-10.6, 8.4); g.fill(); g.beginPath(); g.moveTo(-6.7, 8.4); g.quadraticCurveTo(-7.4, 6.0, -6.9, 3.7); g.lineTo(-6.4, 3.7); g.lineTo(-6.4, 8.4); g.fill(); }, '#c23a5a', { depth: 0.8 });
    // the doorway to the kitchen (right): dark inside, a bead curtain
    P.layer((g) => { const a = arch(12.2, 0, 16.2, 5.6, 2.0, 0.4); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#6a3418', { depth: 1.0 });
    P.layer((g) => { const a = arch(12.6, 0, 15.8, 5.6, 1.6, 0.4); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#4a2a1a', { depth: 0.6, shadow: 1 });
    P.layer((g) => { for (let x = 12.8; x < 15.7; x += 0.22) for (let y = 0.9; y < 6.8; y += 0.26) { if (y > 5.6 + 1.6 * Math.sqrt(Math.max(0, 1 - ((x - 14.2) / 1.6) ** 2))) continue; g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); } }, '#e0a030', { depth: 0.3, shadow: 0.5 });
  }, { res: 26, edge: 0, folds: ['bottom'] });
  wall.position.z = -7.2; G.add(wall);
  const sideL = card(rect(-9, 0, 9, 15), (P) => { P.fill('#dca552'); P.layer((g) => { g.fillRect(-9, 0, 18, 1.7); }, '#a84e2a', { depth: 0.6 }); }, { res: 12, edge: 0, effects: 0 });
  sideL.rotation.y = Math.PI / 2 - 0.25; sideL.position.set(-19.6, 0, 1.0); G.add(sideL);
  const sideR = card(rect(-9, 0, 9, 15), (P) => { P.fill('#dca552'); P.layer((g) => { g.fillRect(-9, 0, 18, 1.7); }, '#a84e2a', { depth: 0.6 }); }, { res: 12, edge: 0, effects: 0 });
  sideR.rotation.y = -Math.PI / 2 + 0.25; sideR.position.set(19.6, 0, 1.0); G.add(sideR);
  const tor = garlandCard(34, 14, 0.5); tor.position.set(0, 9.2, -7.0); G.add(tor);
  const tor2 = garlandCard(4.0, 4, 0.3); tor2.position.set(14.2, 7.3, -7.0); G.add(tor2);
  const pt = portrait(); pt.position.set(-3, 4.9, -7.05); G.add(pt);
  const ck = clock(); ck.position.set(6.6, 7.4, -7.05); G.add(ck);

  // the mandir: a carved wooden shrine on a pedestal, a brass bell, a lamp, the Om
  const mandir = new THREE.Group(); mandir.position.set(-13.2, 0, -5.8); G.add(mandir);
  const ped = box({ w: 3.4, h: 1.6, d: 1.6, front: (P) => { P.fill('#7a3e1c'); P.layer((g) => { g.fillRect(-1.5, 0.2, 1.3, 1.2); g.fillRect(0.2, 0.2, 1.3, 1.2); }, '#9a5428', { depth: 0.6 }); P.marks('dot', { color: '#e0b050', size: 0.08, units: true, density: 0.4 }); }, top: (P) => P.fill('#8a4a22') });
  mandir.add(ped);
  const shrine = card(path('M -1.5 0 L 1.5 0 L 1.5 2.6 C 1.2 3.4 0.6 3.8 0.2 4.6 L 0 5.1 L -0.2 4.6 C -0.6 3.8 -1.2 3.4 -1.5 2.6 Z'), (P) => {
    P.fill('#9a5a2a');
    P.layer((g) => { const a = arch(-1.05, 0.25, 1.05, 2.1, 0.85, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#5a2410', { depth: 1, shadow: 1.2 });
    P.layer((g) => { g.beginPath(); g.arc(0, 1.5, 0.62, 0, TAU); g.fill(); }, '#f0a828', { depth: 0.5 });
    P.glow((g) => { g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 1.5, 0.62, 0, TAU); g.fill(); });
    P.layer((g) => { text(g, 'ॐ', 0, 1.42, 0.85, { font: 'Baloo 2', weight: 800, color: '#a8241a' }); }, '#a8241a', { depth: 0.4 });
    P.layer((g) => { for (let k = 0; k < 5; k++) g.fillRect(-1.5, 2.6 + k * 0.42, 3, 0.1); }, '#c88a3a', { depth: 0.4 });
    P.layer((g) => { g.beginPath(); g.moveTo(0, 5.1); g.lineTo(0.3, 5.6); g.lineTo(0, 6.1); g.lineTo(0.05, 5.6); g.fill(); }, '#e04a1c', { depth: 0.4 });
    marigolds(P, along(-1.4, 2.5, 1.4, 2.5, 14, 0.7), 0.12);
  }, { res: 90, edge: 0.04, back: 'kraft', folds: ['bottom'] });
  shrine.position.set(0, 1.6, -0.2); mandir.add(shrine);
  const diya = card(path('M -0.35 0 L 0.35 0 L 0.5 0.22 C 0.3 0.3 -0.3 0.3 -0.5 0.22 Z'), (P) => { P.fill('#b8582e'); }, { res: 140, edge: 0.02 });
  diya.position.set(0.9, 1.6, 0.55); mandir.add(diya);
  const flame = card(path('M 0 0 C 0.12 0.08 0.1 0.25 0 0.42 C -0.1 0.25 -0.12 0.08 0 0 Z'), (P) => { P.fill('#ffc02a'); P.layer((g) => { g.beginPath(); g.ellipse(0, 0.12, 0.04, 0.1, 0, 0, TAU); g.fill(); }, '#fff2b0', { lip: 0, shadow: 0 }); P.glow((g) => { g.fillRect(-1, -1, 2, 2); }); }, { res: 260, edge: 0, glow: 3 });
  flame.position.set(0.9, 1.85, 0.6); mandir.add(flame); lamps.push(flame);
  const ls = lampStand(3.6); ls.position.set(-10.6, 0, -5.6); G.add(ls); lamps.push(ls);
  const ls2 = lampStand(3.6); ls2.position.set(-15.8, 0, -5.6); G.add(ls2); lamps.push(ls2);

  // the sofa: a maroon seat with gold buti, bolsters and cushions
  const sofa = new THREE.Group(); sofa.position.set(-3, 0, -5.6); G.add(sofa);
  const sofaPrint = (P) => { P.fill('#7a1e26'); P.marks('dot', { color: '#e0b050', alpha: 0.8, size: 0.09, units: true, density: 0.5 }); P.innerShade('#2a0808', { alpha: 0.4, blurPx: 12 }); };
  const back = card(rrect(-3.4, 0, 3.4, 2.9, 0.6), (P) => { sofaPrint(P); P.layer((g) => { g.fillRect(-3.4, 0, 6.8, 0.25); }, '#5a3a1a', { depth: 0.5 }); }, { res: 60, edge: 0.04 });
  back.position.z = -0.7; sofa.add(back);
  const seat = box({ w: 6.4, h: 1.15, d: 1.4, front: (P) => { P.fill('#6a161e'); P.layer((g) => { g.fillRect(-3.2, 0, 6.4, 0.22); }, '#5a3a1a', { depth: 0.5 }); P.layer((g) => { g.fillRect(-3.2, 0.9, 6.4, 0.1); }, '#e0b050', { depth: 0.3 }); }, top: (P) => P.fill('#8a2630') });
  sofa.add(seat);
  for (const s of [-1, 1]) { const arm = card(rrect(-0.4, 0, 0.4, 1.8, 0.35), sofaPrint, { res: 60, edge: 0.04 }); arm.position.set(s * 3.4, 0, 0.75); sofa.add(arm); }
  for (const [x, c] of [[-1.8, '#e0a030'], [0, '#2f7a5a'], [1.8, '#e0a030']]) {
    const cu = card(rrect(-0.75, 0, 0.75, 1.3, 0.4), (P) => { P.fill(c); P.layer((g) => { g.beginPath(); g.arc(0, 0.65, 0.35, 0, TAU); g.fill(); }, shade(c, -0.25), { depth: 0.5 }); P.marks('dot', { color: '#f6e8c8', size: 0.06, units: true, density: 0.6 }); }, { res: 80, edge: 0.03 });
    cu.position.set(x, 1.15, -0.45); cu.rotation.x = -0.12; sofa.add(cu);
  }
  const side = box({ w: 1.4, h: 1.6, d: 1.2, front: (P) => { P.fill('#8a4a22'); P.layer((g) => { g.fillRect(-0.55, 0.2, 1.1, 1.1); }, '#a85a2a', { depth: 0.5 }); } });
  side.position.set(2.0, 0, -5.8); G.add(side);
  const phoneLamp = card(path('M -0.45 0 L 0.45 0 L 0.2 0.25 L 0.12 1.2 L 0.6 1.25 L 0.35 2.0 L -0.35 2.0 L -0.6 1.25 L -0.12 1.2 L -0.2 0.25 Z'), (P) => { P.fill('#d8a030'); P.layer((g) => { g.beginPath(); g.moveTo(-0.6, 1.25); g.lineTo(0.6, 1.25); g.lineTo(0.35, 2.0); g.lineTo(-0.35, 2.0); g.fill(); }, '#f4e0b0', { depth: 0.5 }); P.glow((g) => { g.globalAlpha = 0.7; g.beginPath(); g.moveTo(-0.6, 1.25); g.lineTo(0.6, 1.25); g.lineTo(0.35, 2.0); g.lineTo(-0.35, 2.0); g.fill(); }); }, { res: 110, edge: 0.03, back: 'mirror' });
  phoneLamp.position.set(2.0, 1.6, -5.7); G.add(phoneLamp); lamps.push(phoneLamp);

  // the dining table with chairs behind; kheer bowls are props
  const table = new THREE.Group(); table.position.set(7.4, 0, 0.8); G.add(table);
  const top = card(rect(-3.6, -1.15, 3.6, 1.15), (P) => { P.fill('#9a5a2a'); P.marks('hatch', { color: '#7a4018', alpha: 0.4, size: 0.18, units: true, width: 1 }); P.layer((g) => { g.fillRect(-3.0, -0.8, 6.0, 1.6); }, '#f2ead6', { depth: 0.4 }); P.marks('dot', { color: '#c8402a', alpha: 0.7, size: 0.1, units: true, density: 0.5, region: { x0: -3, x1: 3, y0: -0.8, y1: 0.8 } }); }, { res: 60, edge: 0.04 });
  top.rotation.x = -Math.PI / 2; top.position.y = 1.62; table.add(top);
  const skirt = card(rect(-3.6, 0, 3.6, 0.32), (P) => { P.fill('#7a4018'); P.marks('dot', { color: '#e0b050', size: 0.06, units: true, density: 0.8 }); }, { res: 60, edge: 0.03 });
  skirt.position.set(0, 1.3, 1.16); table.add(skirt);
  for (const x of [-3.3, 3.3]) { const leg = card(rect(-0.16, 0, 0.16, 1.3), (P) => { P.fill('#6a3612'); P.layer((g) => { for (let y = 0.2; y < 1.3; y += 0.3) g.fillRect(-0.16, y, 0.32, 0.08); }, '#8a5028', { depth: 0.4 }); }, { res: 80, edge: 0.03 }); leg.position.set(x, 0, 1.05); table.add(leg); }
  const chairs = [];
  for (const x of [-2.6, -0.8, 1.0, 2.8]) {
    const ch = card(path('M -0.75 0 L 0.75 0 L 0.75 3.1 C 0.6 3.5 -0.6 3.5 -0.75 3.1 Z'), (P) => { P.fill('#7a4018'); P.layer((g) => { g.fillRect(-0.5, 1.8, 1.0, 1.2); }, '#c8452e', { depth: 0.6 }); P.layer((g) => { for (let k = -2; k <= 2; k++) g.fillRect(k * 0.18 - 0.03, 1.9, 0.06, 1.0); }, '#e0b050', { depth: 0.3 }); }, { res: 60, edge: 0.03 });
    ch.position.set(x, 0, -3.3); table.add(ch); chairs.push(ch);
  }
  const jug = card(path('M -0.25 0 L 0.25 0 C 0.4 0.3 0.38 0.6 0.18 0.8 L 0.2 0.95 L -0.2 0.95 L -0.18 0.8 C -0.38 0.6 -0.4 0.3 -0.25 0 Z'), (P) => { P.fill('#c8cdd2'); P.layer((g) => { g.fillRect(-1, 0.4, 2, 0.06); }, '#ffffff', { depth: 0.3 }); }, { res: 160, edge: 0.02 });
  jug.position.set(-2.6, 1.62, 0.0); table.add(jug);
  const bowls = new THREE.Group(); table.add(bowls); props.bowls = bowls;
  for (const x of [-2.4, -0.4, 1.6, 3.0]) { const b = kheerBowl(); b.position.set(x, 1.62, 0.35); bowls.add(b); }
  bowls.visible = false;
  const hangLamp = card(path('M -0.04 6 L 0.04 6 L 0.04 1.4 L 0.5 1.0 L 0.7 0.3 L 0.3 0 L -0.3 0 L -0.7 0.3 L -0.5 1.0 L -0.04 1.4 Z'), (P) => { P.fill('#7a4a22'); P.layer((g) => { g.beginPath(); g.moveTo(-0.5, 1.0); g.lineTo(0.5, 1.0); g.lineTo(0.7, 0.3); g.lineTo(0.3, 0); g.lineTo(-0.3, 0); g.lineTo(-0.7, 0.3); g.fill(); }, '#e8a030', { depth: 0.5 }); P.layer((g) => { for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-0.4 + k * 0.2, 0.5, 0.06, 0, TAU); g.fill(); } }, '#c23a2a', { depth: 0.3 }); P.glow((g) => { g.globalAlpha = 0.8; g.beginPath(); g.moveTo(-0.5, 1.0); g.lineTo(0.5, 1.0); g.lineTo(0.7, 0.3); g.lineTo(0.3, 0); g.lineTo(-0.3, 0); g.lineTo(-0.7, 0.3); g.fill(); }); }, { res: 90, edge: 0.03, back: 'mirror' });
  hangLamp.position.set(7.4, 7.6, -1.2); G.add(hangLamp); lamps.push(hangLamp);
  const pl1 = pottedPlant(3, 3.4); pl1.position.set(-17.5, 0, -4.4); G.add(pl1);
  const pl2 = pottedPlant(9, 3.0); pl2.position.set(17.0, 0, -4.6); G.add(pl2);
  const pl3 = pottedPlant(13, 2.6); pl3.position.set(11.2, 0, -5.6); G.add(pl3);
  // a big blurred foreground piece at the bottom edge: a carved jhoola post and a brass urli with petals
  const urli = card(path('M -1.4 0 L 1.4 0 C 1.7 0.3 1.8 0.6 1.7 0.75 L -1.7 0.75 C -1.8 0.6 -1.7 0.3 -1.4 0 Z'), (P) => { P.fill('#c99a3a'); P.layer((g) => { g.fillRect(-1.7, 0.55, 3.4, 0.2); }, '#a87a22', { depth: 0.4 }); P.layer((g) => { for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(-1.4 + k * 0.35, 0.82, 0.16, 0, TAU); g.fill(); } }, '#f07a1a', { depth: 0.4 }); }, { res: 60, edge: 0.03 });
  urli.position.set(-11.5, 0, 6.5); G.add(urli);
  return { group: G, props, lamps, floorY: 0, bounds: { x0: -19, x1: 19, z0: -7, z1: 9 } };
}

export function kheerBowl() {
  // a steel katori of kheer: cream with saffron strands and almond slivers
  return card(path('M -0.38 0 L 0.38 0 C 0.5 0.12 0.55 0.28 0.55 0.38 L -0.55 0.38 C -0.55 0.28 -0.5 0.12 -0.38 0 Z'), (P) => {
    P.fill('#c6ccd2');
    P.layer((g) => { g.beginPath(); g.ellipse(0, 0.38, 0.55, 0.1, 0, Math.PI, TAU); g.fill(); }, '#f6ecd0', { depth: 0.3 });
    P.layer((g) => { g.fillRect(-0.55, 0.3, 1.1, 0.04); }, '#ffffff', { depth: 0.2 });
  }, { res: 220, edge: 0.012, thickness: 0.02 });
}

// ---------------------------------------------------------------------------------------------------------------
// THE KITCHEN
// ---------------------------------------------------------------------------------------------------------------
export function buildKitchen() {
  const G = new THREE.Group(); G.name = 'kitchen';
  const props = {}, lamps = [];
  const floor = flat(card(rect(-16, -20, 16, 9), (P) => {
    P.fill('#e8e2d2');
    P.layer((g) => { for (let x = -16; x < 16; x += 1.2) for (let y = -20; y < 9; y += 1.2) if (((x + y) / 1.2 + 100) % 2 < 1) g.fillRect(x + 0.03, y + 0.03, 1.14, 1.14); }, '#4a7a8a', { depth: 0.3, shadow: 0.2 });
  }, { res: 26, edge: 0 }));
  G.add(floor);
  const wall = card(rect(-16, 0, 16, 14), (P) => {
    P.fill('#cfe0cc');
    P.marks('dab', { color: '#bcd2b8', alpha: 0.4, size: 0.5, units: true, density: 0.5 });
    // the tiled backsplash
    P.layer((g) => { g.fillRect(-16, 1.8, 32, 2.6); }, '#f4f2ea', { depth: 0.5 });
    P.layer((g) => { for (let x = -16; x < 16; x += 0.5) for (let y = 1.8; y < 4.4; y += 0.5) if (((x + y) / 0.5 + 100) % 2 < 1) { g.beginPath(); g.moveTo(x + 0.25, y + 0.05); g.lineTo(x + 0.45, y + 0.25); g.lineTo(x + 0.25, y + 0.45); g.lineTo(x + 0.05, y + 0.25); g.fill(); } }, '#3a7aa8', { depth: 0.2, shadow: 0.2 });
    // the window with a lemon-and-chillies charm
    P.layer((g) => { g.fillRect(-8.6, 4.8, 4.2, 3.4); }, '#5a8a6a', { depth: 1 });
    P.layer((g) => { g.fillRect(-8.2, 5.1, 3.4, 2.8); }, '#a8d4ea', { depth: 0.5, shadow: 0.9 });
    P.glow((g) => { g.globalAlpha = 0.5; g.fillRect(-8.2, 5.1, 3.4, 2.8); });
    P.layer((g) => { g.fillRect(-6.55, 5.1, 0.1, 2.8); g.fillRect(-8.2, 6.45, 3.4, 0.1); }, '#5a8a6a', { depth: 0.3 });
    P.layer((g) => { g.beginPath(); g.moveTo(-8.4, 8.2); g.quadraticCurveTo(-7.6, 7.0, -8.3, 5.0); g.lineTo(-8.6, 5.0); g.lineTo(-8.6, 8.2); g.fill(); g.beginPath(); g.moveTo(-4.6, 8.2); g.quadraticCurveTo(-5.4, 7.0, -4.7, 5.0); g.lineTo(-4.4, 5.0); g.lineTo(-4.4, 8.2); g.fill(); }, '#e8a838', { depth: 0.8 });
    // the doorway (left)
    P.layer((g) => { g.fillRect(-14.8, 0, 3.4, 6.4); }, '#7a5a3a', { depth: 1 });
    P.layer((g) => { g.fillRect(-14.4, 0, 2.6, 6.0); }, '#3a2a1e', { depth: 0.6, shadow: 1 });
    P.layer((g) => { for (let x = -14.3; x < -11.9; x += 0.2) for (let y = 1.2; y < 6.0; y += 0.24) { g.beginPath(); g.arc(x, y, 0.06, 0, TAU); g.fill(); } }, '#d84a3a', { depth: 0.3 });
    // a wall calendar with this month
    P.layer((g) => { g.fillRect(3.4, 5.0, 1.8, 2.4); }, '#fbf6ea', { depth: 0.6 });
    P.layer((g) => { g.fillRect(3.4, 6.5, 1.8, 0.9); }, '#e0502a', { depth: 0.3 });
    P.draw((g) => { text(g, 'कार्तिक', 4.3, 6.95, 0.42, { color: '#fff6e0' }); g.fillStyle = '#7a4a2a'; for (let i = 0; i < 20; i++) { g.fillRect(3.6 + (i % 5) * 0.32, 6.2 - Math.floor(i / 5) * 0.28, 0.16, 0.12); } });
    // the upper shelves
    P.layer((g) => { g.fillRect(-3.8, 6.0, 6.6, 0.25); g.fillRect(-3.8, 7.8, 6.6, 0.25); }, '#8a5a2a', { depth: 0.8, shadow: 1.2 });
  }, { res: 26, edge: 0, folds: ['bottom'] });
  wall.position.z = -5.6; G.add(wall);
  for (const s of [-1, 1]) { const sw = card(rect(-8, 0, 8, 14), (P) => { P.fill('#c4d8c0'); P.layer((g) => { g.fillRect(-8, 1.8, 16, 2.6); }, '#ece8dc', { depth: 0.5 }); }, { res: 12, edge: 0, effects: 0 }); sw.rotation.y = -s * (Math.PI / 2 - 0.25); sw.position.set(s * 15.8, 0, 1.6); G.add(sw); }
  // steel utensils on the shelves: plates on edge, glasses, dabbas (cards just in front of the wall)
  const steel = (pts, c = '#c4cad0') => card(pts, (P) => { P.fill(c); P.layer((g) => { g.fillRect(P.box.x0 + P.box.w * 0.15, P.box.y0, P.box.w * 0.12, P.box.h); }, '#eef2f6', { depth: 0.3, lip: 0 }); P.innerShade('#4a5460', { alpha: 0.35, blurPx: 8 }); }, { res: 110, edge: 0.02 });
  const shelfItems = [[-3.4, 6.25, ellipse(0, 0.6, 0.6, 0.6, 30)], [-2.3, 6.25, ellipse(0, 0.55, 0.55, 0.55, 30)], [-1.3, 6.25, rect(-0.25, 0, 0.25, 0.7)], [-0.7, 6.25, rect(-0.25, 0, 0.25, 0.8)],
    [0.3, 6.25, path('M -0.35 0 L 0.35 0 L 0.35 0.9 C 0.2 1.0 -0.2 1.0 -0.35 0.9 Z')], [1.2, 6.25, path('M -0.35 0 L 0.35 0 L 0.35 0.9 C 0.2 1.0 -0.2 1.0 -0.35 0.9 Z')], [2.1, 6.25, ellipse(0, 0.5, 0.5, 0.5, 30)],
    [-3.2, 8.05, rect(-0.3, 0, 0.3, 1.0)], [-2.4, 8.05, rect(-0.3, 0, 0.3, 1.1)], [-1.5, 8.05, ellipse(0, 0.7, 0.7, 0.7, 30)], [-0.2, 8.05, rect(-0.35, 0, 0.35, 0.8)], [0.8, 8.05, ellipse(0, 0.5, 0.5, 0.5, 30)], [1.8, 8.05, rect(-0.3, 0, 0.3, 0.9)]];
  for (const [x, y, pts] of shelfItems) { const m = steel(pts); m.position.set(x, y, -5.45); G.add(m); }
  // ladles hanging from a rail
  for (let k = 0; k < 6; k++) { const l = card(path(`M -0.05 0 L 0.05 0 L 0.05 -1.3 C 0.25 -1.35 0.25 -1.75 0 -1.8 C -0.25 -1.75 -0.25 -1.35 -0.05 -1.3 Z`), (P) => { P.fill('#b8bec4'); }, { res: 140, edge: 0.015 }); l.position.set(-3.4 + k * 0.5 + 7.2, 5.6, -5.45); G.add(l); }
  const rail = card(rect(3.4, 0, 6.6, 0.1), (P) => P.fill('#6a6e72'), { res: 80, edge: 0.01 }); rail.position.set(0, 5.6, -5.45); G.add(rail);
  // the back counter with the pressure cooker, a spice box, the red gas cylinder below
  const counter = box({ w: 17, h: 1.9, d: 1.4, front: (P) => { P.fill('#3a7a6a'); P.layer((g) => { for (let x = -8.4; x < 8.4; x += 1.7) g.fillRect(x + 0.08, 0.15, 1.54, 1.4); }, '#4a9480', { depth: 0.6 }); P.layer((g) => { for (let x = -8.4; x < 8.4; x += 1.7) g.fillRect(x + 0.75, 1.1, 0.2, 0.08); }, '#e0c070', { depth: 0.3 }); P.layer((g) => { g.fillRect(-8.5, 1.65, 17, 0.25); }, '#2a2a2e', { depth: 0.5 }); }, top: (P) => { P.fill('#2e2e34'); P.marks('dot', { color: '#8a8a94', size: 0.04, units: true, density: 1.2 }); } });
  counter.position.set(-2.8, 0, -4.8); G.add(counter);
  const cooker = new THREE.Group(); cooker.position.set(-3.2, 1.9, -4.6); G.add(cooker);
  cooker.add(card(path('M -0.75 0 L 0.75 0 L 0.78 1.0 L 1.4 1.05 L 1.4 1.2 L 0.75 1.25 C 0.5 1.45 -0.5 1.45 -0.75 1.25 Z'), (P) => { P.fill('#c8ced4'); P.layer((g) => { g.fillRect(0.75, 1.02, 0.65, 0.2); }, '#1e1e22', { depth: 0.4 }); P.layer((g) => { g.fillRect(-0.75, 1.0, 1.5, 0.08); }, '#8a9098', { depth: 0.3 }); }, { res: 110, edge: 0.025 }));
  const weight = card(path('M -0.12 0 L 0.12 0 L 0.1 0.25 C 0.06 0.32 -0.06 0.32 -0.1 0.25 Z'), (P) => P.fill('#2a2a2e'), { res: 200, edge: 0.01 });
  weight.position.set(0, 1.38, 0.05); cooker.add(weight); props.cookerWeight = weight;
  const steam = new THREE.Group(); cooker.add(steam); props.steam = steam; steam.visible = false;
  for (let k = 0; k < 4; k++) { const c = card(ellipse(0, 0, 0.3 + k * 0.08, 0.22 + k * 0.05, 20), (P) => P.fill('#f8f8f6'), { res: 80, edge: 0.01 }); c.position.set(0, 1.9 + k * 0.5, 0.05); steam.add(c); }
  const spice = card(ellipse(0, 0.25, 0.7, 0.25, 30), (P) => { P.fill('#c8ced4'); for (const [x, c] of [[-0.4, '#e0a020'], [-0.13, '#c8341a'], [0.13, '#6a3a1a'], [0.4, '#e8d070']]) P.layer((g) => { g.beginPath(); g.arc(x, 0.3, 0.1, 0, TAU); g.fill(); }, c, { depth: 0.3 }); }, { res: 140, edge: 0.02 });
  spice.position.set(0.4, 1.9, -4.5); G.add(spice);
  const cyl = card(path('M -0.55 0 L 0.55 0 L 0.6 1.2 C 0.5 1.45 0.2 1.5 0.12 1.5 L 0.12 1.7 L -0.12 1.7 L -0.12 1.5 C -0.2 1.5 -0.5 1.45 -0.6 1.2 Z'), (P) => { P.fill('#c8281e'); P.layer((g) => { g.fillRect(-0.6, 0.5, 1.2, 0.1); }, '#f6e8c8', { depth: 0.3 }); }, { res: 100, edge: 0.025 });
  cyl.position.set(4.6, 0, -3.95); G.add(cyl);
  // the fridge
  const fridge = box({ w: 2.5, h: 4.7, d: 1.8, front: (P) => {
    P.fill('#bcd8e4');
    P.layer((g) => { g.fillRect(-1.15, 0.2, 2.3, 2.9); g.fillRect(-1.15, 3.2, 2.3, 1.35); }, '#cfe6f0', { depth: 0.6 });
    P.layer((g) => { g.fillRect(0.85, 2.0, 0.12, 0.9); g.fillRect(0.85, 3.4, 0.12, 0.6); }, '#7a8a96', { depth: 0.4 });
    for (const [x, y, c] of [[-0.6, 2.5, '#e0502a'], [-0.2, 2.2, '#3a8a4a'], [-0.7, 1.8, '#f0c030']]) P.layer((g) => { g.beginPath(); g.arc(x, y, 0.13, 0, TAU); g.fill(); }, c, { depth: 0.3 });
    P.layer((g) => { g.fillRect(-0.4, 3.5, 0.9, 0.7); }, '#fbf6ea', { depth: 0.3 });
  }, top: (P) => P.fill('#a8c4d0') });
  fridge.position.set(6.4, 0, -3.3); G.add(fridge);
  const tin = card(rrect(-0.5, 0, 0.5, 0.7, 0.1), (P) => { P.fill('#d83a2a'); P.layer((g) => { g.fillRect(-0.5, 0.5, 1, 0.2); }, '#e8b040', { depth: 0.4 }); P.draw((g) => text(g, 'लड्डू', 0, 0.25, 0.26, { color: '#fff4d0' })); }, { res: 160, edge: 0.02 });
  tin.position.set(6.2, 4.7, -2.7); G.add(tin);
  // the island: stove, the big pateela, the two tins with their labels
  const island = new THREE.Group(); island.position.set(-2.4, 0, -0.15); G.add(island);
  island.add(box({ w: 7.0, h: 1.9, d: 1.5, front: (P) => { P.fill('#9a5a2a'); P.layer((g) => { for (let x = -3.4; x < 3.4; x += 1.4) g.fillRect(x + 0.08, 0.15, 1.24, 1.4); }, '#b06a34', { depth: 0.6 }); P.layer((g) => { for (let x = -3.4; x < 3.4; x += 1.4) g.fillRect(x + 0.6, 1.2, 0.2, 0.08); }, '#e0c070', { depth: 0.3 }); P.layer((g) => { g.fillRect(-3.5, 1.68, 7, 0.22); }, '#2a2a2e', { depth: 0.5 }); }, top: (P) => { P.fill('#2e2e34'); P.marks('dot', { color: '#8a8a94', size: 0.04, units: true, density: 1.2 }); } }));
  const stove = box({ w: 2.4, h: 0.3, d: 1.0, front: (P) => { P.fill('#2a2a2e'); for (const x of [-0.7, 0.7]) P.layer((g) => { g.beginPath(); g.arc(x, 0.15, 0.08, 0, TAU); g.fill(); }, '#b8b8c0', { depth: 0.3 }); }, top: (P) => P.fill('#3a3a40'), res: 90 });
  stove.position.set(0, 1.9, 0); island.add(stove);
  const flameS = card(path('M -0.5 0 C -0.4 0.2 -0.3 0.15 -0.2 0.3 C -0.1 0.15 0 0.25 0.1 0.3 C 0.2 0.15 0.3 0.2 0.5 0 Z'), (P) => { P.fill('#4a7aff'); P.glow((g) => g.fillRect(-1, -1, 2, 2)); }, { res: 200, edge: 0, glow: 2 });
  flameS.position.set(0, 2.2, 0.3); island.add(flameS); lamps.push(flameS);
  const pot = card(path('M -1.0 0 L 1.0 0 C 1.15 0.2 1.2 0.7 1.15 1.05 L 1.25 1.15 L -1.25 1.15 L -1.15 1.05 C -1.2 0.7 -1.15 0.2 -1.0 0 Z'), (P) => {
    P.fill('#c4cad0');
    P.layer((g) => { g.fillRect(-1.25, 1.02, 2.5, 0.13); }, '#e8ecf0', { depth: 0.3 });
    P.layer((g) => { g.fillRect(-0.85, 0.05, 0.18, 0.95); }, '#eef2f6', { depth: 0.2, lip: 0 });
    P.innerShade('#3a4450', { alpha: 0.4, blurPx: 10 });
  }, { res: 110, edge: 0.025 });
  pot.position.set(0, 2.2, 0.15); island.add(pot);
  const milk = card(ellipse(0, 0, 1.15, 0.22, 30, Math.PI, TAU), (P) => { P.fill('#f6ecd2'); P.marks('dot', { color: '#e0a030', size: 0.06, units: true, density: 0.7 }); }, { res: 120, edge: 0.01 });
  milk.position.set(0, 3.35, 0.1); milk.rotation.x = -0.9; island.add(milk);
  const steamPot = new THREE.Group(); island.add(steamPot); props.potSteam = steamPot;
  for (let k = 0; k < 3; k++) { const c = card(ellipse(0, 0, 0.32, 0.22, 20), (P) => P.fill('#fbfaf6'), { res: 80, edge: 0.01 }); c.position.set(-0.3 + k * 0.3, 3.8 + k * 0.45, 0.1); steamPot.add(c); }
  for (const o of [stove, flameS, pot, milk, steamPot]) o.position.x -= 2.3;   // the hob at the left end: Gauri works between it and the tins
  // the two tins: चीनी and नमक (labels are separate cards: Pinky swaps them)
  const tins = new THREE.Group(); tins.position.set(2.5, 1.9, 0.25); island.add(tins); props.tins = tins;
  const tinCard = () => card(path('M -0.45 0 L 0.45 0 L 0.45 1.05 C 0.35 1.15 -0.35 1.15 -0.45 1.05 Z'), (P) => { P.fill('#c8ced4'); P.layer((g) => { g.fillRect(-0.45, 0.95, 0.9, 0.1); g.fillRect(-0.45, 0.05, 0.9, 0.08); }, '#9aa2aa', { depth: 0.3 }); P.layer((g) => { g.fillRect(-0.3, 0.1, 0.12, 0.85); }, '#eef2f6', { depth: 0.2, lip: 0 }); }, { res: 200, edge: 0.02 });
  const t1 = tinCard(), t2 = tinCard(); t1.position.x = -0.55; t2.position.x = 0.55; tins.add(t1, t2);
  const label = (word, c) => card(rrect(-0.38, -0.2, 0.38, 0.2, 0.06), (P) => { P.fill(c); P.draw((g) => text(g, word, 0, -0.01, 0.27, { font: 'Baloo 2', weight: 800, color: '#fffaf0' })); }, { res: 420, edge: 0.01, thickness: 0.015, back: false, tooth: 0.15 });
  const lSugar = label('चीनी', '#2a6ad0'), lSalt = label('नमक', '#d0402a');
  lSugar.position.set(-0.55, 0.55, 0.04); lSalt.position.set(0.55, 0.55, 0.04); tins.add(lSugar, lSalt);
  props.labels = { sugar: lSugar, salt: lSalt, a: new THREE.Vector3(-0.55, 0.55, 0.04), b: new THREE.Vector3(0.55, 0.55, 0.04) };
  const pl = pottedPlant(21, 2.4); pl.position.set(-10.4, 0, -4.4); G.add(pl);
  // the big blurred foreground piece: a basket of vegetables on the floor, near the camera
  const basket = card(path('M -1.6 0 L 1.6 0 L 1.9 1.0 L -1.9 1.0 Z'), (P) => { P.fill('#c89a52'); P.marks('brick', { color: '#9a6a2a', alpha: 0.6, size: 0.18, units: true }); P.layer((g) => { for (const [x, c] of [[-1.3, '#c8281e'], [-0.7, '#4a8a2a'], [-0.1, '#e08a1a'], [0.5, '#7a2a6a'], [1.1, '#4a8a2a']]) { g.fillStyle = c; g.beginPath(); g.arc(x, 1.05, 0.33, 0, TAU); g.fill(); } }, '#4a8a2a', { depth: 0.6 }); }, { res: 60, edge: 0.03 });
  basket.position.set(-9.5, 0, 6.0); G.add(basket);
  return { group: G, props, lamps, floorY: 0, bounds: { x0: -15, x1: 15, z0: -5.5, z1: 9 } };
}

// ---------------------------------------------------------------------------------------------------------------
// THE HAVELI (exterior): every piece on a hinge so the world folds up out of the page
// ---------------------------------------------------------------------------------------------------------------
export function buildExterior() {
  const G = new THREE.Group(); G.name = 'exterior';
  const hinges = [];       // { pivot, delay }
  const lamps = [];
  const props = {};
  const hinge = (obj, x, z, delay, yaw = 0) => {
    const base = new THREE.Group(); base.position.set(x, 0, z); base.rotation.y = yaw;
    const pivot = new THREE.Group(); base.add(pivot); pivot.add(obj);
    G.add(base); hinges.push({ pivot, delay }); return base;
  };
  // the ground: sandstone paving, a rangoli at the door, grass beds with marigolds
  const ground = flat(card(rect(-40, -24, 40, 30), (P) => {
    P.fill('#d2b48a');
    P.layer((g) => { for (let x = -40; x < 40; x += 2.2) for (let y = -24; y < 30; y += 1.4) g.fillRect(x + ((y / 1.4) % 2 ? 1.1 : 0) + 0.05, y + 0.05, 2.1, 1.3); }, '#dcc29a', { depth: 0.3, shadow: 0.25, lip: 0.3 });
    P.layer((g) => { g.fillRect(-40, -24, 22, 54); g.fillRect(18, -24, 22, 54); }, '#7a9a52', { depth: 0.8 });
    P.marks('leaf', { color: '#5a7a3a', alpha: 0.7, size: 0.4, units: true, density: 0.4, region: { x0: -40, x1: -18, y0: -24, y1: 30 } });
    P.marks('leaf', { color: '#5a7a3a', alpha: 0.7, size: 0.4, units: true, density: 0.4, region: { x0: 18, x1: 40, y0: -24, y1: 30 } });
    // the rangoli in front of the door
    const cx = 0, cy = -2.5;
    const ring = (r, n, c, s) => P.layer((g) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, s, s * 0.45, a, 0, TAU); g.fill(); } }, c, { depth: 0.3, shadow: 0.2 });
    P.layer((g) => { g.beginPath(); g.arc(cx, cy, 3.3, 0, TAU); g.fill(); }, '#f6ecd8', { depth: 0.2 });
    ring(2.7, 16, '#d02a5a', 0.55); ring(1.8, 12, '#f0a020', 0.5); ring(1.0, 8, '#2a7ab0', 0.42);
    P.layer((g) => { g.beginPath(); g.arc(cx, cy, 0.5, 0, TAU); g.fill(); }, '#e8501a', { depth: 0.3 });
    P.layer((g) => { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.arc(cx + Math.cos(a) * 3.15, cy + Math.sin(a) * 3.15, 0.12, 0, TAU); g.fill(); } }, '#3a8a4a', { depth: 0.2 });
  }, { res: 22, edge: 0 }));
  G.add(ground);
  // the sky: a painted backdrop flat with paper clouds (stars and a moon at night)
  const sky = card(rect(-70, 0, 70, 50), (P) => { P.gradient('#f6c89a', '#9ac0e0', 0); }, { res: 6, edge: 0, effects: 0 });
  sky.position.set(0, -2, -26); G.add(sky); props.sky = sky;
  const nightSky = card(rect(-70, 0, 70, 50), (P) => { P.gradient('#2a2a5a', '#0e1230', 0); P.marks('dot', { color: '#fff6d8', size: 0.25, units: true, density: 0.08, region: { x0: -70, x1: 70, y0: 12, y1: 50 } }); P.layer((g) => { g.beginPath(); g.arc(20, 20, 2.4, 0, TAU); g.fill(); }, '#fff2c8', { depth: 1 }); P.glow((g) => { g.beginPath(); g.arc(20, 20, 2.4, 0, TAU); g.fill(); }); }, { res: 6, edge: 0, effects: 0 });
  nightSky.position.set(0, -2, -25.9); nightSky.visible = false; G.add(nightSky); props.nightSky = nightSky;
  for (const [x, y, s] of [[-26, 17, 1.0], [-11, 21, 0.8], [15, 18, 0.9], [30, 22, 0.7]]) {
    const cl = card(P2.shape.radial(P2.rng(x + 99), { cx: 0, cy: 0, rx: 5 * s, ry: 2 * s, lobes: 7, depth: 0.25 }), (P) => { P.fill('#fff6ea'); P.layer((g) => { g.beginPath(); g.ellipse(0, -0.8 * s, 4 * s, 0.7 * s, 0, 0, TAU); g.fill(); }, '#f6dcc8', { depth: 0.5 }); }, { res: 14, edge: 0.05, effects: 0 });
    cl.position.set(x, y, -24); G.add(cl); (props.clouds ||= []).push(cl);
  }
  // the facade: rose sandstone, three storeys of arched windows, jharokhas, the big door
  const W = 24, Hh = 10.5;
  const facade = card(path(`M ${-W / 2} 0 L ${W / 2} 0 L ${W / 2} ${Hh} L ${W / 2 - 1.2} ${Hh} L ${W / 2 - 1.2} ${Hh + 0.8} L ${-W / 2 + 1.2} ${Hh + 0.8} L ${-W / 2 + 1.2} ${Hh} L ${-W / 2} ${Hh} Z`), (P) => {
    P.fill('#e0956a');
    P.marks('brick', { color: '#c97a52', alpha: 0.35, size: 0.45, units: true });
    P.layer((g) => { g.fillRect(-W / 2, 0, W, 0.9); g.fillRect(-W / 2, 4.6, W, 0.35); g.fillRect(-W / 2, Hh - 0.4, W, 0.4); }, '#f2d0a8', { depth: 0.7 });
    P.layer((g) => { for (let x = -W / 2 + 1.4; x < W / 2 - 1; x += 0.7) { g.beginPath(); g.arc(x, Hh + 0.05, 0.2, Math.PI, TAU); g.fill(); } }, '#c86a44', { depth: 0.4 });
    // windows: ground floor and upper floor, arched, with shutters
    const win = (x, y, w, h) => {
      P.layer((g) => { const a = arch(x - w / 2 - 0.25, y - 0.25, x + w / 2 + 0.25, y + h, w / 2 + 0.25, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#f6dcb8', { depth: 0.6 });
      P.layer((g) => { const a = arch(x - w / 2, y, x + w / 2, y + h, w / 2, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#5a2c1c', { depth: 0.8, shadow: 1 });
      P.glow((g) => { const a = arch(x - w / 2, y, x + w / 2, y + h, w / 2, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); });
      P.layer((g) => { g.fillRect(x - 0.05, y, 0.1, h + w / 2); g.fillRect(x - w / 2, y + h * 0.5, w, 0.1); }, '#3a7a6a', { depth: 0.3 });
    };
    for (const x of [-9.5, -6, 6, 9.5]) win(x, 1.6, 1.6, 2.0);
    for (const x of [-9.5, -6, -2.5, 2.5, 6, 9.5]) win(x, 5.9, 1.4, 2.2);
    // the door frame
    P.layer((g) => { const a = arch(-2.4, 0, 2.4, 3.4, 2.4, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#f2d0a8', { depth: 0.9 });
    P.layer((g) => { g.font = '1px serif'; }, '#000', { depth: 0 });
  }, { res: 26, edge: 0.05, back: 'kraft' });
  const facadeBase = hinge(facade, 0, -6, 0.55);
  // the door itself (a separate card: it glows from inside at night when it opens a crack)
  const door = card(arch(-2.0, 0, 2.0, 3.1, 2.0, 0.6), (P) => {
    P.fill('#7a3a18');
    P.layer((g) => { g.fillRect(-0.04, 0, 0.08, 6); }, '#4a2210', { depth: 0.4 });
    P.layer((g) => { for (let x = -1.6; x <= 1.6; x += 0.5) for (let y = 0.4; y < 3.4; y += 0.5) { g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); } }, '#e0b050', { depth: 0.3 });
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.35, 1.7, 0.15, 0, TAU); g.lineWidth = 0.06; g.stroke(); } }, '#e0b050', { depth: 0.3 });
    P.glow((g) => { g.globalAlpha = 0.25; g.fillRect(-0.12, 0, 0.24, 5); });
  }, { res: 70, edge: 0.04 });
  door.position.z = 0.1; facade.add(door); props.door = door;
  const dt = garlandCard(5.6, 5, 0.35); dt.position.set(0, 5.0, 0.15); facade.add(dt);
  // the jharokha: a balcony bay over the door with a little dome
  const jh = new THREE.Group(); jh.position.set(0, 8.6, 0.5);
  const jhFront = card(path('M -2.2 0 L 2.2 0 L 2.2 1.5 L 1.6 1.5 L 1.6 2.4 C 1.0 3.6 -1.0 3.6 -1.6 2.4 L -1.6 1.5 L -2.2 1.5 Z'), (P) => {
    P.fill('#ecb080');
    P.layer((g) => { for (let x = -1.9; x < 2.0; x += 0.38) g.fillRect(x, 0.2, 0.2, 1.1); }, '#c8784a', { depth: 0.5 });
    P.layer((g) => { const a = arch(-1.2, 1.6, 1.2, 2.3, 1.0, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#5a2c1c', { depth: 0.8 });
    P.glow((g) => { const a = arch(-1.2, 1.6, 1.2, 2.3, 1.0, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); });
  }, { res: 60, edge: 0.04 });
  jh.add(jhFront); facade.add(jh);
  // chhatris on the roof corners and a central dome
  const chhatri = (s) => card(path(`M ${-1.1 * s} 0 L ${1.1 * s} 0 L ${1.1 * s} ${1.8 * s} L ${1.3 * s} ${1.9 * s} C ${1.1 * s} ${3.2 * s} ${0.3 * s} ${3.4 * s} ${0.1 * s} ${3.8 * s} L 0 ${4.2 * s} L ${-0.1 * s} ${3.8 * s} C ${-0.3 * s} ${3.4 * s} ${-1.1 * s} ${3.2 * s} ${-1.3 * s} ${1.9 * s} L ${-1.1 * s} ${1.8 * s} Z`), (P) => {
    P.fill('#ecb080');
    P.layer((g) => { const a = arch(-0.8 * s, 0, 0.8 * s, 1.0 * s, 0.75 * s, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#7a3c22', { depth: 0.8 });
    P.layer((g) => { g.beginPath(); g.moveTo(-1.3 * s, 1.9 * s); g.lineTo(1.3 * s, 1.9 * s); g.bezierCurveTo(1.1 * s, 3.2 * s, 0.3 * s, 3.4 * s, 0, 3.9 * s); g.bezierCurveTo(-0.3 * s, 3.4 * s, -1.1 * s, 3.2 * s, -1.3 * s, 1.9 * s); g.fill(); }, '#f2d0a8', { depth: 0.6 });
    P.layer((g) => { for (let k = 0; k < 4; k++) { g.fillRect(-1.2 * s, (2.0 + k * 0.38) * s, 2.4 * s, 0.07 * s); } }, '#d08a5a', { depth: 0.3 });
    P.glow((g) => { g.globalAlpha = 0.6; const a = arch(-0.8 * s, 0, 0.8 * s, 1.0 * s, 0.75 * s, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); });
  }, { res: 60, edge: 0.04 });
  for (const [x, s] of [[-10.2, 1], [10.2, 1], [0, 1.35]]) { const c = chhatri(s); c.position.set(x, Hh + 0.8, -0.3); facade.add(c); }
  // wings stepping forward at both sides
  for (const s of [-1, 1]) {
    const wing = box({ w: 6, h: 7.5, d: 5, res: 30, front: (P) => {
      P.fill('#d88a60'); P.marks('brick', { color: '#c07048', alpha: 0.35, size: 0.45, units: true });
      P.layer((g) => { g.fillRect(-3, 0, 6, 0.8); g.fillRect(-3, 7.1, 6, 0.4); }, '#f2d0a8', { depth: 0.7 });
      for (const y of [1.6, 4.4]) { P.layer((g) => { const a = arch(-1.0, y, 1.0, y + 1.6, 1.0, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }, '#5a2c1c', { depth: 0.8 }); P.glow((g) => { const a = arch(-1.0, y, 1.0, y + 1.6, 1.0, 0.6); g.beginPath(); a.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); }); }
    }, top: (P) => P.fill('#c87a52') });
    const wb = hinge(wing, s * 14.5, -3.5, 0.35);
  }
  // trees: neem crosses and banana plants; the tulsi chaura; lamps on posts; the gate with pillars
  const tree = (seed, h) => {
    const r = P2.rng(seed);
    const g = new THREE.Group();
    const crown = P2.shape.radial(r, { cx: 0, cy: h * 0.62, rx: h * 0.34, ry: h * 0.36, lobes: 9, depth: 0.16, stalk: { w: h * 0.06, base: 0 } });
    const paint = (P) => { P.fill('#5a8a3a'); P.layer((gg) => { gg.fillRect(-h * 0.03, 0, h * 0.06, h * 0.35); }, '#6a4a2a', { depth: 0.6 }); P.layer((gg) => { for (let i = 0; i < 30; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * h * 0.3; gg.beginPath(); gg.ellipse(Math.cos(a) * rr, h * 0.62 + Math.sin(a) * rr, h * 0.06, h * 0.025, r() * 3, 0, TAU); gg.fill(); } }, '#7aaa4a', { depth: 0.6 }); P.layer((gg) => { for (let i = 0; i < 18; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * h * 0.28; gg.beginPath(); gg.ellipse(Math.cos(a) * rr, h * 0.62 + Math.sin(a) * rr, h * 0.05, h * 0.02, r() * 3, 0, TAU); gg.fill(); } }, '#3e6a2a', { depth: 0.5 }); };
    for (const yaw of [0.5, 0.5 + Math.PI / 2]) { const c = card(crown, paint, { res: 24, edge: 0.05, back: 'mirror' }); c.rotation.y = yaw; g.add(c); }
    return g;
  };
  const banana = (seed) => {
    const r = P2.rng(seed);
    const leaf = (P) => { P.fill('#6a9a3a'); P.layer((g) => { g.lineWidth = 0.08; g.strokeStyle = '#4a7a2a'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0.5); g.quadraticCurveTo(Math.cos(k) * 2, 3 + k * 0.4, Math.cos(k * 1.7) * 2.6, 2.5 + k * 0.5); g.stroke(); } }, '#4a7a2a', { depth: 0.3 }); };
    const pts = path('M -0.2 0 L 0.2 0 L 0.25 2.2 C 1.5 2.4 2.6 3.2 2.8 4.2 C 2.0 3.6 1.2 3.4 0.4 3.4 C 1.2 4.2 1.4 5.0 1.2 5.8 C 0.8 5.0 0.4 4.4 0.0 4.2 C -0.4 4.4 -0.8 5.0 -1.2 5.8 C -1.4 5.0 -1.2 4.2 -0.4 3.4 C -1.2 3.4 -2.0 3.6 -2.8 4.2 C -2.6 3.2 -1.5 2.4 -0.25 2.2 Z');
    const g = new THREE.Group();
    for (const yaw of [0.3, 0.3 + Math.PI / 2]) { const c = card(pts, leaf, { res: 40, edge: 0.04, back: 'mirror' }); c.rotation.y = yaw; g.add(c); }
    return g;
  };
  hinge(tree(11, 9), -19.5, -2, 0.2); hinge(tree(23, 8), 20, -1, 0.25); hinge(tree(31, 7), -24, 6, 0.1); hinge(tree(37, 8.5), 25, 7, 0.15);
  hinge(banana(5), -8, 2.5, 0.12); hinge(banana(7), 8.5, 2.0, 0.14); hinge(banana(9), -16, 9, 0.05); hinge(banana(13), 15, 10, 0.06);
  const tulsi = new THREE.Group();
  tulsi.add(box({ w: 1.6, h: 1.4, d: 1.6, res: 70, front: (P) => { P.fill('#e8d0b0'); P.layer((g) => { g.fillRect(-0.8, 1.1, 1.6, 0.3); }, '#c84a2a', { depth: 0.5 }); P.layer((g) => { text(g, 'ॐ', 0, 0.6, 0.6, { color: '#c84a2a' }); }, '#c84a2a', { depth: 0.3 }); } }));
  const tp = pottedPlant(41, 1.8); tp.position.y = 1.0; tp.scale.setScalar(0.7); tulsi.add(tp);
  hinge(tulsi, -5.5, 4.5, 0.18);
  for (const s of [-1, 1]) {
    const pillar = card(path('M -0.7 0 L 0.7 0 L 0.6 4.6 L 0.9 4.8 L 0.9 5.1 L 0.4 5.1 C 0.4 5.8 0.1 6.0 0 6.4 C -0.1 6.0 -0.4 5.8 -0.4 5.1 L -0.9 5.1 L -0.9 4.8 L -0.6 4.6 Z'), (P) => { P.fill('#e8a878'); P.layer((g) => { for (let k = 0; k < 4; k++) g.fillRect(-0.7, 0.6 + k * 1.0, 1.4, 0.12); }, '#c8784a', { depth: 0.4 }); P.layer((g) => { g.beginPath(); g.arc(0, 5.5, 0.22, 0, TAU); g.fill(); }, '#ffc040', { lip: 0 }); P.glow((g) => { g.beginPath(); g.arc(0, 5.5, 0.22, 0, TAU); g.fill(); }); }, { res: 60, edge: 0.04 });
    hinge(pillar, s * 4.2, 9, 0.02); lamps.push(pillar);
    const wall = card(rect(-6, 0, 6, 1.6), (P) => { P.fill('#e0956a'); P.layer((g) => { g.fillRect(-6, 1.3, 12, 0.3); }, '#f2d0a8', { depth: 0.6 }); P.layer((g) => { for (let x = -5.5; x < 6; x += 1.0) { g.beginPath(); g.arc(x, 0.7, 0.25, 0, TAU); g.fill(); } }, '#c86a44', { depth: 0.4 }); }, { res: 40, edge: 0.04 });
    hinge(wall, s * 11.2, 9.2, 0.0);
  }
  const archGate = card(path('M -4.9 0 L 4.9 0 L 4.9 1.2 C 3.5 2.4 1.5 2.0 0 2.8 C -1.5 2.0 -3.5 2.4 -4.9 1.2 Z'), (P) => { P.fill('#e0956a'); P.layer((g) => { g.fillRect(-4.9, 0, 9.8, 0.3); }, '#f2d0a8', { depth: 0.5 }); marigolds(P, along(-4.5, 0.9, 4.5, 0.9, 26, -0.6), 0.14); }, { res: 50, edge: 0.04 });
  const ag = new THREE.Group(); ag.position.set(0, 5.6, 9); ag.add(archGate); G.add(ag); props.gateArch = ag;
  hinges.push({ pivot: ag, delay: 0.04, lift: true });
  // the silhouette of the mysterious guest (next episode's hook)
  const sil = new THREE.Group(); sil.position.set(0.6, 0, 9.6); G.add(sil); props.silhouette = sil; sil.visible = false;
  const silCard = card(path('M -0.75 0 L 0.75 0 L 0.62 1.6 L 0.55 2.25 L 0.45 2.45 C 0.6 2.8 0.5 3.3 0 3.45 C -0.5 3.3 -0.6 2.8 -0.45 2.45 L -0.55 2.25 L -0.9 1.0 L -0.75 0 Z'), (P) => { P.fill('#141420'); P.layer((g) => { g.beginPath(); g.moveTo(-0.5, 3.3); g.quadraticCurveTo(-1.1, 2.2, -0.95, 0.4); g.lineTo(-0.7, 0.4); g.quadraticCurveTo(-0.8, 2.0, -0.3, 3.0); g.fill(); }, '#22223a', { depth: 0.8 }); }, { res: 120, edge: 0.03, back: 'mirror' });
  const suitcase = card(rrect(-0.55, 0, 0.55, 0.9, 0.1), (P) => { P.fill('#1a1a26'); P.layer((g) => { g.fillRect(-0.2, 0.9, 0.4, 0.12); }, '#1a1a26', { depth: 0.3 }); }, { res: 120, edge: 0.02 });
  suitcase.position.set(0.95, 0, 0.1);
  const silPivot = new THREE.Group(); silPivot.add(silCard, suitcase); sil.add(silPivot); props.silPivot = silPivot;
  return { group: G, props, lamps, hinges, floorY: 0, bounds: { x0: -26, x1: 26, z0: -8, z1: 12 } };
}
