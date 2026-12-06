// props.js — the hand props of the episode: Babuji's newspaper, the family kangan in their velvet box, the laddoo, the
// spoon, Gauri's steel thaali with the kheer bowls, and the bangles once Gauri wears them.
import { THREE, card, rect, rrect, ellipse, path, text } from './kit.js';
import { kheerBowl } from './sets.js';

const TAU = Math.PI * 2;

export function buildProps() {
  const P = {};
  // the newspaper: a folded broadsheet held open (the headline is half of the joke: "शुगर पर नई रिसर्च")
  P.newspaper = card(rect(-0.95, -0.7, 0.95, 0.7), (Pp) => {
    Pp.fill('#efe8d8');
    Pp.draw((g) => {
      text(g, 'दैनिक समाचार', 0, 0.5, 0.2, { color: '#2a2420', weight: 800 });
      g.fillStyle = '#2a2420'; g.fillRect(-0.85, 0.37, 1.7, 0.02);
      text(g, 'मिठाई से बचें!', -0.42, 0.22, 0.13, { color: '#b02a1a', weight: 800 });
      g.fillStyle = '#9a948a'; for (let y = 0.08; y > -0.6; y -= 0.07) { g.fillRect(-0.85, y, 0.82, 0.025); g.fillRect(0.06, y, 0.8, 0.025); }
      g.fillStyle = '#6a6258'; g.fillRect(0.1, 0.12, 0.7, 0.3);
    });
    Pp.layer((g) => { g.fillRect(-0.01, -0.7, 0.02, 1.4); }, '#c8c0b0', { depth: 0.2, lip: 0 });
  }, { res: 260, edge: 0.012, thickness: 0.01, back: 'mirror', tooth: 0.15 });

  // the kangan box: red velvet, open, two gold bangles standing in it
  P.kangan = new THREE.Group();
  const kb = card(rrect(-0.32, 0, 0.32, 0.28, 0.05), (Pp) => { Pp.fill('#9a1a2a'); Pp.innerShade('#3a0610', { alpha: 0.5, blurPx: 6 }); Pp.layer((g) => { g.fillRect(-0.32, 0.22, 0.64, 0.06); }, '#e0b050', { depth: 0.3 }); }, { res: 300, edge: 0.012 });
  const lid = card(rrect(-0.32, 0, 0.32, 0.36, 0.05), (Pp) => { Pp.fill('#b02436'); Pp.layer((g) => { g.beginPath(); g.ellipse(0, 0.18, 0.2, 0.12, 0, 0, TAU); g.fill(); }, '#e8c870', { depth: 0.4 }); }, { res: 300, edge: 0.012 });
  lid.position.set(0, 0.28, -0.08); lid.rotation.x = -0.35;
  const bangle = (x) => { const b = card(ellipse(0, 0, 0.16, 0.16, 40), (Pp) => { Pp.fill('#e8b434'); Pp.layer((g) => { g.beginPath(); g.arc(0, 0, 0.12, 0, TAU); g.fill(); }, '#000', { depth: 0 }); Pp.marks('dot', { color: '#c8281e', size: 0.4, units: true, density: 3 }); }, { res: 400, edge: 0.01, holes: [ellipse(0, 0, 0.115, 0.115, 40)], glow: 0.4 }); b.position.set(x, 0.3, 0.02); return b; };
  P.kangan.add(lid, kb, bangle(-0.12), bangle(0.12));
  P.kangan.userData.glint = true;

  // the bangles on Gauri's wrists after she wears them (one per arm, at the grip)
  P.worn = ['A', 'B'].map(() => card(ellipse(0, 0, 0.13, 0.07, 30), (Pp) => { Pp.fill('#e8b434'); Pp.layer((g) => { g.fillRect(-0.2, -0.015, 0.4, 0.03); }, '#c8281e', { depth: 0.3 }); }, { res: 400, edge: 0.01, glow: 0.3 }));

  P.laddoo = card(ellipse(0, 0, 0.13, 0.13, 30), (Pp) => { Pp.fill('#f0a02a'); Pp.marks('dot', { color: '#c86a10', alpha: 0.8, size: 0.5, units: true, density: 4 }); Pp.innerShade('#8a4006', { alpha: 0.4, blurPx: 5 }); }, { res: 400, edge: 0.012 });

  P.spoon = card(path('M -0.03 0 L 0.03 0 L 0.035 0.55 C 0.12 0.58 0.12 0.78 0 0.8 C -0.12 0.78 -0.12 0.58 -0.035 0.55 Z'), (Pp) => { Pp.fill('#c8ced4'); Pp.layer((g) => { g.fillRect(-0.01, 0.05, 0.015, 0.5); }, '#f0f4f8', { depth: 0.2, lip: 0 }); }, { res: 500, edge: 0.008, thickness: 0.012 });

  // the thaali: a steel plate seen a little from above, three katoris of kheer standing on it
  P.tray = new THREE.Group();
  const plate = card(ellipse(0, 0, 0.85, 0.28, 48), (Pp) => { Pp.fill('#c8ced4'); Pp.layer((g) => { g.beginPath(); g.ellipse(0, 0.02, 0.7, 0.2, 0, 0, TAU); g.fill(); }, '#dde2e6', { depth: 0.4 }); Pp.layer((g) => { g.beginPath(); g.ellipse(-0.25, 0.1, 0.22, 0.05, -0.2, 0, TAU); g.fill(); }, '#ffffff', { depth: 0.1, lip: 0 }); }, { res: 260, edge: 0.012, thickness: 0.015 });
  P.tray.add(plate);
  P.trayBowls = [-0.45, 0, 0.45].map((x, i) => { const b = kheerBowl(); b.scale.setScalar(0.75); b.position.set(x, 0.0, 0.05 + (i === 1 ? -0.06 : 0)); P.tray.add(b); return b; });
  P.trayPlate = plate;
  // the kheer that lands on the floor
  P.splash = card(path('M -0.9 0 C -0.8 0.3 -0.5 0.2 -0.4 0.45 C -0.2 0.3 0.1 0.6 0.3 0.4 C 0.5 0.55 0.8 0.3 0.95 0.1 C 0.7 -0.2 0.3 -0.1 0.1 -0.3 C -0.2 -0.15 -0.6 -0.3 -0.9 0 Z'), (Pp) => { Pp.fill('#f6ecd0'); Pp.marks('dot', { color: '#e0a030', size: 0.6, units: true, density: 3 }); }, { res: 200, edge: 0.01, thickness: 0.01 });
  return P;
}
