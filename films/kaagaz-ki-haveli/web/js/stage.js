// stage.js — renderer, the key / fill rig with contact-hardening soft shadows, the macro-lens post chain and the
// moods (light per time of day) of the serial.
import { THREE } from './kit.js';
import { paperLights, enableSoftShadows, PaperPost, PAPER_LIGHT, fitShadow, setPrintScale } from 'papercraft/lib/paperkit-3d.js';

export const MOODS = {
  dawn: { key: '#ffc79a', ki: 2.9, dir: [-0.85, 0.42, 0.6], fill: '#c8b8e0', fi: 0.85, sky: '#ffe0c8', gnd: '#9a7a66', si: 0.5, leak: '#8a4a3a', bg: '#d9b8a4',
    post: { exposure: 0.9, tint: [1.03, 0.98, 0.98], saturation: 1.0, haze: '#e6c0a8', hazeAmount: 0.3, vignette: 0.12, vignetteColor: '#3a1a20', shadowTint: '#3a1a28' } },
  day: { key: '#fff0dc', ki: 3.0, dir: [-0.6, 0.85, 0.75], fill: '#f2e2cc', fi: 1.0, sky: '#fff4e2', gnd: '#b8986e', si: 0.5, leak: '#a0602c', bg: '#e4d2ae',
    post: { exposure: 0.84, tint: [1.02, 0.99, 0.97], saturation: 1.0, haze: '#e6d2ac', hazeAmount: 0.18, vignette: 0.1, vignetteColor: '#2a170b', shadowTint: '#3a200c' } },
  afternoon: { key: '#ffd6a6', ki: 3.1, dir: [0.7, 0.7, 0.75], fill: '#e8d0c0', fi: 0.95, sky: '#ffe8cc', gnd: '#b08a60', si: 0.48, leak: '#9a5428', bg: '#e0c49a',
    post: { exposure: 0.84, tint: [1.04, 0.99, 0.95], saturation: 1.02, haze: '#e6c69a', hazeAmount: 0.18, vignette: 0.14, vignetteColor: '#2a1208', shadowTint: '#3a1a0a' } },
  evening: { key: '#ffb878', ki: 2.4, dir: [-0.5, 0.7, 0.8], fill: '#c8a0b0', fi: 0.9, sky: '#ffd6a8', gnd: '#8a5a40', si: 0.55, leak: '#7a3a28', bg: '#a8705a', glow: 1.4,
    post: { exposure: 0.95, tint: [1.05, 0.97, 0.93], saturation: 1.05, haze: '#c88a6a', hazeAmount: 0.2, vignette: 0.2, vignetteColor: '#2a0e10', shadowTint: '#2a1020' } },
  night: { key: '#b8c8ff', ki: 1.7, dir: [-0.5, 0.75, 0.6], fill: '#6a80c0', fi: 0.75, sky: '#4a5ab0', gnd: '#22243a', si: 0.7, leak: '#26368a', bg: '#1c2244', glow: 1.6,
    post: { exposure: 0.98, tint: [0.98, 0.98, 1.04], saturation: 1.1, haze: '#0e1a44', hazeAmount: 0.5, vignette: 0.22, vignetteColor: '#0a0c24', shadowTint: '#141c48', shadowLift: 0.04 } },
};

export function createStage({ w = 1280, h = 720, scale = 1 } = {}) {
  setPrintScale(Math.max(0.75, Math.min(2, Math.min(w, h) / 1080 * 1.35)) * scale);
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e4d2ae');
  const camera = new THREE.PerspectiveCamera(26, w / h, 0.2, 400);
  const lights = paperLights(scene, { shadowExtent: 26, mapSize: 2048, distance: 70 });
  enableSoftShadows(lights.key, { softness: 0.24, maxPenumbra: 0.9, filterSamples: 16, blockerSamples: 10 });
  const post = new PaperPost(renderer, scene, camera, { focusBand: 0.5, ramp: 0.5, maxBlur: 9, depthWeight: 0.9, grain: 0.01, ao: 1.0, aoRadius: 0.9, aoBias: 0.05, taps: 28 });
  post.setSize(w, h);
  const base = { ...post.o };
  const _c = new THREE.Color(), _d = new THREE.Color();
  const lerpC = (a, b, k) => _c.set(a).lerp(_d.set(b), k).clone();
  const stage = {
    renderer, scene, camera, lights, post, w, h,
    /** mood a blended k of the way to mood b; flash (0..1) adds a lightning pulse. */
    setMood(a, b = a, k = 0, flash = 0) {
      const A = MOODS[a] || MOODS.day, B = MOODS[b] || A;
      const L = lights;
      L.key.color.copy(lerpC(A.key, B.key, k)); L.key.intensity = A.ki + (B.ki - A.ki) * k;
      L.fill.color.copy(lerpC(A.fill, B.fill, k)); L.fill.intensity = A.fi + (B.fi - A.fi) * k;
      L.sky.color.copy(lerpC(A.sky, B.sky, k)); L.sky.groundColor.copy(lerpC(A.gnd, B.gnd, k)); L.sky.intensity = A.si + (B.si - A.si) * k;
      const dir = A.dir.map((v, i) => v + (B.dir[i] - v) * k);
      stage.keyDir = new THREE.Vector3(...dir).normalize();
      PAPER_LIGHT.leak.value.copy(lerpC(A.leak, B.leak, k));
      scene.background.copy(lerpC(A.bg, B.bg, k));
      const o = post.o;
      Object.assign(o, base);
      for (const key of Object.keys(A.post)) {
        const va = A.post[key], vb = B.post[key] ?? va;
        if (typeof va === 'number') o[key] = va + (vb - va) * k;
        else if (Array.isArray(va)) o[key] = va.map((v, i) => v + (vb[i] - v) * k);
        else o[key] = '#' + lerpC(va, vb, k).getHexString();
      }
      stage.glow = (A.glow || 0.35) + ((B.glow || 0.35) - (A.glow || 0.35)) * k;
      if (flash > 0) {   // lightning: a cold white blast from the window side, shadows hard
        L.key.color.lerp(_d.set('#dfe8ff'), flash); L.key.intensity += 7 * flash; L.fill.intensity += 2.2 * flash;
        o.exposure *= 1 + 0.5 * flash; o.tint = o.tint.map((v, i) => v * (1 + flash * [-0.05, 0.0, 0.12][i]));
      }
      post.apply();
    },
    /** keep the shadow box on what the camera looks at, and the key coming from the mood's direction */
    aim(target) {
      const d = stage.keyDir || new THREE.Vector3(-0.6, 0.85, 0.75).normalize();
      lights.key.target.position.copy(target); lights.key.position.copy(target).addScaledVector(d, 70);
      lights.fill.target.position.copy(target); lights.fill.position.copy(target).add(new THREE.Vector3(0.3, 0.5, 1).normalize().multiplyScalar(70));
      fitShadow(lights, target);
    },
    render(t) { post.render(t); },
  };
  stage.setMood('day');
  return stage;
}
