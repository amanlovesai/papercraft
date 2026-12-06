// overlay.js — what is printed over the picture: Hindi subtitles with English below, the paper title cards, the
// channel bug, the page-turn wipe between scenes, the lightning flash and the colour punches of the snap-zooms.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const back = (k) => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** a torn-paper rectangle path (deckled edges), deterministic */
function deckle(g, x, y, w, h, seed = 1, amp = 5) {
  const r = rng(seed), step = 14;
  g.beginPath(); g.moveTo(x, y);
  for (let u = step; u <= w; u += step) g.lineTo(x + u, y + (r() - 0.5) * amp);
  for (let v = step; v <= h; v += step) g.lineTo(x + w + (r() - 0.5) * amp, y + v);
  for (let u = w - step; u >= 0; u -= step) g.lineTo(x + u, y + h + (r() - 0.5) * amp);
  for (let v = h - step; v >= 0; v -= step) g.lineTo(x + (r() - 0.5) * amp, y + v);
  g.closePath();
}

export class Overlay {
  constructor(W, H, director) {
    this.W = W; this.H = H; this.D = director;
    this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H;
    this.g = this.c.getContext('2d');
    this.s = H / 720;
  }

  subtitle(t) {
    const l = this.D.currentLine(t); if (!l) return;
    const g = this.g, s = this.s, W = this.W, H = this.H;
    const a = Math.min(clamp((t - l.start) / 0.12), clamp((l.end + 0.15 - t) / 0.15));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const hi = l.hindi, en = l.english;
    const fitFont = (txt, size, font, maxW) => { let z = size; g.font = `${font.replace('$', z * s)}`; while (g.measureText(txt).width > maxW && z > 14) { z -= 1; g.font = `${font.replace('$', z * s)}`; } };
    const y1 = H - 62 * s, y2 = H - 30 * s;
    fitFont(hi, 34, '700 $px "Baloo 2"', W * 0.9);
    const tw = g.measureText(hi).width;
    // a soft paper strip behind the text
    g.fillStyle = 'rgba(20,10,6,0.38)';
    deckle(g, W / 2 - tw / 2 - 22 * s, y1 - 38 * s, tw + 44 * s, 82 * s, 7, 4 * s); g.fill();
    g.lineWidth = 6 * s; g.strokeStyle = 'rgba(30,12,6,0.9)'; g.strokeText(hi, W / 2, y1);
    g.fillStyle = l.speaker === 'narrator' ? '#ffd98a' : '#fff6e6'; g.fillText(hi, W / 2, y1);
    fitFont(en, 21, 'italic 500 $px "Baloo 2"', W * 0.9);
    g.lineWidth = 4 * s; g.strokeText(en, W / 2, y2);
    g.fillStyle = '#f0e0c8'; g.fillText(en, W / 2, y2);
    g.restore();
  }

  bug() {
    const g = this.g, s = this.s;
    g.save(); g.globalAlpha = 0.55; g.textAlign = 'right'; g.textBaseline = 'top';
    g.font = `${22 * s}px "Yatra One"`; g.lineWidth = 3 * s; g.strokeStyle = 'rgba(40,10,10,0.8)';
    g.strokeText('कागज़ की हवेली', this.W - 22 * s, 16 * s); g.fillStyle = '#ffe2a0'; g.fillText('कागज़ की हवेली', this.W - 22 * s, 16 * s);
    g.restore();
  }

  title(t) {
    for (const ti of this.D.titles) {
      const u = t - ti.t; if (u < 0 || u > ti.dur) continue;
      const g = this.g, s = this.s, W = this.W, H = this.H;
      const kin = back(u / 0.55), kout = smooth((ti.dur - u) / 0.45);
      const k = Math.min(kin, kout);
      g.save();
      g.translate(W / 2, H * (ti.kind === 'main' ? 0.42 : 0.46));
      g.rotate((1 - kin) * -0.25 + 0.012 * Math.sin(u * 2));
      g.scale(k, k);
      g.globalAlpha = clamp(kout * 1.5);
      const cw = ti.kind === 'main' ? 760 * s : 640 * s, ch = ti.kind === 'main' ? 250 * s : 190 * s;
      // shadow, backing card (maroon), gold rule, cream inner card
      g.fillStyle = 'rgba(30,8,4,0.45)'; deckle(g, -cw / 2 + 10 * s, -ch / 2 + 14 * s, cw, ch, 3, 8 * s); g.fill();
      g.fillStyle = '#7a1420'; deckle(g, -cw / 2, -ch / 2, cw, ch, 4, 8 * s); g.fill();
      g.fillStyle = '#f6e7c8'; deckle(g, -cw / 2 + 16 * s, -ch / 2 + 16 * s, cw - 32 * s, ch - 32 * s, 5, 6 * s); g.fill();
      g.strokeStyle = '#c8962a'; g.lineWidth = 3 * s; g.strokeRect(-cw / 2 + 28 * s, -ch / 2 + 28 * s, cw - 56 * s, ch - 56 * s);
      // marigold corners
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.fillStyle = '#f0a020'; g.beginPath(); g.arc(x * (cw / 2 - 28 * s), y * (ch / 2 - 28 * s), 14 * s, 0, 7); g.fill(); g.fillStyle = '#b4400f'; g.beginPath(); g.arc(x * (cw / 2 - 28 * s), y * (ch / 2 - 28 * s), 5 * s, 0, 7); g.fill(); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (ti.kind === 'main') {
        g.font = `${92 * s}px "Yatra One"`; g.fillStyle = '#8a1a1a'; g.fillText('कागज़ की हवेली', 0, -12 * s);
        g.font = `700 ${26 * s}px "Baloo 2"`; g.fillStyle = '#6a4a20'; g.fillText('K A A G A Z   K I   H A V E L I', 0, 72 * s);
      } else if (ti.kind === 'episode') {
        g.font = `700 ${26 * s}px "Baloo 2"`; g.fillStyle = '#6a4a20'; g.fillText('एपिसोड १  ·  EPISODE 1', 0, -46 * s);
        g.font = `${72 * s}px "Rozha One"`; g.fillStyle = '#8a1a1a'; g.fillText('खीर में नमक', 0, 10 * s);
        g.font = `italic 600 ${22 * s}px "Baloo 2"`; g.fillStyle = '#6a4a20'; g.fillText('Salt in the Kheer', 0, 60 * s);
      } else {
        g.font = `${84 * s}px "Rozha One"`; g.fillStyle = '#8a1a1a'; g.fillText('क्रमशः', 0, -14 * s);
        g.font = `italic 600 ${24 * s}px "Baloo 2"`; g.fillStyle = '#6a4a20'; g.fillText('to be continued...', 0, 52 * s);
      }
      g.restore();
    }
  }

  wipe(t) {
    // the page turns over during the wipe (the cut happens under it), then slides away
    for (const w of this.D.wipes) {
      const u = t - w.t; if (u < 0 || u > w.dur + 0.5) continue;
      const g = this.g, W = this.W, H = this.H;
      let x0, x1;
      if (u < w.dur) { const k = smooth(u / w.dur); x0 = W * (1 - k * 1.08); x1 = W + 40; }
      else { const k = smooth((u - w.dur) / 0.5); x0 = -40; x1 = W * (1 - k) + 40 * (1 - k); }
      g.save();
      g.fillStyle = 'rgba(30,14,6,0.35)'; g.fillRect(x0 - 26, 0, 26, H);
      g.fillStyle = '#efe2c6'; deckle(g, x0, -10, x1 - x0, H + 20, 9, 10); g.fill();
      g.fillStyle = 'rgba(160,110,60,0.18)'; for (let i = 0; i < 6; i++) g.fillRect(x0 + 30 + i * 90, 0, 2, H);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${64 * this.s}px "Yatra One"`; g.fillStyle = 'rgba(138,26,26,0.85)';
      if (x1 - x0 > W * 0.7) g.fillText('॥ कागज़ की हवेली ॥', (x0 + x1) / 2, H / 2);
      g.restore();
    }
  }

  draw(src, t, info) {
    const g = this.g, W = this.W, H = this.H;
    g.drawImage(src, 0, 0, W, H);
    // the colour punch on each snap-zoom
    if (info.cam.zoomPunch) { const a = 0.22 * Math.exp(-info.cam.zoomPunch.k * 9); g.fillStyle = `rgba(255,${[60, 200, 255][info.cam.zoomPunch.n % 3]},${[40, 60, 255][info.cam.zoomPunch.n % 3]},${a})`; g.fillRect(0, 0, W, H); }
    // the slow-motion replays: a film-strip edge and a "REPLAY" tag
    if (info.cam.slowmo) {
      g.save(); g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(0, 0, W, 36 * this.s); g.fillRect(0, H - 36 * this.s, W, 36 * this.s);
      g.fillStyle = '#f6e7c8'; for (let x = (-(info.cam.slowmo.k * 120)) % 40; x < W; x += 40) { g.fillRect(x, 9 * this.s, 22 * this.s, 16 * this.s); g.fillRect(x, H - 25 * this.s, 22 * this.s, 16 * this.s); }
      g.restore();
    }
    if (info.flash > 0) { g.fillStyle = `rgba(235,242,255,${0.55 * info.flash})`; g.fillRect(0, 0, W, H); }
    this.title(t);
    if (!info.cam.slowmo) this.subtitle(t);
    if (!this.D.titles.some((ti) => t >= ti.t && t <= ti.t + ti.dur) && t > 31) this.bug();
    this.wipe(t);
    // fade in from black at the start and out at the end
    const T = this.D.T.duration, fade = Math.max(clamp(1 - t / 1.2), clamp((t - (T - 1.5)) / 1.5));
    if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
    return this.c;
  }
}
