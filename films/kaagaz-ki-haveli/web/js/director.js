// director.js — the whole film as a pure function of time. From the compiled timeline it works out, for any t:
// which set is up and in what light, where every character stands (walks hop), what they feel (with blinks), how
// their arms move (springy pose changes), where they look, how their mouths move (from the voice envelope), what the
// props do, and where the camera is (shot grammar of the serial: wides, singles, two-shots, inserts, the triple
// snap-zoom, the face-by-face zooms, the slow-motion thaali fall seen three times).
import { THREE } from './kit.js';
import { EMOTIONS, POSES } from './puppet.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const easeOut = (k) => 1 - (1 - clamp(k)) ** 3;
const back = (k) => { k = clamp(k); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };
const spring = (k) => { k = Math.max(0, k); return k >= 1.6 ? 1 : 1 - Math.exp(-k * 6) * Math.cos(k * 11); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** index of the last item with item.t <= t (items sorted by t), or -1 */
function lastAt(arr, t, key = 't') {
  let lo = 0, hi = arr.length - 1, r = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][key] <= t + 1e-9) { r = m; lo = m + 1; } else hi = m - 1; }
  return r;
}

const ONE_HANDED = new Set(['point', 'bless', 'think']);

export class Director {
  constructor({ T, stage, cast, sets, props }) {
    this.T = T; this.S = stage; this.cast = cast; this.sets = sets; this.props = props;
    this.names = T.chars;
    this.compile();
    // glowing cards: remember their base intensity so the mood can scale them
    this.glowing = [];
    for (const s of Object.values(sets)) s.group.traverse((o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (o.userData.setGlow && m?.emissiveMap) this.glowing.push({ o, base: m.emissiveIntensity, ph: hash(this.glowing.length) * 6 }); });
    for (const p of Object.values(cast)) { p.root.visible = false; stage.scene.add(p.root); }
    for (const s of Object.values(sets)) { s.group.visible = false; stage.scene.add(s.group); }
  }

  // -------------------------------------------------------------------------------------------------------------
  compile() {
    const T = this.T, ev = T.events;
    this.scenes = T.scenes;
    const mk = () => Object.fromEntries(this.names.map((n) => [n, []]));
    this.motion = mk(); this.emo = mk(); this.pose = mk(); this.look = mk();
    this.lines = T.lines.filter((l) => l.speaker !== 'narrator');
    this.allLines = T.lines;
    this.byChar = mk(); for (const l of this.lines) this.byChar[l.speaker]?.push(l);
    this.shots = []; this.props_ = []; this.special = []; this.flashes = []; this.stings = []; this.titles = []; this.wipes = [];
    const pos = {};
    const segAt = (n, s) => { this.motion[n].push(s); pos[n] = s.p1; };
    for (const e of ev) {
      const t = e.t;
      switch (e.type) {
        case 'scene':
          for (const n of this.names) { segAt(n, { t, t1: t, p0: pos[n] || [0, 0], p1: pos[n] || [0, 0], vis: false, visAfter: false }); this.emo[n].push({ t, v: 'neutral' }); this.pose[n].push({ t, v: 'rest', snap: true }); this.look[n].push({ t, v: null }); }
          break;
        case 'cast': segAt(e.char, { t, t1: t, p0: e.pos, p1: e.pos, vis: true, visAfter: true }); break;
        case 'walk': segAt(e.char, { t, t1: t + e.dur, p0: pos[e.char] || e.pos, p1: e.pos, vis: true, visAfter: true }); break;
        case 'enter': { const dx = e.side === 'left' ? -11 : 11; segAt(e.char, { t, t1: t + e.dur, p0: [e.pos[0] + dx, e.pos[1]], p1: e.pos, vis: true, visAfter: true }); break; }
        case 'exit': { const p = pos[e.char] || [0, 0], dx = e.side === 'left' ? -12 : 12; segAt(e.char, { t, t1: t + e.dur, p0: p, p1: [p[0] + dx, p[1]], vis: true, visAfter: false }); break; }
        case 'emo': this.emo[e.char]?.push({ t, v: e.value }); break;
        case 'pose': this.pose[e.char]?.push({ t, v: e.value }); break;
        case 'look': this.look[e.char]?.push({ t, v: e.value }); break;
        case 'shot': this.shots.push({ t, shot: e.shot, subject: e.subject, e }); break;
        case 'prop': this.props_.push(e); break;
        case 'zoom3': this.special.push({ t, kind: 'zoom3', char: e.char, dur: e.dur }); break;
        case 'zooms': this.special.push({ t, kind: 'zooms', chars: e.chars, each: e.each, dur: e.chars.length * e.each }); break;
        case 'thaali': this.special.push({ t, kind: 'thaali', dur: e.dur }); break;
        case 'flash': this.flashes.push(t); break;
        case 'sting': this.stings.push({ t, kind: e.kind }); break;
        case 'title': this.titles.push({ t, kind: e.kind, dur: e.dur }); break;
        case 'wipe': this.wipes.push({ t, dur: e.dur }); break;
      }
    }
    // the emotion change times (for onset reactions)
    // prop states: per prop name, the list of {t, state}
    this.propTrack = {};
    for (const e of this.props_) (this.propTrack[e.name] ||= []).push({ t: e.t, v: e.state });
    this.thaali = this.special.find((s) => s.kind === 'thaali');
  }

  sceneAt(t) { const i = lastAt(this.scenes.map((s) => ({ t: s.start })), t); return this.scenes[Math.max(0, i)]; }
  valAt(track, t) { const i = lastAt(track, t); return i < 0 ? null : track[i]; }
  propAt(name, t) { const tr = this.propTrack[name]; if (!tr) return null; const i = lastAt(tr, t); return i < 0 ? null : tr[i]; }

  /** position [x, z], visible, moving speed info */
  where(n, t) {
    const tr = this.motion[n]; const i = lastAt(tr, t);
    if (i < 0) return { vis: false, x: 0, z: 0, hop: 0, dir: 0 };
    const s = tr[i];
    if (t < s.t1) {
      const k = (t - s.t) / (s.t1 - s.t), e = smooth(k);
      const x = lerp(s.p0[0], s.p1[0], e), z = lerp(s.p0[1], s.p1[1], e);
      const dist = Math.hypot(s.p1[0] - s.p0[0], s.p1[1] - s.p0[1]);
      const steps = Math.max(2, Math.round(dist / 0.7));
      const hop = Math.abs(Math.sin(Math.PI * steps * e)) * 0.16 * Math.sin(Math.PI * k) ** 0.3;
      return { vis: s.vis, x, z, hop, dir: Math.sign(s.p1[0] - s.p0[0]), walking: true };
    }
    return { vis: s.visAfter, x: s.p1[0], z: s.p1[1], hop: 0, dir: 0 };
  }

  speaking(n, t) {
    const L = this.byChar[n]; if (!L) return null;
    const i = lastAt(L, t, 'start'); if (i < 0) return null;
    const l = L[i]; return t < l.end && !l.off ? l : null;
  }
  currentLine(t) { const i = lastAt(this.allLines, t, 'start'); if (i < 0) return null; const l = this.allLines[i]; return t < l.end ? l : null; }
  lastSpeaker(t) { const i = lastAt(this.lines, t, 'start'); return i < 0 ? null : this.lines[i]; }

  headC(n) { const D = this.cast[n].design; return D.neck + D.head.ry; }
  headWorld(n, t) { const w = this.where(n, t); return V(w.x, this.headC(n) + w.hop, w.z); }

  // -------------------------------------------------------------------------------------------------------------
  /** pose every character for time t */
  actors(t) {
    const scene = this.sceneAt(t);
    const fps = this.T.fps;
    this.names.forEach((n, idx) => {
      const p = this.cast[n];
      const w = this.where(n, t);
      p.root.visible = w.vis;
      if (!w.vis) return;
      const breathe = Math.sin(t * 2.1 + idx * 1.7);
      // --- emotion with its onset time
      const ei = lastAt(this.emo[n], t); const eRec = ei >= 0 ? this.emo[n][ei] : { t: scene.start, v: 'neutral' };
      const emo = EMOTIONS[eRec.v] || EMOTIONS.neutral; const since = t - eRec.t;
      // --- speaking
      const line = this.speaking(n, t);
      let env = 0;
      if (line && line.env) { const f = Math.floor((t - line.start) * fps); env = line.env[Math.min(line.env.length - 1, Math.max(0, f))] || 0; }
      // --- look target
      const li = lastAt(this.look[n], t); const lRec = li >= 0 ? this.look[n][li] : null;
      let look = lRec && lRec.v && t - lRec.t < 7 ? lRec.v : null;
      if (!look) {
        const cur = this.speaking(n, t) ? null : (this.lastSpeaker(t));
        look = cur && cur.speaker !== n && this.where(cur.speaker, t).vis && t - cur.end < 2.5 ? cur.speaker : null;
      }
      let gx = 0, yaw = 0, gy = emo.gazeY || 0;
      if (look === 'camera' || look === 'center') { gx = 0; }
      else if (look === 'left') { gx = -1; yaw = -0.25; }
      else if (look === 'right') { gx = 1; yaw = 0.25; }
      else if (look && this.cast[look]) {
        const o = this.where(look, t);
        if (o.vis) { const dx = o.x - w.x; gx = clamp(dx / 2.2, -1, 1); yaw = clamp(dx / 10, -0.3, 0.3); gy += clamp((this.headC(look) - this.headC(n)) * 0.6, -0.6, 0.6); }
      }
      if (emo.dart && !lRec?.v) gx = Math.sin(t * 5.3 + idx) > 0 ? 0.7 : -0.7;
      if (w.walking) { yaw = w.dir * 0.42; gx = w.dir * 0.8; }
      // --- blink
      const period = 2.9 + idx * 0.53, off = idx * 1.31;
      const blinkOn = ((t + off) % period) < 0.11 && ['open', 'wide', 'half', 'angry', 'sad'].includes(emo.lids);
      // --- mouth
      let mouth = emo.mouth;
      if (line) {
        if (env > 0.62) mouth = 'open3'; else if (env > 0.36) mouth = 'open2'; else if (env > 0.12) mouth = 'open1';
        else mouth = ['smile', 'smirk', 'frown', 'cry', 'wavy'].includes(emo.mouth) ? emo.mouth : 'neutral';
        if (eRec.v === 'crying' && env > 0.12) mouth = 'cry';
        if ((eRec.v === 'happy' || eRec.v === 'proud') && env > 0.5) mouth = 'grin';
        if (eRec.v === 'angry' && env > 0.5) mouth = 'angry';
      }
      // --- arms: springy blend from the previous pose to the current one, mirrored toward the look side
      const pi = lastAt(this.pose[n], t);
      const cur = pi >= 0 ? this.pose[n][pi] : { t: 0, v: 'rest' };
      const prev = pi > 0 && !cur.snap ? this.pose[n][pi - 1] : cur;
      const mirror = (rec) => {
        const P = POSES[rec.v] || POSES.rest;
        let A = P.A, B = P.B, hA = P.handA, hB = P.handB;
        const toLeft = (look && this.cast[look] && this.where(look, t).x < w.x) || look === 'left';
        if (ONE_HANDED.has(rec.v) && toLeft) { [A, B] = [B, A]; [hA, hB] = [hB, hA]; }
        return { A, B, hA, hB, move: P.move };
      };
      const Pc = mirror(cur), Pp = mirror(prev);
      const k = spring((t - cur.t) / 0.42);
      const arms = {
        A: [lerp(Pp.A[0], Pc.A[0], k), lerp(Pp.A[1], Pc.A[1], k)],
        B: [lerp(Pp.B[0], Pc.B[0], k), lerp(Pp.B[1], Pc.B[1], k)],
      };
      if (Pc.move === 'stir') { arms.B[0] += 0.12 * Math.sin(t * 6); arms.B[1] += 0.15 * Math.cos(t * 6); }
      if (Pc.move === 'aarti') { arms.B[0] += 0.28 * Math.sin(t * 2.6); arms.B[1] += 0.3 * Math.cos(t * 2.6); }
      if (Pc.move === 'wipe') { arms.A[1] += 0.12 * Math.sin(t * 9); }
      if (line && cur.v === 'rest') { arms.B[0] += 0.12 * env; arms.B[1] += 0.35 * env; }   // talking hands
      // --- head and body
      let nod = 0.035 * Math.sin(t * 7.3) * env, tilt = 0.035 * Math.sin(t * 1.3 + idx) + (line ? 0.03 * Math.sin(t * 3.1) : 0);
      let bodyY = 0.008 * breathe, sway = 0.012 * Math.sin(t * 1.1 + idx), headY = 0, x = w.x, z = w.z;
      if (eRec.v === 'shocked') { bodyY += 0.28 * Math.exp(-since * 7) * Math.abs(Math.sin(since * 16)); headY += 0.06 * Math.exp(-since * 5); }
      if (eRec.v === 'angry' && line) { x += 0.018 * Math.sin(t * 47); tilt += 0.02 * Math.sin(t * 23); }
      if (eRec.v === 'crying') { bodyY += 0.025 * Math.abs(Math.sin(t * 13)); nod += 0.04; }
      if (eRec.v === 'nervous') { x += 0.012 * Math.sin(t * 31); }
      if (eRec.v === 'sad' || eRec.v === 'sheepish') nod += 0.07;
      if (eRec.v === 'evil' || eRec.v === 'sly') tilt += 0.06;
      if (eRec.v === 'proud') nod -= 0.04;
      if (eRec.v === 'shy') { tilt += 0.1; nod += 0.05; }
      if (w.walking) { sway = w.dir * -0.06 * Math.sin(t * 18); bodyY = w.hop; }
      // tiptoe in the kitchen raid: babuji sneaks with a hunch
      p.root.position.set(x, 0, z);
      p.apply({
        lids: blinkOn ? 'closed' : emo.lids, mouth, brow: emo.brow, browSplit: emo.browSplit, iris: emo.iris, blush: emo.blush,
        tears: emo.tears, tearPhase: (t * 0.9) % 1, sweat: emo.sweat, sweatPhase: (t * 0.6 + idx * 0.3) % 1,
        gaze: [gx, clamp(gy, -1, 1)], arms, hands: { A: Pc.hA, B: Pc.hB },
        head: { tilt, nod, y: headY }, body: { sway, y: bodyY, yaw },
      });
    });
  }

  // -------------------------------------------------------------------------------------------------------------
  propsAt(t) {
    const P = this.props, C = this.cast, S = this.sets;
    const scene = this.sceneAt(t);
    const inScene = (r) => r && r.t >= scene.start - 1e-6;
    const gripW = (n, side = 'B') => { const v = new THREE.Vector3(); C[n].arms[side].grip.getWorldPosition(v); return v; };
    const scene3 = this.S.scene;
    for (const p of this.names) C[p].root.updateMatrixWorld(true);
    // haveli pop-up
    const ext = S.exterior;
    const hv = this.propAt('haveli', t);
    for (const h of ext.hinges) {
      let k = 1;
      if (hv && hv.v === 'flat') k = 0;
      if (hv && hv.v === 'rise') { const u = (t - hv.t - h.delay * 3.2) / 1.25; k = u <= 0 ? 0 : back(u); }
      if (h.lift) h.pivot.scale.set(1, Math.max(0.001, clamp(k, 0, 1.2)), 1); else h.pivot.rotation.x = -(1 - k) * Math.PI / 2;
    }
    const night = scene.mood === 'night';
    ext.props.sky.visible = !night; ext.props.nightSky.visible = night;
    (ext.props.clouds || []).forEach((c, i) => { c.visible = !night; c.position.x += 0; c.position.x = [-26, -11, 15, 30][i] + ((t * 0.25 + i * 7) % 20) - 10; });
    // the silhouette at the gate
    const sil = this.propAt('silhouette', t);
    const sp = ext.props.silhouette;
    sp.visible = !!(sil && inScene(sil));
    if (sp.visible) { const u = clamp((t - sil.t) / 3.0); const e = smooth(u); sp.position.set(lerp(9, 0.8, e), Math.abs(Math.sin(e * Math.PI * 5)) * 0.12 * (1 - u), lerp(11.5, 9.8, e)); }
    // newspaper with babuji
    const np = this.propAt('newspaper', t);
    const paper = P.newspaper;
    if (np && inScene(np) && this.where('babuji', t).vis) {
      if (paper.parent !== C.babuji.body) C.babuji.body.add(paper);
      paper.visible = true;
      const D = C.babuji.design, up = np.v === 'up' ? 1 - smooth((t - np.t) / 0.4) * 0 : 0;
      const k = np.v === 'up' ? 1 : 1 - smooth((t - np.t) / 0.45);
      paper.position.set(0, lerp(1.45, D.neck + 0.25, k), 0.42);
      paper.rotation.set(lerp(-0.9, 0, k), 0, 0); paper.scale.setScalar(lerp(0.8, 1, k));
    } else paper.visible = false;
    // kangan
    const kg = this.propAt('kangan', t);
    const box = P.kangan;
    box.visible = false;
    if (kg && inScene(kg)) {
      if (kg.v === 'show') { box.visible = true; if (box.parent !== scene3) scene3.add(box); const g = gripW('saas', 'B'); box.position.copy(g).add(V(0, -0.05, 0.12)); box.rotation.set(0, 0, 0); box.scale.setScalar(1 + 0.15 * Math.exp(-(t - kg.t) * 4)); }
      if (kg.v === 'give') { box.visible = true; if (box.parent !== scene3) scene3.add(box); const k = smooth((t - kg.t) / 1.3); box.position.copy(gripW('saas', 'B').lerp(gripW('gauri', 'A'), k)).add(V(0, 0.25 * Math.sin(Math.PI * k), 0.12)); box.scale.setScalar(1); }
    }
    const worn = kg && inScene(kg) && kg.v === 'wear';
    P.worn.forEach((b, i) => { const side = i ? 'B' : 'A'; if (b.parent !== C.gauri.arms[side].grip) C.gauri.arms[side].grip.add(b); b.position.set(0, 0.22, 0.03); b.visible = !!worn; if (worn) b.scale.setScalar(1 + 0.3 * Math.exp(-(t - kg.t) * 5)); });
    // labels swap on the tins
    const lb = this.propAt('labels', t), L = S.kitchen.props.labels;
    { const k = lb && inScene(lb) ? smooth((t - lb.t) / 1.4) : (lb ? 1 : 0); const arc = Math.sin(Math.PI * k) * 0.5;
      L.sugar.position.copy(L.a.clone().lerp(L.b, k)).add(V(0, arc, 0.08 * Math.sin(Math.PI * k)));
      L.salt.position.copy(L.b.clone().lerp(L.a, k)).add(V(0, arc * 0.6, 0.14 * Math.sin(Math.PI * k))); }
    // laddoo
    const ld = this.propAt('laddoo', t);
    const lad = P.laddoo; lad.visible = false;
    if (ld && inScene(ld)) {
      if (lad.parent !== scene3) scene3.add(lad);
      const g = gripW('babuji', 'B').add(V(0, 0.05, 0.1));
      if (ld.v === 'hand') { lad.visible = true; lad.position.copy(g); }
      if (ld.v === 'eat') { const k = smooth((t - ld.t) / 0.5); lad.visible = k < 1; const m = this.headWorld('babuji', t).add(V(0, -0.35, 0.3)); lad.position.copy(g.lerp(m, k)); lad.scale.setScalar(1 - 0.5 * k); }
    }
    // crumbs on babuji's moustache
    const cr = this.propAt('crumbs', t);
    if (C.babuji.extras.crumbs) C.babuji.extras.crumbs.visible = !!(cr && inScene(cr) && cr.v === 'show');
    // spoon
    const sn = this.propAt('spoon', t);
    const sp2 = P.spoon; sp2.visible = false;
    if (sn && inScene(sn)) {
      const who = sn.v === 'pour' ? 'gauri' : 'saas';
      const grip = C[who].arms.B.grip;
      if (sp2.parent !== grip) grip.add(sp2);
      sp2.visible = true; sp2.position.set(0, -0.05, 0.06);
      sp2.rotation.set(0, 0, sn.v === 'pour' ? 2.4 + 0.3 * Math.sin(t * 5) : 2.9);
    }
    // the steaming pot and cooker
    S.kitchen.props.potSteam.children.forEach((c, i) => { const ph = (t * 0.35 + i / 3) % 1; c.position.y = 3.6 + ph * 1.6; c.scale.setScalar(0.6 + ph * 0.9); c.position.x = -0.3 + i * 0.3 + 0.2 * Math.sin(t + i); c.visible = ph < 0.92; });
    // table bowls and the thaali
    const tb = this.propAt('table', t);
    S.hall.props.bowls.visible = !!(tb && inScene(tb));
    this.trayAt(t, scene);
  }

  trayAt(t, scene) {
    const P = this.props, C = this.cast, tray = P.tray, scene3 = this.S.scene;
    const tr = this.propAt('tray', t);
    tray.visible = false; P.splash.visible = false;
    if (!(tr && tr.t >= scene.start - 1e-6)) return;
    if (tray.parent !== scene3) scene3.add(tray);
    if (P.splash.parent !== scene3) scene3.add(P.splash);
    tray.visible = true;
    const w = this.where('gauri', t);
    const held = V(w.x, 1.55 + w.hop, w.z + 0.55);
    const th = this.thaali;
    let fall = 0;                                       // 0 held .. 1 on the floor
    if (th && t >= th.t) {
      const take = 2.2, n = Math.floor((t - th.t) / take);
      fall = n >= 3 ? 1 : clamp(((t - th.t) % take) / take * 1.25);
    }
    // the fall: the plate tips and drops, spinning; the bowls fly off in their own arcs
    const e = fall * fall;
    tray.position.set(held.x + 0.5 * fall, lerp(held.y, 0.05, e), held.z + 0.4 * fall);
    tray.rotation.set(-1.3 * smooth(fall * 1.3), 0, 0.9 * Math.sin(fall * 5) * (1 - fall) + 0.2 * fall);
    P.trayBowls.forEach((b, i) => {
      const s = [-1, 0.2, 1][i];
      b.position.set([-0.45, 0, 0.45][i] + s * 0.9 * fall, 0.6 * Math.sin(Math.PI * Math.min(1, fall * 1.2)) * (1 - 0.3 * i), 0.05 + 0.5 * fall);
      b.rotation.set(0, 0, s * fall * 2.6 + fall * 1.2);
    });
    P.splash.visible = fall > 0.95;
    if (P.splash.visible) { P.splash.position.set(held.x + 0.4, 0.02, held.z + 0.6); P.splash.rotation.x = -Math.PI / 2; P.splash.scale.setScalar(0.5 + 0.6 * clamp((fall - 0.95) * 20)); }
  }

  // -------------------------------------------------------------------------------------------------------------
  /** the camera for time t: { pos, target, fov, focus, shake } */
  camera(t) {
    const scene = this.sceneAt(t);
    const set = scene.set;
    const si = lastAt(this.shots, t);
    const shot = si >= 0 && this.shots[si].t >= scene.start - 1e-6 ? this.shots[si] : { t: scene.start, shot: 'wide', subject: '' };
    let kind = shot.shot, subj = shot.subject;
    if (kind.includes(':')) [kind, subj] = kind.split(':');
    const st = t - shot.t;
    const vis = this.names.filter((n) => this.where(n, t).vis);
    const cam = { pos: V(0, 6, 30), target: V(0, 3, 0), fov: 26, focus: null };
    const aspect = this.S.w / this.S.h;
    const tanV = Math.tan(13 * Math.PI / 180), tanH = tanV * aspect;
    const fit = (cx, cz, wdt, hgt, yC) => { const d = Math.max(wdt / (2 * tanH), hgt / (2 * tanV)); return { pos: V(cx, yC + d * 0.12, cz + d), target: V(cx, yC, cz), d }; };
    const single = (n, extent, lift = 0) => {
      const h = this.headWorld(n, t);
      const d = extent / (2 * tanV);
      // a little off-axis toward the side the character looks at
      const li = lastAt(this.look[n], t); const lk = li >= 0 ? this.look[n][li].v : null;
      let side = 0; if (lk && this.cast[lk]) side = Math.sign(this.where(lk, t).x - h.x) * 0.18; else if (lk === 'left') side = -0.18; else if (lk === 'right') side = 0.18;
      const yC = h.y - extent * (set === 'kitchen' ? 0.02 : 0.2) + lift;
      return { pos: V(h.x + side * d, yC + d * 0.08, h.z + d), target: V(h.x, yC, h.z), d, focus: h };
    };
    let c;
    if (set === 'exterior') {
      if (kind === 'rise') {
        const u = smooth((t - scene.start) / 10);
        c = { pos: V(0, lerp(36, 7.5, u), lerp(16, 42, u)), target: V(0, lerp(0, 4.5, u), lerp(-2, 0, u)) };
      } else if (kind === 'facade') {
        const u = smooth(st / 16);
        c = { pos: V(lerp(-3, 0, u), lerp(7.5, 5.5, u), lerp(42, 30, u)), target: V(0, lerp(5, 4.5, u), 0) };
      } else if (kind === 'gate') {
        const u = smooth(st / 9);
        c = { pos: V(lerp(2, 0, u), 2.6, lerp(23, 19, u)), target: V(0.8, 2.2, 9.5) };
      } else if (subj && this.cast[subj]) {
        const ext = { med: 3.8, close: 1.9, ecu: 0.8 }[kind] || 3.8; c = single(subj, ext);
      } else c = { pos: V(0, 5.5, 34), target: V(0, 4, 0) };
    } else if (kind === 'insert') {
      const where = { tins: V(0.1, 2.4, 0.1), pot: V(-4.7, 3.1, 0.0), bowls: V(7.4, 1.8, 1.0), kangan: null }[subj] || V(0, 2.4, 0);
      const u = st / 4;
      c = { pos: where.clone().add(V(0.4 - 0.3 * u, 1.0, 3.4 - 0.4 * u)), target: where, focus: where };
    } else if (['med', 'close', 'ecu'].includes(kind) && subj && this.cast[subj]) {
      c = single(subj, { med: 3.9, close: 2.0, ecu: 0.85 }[kind]);
    } else if (kind === 'two' || kind === 'group' || (kind.startsWith('wide') && vis.length)) {
      let who = kind === 'two' ? (subj || '').split(',').filter((n) => this.cast[n]) : vis;
      if (!who.length) who = vis.length ? vis : this.names;
      const ps = who.map((n) => this.headWorld(n, t));
      let x0 = Math.min(...ps.map((p) => p.x)), x1 = Math.max(...ps.map((p) => p.x));
      const zc = ps.reduce((a, p) => a + p.z, 0) / ps.length;
      const yTop = Math.max(...ps.map((p) => p.y));
      if (kind === 'two') c = fit((x0 + x1) / 2, zc, x1 - x0 + 3.2, 4.6, yTop - 1.3);
      else if (kind === 'group') c = fit((x0 + x1) / 2, zc, x1 - x0 + 4.5, 5.5, yTop - 1.6);
      else {
        let cx = (x0 + x1) / 2; if (kind === 'wideL') cx -= 3; if (kind === 'wideR') cx += 3;
        c = fit(cx, zc, Math.max(16, x1 - x0 + 9), 8, 3.6);
      }
    } else c = fit(0, 0, 22, 9, 4);
    Object.assign(cam, c);
    // gentle life in every shot: a slow push in and a drift
    const push = 1 - 0.05 * smooth(st / 7);
    cam.pos.sub(cam.target).multiplyScalar(push).add(cam.target);
    cam.pos.x += 0.06 * Math.sin(t * 0.37) * (c.d || 10) / 10;
    cam.pos.y += 0.04 * Math.sin(t * 0.29) * (c.d || 10) / 10;
    // specials override
    for (const sp of this.special) {
      if (t < sp.t || t >= sp.t + sp.dur) continue;
      const u = t - sp.t;
      if (sp.kind === 'zoom3') {
        const n = Math.min(2, Math.floor(u / (sp.dur / 3))), k = easeOut((u - n * sp.dur / 3) / 0.12);
        const ext = [3.6, 2.2, 1.15][n], extPrev = [5, 3.6, 2.2][n];
        Object.assign(cam, single(sp.char, lerp(extPrev, ext, k)));
        cam.shake = 0.05 * Math.exp(-(u - n * sp.dur / 3) * 10);
        cam.zoomPunch = { n, k: (u - n * sp.dur / 3) };
      } else if (sp.kind === 'zooms') {
        const n = Math.min(sp.chars.length - 1, Math.floor(u / sp.each)), uu = u - n * sp.each;
        if (this.cast[sp.chars[n]]) Object.assign(cam, single(sp.chars[n], lerp(2.4, 1.3, easeOut(uu / 0.18))));
        cam.shake = 0.04 * Math.exp(-uu * 9); cam.zoomPunch = { n, k: uu };
      } else if (sp.kind === 'thaali') {
        const take = 2.2, n = Math.min(2, Math.floor(u / take)), uu = (u - n * take) / take;
        const w = this.where('gauri', t), bx = w.x + 0.3, bz = w.z + 0.6;
        const takes = [[V(bx, 2.5, bz + 8.6), V(bx, 1.6, bz)], [V(bx - 4.6, 0.5, bz + 2.8), V(bx + 0.2, 0.8, bz)], [V(bx - 1.2, 7.4, bz + 2.6), V(bx, 0.4, bz)]];
        const [o, tg] = takes[n];
        cam.pos = o.clone().add(V(0, 0, -0.5 * uu)); cam.target = tg.clone(); cam.focus = V(bx, 0.8, bz);
        cam.shake = uu > 0.78 ? 0.07 * Math.exp(-(uu - 0.78) * 14) : 0;
        cam.slowmo = { n, k: uu };
      }
    }
    // stings and flashes shake the frame
    for (const s of this.stings) if (t >= s.t && t < s.t + 0.8) cam.shake = Math.max(cam.shake || 0, (s.kind === 'dhum' ? 0.05 : 0.025) * Math.exp(-(t - s.t) * 6));
    if (cam.shake) { const s = cam.shake; cam.pos.add(V(s * Math.sin(t * 91), s * Math.sin(t * 73 + 1), 0)); cam.target.add(V(s * 0.5 * Math.sin(t * 67), 0, 0)); }
    cam.focus ||= cam.target;
    return cam;
  }

  flashAt(t) {
    let f = 0;
    for (const ft of this.flashes) { const u = t - ft; if (u < 0 || u > 0.7) continue; f = Math.max(f, Math.max(0, 1 - u / 0.09) + 0.8 * Math.max(0, 1 - Math.abs(u - 0.2) / 0.08) + 0.35 * Math.max(0, 1 - (u - 0.28) / 0.4) * (u > 0.28)); }
    return clamp(f, 0, 1);
  }

  // -------------------------------------------------------------------------------------------------------------
  frame(t) {
    const scene = this.sceneAt(t);
    for (const [k, s] of Object.entries(this.sets)) s.group.visible = k === scene.set;
    this.actors(t);
    this.propsAt(t);
    const cam = this.camera(t);
    const C = this.S.camera;
    C.position.copy(cam.pos); C.lookAt(cam.target);
    if (C.fov !== cam.fov) { C.fov = cam.fov; C.updateProjectionMatrix(); }
    this.S.post.focus.copy(cam.focus);
    const flash = this.flashAt(t);
    this.S.setMood(scene.mood, scene.mood, 0, flash);
    const g = this.S.glow / 1.0;
    for (const L of this.glowing) L.o.userData.setGlow(L.base * g * (1 + 0.06 * Math.sin(t * 11 + L.ph) + 0.04 * Math.sin(t * 23 + L.ph * 2)));
    this.S.aim(cam.target.clone().setY(0));
    this.S.render(t);
    return { cam, flash, scene };
  }
}
