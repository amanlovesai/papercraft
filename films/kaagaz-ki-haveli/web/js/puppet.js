// puppet.js — a paper puppet: a costume card, a head of layered cards with a face rig (eye whites, irises, lid cards,
// brows, a set of mouth cards, tears, sweat, blush) and two-segment arms on in-plane joints. The puppet faces +z.
// The Director computes a high-level state per frame; apply(state) poses the cards. Nothing here keeps time.
import { THREE, card, ellipse, rrect, p2d, mix, shade } from './kit.js';

export const EMOTIONS = {
  //            lids       mouth     brows [dy, inner-down]   iris scale
  neutral:    { lids: 'open', mouth: 'neutral', brow: [0, 0.02], iris: 1 },
  happy:      { lids: 'open', mouth: 'smile', brow: [0.025, -0.12], iris: 1 },
  proud:      { lids: 'half', mouth: 'smile', brow: [0.03, 0.05], iris: 1 },
  shy:        { lids: 'half', mouth: 'smile', brow: [0.02, -0.25], iris: 1, blush: 1, gazeY: -1 },
  stern:      { lids: 'open', mouth: 'neutral', brow: [-0.02, 0.22], iris: 1 },
  angry:      { lids: 'angry', mouth: 'frown', brow: [-0.035, 0.42], iris: 0.95 },
  determined: { lids: 'angry', mouth: 'neutral', brow: [-0.02, 0.3], iris: 1 },
  sad:        { lids: 'sad', mouth: 'frown', brow: [0.025, -0.38], iris: 1, gazeY: -0.6 },
  crying:     { lids: 'sad', mouth: 'cry', brow: [0.03, -0.42], iris: 1, tears: 1 },
  shocked:    { lids: 'wide', mouth: 'o', brow: [0.07, -0.08], iris: 0.72 },
  nervous:    { lids: 'wide', mouth: 'wavy', brow: [0.035, -0.32], iris: 0.85, sweat: 1, dart: 1 },
  sheepish:   { lids: 'sad', mouth: 'wavy', brow: [0.03, -0.3], iris: 1, sweat: 1, gazeY: -0.7 },
  evil:       { lids: 'half', mouth: 'smirk', brow: [-0.025, 0.36], iris: 0.9, browSplit: 0.05 },
  sly:        { lids: 'half', mouth: 'smirk', brow: [0.0, 0.2], iris: 1, browSplit: 0.06 },
  suspicious: { lids: 'half', mouth: 'neutral', brow: [-0.01, 0.25], iris: 1, browSplit: 0.06 },
};

// arm poses: [shoulder, elbow] for the screen-left arm (A) and the screen-right arm (B); angles in radians, outward and
// bend-inward positive (see puppet.apply). 'point' and the one-handed ones are mirrored by the Director to the side
// the character looks at.
export const POSES = {
  rest:    { A: [0.14, 0.18], B: [0.14, 0.18] },
  namaste: { A: [0.5, 2.25], B: [0.5, 2.25] },
  point:   { A: [0.14, 0.18], B: [1.5, 0.05], handB: 'point' },
  raise:   { A: [2.25, -0.35], B: [2.25, -0.35] },
  hips:    { A: [0.62, 1.75], B: [0.62, 1.75] },
  cheek:   { A: [0.32, 2.7], B: [0.14, 0.18] },
  think:   { A: [0.14, 0.18], B: [0.3, 2.65], handB: 'point' },
  bless:   { A: [0.14, 0.18], B: [1.05, -1.9] },
  give:    { A: [0.62, 1.05], B: [0.62, 1.05] },
  hold:    { A: [0.42, 1.45], B: [0.42, 1.45] },
  stir:    { A: [0.14, 0.18], B: [0.55, 1.3], move: 'stir' },
  aarti:   { A: [0.14, 0.18], B: [0.8, 1.25], move: 'aarti' },
  read:    { A: [0.55, 2.05], B: [0.55, 2.05] },
  wipe:    { A: [0.3, 2.78], B: [0.14, 0.18], move: 'wipe' },
  cross:   { A: [0.36, 2.25], B: [0.36, 2.25] },
  shrug:   { A: [0.95, -1.25], B: [0.95, -1.25] },
};

const FEAT = { thick: 0.012, edge: 0.007 };

/** A capsule outline from (0, 0) down to (0, -len), radius r0 at the top and r1 at the bottom. */
export function capsule(len, r0, r1, n = 12) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; out.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; out.push([Math.cos(a) * r1, -len + Math.sin(a) * r1]); }
  return out;
}

function featCard(pts, paint, res = 420, opts = {}) {
  return card(pts, paint, { res, edge: FEAT.edge, thickness: FEAT.thick, back: false, tooth: 0.15, ...opts });
}

/**
 * buildPuppet(design) -> puppet. design: {
 *   name, skin, height, torso: { pts, paint, res }, shoulder: [x, y], neck: y, arm: { upper, fore, w0, w1, sleeve,
 *   sleeveLen, cuff, bangles }, head: { rx, ry, chin, hairBack: {pts, paint}, hairFront: {pts, paint}, ears, extras(head) },
 *   face: { eyeX, eyeY, eyeRx, eyeRy, iris, lash, brow, browW, browLen, lip, mouthY, nose(P), cheeks, lashFlick },
 *   extras(puppet) }
 */
export function buildPuppet(D) {
  const root = new THREE.Group(); root.name = D.name;
  const body = new THREE.Group(); root.add(body);
  const skin = D.skin, skinShade = shade(skin, -0.18);

  // ---- costume
  const torso = card(D.torso.pts, D.torso.paint, { res: D.torso.res || 150, edge: 0.03, thickness: 0.04, back: 'mirror', contact: 0.1, name: D.name + '-torso' });
  body.add(torso);

  // ---- arms (A: screen left, B: screen right)
  const arms = {};
  for (const side of ['A', 'B']) {
    const sx = side === 'A' ? -1 : 1;
    const a = D.arm;
    const sh = new THREE.Group(); sh.position.set(sx * D.shoulder[0], D.shoulder[1], side === 'A' ? 0.07 : 0.1);
    const upper = card(capsule(a.upper, a.w0, a.w1 * 1.05), (P) => {
      P.fill(skin);
      if (a.sleeve) P.layer((g) => { g.fillRect(-1, -(a.sleeveLen ?? a.upper * 0.55), 2, 2); }, a.sleeve, { depth: 0.5 });
      if (a.sleevePaint) a.sleevePaint(P);
      P.innerShade(skinShade, { alpha: 0.35, blurPx: 6 });
    }, { res: 260, edge: 0.018, thickness: 0.02, back: 'mirror', name: D.name + '-upper' + side });
    sh.add(upper);
    const el = new THREE.Group(); el.position.set(0, -a.upper, 0.015); sh.add(el);
    const hands = {};
    for (const kind of ['open', 'point']) {
      const L = a.fore;
      const outline = kind === 'open' ? handOpen(L, a.w1, sx) : handPoint(L, a.w1, sx);
      const fore = card(outline, (P) => {
        P.fill(skin);
        if (a.cuff) P.layer((g) => { g.fillRect(-1, -a.cuffLen, 2, 2); }, a.cuff, { depth: 0.5 });
        if (a.bangles) P.layer((g) => {
          a.bangles.forEach((c, i) => { g.fillStyle = c; g.fillRect(-1, -L * 0.62 - i * 0.045, 2, 0.032); });
        }, a.bangles[0], { depth: 0.4 });
        // knuckle / finger lines
        P.draw((g) => { g.strokeStyle = shade(skin, -0.35); g.lineWidth = 0.012; g.lineCap = 'round';
          if (kind === 'open') for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * a.w1 * 0.35, -L - a.w1 * 0.55); g.lineTo(k * a.w1 * 0.35, -L - a.w1 * 1.05); g.stroke(); } });
        P.innerShade(skinShade, { alpha: 0.3, blurPx: 6 });
      }, { res: 260, edge: 0.018, thickness: 0.02, back: 'mirror', name: D.name + '-fore' + side + kind });
      fore.visible = kind === 'open';
      el.add(fore); hands[kind] = fore;
    }
    const grip = new THREE.Group(); grip.position.set(0, -a.fore - a.w1 * 0.6, 0.04); el.add(grip);
    body.add(sh);
    arms[side] = { sh, el, hands, grip, sx };
  }

  // ---- head
  const H = D.head, F = D.face;
  const headPivot = new THREE.Group(); headPivot.position.set(0, D.neck, -0.045); body.add(headPivot);   // behind the costume: the neck tucks under the neckline
  const head = new THREE.Group(); headPivot.add(head);
  const fc = H.ry * 0.98;                          // face centre above the neck joint
  const faceG = new THREE.Group(); faceG.position.y = fc; head.add(faceG);
  if (H.hairBack) { const hb = card(H.hairBack.pts, H.hairBack.paint, { res: 300, edge: 0.02, thickness: 0.02, back: 'mirror', name: D.name + '-hairback' }); hb.position.z = -0.07; faceG.add(hb); }
  // the face: an oval with a softened chin, ears, the neck below
  const facePts = faceOutline(H.rx, H.ry, H.chin ?? 0.18, H.ears !== false, H.jaw ?? 0.9);
  const face = card(facePts, (P) => {
    P.fill(skin);
    // neck shadow under the chin, cheeks, nose
    P.layer((g) => { g.fillRect(-H.rx, -H.ry * 1.4, 2 * H.rx, H.ry * 0.5); g.beginPath(); g.ellipse(0, -H.ry * 0.92, H.rx * 0.55, H.ry * 0.18, 0, 0, 7); g.fill(); }, shade(skin, -0.16), { lip: 0, shadow: 0.5 });
    if (F.cheeks !== false) P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * F.eyeX * 1.25, F.eyeY - F.eyeRy * 2.6, H.rx * 0.18, H.ry * 0.1, 0, 0, 7); g.fill(); } }, F.cheeks || mix(skin, '#e2626a', 0.35), { lip: 0, shadow: 0, shade: 0, alpha: 0.55 });
    if (F.nose) F.nose(P); else P.layer((g) => { g.beginPath(); g.ellipse(0, F.eyeY - F.eyeRy * 2.0, H.rx * 0.09, H.ry * 0.065, 0, 0, 7); g.fill(); }, shade(skin, -0.1), { depth: 0.4 });
    if (F.facePaint) F.facePaint(P);
    P.innerShade(skinShade, { alpha: 0.35, blurPx: 10 });
  }, { res: 360, edge: 0.02, thickness: 0.025, back: 'mirror', name: D.name + '-face', tooth: 0.15 });
  faceG.add(face);
  if (H.hairFront) { const hf = card(H.hairFront.pts, H.hairFront.paint, { res: 320, edge: 0.016, thickness: 0.02, back: false, name: D.name + '-hairfront' }); hf.position.z = 0.05; faceG.add(hf); }

  // eyes: white, iris, lid cards (one visible), for each side
  const eyes = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * F.eyeX, F.eyeY, 0.03); faceG.add(eg);
    const white = featCard(ellipse(0, 0, F.eyeRx, F.eyeRy, 40), (P) => { P.fill('#fbf6ec'); P.innerShade('#a07a60', { alpha: 0.35, blurPx: 8, dy: -0.12 }); });
    eg.add(white);
    const irisG = new THREE.Group(); irisG.position.z = 0.014; eg.add(irisG);
    const ir = F.eyeRy * 0.68;
    const iris = featCard(ellipse(0, 0, ir, ir, 32), (P) => {
      P.fill(F.iris || '#4a2a16');
      P.layer((g) => { g.beginPath(); g.arc(0, 0, ir * 0.55, 0, 7); g.fill(); }, '#1c0e08', { lip: 0.4 });
      P.layer((g) => { g.beginPath(); g.arc(-ir * 0.32, ir * 0.34, ir * 0.24, 0, 7); g.fill(); }, '#ffffff', { shadow: 0, lip: 0, shade: 0 });
    }, 520, { edge: 0.004 });
    irisG.add(iris);
    const lids = {};
    for (const kind of ['open', 'half', 'closed', 'happy', 'wide', 'sad', 'angry']) {
      const L = lidCard(kind, s, F, skin);
      if (!L) continue;
      L.position.z = 0.028; L.visible = kind === 'open'; eg.add(L); lids[kind] = L;
    }
    const brow = featCard(browOutline(F.browLen, F.browW), (P) => { P.fill(F.brow); }, 420, { edge: 0.006 });
    const bg = new THREE.Group(); bg.position.set(s * F.eyeX * 1.02, F.eyeY + F.eyeRy * 2.1, 0.05); bg.add(brow); faceG.add(bg);
    eyes.push({ s, eg, irisG, lids, bg, cur: 'open' });
  }

  // mouths
  const mouthG = new THREE.Group(); mouthG.position.set(0, F.mouthY, 0.03); faceG.add(mouthG);
  const mouths = {};
  for (const [kind, pts] of Object.entries(mouthShapes(F.mouthW || H.rx * 0.42))) {
    const m = featCard(pts, (P) => paintMouth(P, kind, F.lip || shade(skin, -0.35), F.mouthW || H.rx * 0.42), 520, { edge: 0.005 });
    m.visible = kind === 'neutral'; mouthG.add(m); mouths[kind] = m;
  }

  // tears, sweat, blush
  const fx = new THREE.Group(); fx.position.z = 0.07; faceG.add(fx);
  const tears = [];
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const t = featCard(teardrop(0.03), (P) => { P.fill('#8fd0ee'); P.layer((g) => { g.beginPath(); g.arc(-0.008, 0.006, 0.009, 0, 7); g.fill(); }, '#ffffff', { lip: 0, shadow: 0 }); }, 520);
    t.visible = false; fx.add(t); tears.push({ m: t, s, k });
  }
  const sweat = featCard(teardrop(0.045), (P) => { P.fill('#a6dcf2'); P.layer((g) => { g.beginPath(); g.arc(-0.012, 0.01, 0.012, 0, 7); g.fill(); }, '#ffffff', { lip: 0, shadow: 0 }); }, 520);
  sweat.position.set(H.rx * 0.78, H.ry * 0.45, 0.02); sweat.visible = false; fx.add(sweat);
  const blush = featCard(ellipse(0, 0, H.rx * 0.2, H.ry * 0.075, 24), (P) => { P.fill('#f07a84'); }, 300);
  const blush2 = blush.clone(); blush.position.set(-F.eyeX * 1.25, F.eyeY - F.eyeRy * 2.6, -0.035); blush2.position.set(F.eyeX * 1.25, F.eyeY - F.eyeRy * 2.6, -0.035);
  blush.visible = blush2.visible = false; fx.add(blush, blush2);

  const puppet = { name: D.name, design: D, root, body, torso, arms, headPivot, head, faceG, eyes, mouths, tears, sweat, blush: [blush, blush2], extras: {} };
  if (H.extras) H.extras(puppet, faceG);
  if (D.extras) D.extras(puppet);
  puppet.apply = (st) => applyState(puppet, st);
  return puppet;
}

function teardrop(r) {
  // a round bottom and a point on top
  const out = [[0, r * 2.0]];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.85 + (Math.PI * 1.3) * i / 24; out.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return fixWinding(out);
}

function faceOutline(rx, ry, chin, ears, jaw) {
  // an oval narrowing to a soft chin, ear bumps at the sides, and a neck strip under the chin (CCW)
  const nw = rx * 0.3;
  const shapeAt = (a) => {
    let x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    if (y < 0) { const k = -y / ry; x *= 1 - (1 - jaw) * k * k - chin * k ** 6; }
    if (ears) { const e = Math.max(0, 1 - Math.abs(Math.sin(a) + 0.05) / 0.22); x += Math.sign(x) * rx * 0.13 * Math.sqrt(e); }
    return [x, y];
  };
  let d = 0.02;
  while (d < 1.2 && Math.abs(shapeAt(-Math.PI / 2 + d)[0]) < nw) d += 0.01;
  const out = [];
  const n = 80;
  for (let i = 0; i <= n; i++) out.push(shapeAt(-Math.PI / 2 + d + (2 * Math.PI - 2 * d) * i / n));
  const yl = out[out.length - 1][1], yr = out[0][1];
  out.push([-nw, Math.min(yl, -ry * 0.8)], [-nw * 1.06, -ry * 1.28], [nw * 1.06, -ry * 1.28], [nw, Math.min(yr, -ry * 0.8)]);
  return out;
}

function handOpen(L, w, sx) {
  // the forearm from the elbow (0, 0) to the wrist, a mitten hand with a round tip and a thumb on the body's side
  const hw = w * 1.05, hl = w * 2.1;
  const out = [[w * 1.0, 0], [w * 0.95, -L * 0.5], [w * 0.8, -L]];
  for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; out.push([hw * Math.cos(a), -L - hl * 0.5 - Math.sin(a) * hl * 0.5]); }
  out.push([-hw * 1.0, -L - hl * 0.35], [-hw * 1.45, -L - hl * 0.15], [-hw * 1.35, -L + hl * 0.05], [-w * 0.8, -L], [-w * 0.95, -L * 0.5], [-w * 1.0, 0]);
  for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10; out.push([-Math.cos(a) * w, Math.sin(a) * w * 0.6]); }
  return fixWinding(out.map(([x, y]) => [x * (sx > 0 ? -1 : 1), y]));
}

function handPoint(L, w, sx) {
  const out = [[w * 1.0, 0], [w * 0.95, -L * 0.5], [w * 0.85, -L]];
  const hw = w * 1.0;
  // fist, then the index finger pointing on along the forearm
  out.push([hw * 1.05, -L - w * 0.9]);
  out.push([w * 0.32, -L - w * 1.15]);
  out.push([w * 0.3, -L - w * 2.6]);
  for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; out.push([w * 0.3 * Math.cos(a), -L - w * 2.6 - Math.sin(a) * w * 0.3]); }
  out.push([-w * 0.3, -L - w * 1.2]);
  out.push([-hw * 1.05, -L - w * 1.05]);
  out.push([-hw * 1.35, -L - w * 0.4]);
  out.push([-w * 0.85, -L]);
  out.push([-w * 0.95, -L * 0.5]);
  out.push([-w * 1.0, 0]);
  for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10; out.push([-Math.cos(a) * w, Math.sin(a) * w * 0.6]); }
  return fixWinding(out.map(([x, y]) => [x * (sx > 0 ? -1 : 1), y]));
}

function fixWinding(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; }
  return a < 0 ? pts.slice().reverse() : pts;
}

function browOutline(len, w) {
  const out = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, x = -len / 2 + len * t; out.push([x, w * 0.5 * (1 - 0.35 * t) + Math.sin(Math.PI * t) * w * 0.6]); }
  for (let i = 16; i >= 0; i--) { const t = i / 16, x = -len / 2 + len * t; out.push([x, -w * 0.5 * (1 - 0.35 * t) + Math.sin(Math.PI * t) * w * 0.6]); }
  return out;
}

function lidCard(kind, s, F, skin) {
  const rx = F.eyeRx * 1.12, ry = F.eyeRy * 1.18;
  // the cut line y(x) across the eye (x in -rx..rx, s=-1 the screen-left eye: its inner corner is at +x)
  const inner = (x) => (s < 0 ? (x + rx) / (2 * rx) : (rx - x) / (2 * rx));   // 0 outer .. 1 inner
  const lines = {
    open: (x) => ry * 0.62, wide: (x) => ry * 0.93, half: (x) => ry * 0.08,
    sad: (x) => ry * (0.15 + 0.6 * inner(x)), angry: (x) => ry * (0.7 - 0.62 * inner(x)),
    closed: (x) => -ry * 1.2, happy: (x) => -ry * 1.2,
  };
  const cut = lines[kind];
  const pts = [];
  const n = 36;
  // across the cut line from left to right, then back over the top of the eye ellipse
  for (let i = 0; i <= n; i++) { const x = -rx + 2 * rx * i / n; const top = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); pts.push([x, Math.min(cut(x), top)]); }
  for (let i = n; i >= 0; i--) { const x = -rx + 2 * rx * i / n; const top = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); pts.push([x, top + ry * 0.12]); }
  const clean = pts.filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-5);
  const lash = F.lash || '#24140c';
  return featCard(fixWinding(clean), (P) => {
    P.fill(skin);
    P.draw((g) => {
      g.strokeStyle = lash; g.lineCap = 'round'; g.lineWidth = F.lashW || 0.022;
      g.beginPath();
      if (kind === 'closed') { for (let i = 0; i <= 20; i++) { const x = -F.eyeRx + 2 * F.eyeRx * i / 20; const y = -F.eyeRy * 0.05 - Math.sin(Math.PI * i / 20) * F.eyeRy * 0.35; i ? g.lineTo(x, y) : g.moveTo(x, y); } }
      else if (kind === 'happy') { for (let i = 0; i <= 20; i++) { const x = -F.eyeRx + 2 * F.eyeRx * i / 20; const y = -F.eyeRy * 0.35 + Math.sin(Math.PI * i / 20) * F.eyeRy * 0.55; i ? g.lineTo(x, y) : g.moveTo(x, y); } }
      else { for (let i = 0; i <= 24; i++) { const x = -rx * 0.98 + 1.96 * rx * i / 24; const top = ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)); const y = Math.min(cut(x), top) + 0.004; i ? g.lineTo(x, y) : g.moveTo(x, y); } }
      g.stroke();
      if (F.lashFlick && kind !== 'happy') {   // a kajal flick at the outer corner
        const ox = s < 0 ? -rx : rx, oy = kind === 'closed' ? -F.eyeRy * 0.05 : Math.min(cut(s < 0 ? -rx * 0.95 : rx * 0.95), ry * 0.3);
        g.lineWidth = (F.lashW || 0.022) * 0.9; g.beginPath(); g.moveTo(ox * 0.9, oy); g.lineTo(ox * 1.12, oy + ry * 0.32); g.stroke();
      }
    });
  });
}

function mouthShapes(w) {
  const h = w * 0.5;
  const crescent = (up, depth, thick, tilt = 0) => {
    const out = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, x = -w / 2 + w * t; out.push([x, (up ? -1 : 1) * Math.sin(Math.PI * t) * depth + tilt * (t - 0.5) * w]); }
    for (let i = 24; i >= 0; i--) { const t = i / 24, x = -w / 2 * 0.92 + w * 0.92 * t; out.push([x, (up ? -1 : 1) * Math.sin(Math.PI * t) * (depth - thick) + tilt * (t - 0.5) * w + (up ? -thick * 0.2 : thick * 0.2) + (up ? 1 : -1) * thick * 0.35]); }
    return fixWinding(out);
  };
  const oval = (rx, ry) => ellipse(0, 0, rx, ry, 32);
  const dshape = (rw, rh) => { const out = [[-rw, 0.0]]; for (let i = 0; i <= 24; i++) { const a = Math.PI + Math.PI * i / 24; out.push([Math.cos(a) * rw, Math.sin(a) * rh]); } out.push([rw, 0.0]); for (let i = 1; i < 12; i++) { const t = i / 12; out.push([rw - 2 * rw * t, rh * 0.12 * Math.sin(Math.PI * t)]); } return fixWinding(out); };
  return {
    neutral: crescent(true, h * 0.12, h * 0.22),
    smile: crescent(true, h * 0.5, h * 0.3),
    frown: crescent(false, h * 0.4, h * 0.26),
    smirk: crescent(true, h * 0.28, h * 0.26, 0.35),
    wavy: (() => { const out = []; for (let i = 0; i <= 30; i++) { const t = i / 30, x = -w / 2 + w * t; out.push([x, Math.sin(t * Math.PI * 4) * h * 0.12 + h * 0.07]); } for (let i = 30; i >= 0; i--) { const t = i / 30, x = -w / 2 + w * t; out.push([x, Math.sin(t * Math.PI * 4) * h * 0.12 - h * 0.07]); } return fixWinding(out); })(),
    o: oval(w * 0.22, h * 0.55),
    open1: oval(w * 0.36, h * 0.3),
    open2: oval(w * 0.42, h * 0.55),
    open3: dshape(w * 0.5, h * 1.05),
    grin: dshape(w * 0.55, h * 0.95),
    cry: (() => { const out = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = -w * 0.45 + w * 0.9 * t; out.push([x, -h * 0.55 + Math.sin(Math.PI * t) * h * 0.25 + Math.sin(t * Math.PI * 6) * h * 0.05]); } for (let i = 24; i >= 0; i--) { const t = i / 24, x = -w * 0.3 + w * 0.6 * t; out.push([x, h * 0.25 + Math.sin(Math.PI * t) * h * 0.2]); } return fixWinding(out); })(),
    angry: dshape(w * 0.5, h * 0.8).map(([x, y]) => [x, y * 0.8 + h * 0.1]),
  };
}

function paintMouth(P, kind, lip, w) {
  const h = w * 0.5;
  if (['neutral', 'smile', 'frown', 'smirk', 'wavy'].includes(kind)) { P.fill(lip); P.innerShade('#3a1208', { alpha: 0.35, blurPx: 4 }); return; }
  P.fill(lip);
  // the inside of the mouth, inset from the lips; teeth and tongue
  P.layer((g, Pp) => {
    g.save(); g.translate(0, 0); g.scale(0.82, 0.78);
    const p = new Path2D(); P.pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); g.fill(p); g.restore();
  }, '#4a1410', { lip: 0, shadow: 0.5 });
  if (kind !== 'o') P.layer((g) => { g.fillRect(-w * 0.4, P.box.y1 - h * 0.34, w * 0.8, h * 0.2); }, '#fbf4e6', { shadow: 0.4, lip: 0 });
  if (kind === 'angry') P.layer((g) => { g.fillRect(-w * 0.35, P.box.y0 + h * 0.16, w * 0.7, h * 0.16); }, '#fbf4e6', { shadow: 0.3, lip: 0 });
  if (['open2', 'open3', 'grin', 'cry'].includes(kind)) P.layer((g) => { g.beginPath(); g.ellipse(0, P.box.y0 + (P.box.y1 - P.box.y0) * 0.25, w * 0.22, h * 0.22, 0, 0, 7); g.fill(); }, '#d0505a', { lip: 0.4, shadow: 0.3 });
}

// ---------------------------------------------------------------------------------------------------------------
// apply a state: { lids, mouth, brow: [dy, ang], browSplit, iris, gaze: [x, y], blush, tears (0..1 + phase), sweat,
//   arms: { A: [s, e], B: [s, e] }, hands: { A, B }, head: { tilt, nod, y }, body: { sway, y, yaw } }
// ---------------------------------------------------------------------------------------------------------------
function applyState(p, st) {
  const F = p.design.face;
  for (const e of p.eyes) {
    const want = st.lids in e.lids ? st.lids : 'open';
    if (e.cur !== want) { e.lids[e.cur].visible = false; e.lids[want].visible = true; e.cur = want; }
    const gx = (st.gaze?.[0] ?? 0) * F.eyeRx * 0.32, gy = (st.gaze?.[1] ?? 0) * F.eyeRy * 0.18;
    e.irisG.position.set(gx, gy, 0.014);
    e.irisG.scale.setScalar(st.iris ?? 1);
    const [dy, ang] = st.brow || [0, 0];
    const split = (st.browSplit || 0) * (e.s < 0 ? 1 : -1);
    e.bg.position.y = F.eyeY + F.eyeRy * 2.1 + dy + split;
    e.bg.rotation.z = -e.s * ang * (1 + (split > 0 ? -0.8 : 0.3) * (st.browSplit ? 1 : 0));
  }
  for (const [k, m] of Object.entries(p.mouths)) m.visible = k === st.mouth;
  if (!p.mouths[st.mouth]) p.mouths.neutral.visible = true;
  p.blush.forEach((b) => (b.visible = !!st.blush));
  p.sweat.visible = !!st.sweat;
  if (st.sweat) p.sweat.position.y = p.design.head.ry * 0.45 - (st.sweatPhase || 0) * 0.12;
  for (const t of p.tears) {
    const on = st.tears > 0;
    t.m.visible = on;
    if (on) {
      const ph = ((st.tearPhase || 0) + t.k * 0.5) % 1;
      t.m.position.set(t.s * F.eyeX * 1.05, F.eyeY - F.eyeRy * 1.2 - ph * p.design.head.ry * 0.7, 0.0);
      t.m.scale.setScalar(0.8 + 0.4 * Math.sin(ph * Math.PI));
    }
  }
  for (const side of ['A', 'B']) {
    const arm = p.arms[side], [s, e] = st.arms?.[side] || [0.14, 0.18];
    arm.sh.rotation.z = arm.sx * s;
    arm.el.rotation.z = -arm.sx * e;
    const hand = st.hands?.[side] || 'open';
    arm.hands.open.visible = hand !== 'point'; arm.hands.point.visible = hand === 'point';
  }
  const hd = st.head || {};
  p.headPivot.rotation.z = hd.tilt || 0;
  p.headPivot.rotation.x = hd.nod || 0;
  p.headPivot.position.y = p.design.neck + (hd.y || 0);
  const b = st.body || {};
  p.body.rotation.z = b.sway || 0;
  p.body.position.y = b.y || 0;
  p.root.rotation.y = b.yaw || 0;
}
