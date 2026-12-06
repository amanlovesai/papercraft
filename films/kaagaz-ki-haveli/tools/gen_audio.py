#!/usr/bin/env python3
"""Synthesize the serial's whole sound world with numpy: the background score (Indian TV-drama cues: tanpura, sitar,
santoor, tabla, dholak, shehnai, bansuri, sarangi, tremolo strings), the dhum-ta-na stings and every sound effect.
Nothing is sampled: every sound is built here from sine partials, noise and filters, so it is all original.

    python tools/gen_audio.py            # writes audio/music/*.wav and audio/sfx/*.wav (48 kHz, 16-bit stereo)

A file you put in audio/sfx/ or audio/music/ yourself with the same name is kept (use --force to overwrite).
"""
import argparse, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RNG = np.random.default_rng(7)

# ---------------------------------------------------------------------------------------------------------------
# basics
# ---------------------------------------------------------------------------------------------------------------


def T(d):
    return np.arange(int(d * SR)) / SR


def lp(x, hz, order=2):
    return sosfilt(butter(order, min(hz, SR * 0.45), 'low', fs=SR, output='sos'), x, axis=0)


def hp(x, hz, order=2):
    return sosfilt(butter(order, hz, 'high', fs=SR, output='sos'), x, axis=0)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, min(hi, SR * 0.45)], 'band', fs=SR, output='sos'), x, axis=0)


def noise(d, color='white'):
    n = RNG.standard_normal(int(d * SR))
    if color == 'brown':
        n = np.cumsum(n); n = hp(n, 20); n /= np.max(np.abs(n)) + 1e-9
    elif color == 'pink':
        n = lp(n, 2500, 1) * 0.6 + n * 0.15
    return n


def env_adsr(n, a=0.01, d=0.1, s=0.7, r=0.2):
    e = np.ones(n) * s
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A, endpoint=False) if A else e[:A]
    D2 = min(D, n - A); e[A:A + D2] = np.linspace(1, s, D2, endpoint=False) if D2 > 0 else e[A:A + D2]
    R2 = min(R, n); e[n - R2:] *= np.linspace(1, 0, R2) if R2 else 1
    return e


def ir(dur=2.2, decay=0.6, lphz=6000, seed=3, pre=0.012):
    r = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n) / SR
    L = r.standard_normal(n) * np.exp(-t / decay * 3)
    R = r.standard_normal(n) * np.exp(-t / decay * 3)
    L, R = lp(L, lphz), lp(R, lphz)
    out = np.zeros((n + int(pre * SR), 2)); out[int(pre * SR):, 0] = L; out[int(pre * SR):, 1] = R
    out[0, :] = 0
    return out / np.sqrt(np.sum(out ** 2) / 2)


HALL = None


def reverb(x, wet=0.25, dur=2.2, decay=0.7, lphz=5000):
    global HALL
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    imp = ir(dur, decay, lphz)
    y = np.stack([fftconvolve(x[:, 0], imp[:, 0]), fftconvolve(x[:, 1], imp[:, 1])], 1)[:len(x)]
    return x * (1 - wet * 0.5) + y * wet * 0.35


def stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    a = (pan + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.41


def place(buf, x, t, gain=1.0, pan=0.0):
    x = stereo(x, pan) * gain
    i = int(t * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(x))
    buf[i:j] += x[:j - i]


def norm(x, peak=0.89):
    m = np.max(np.abs(x)) + 1e-9
    return x * (peak / m)


def save(path, x, peak=0.89, keep=False):
    if keep and os.path.exists(path):
        return
    x = stereo(x)
    x = norm(x, peak)
    x = np.tanh(x * 1.1) / np.tanh(1.1)
    d = (np.clip(x, -1, 1) * 32767).astype('<i2')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())


# ---------------------------------------------------------------------------------------------------------------
# instruments
# ---------------------------------------------------------------------------------------------------------------

SA = 146.83                      # D: the serial's Sa
SWARA = {'S': 0, 'r': 1, 'R': 2, 'g': 3, 'G': 4, 'm': 5, 'M': 6, 'P': 7, 'd': 8, 'D': 9, 'n': 10, 'N': 11}


def hz(sw, base=SA):
    """'S', 'g', "P'" (upper octave), 'n.' (lower octave) -> Hz."""
    k = SWARA[sw[0]] + 12 * sw.count("'") - 12 * sw.count('.')
    return base * 2 ** (k / 12)


def additive(f, d, partials, decays, inharm=0.0, phase_seed=0):
    t = T(d)
    r = np.random.default_rng(phase_seed)
    out = np.zeros_like(t)
    for k, (a, tau) in enumerate(zip(partials, decays), 1):
        fk = f * k * np.sqrt(1 + inharm * k * k)
        if fk > SR * 0.45:
            break
        out += a * np.sin(2 * np.pi * fk * t + r.uniform(0, 6.28)) * np.exp(-t / tau)
    return out


def sitar(f, d=1.6, vel=1.0, meend=0.0):
    """Plucked, bright, buzzy: harmonic partials whose upper ones ring through a fast 'jawari' shimmer."""
    t = T(d)
    glide = f * (1 + meend * np.clip(t / 0.25, 0, 1))
    ph = 2 * np.pi * np.cumsum(glide) / SR
    out = np.zeros_like(t)
    for k in range(1, 22):
        a = (1 / k ** 0.75) * (1 + 0.6 * np.sin(k * 1.3))
        tau = 1.4 / (1 + 0.18 * k)
        buzz = 1 + 0.5 * np.sin(2 * np.pi * (6 + k * 0.7) * t) * np.exp(-t / 0.5) if k > 4 else 1
        out += a * np.sin(k * ph + k) * np.exp(-t / tau) * buzz
    out *= np.minimum(1, t / 0.002)
    return out * vel * 0.18


def santoor(f, d=1.4, vel=1.0):
    t = T(d)
    out = np.zeros_like(t)
    for det in (-0.0018, 0.0018):
        for k, a in enumerate([1, 0.55, 0.32, 0.2, 0.14, 0.08, 0.05], 1):
            out += a * np.sin(2 * np.pi * f * (1 + det) * k * t) * np.exp(-t / (1.1 / (1 + 0.35 * k)))
    out *= np.minimum(1, t / 0.0015)
    out += lp(noise(d), 4000) * np.exp(-t / 0.006) * 0.15
    return out * vel * 0.16


def tabla(bol, vel=1.0):
    """Daayan (right, tuned to Sa) and baayan (left, bass with the palm's pitch bend)."""
    d = 0.9
    t = T(d)
    out = np.zeros_like(t)
    f0 = SA * 2
    if bol in ('na', 'ta', 'dha', 'tin', 'tun'):
        tau = {'na': 0.22, 'ta': 0.22, 'dha': 0.25, 'tin': 0.12, 'tun': 0.5}[bol]
        amps = [1, 0.6, 0.45, 0.3, 0.2] if bol != 'tun' else [1, 0.25, 0.1]
        for k, a in enumerate(amps, 1):
            out += a * np.sin(2 * np.pi * f0 * k * t) * np.exp(-t / (tau / (0.6 + 0.4 * k)))
        out += bp(noise(d), 2000, 7000) * np.exp(-t / 0.008) * 0.5
    if bol in ('ge', 'dha', 'ghe'):
        bend = 70 + 35 * np.clip(t / 0.18, 0, 1)
        ph = 2 * np.pi * np.cumsum(bend) / SR
        out += 1.4 * np.sin(ph) * np.exp(-t / 0.45) + 0.3 * np.sin(2 * ph) * np.exp(-t / 0.2)
    if bol in ('ke', 'ka', 'kat'):
        out += lp(noise(d), 900) * np.exp(-t / 0.03) * 1.6
    return out * vel * 0.4


def dholak(kind, vel=1.0):
    d = 0.7
    t = T(d)
    if kind == 'dha':
        out = 1.2 * np.sin(2 * np.pi * (85 + 40 * np.exp(-t / 0.04)) * t) * np.exp(-t / 0.28)
    elif kind == 'ta':
        out = bp(noise(d), 900, 5000) * np.exp(-t / 0.05) * 1.2 + 0.4 * np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.08)
    else:  # ti: a light rim
        out = bp(noise(d), 2500, 9000) * np.exp(-t / 0.02) * 0.8
    return out * vel * 0.45


def wind(f, d, kind='bansuri', vel=1.0, glide_from=None, vib=5.5):
    """Bansuri (breathy flute), shehnai (bright, nasal reed) or sarangi (bowed, crying)."""
    t = T(d)
    fr = np.full_like(t, f)
    if glide_from:
        k = np.clip(t / min(0.18, d * 0.4), 0, 1)
        fr = glide_from + (f - glide_from) * (k * k * (3 - 2 * k))
    depth = {'bansuri': 0.006, 'shehnai': 0.012, 'sarangi': 0.016}[kind]
    vibr = 1 + depth * np.sin(2 * np.pi * vib * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(fr * vibr) / SR
    if kind == 'bansuri':
        amps = [1, 0.18, 0.08, 0.03]
    elif kind == 'shehnai':
        amps = [0.6, 0.9, 1.0, 0.8, 0.6, 0.45, 0.32, 0.2, 0.12, 0.08]
    else:
        amps = [1, 0.7, 0.5, 0.42, 0.3, 0.22, 0.15, 0.1, 0.07]
    out = sum(a * np.sin(k * ph) for k, a in enumerate(amps, 1))
    if kind == 'bansuri':
        out += bp(noise(d), f * 0.8, f * 3) * 0.12
    if kind == 'shehnai':
        out = np.tanh(out * 1.3)
        out = bp(out, 500, 4500, 1)
    if kind == 'sarangi':
        out = lp(out, 3500) * (1 + 0.04 * noise(d))
    e = env_adsr(len(t), a=0.06 if kind != 'shehnai' else 0.03, d=0.1, s=0.85, r=min(0.15, d * 0.3))
    return out * e * vel * 0.22


def strings(freqs, d, trem=0.0, vel=1.0, bright=2600, attack=0.4):
    t = T(d)
    out = np.zeros_like(t)
    for f in freqs:
        for det in (-0.004, 0, 0.005):
            ph = 2 * np.pi * f * (1 + det) * t + RNG.uniform(0, 6)
            for k in range(1, 16):
                out += np.sin(k * ph) / k
    out = lp(out, bright)
    if trem:
        out *= 0.65 + 0.35 * np.sin(2 * np.pi * trem * t)
    out *= env_adsr(len(t), a=attack, d=0.2, s=0.9, r=min(0.6, d * 0.4))
    return out * vel * 0.05 / max(1, len(freqs)) ** 0.5


def tanpura(d, base=SA):
    """Sa-Pa drone with the jawari's slow shimmer: four strings plucked in turn, ringing over each other."""
    out = np.zeros(int(d * SR))
    seq = [base * 1.5 / 2, base, base, base / 2]
    period = 2.4
    k = 0
    while k * period / 4 < d:
        f = seq[k % 4]
        n = min(int(4.0 * SR), len(out) - int(k * period / 4 * SR))
        if n <= 0:
            break
        tt = np.arange(n) / SR
        s = np.zeros(n)
        for h in range(1, 14):
            sweep = 0.5 + 0.5 * np.sin(2 * np.pi * (0.4 + h * 0.07) * tt + h)
            s += (1 / h) * np.sin(2 * np.pi * f * h * tt) * sweep * np.exp(-tt / 3.2)
        s *= np.minimum(1, tt / 0.05)
        i = int(k * period / 4 * SR)
        out[i:i + n] += s
        k += 1
    return lp(out, 3000) * 0.08


def big_drum(d=2.5, f=55, vel=1.0):
    t = T(d)
    ph = 2 * np.pi * np.cumsum(f + 60 * np.exp(-t / 0.05)) / SR
    out = np.sin(ph) * np.exp(-t / 0.7) * 1.5 + lp(noise(d), 300) * np.exp(-t / 0.15) * 0.9
    return out * vel


def cymbal(d=3.0, swell=False, vel=1.0):
    t = T(d)
    n = hp(noise(d), 4000) + 0.4 * bp(noise(d), 2500, 6000)
    e = np.clip(t / d, 0, 1) ** 2.5 if swell else np.exp(-t / 1.0)
    return n * e * vel * 0.35


def orch_hit(freqs, d=1.8, vel=1.0):
    t = T(d)
    s = strings(freqs, d, vel=4, bright=5000, attack=0.005) * np.exp(-t / 0.5)
    brass = sum(np.tanh(3 * np.sin(2 * np.pi * f * t)) for f in freqs) * np.exp(-t / 0.35) * 0.08
    return (s + lp(brass, 3000)) * vel


def whoosh(d=0.6, up=True, lo=300, hi=3500):
    t = T(d)
    n = noise(d)
    out = np.zeros_like(t)
    steps = 24
    for i in range(steps):
        a, b = int(i * len(t) / steps), int((i + 1) * len(t) / steps)
        k = i / (steps - 1)
        fc = lo + (hi - lo) * (k if up else 1 - k)
        out[a:b] = bp(n[max(0, a - 2000):b], fc * 0.7, fc * 1.4)[-(b - a):]
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return out * e * 1.4


# ---------------------------------------------------------------------------------------------------------------
# the score
# ---------------------------------------------------------------------------------------------------------------


def melody(buf, notes, t0, beat, kind, vel=1.0, base=None, gain=1.0, pan=0.0, legato=True):
    """notes: 'S:1 R:0.5 G:0.5 ...' (swara:beats; '-' rests)."""
    t = t0
    prev = None
    for tok in notes.replace('- :', '-:').split():
        sw, _, b = tok.partition(':')
        b = float(b or 1)
        d = b * beat
        if sw != '-':
            f = hz(sw, base or SA * 2)
            if kind in ('bansuri', 'shehnai', 'sarangi'):
                x = wind(f, d * (1.05 if legato else 0.85), kind, vel, glide_from=prev if (legato and prev and abs(prev - f) / f < 0.3) else None)
            elif kind == 'sitar':
                x = sitar(f, max(0.6, d * 2.5), vel)
            else:
                x = santoor(f, max(0.5, d * 2.2), vel)
            place(buf, x, t, gain, pan)
            prev = f
        t += d
    return t


def rhythm(buf, pattern, t0, beat, bars, inst='tabla', gain=1.0, swing=0.0, pan=0.0):
    """pattern: bols per step, 'dha ge na ti na ka dhi na' (- rest). Each step = beat."""
    steps = pattern.split()
    for bar in range(bars):
        for i, bol in enumerate(steps):
            if bol == '-':
                continue
            t = t0 + (bar * len(steps) + i) * beat + (swing * beat if i % 2 else 0)
            v = 1.0 if i == 0 else 0.75 + 0.1 * RNG.random()
            x = tabla(bol, v) if inst == 'tabla' else dholak(bol, v)
            place(buf, x, t, gain, pan)
    return t0 + bars * len(steps) * beat


def cue_title():
    d = 36.0
    buf = np.zeros((int(d * SR), 2))
    place(buf, tanpura(d), 0, 0.9)
    place(buf, cymbal(3.0, swell=True), 0.2, 0.8)
    place(buf, big_drum(3), 3.2, 0.9)
    place(buf, orch_hit([SA, SA * 1.5, SA * 2]), 3.2, 0.8)
    beat = 0.42
    t = 4.0
    t = melody(buf, "P.:2 S:1 R:1 G:2 R:1 G:1 M:1 P:3 - M:1 G:1 R:1 G:2 R:1 S:3", t, beat, 'shehnai', 0.9, gain=0.9, pan=-0.1)
    rhythm(buf, 'dha ge na ti na ka dhi na', 4.0, beat / 2, 18, gain=0.8, pan=0.15)
    place(buf, strings([SA, SA * 1.26, SA * 1.5], 8, trem=0), 6.0, 0.9)
    t = melody(buf, "S:1 R:1 G:1 M:1 P:2 D:1 N:1 S':3 N:1 D:1 P:3 M:1 G:1 R:1 S:4", t + beat, beat, 'shehnai', 1.0, gain=1.0, pan=-0.1)
    place(buf, strings([SA, SA * 1.26, SA * 1.5, SA * 2], 10), 14, 1.0)
    place(buf, big_drum(3), 19.6, 0.9); place(buf, cymbal(3), 19.6, 0.6)
    place(buf, orch_hit([SA, SA * 1.5, SA * 2, SA * 2.52]), 19.6, 0.9)
    rhythm(buf, 'dha - dha ti dha ge na ka', 20, beat / 2, 14, inst='dholak', gain=0.7)
    melody(buf, "S':2 N:1 D:1 P:2 M:1 G:1 R:1 G:1 S:4", 21.0, beat, 'shehnai', 0.9, gain=0.9)
    place(buf, big_drum(4), 30.0, 1.0); place(buf, orch_hit([SA, SA * 1.5, SA * 2]), 30.0, 0.9); place(buf, cymbal(4), 30, 0.7)
    buf = reverb(buf, 0.3)
    fade = np.linspace(1, 0, int(2.5 * SR)); buf[-len(fade):] *= fade[:, None]
    return buf


def loop_cue(d, build):
    """Build a cue of d seconds whose end crossfades into its start, so the mixer can loop it."""
    xf = 1.5
    buf = np.zeros((int((d + xf) * SR), 2))
    build(buf, d + xf)
    buf = reverb(buf, 0.25)
    n = int(xf * SR)
    head, tail = buf[:n].copy(), buf[-n:]
    w = np.linspace(0, 1, n)[:, None]
    buf[:n] = head * w + tail * (1 - w)
    return buf[:-n]


def cue_morning():
    def b(buf, d):
        place(buf, tanpura(d), 0, 0.7)
        beat = 0.5
        rhythm(buf, 'dha dhin na dha tin na', 0, beat / 1.0, int(d / (6 * beat)) + 1, gain=0.55)
        ph = ["S:0.5 G:0.5 P:0.5 S':0.5 P:0.5 G:0.5", "R:0.5 M:0.5 D:0.5 R':0.5 D:0.5 M:0.5",
              "G:0.5 P:0.5 N:0.5 G':0.5 N:0.5 P:0.5", "S:0.5 G:0.5 P:0.5 S':0.5 G':0.5 S':0.5"]
        t, i = 0.0, 0
        while t < d - 1:
            t = melody(buf, ph[i % 4], t, beat, 'santoor', 0.8, base=SA * 2, gain=0.6, pan=0.25, legato=False)
            i += 1
        melody(buf, "G':2 R':1 S':1 N:2 D:2 P:3 - G:1 M:1 P:2 D:1 P:1 G:3", 3.0, beat, 'bansuri', 0.8, base=SA * 2, gain=0.7, pan=-0.2)
        melody(buf, "P:1 D:1 S':2 R':1 G':1 R':2 S':1 N:1 D:2 P:4", 18.0, beat, 'bansuri', 0.8, base=SA * 2, gain=0.7, pan=-0.2)
    return loop_cue(32.0, b)


def cue_kitchen():
    def b(buf, d):
        beat = 0.34
        rhythm(buf, 'dha ti ta dha ti dha ta ti', 0, beat / 2, int(d / (4 * beat)) + 1, inst='dholak', gain=0.6)
        ph = "S:0.5 G:0.5 P:0.5 G:0.5 R:0.5 M:0.5 D:0.5 M:0.5 G:0.5 P:0.5 N:0.5 P:0.5 S':1 - :1"
        t = 0.0
        while t < d - 1:
            t = melody(buf, ph, t, beat, 'sitar', 0.9, base=SA * 2, gain=0.55, pan=0.2, legato=False)
        melody(buf, "P:1 D:0.5 P:0.5 M:1 G:1 R:0.5 G:0.5 M:1 G:2 - :2 S':1 N:0.5 D:0.5 P:1 M:1 G:1 R:1 S:2", 2.7, beat, 'bansuri', 0.9, base=SA * 2, gain=0.65, pan=-0.2, legato=False)
        melody(buf, "G:0.5 G:0.5 P:1 G:0.5 G:0.5 P:1 D:1 P:1 M:1 G:1 R:3", 14.0, beat, 'bansuri', 0.9, base=SA * 2, gain=0.65, pan=-0.2, legato=False)
    return loop_cue(24.0, b)


def cue_sneaky():
    def b(buf, d):
        beat = 0.4
        notes = "S.:0.5 - :0.5 g.:0.5 - :0.5 m.:0.5 - :0.5 M.:0.5 P.:0.5"
        t = 0.0
        while t < d - 0.5:
            t = melody(buf, notes, t, beat, 'sitar', 1.0, base=SA / 2, gain=0.9, legato=False)
        rhythm(buf, 'ke - ke - ka - ke ke', 0, beat / 2, int(d / (4 * beat)) + 1, gain=0.6)
        melody(buf, "g:0.5 - :1.5 m:0.5 - :1.5 M:0.5 P:0.5 M:0.5 m:0.5 g:2 - :4 r:0.5 - :1.5 S:0.5 - :1.5 n.:0.5 S:0.5 r:0.5 S:0.5 n.:2", 1.6, beat, 'bansuri', 0.8, base=SA * 2, gain=0.55, legato=False)
    return loop_cue(19.2, b)


def cue_tension():
    def b(buf, d):
        place(buf, tanpura(d, SA / 2 * 1.0), 0, 0.6)
        place(buf, strings([SA / 2, SA / 2 * 2 ** (1 / 12)], d, trem=11, bright=1400, attack=1.5), 0, 0.9)
        t = 0.0
        while t < d:
            place(buf, tabla('ge', 0.8), t, 0.9); place(buf, tabla('ge', 0.5), t + 0.28, 0.9)
            t += 1.25
        melody(buf, "r':3 S':1 n:4 - :2 r':2 S':6", 4.0, 0.5, 'sarangi', 0.6, base=SA * 2, gain=0.45)
    return loop_cue(20.0, b)


def cue_drama():
    def b(buf, d):
        place(buf, strings([SA / 2, SA * 0.6, SA * 0.75, SA], d, trem=13, bright=2200, attack=0.3), 0, 1.0)
        beat = 0.45
        rhythm(buf, 'dha - ge dha - ge dha ge', 0, beat / 2, int(d / (4 * beat)) + 1, inst='dholak', gain=0.8)
        melody(buf, "S':1 r':1 S':1 n:1 d:2 P:2 d:1 n:1 S':1 r':1 g':3 r':1 S':4 n:2 d:2 P:4", 1.0, beat, 'sarangi', 0.9, base=SA * 2, gain=0.8)
        for t in np.arange(0, d, beat * 8):
            place(buf, big_drum(2, 50), t, 0.55)
    return loop_cue(21.6, b)


def cue_sad():
    def b(buf, d):
        place(buf, tanpura(d), 0, 0.6)
        place(buf, strings([SA / 2, SA * 0.6, SA * 0.75], d, bright=1600, attack=2.0), 0, 0.8)
        melody(buf, "P:2 d:1 P:1 m:2 g:2 r:3 S:1 g:2 m:1 g:1 r:4 - :1 S:1 r:1 g:1 m:2 P:2 d:1 n:1 d:1 P:1 m:4 g:2 r:2 S:4", 0.5, 0.55, 'sarangi', 0.9, base=SA * 2, gain=0.8, pan=-0.1)
    return loop_cue(26.4, b)


def cue_heroic():
    def b(buf, d):
        beat = 0.36
        rhythm(buf, 'dha - dha ta dha - dha ta', 0, beat / 2, int(d / (4 * beat)) + 1, inst='dholak', gain=0.8)
        place(buf, strings([SA, SA * 1.26, SA * 1.5], d, bright=3500, attack=0.1), 0, 0.8)
        melody(buf, "P.:0.5 S:0.5 G:1 P:2 G:0.5 P:0.5 S':2 - :1 P:0.5 D:0.5 S':1 R':1 S':1 P:1 G:2 S:2", 0.2, beat, 'shehnai', 1.0, base=SA * 2, gain=0.9, legato=False)
        place(buf, orch_hit([SA, SA * 1.26, SA * 1.5]), 0.0, 0.8)
    return loop_cue(11.5, b)


def cue_resolution():
    def b(buf, d):
        place(buf, tanpura(d), 0, 0.6)
        place(buf, strings([SA / 2, SA * 0.63, SA * 0.75, SA], d, bright=2200, attack=1.5), 0, 0.8)
        beat = 0.5
        t = 0.0
        while t < d - 1:
            t = melody(buf, "S:0.5 G:0.5 P:0.5 G:0.5 S:0.5 G:0.5 P:0.5 S':0.5", t, beat, 'santoor', 0.6, base=SA * 2, gain=0.45, pan=0.25, legato=False)
        melody(buf, "G:2 P:1 D:1 P:2 G:2 R:1 G:1 S:4 - :1 G:1 P:1 D:1 S':3 D:1 P:2 G:2 R:4", 2.0, 0.55, 'bansuri', 0.8, base=SA * 2, gain=0.7, pan=-0.2)
    return loop_cue(28.0, b)


def cue_finale():
    def b(buf, d):
        beat = 0.3
        rhythm(buf, 'dha - ta dha - dha ta -', 0, beat / 2, int(d / (4 * beat)) + 1, inst='dholak', gain=0.9)
        rhythm(buf, 'dha ge na ti na ka dhi na', 0, beat / 2, int(d / (4 * beat)) + 1, gain=0.45)
        t = 0.0
        while t < d - 1:
            t = melody(buf, "S:1 G:1 P:1 G:1 M:1 G:1 R:1 S:1", t, beat, 'sitar', 0.8, base=SA * 2, gain=0.45, legato=False)
        melody(buf, "P:1 P:1 D:1 P:1 M:1 G:2 - :1 G:1 M:1 P:1 D:1 S':2 N:1 D:1 P:4 G:1 P:1 S':2 N:1 D:1 P:2 M:1 G:1 S:4", 0.3, beat, 'shehnai', 1.0, base=SA * 2, gain=0.85, legato=False)
        for t in np.arange(0, d, beat * 2):
            clap = bp(noise(0.12), 900, 3500) * np.exp(-T(0.12) / 0.02)
            place(buf, clap, t + beat, 0.25)
    return loop_cue(19.2, b)


def cue_mystery():
    def b(buf, d):
        place(buf, tanpura(d, SA / 2), 0, 0.5)
        place(buf, strings([SA / 2, SA / 2 * 2 ** (6 / 12)], d, trem=0, bright=900, attack=3.0), 0, 0.9)
        for t in (0.5, 8.5, 16.5):
            place(buf, bell(1800, 3.0) * 0.25, t, 0.6)
        melody(buf, "S:2 r:2 M:4 - :2 P:1 d:1 r:4", 3.0, 0.6, 'bansuri', 0.6, base=SA * 2, gain=0.5)
    return loop_cue(24.0, b)


# ---------------------------------------------------------------------------------------------------------------
# effects
# ---------------------------------------------------------------------------------------------------------------


def bell(f=880, d=2.5, ratios=(1, 2.0, 2.76, 5.4, 8.93), amps=(1, 0.5, 0.6, 0.3, 0.15), tau=1.6):
    t = T(d)
    out = np.zeros_like(t)
    for r_, a in zip(ratios, amps):
        for det in (0, 0.0025):
            out += a * np.sin(2 * np.pi * f * r_ * (1 + det) * t) * np.exp(-t / (tau / r_ ** 0.4))
    return out * np.minimum(1, t / 0.001) * 0.3


def sfx_all():
    S = {}
    # puja: the small brass hand bell, rung (a run of strikes), the big temple bell, the conch
    d = 1.6
    pb = np.zeros(int(d * SR))
    for i, t0 in enumerate(np.arange(0, 1.0, 0.11)):
        x = bell(2350 + 30 * (i % 2), 0.9, tau=0.5) * (0.9 - 0.04 * i)
        i0 = int(t0 * SR); pb[i0:i0 + len(x)] += x[:len(pb) - i0]
    S['puja_bell'] = reverb(pb, 0.3)
    S['temple_bell'] = reverb(bell(520, 5.0, tau=3.0), 0.4, decay=1.2)
    t = T(3.2)
    f = 290 * (1 + 0.06 * np.clip(t / 0.4, 0, 1)) * (1 + 0.004 * np.sin(2 * np.pi * 4.5 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    conch = sum(a * np.sin(k * ph) for k, a in enumerate([1, 0.8, 0.5, 0.35, 0.2, 0.1], 1))
    conch = np.tanh(conch * 1.5) + bp(noise(3.2), 600, 2500) * 0.15
    S['shankh'] = reverb(conch * env_adsr(len(t), 0.35, 0.3, 0.8, 0.8), 0.35, decay=1.0)
    # keys: a bunch of small metal pieces knocking
    d = 0.9
    k = np.zeros(int(d * SR))
    for i in range(14):
        x = bell(RNG.uniform(3500, 6500), 0.35, tau=0.1) * RNG.uniform(0.3, 1)
        i0 = int(RNG.uniform(0, 0.45) * SR); k[i0:i0 + len(x)] += x[:len(k) - i0]
    S['keys'] = k
    # sparkle: a little rising run of chimes
    d = 1.8
    s = np.zeros(int(d * SR))
    for i, f0 in enumerate([1568, 1760, 2093, 2349, 2637, 3136, 3520]):
        x = bell(f0 * 2, 1.0, tau=0.4) * 0.5
        i0 = int(i * 0.07 * SR); s[i0:i0 + len(x)] += x[:len(s) - i0]
    S['sparkle'] = reverb(s, 0.5)
    # bangles: glass clinks
    d = 1.0
    s = np.zeros(int(d * SR))
    for i in range(10):
        x = bell(RNG.uniform(2800, 4200), 0.4, ratios=(1, 2.7, 5.1), amps=(1, 0.4, 0.2), tau=0.25) * RNG.uniform(0.4, 1)
        i0 = int(RNG.uniform(0, 0.5) * SR); s[i0:i0 + len(x)] += x[:len(s) - i0]
    S['bangles'] = s
    # kitchen: boiling milk, the pressure cooker's whistle, steel spoon on the pot, a tin lid
    d = 3.0
    s = lp(noise(d), 600) * 0.1
    for i in range(60):
        f0 = RNG.uniform(250, 700); dd = RNG.uniform(0.03, 0.07)
        tt = T(dd)
        x = np.sin(2 * np.pi * f0 * (1 + 2 * tt / dd) * tt) * np.sin(np.pi * tt / dd) * RNG.uniform(0.2, 0.6)
        i0 = int(RNG.uniform(0, d - 0.1) * SR); s[i0:i0 + len(x)] += x
    S['boil'] = s
    d = 2.8
    t = T(d)
    whistle = bp(noise(d), 2300, 3100, 2) * 2.5 + np.sin(2 * np.pi * (2650 + 120 * np.sin(2 * np.pi * 7 * t)) * t) * 0.35
    e = np.clip(t / 0.25, 0, 1) * np.clip((d - t) / 0.5, 0, 1)
    S['cooker_whistle'] = whistle * e + hp(noise(d), 3000) * 0.2 * e
    S['spoon'] = bell(1900, 0.8, ratios=(1, 2.3, 3.9, 6.1), amps=(1, 0.6, 0.4, 0.2), tau=0.3) + bell(700, 0.8, tau=0.2) * 0.3
    t = T(0.4)
    S['tin_open'] = bell(1200, 0.4, ratios=(1, 1.6, 2.9), amps=(1, 0.5, 0.3), tau=0.12) + lp(noise(0.4), 2000) * np.exp(-t / 0.02) * 0.6
    # gulp, throat-clearing ahem, group gasp
    t = T(0.6)
    g = np.zeros_like(t)
    for t0, f0 in ((0.05, 180), (0.3, 140)):
        tt = np.clip(t - t0, 0, None)
        g += np.sin(2 * np.pi * (f0 + 300 * np.exp(-tt / 0.02)) * tt) * np.exp(-tt / 0.06) * (t >= t0)
    S['gulp'] = g
    d = 1.3
    t = T(d)
    a = np.zeros_like(t)
    for t0, f0, dd in ((0.0, 120, 0.35), (0.5, 105, 0.45)):
        tt = T(dd)
        src = np.sign(np.sin(2 * np.pi * f0 * tt)) * 0.3 + noise(dd) * 0.5
        v = bp(src, 300, 900) + bp(src, 1100, 1700) * 0.6
        v *= np.sin(np.pi * tt / dd) ** 0.6
        i0 = int(t0 * SR); a[i0:i0 + len(v)] += v
    S['throat'] = a
    d = 1.0
    t = T(d)
    S['gasp_group'] = (bp(noise(d), 600, 2500) + 0.5 * bp(noise(d), 1500, 4000)) * np.clip(t / 0.25, 0, 1) * np.exp(-np.clip(t - 0.3, 0, None) / 0.2)
    # footsteps on the hall's tiles: a soft one and a heavier one; a tiptoe
    def step(heavy=1.0):
        dd = 0.18
        tt = T(dd)
        return (lp(noise(dd), 900 * heavy) * np.exp(-tt / 0.025) + 0.5 * np.sin(2 * np.pi * 110 * tt) * np.exp(-tt / 0.03)) * heavy
    d = 2.4
    s = np.zeros(int(d * SR))
    for i in range(6):
        x = step(1.0 + 0.1 * RNG.random()); i0 = int(i * 0.38 * SR); s[i0:i0 + len(x)] += x
    S['footsteps'] = s
    S['footstep_one'] = step(0.7)
    s = np.zeros(int(2.0 * SR))
    for i in range(6):
        x = hp(step(0.5), 600) * 0.7; i0 = int(i * 0.32 * SR); s[i0:i0 + len(x)] += x
    S['tiptoe'] = s
    # paper: a page turn, a swish of a label peeled and stuck
    d = 1.0
    t = T(d)
    n = noise(d)
    crack = np.zeros_like(t)
    for i in range(25):
        i0 = int(RNG.uniform(0.05, 0.6) * SR); crack[i0:i0 + 200] += RNG.uniform(-1, 1) * np.exp(-np.arange(200) / 40)
    S['page_turn'] = bp(n, 400, 5000) * np.sin(np.pi * np.clip(t / 0.7, 0, 1)) ** 2 * 0.8 + hp(crack, 1500) * 0.5
    d = 0.7
    t = T(d)
    S['paper_swish'] = bp(noise(d), 1500, 7000) * np.sin(np.pi * t / d) ** 2
    # thunder: a crack and a long rolling rumble
    d = 5.5
    t = T(d)
    crack = hp(noise(d), 1500) * np.exp(-t / 0.08) * 1.5
    rumble = lp(noise(d, 'brown'), 160, 4) * 6 * (np.exp(-t / 1.8)) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 0.7 * t + 1)))
    mid = lp(bp(noise(d), 80, 600), 500) * np.exp(-t / 0.6) * 1.2
    S['thunder'] = reverb(crack + rumble + mid, 0.4, dur=3.0, decay=1.5, lphz=2000)
    # the steel thaali: it hits, rings, bounces and spins down; bowls and spoon with it
    d = 3.2
    s = np.zeros(int(d * SR))
    hits = [0.0, 0.32, 0.56, 0.74, 0.86, 0.95, 1.02, 1.07, 1.11, 1.14]
    for i, t0 in enumerate(hits):
        x = bell(520 + 15 * i, 2.0, ratios=(1, 1.59, 2.14, 2.65, 3.91, 5.2), amps=(1, 0.8, 0.7, 0.5, 0.4, 0.3), tau=1.2) * (1.0 - 0.08 * i)
        x += lp(noise(2.0), 3000) * np.exp(-T(2.0) / 0.01) * 0.8
        i0 = int(t0 * SR); s[i0:i0 + len(x)] += x[:len(s) - i0]
    for t0 in (0.1, 0.25, 0.4):
        x = bell(RNG.uniform(1400, 2200), 1.0, tau=0.4) * 0.5; i0 = int(t0 * SR); s[i0:i0 + len(x)] += x[:len(s) - i0]
    S['thaali_crash'] = reverb(s, 0.3)
    S['whoosh_slow'] = whoosh(1.2, up=False, lo=200, hi=1800) * 0.8
    # doorbell (ding-dong), crickets
    t = T(2.0)
    db = bell(659, 2.0, ratios=(1, 2.0, 3.0), amps=(1, 0.3, 0.1), tau=1.0)
    db2 = bell(523, 1.5, ratios=(1, 2.0, 3.0), amps=(1, 0.3, 0.1), tau=1.0)
    out = np.zeros(int(2.5 * SR)); out[:len(db)] += db; out[int(0.6 * SR):int(0.6 * SR) + len(db2)] += db2
    S['doorbell'] = reverb(out, 0.3)
    d = 8.0
    t = T(d)
    cr = np.zeros_like(t)
    for c0, f0, rate in ((0.0, 4700, 2.1), (0.4, 5100, 1.6), (1.1, 4300, 2.6)):
        gate = (np.sin(2 * np.pi * rate * (t + c0)) > 0.55) * (np.sin(2 * np.pi * 32 * t) > 0)
        cr += np.sin(2 * np.pi * f0 * t) * gate * 0.25
    S['crickets'] = lp(cr, 7000)
    # stings: DHUM-ta-na, the three zoom hits, a whoosh hit, the comic wah-wah, the title hit
    d = 3.0
    s = np.zeros((int(d * SR), 2))
    place(s, big_drum(3, 48, 1.4), 0)
    place(s, orch_hit([SA / 2, SA * 0.6, SA * 0.75, SA]), 0, 1.0)
    place(s, cymbal(2.5), 0, 0.7)
    place(s, tabla('ta', 1.0), 0.42, 1.0); place(s, tabla('na', 1.0), 0.66, 1.0)
    S['sting_dhum'] = reverb(s, 0.35, decay=1.0)
    for i, (f0, w) in enumerate(((52, 0.8), (58, 0.9), (65, 1.1)), 1):
        s = np.zeros((int(1.6 * SR), 2))
        place(s, whoosh(0.25, True, 400, 3000) * 0.6, 0)
        place(s, big_drum(1.6, f0, 1.3) * w, 0.12)
        place(s, orch_hit([SA * (0.5 + 0.06 * i), SA * 0.75, SA], 1.4, 0.8 * w), 0.12)
        place(s, cymbal(1.2), 0.12, 0.3 * w)
        S[f'zoom_hit{i}'] = reverb(s, 0.3)
    s = np.zeros((int(1.6 * SR), 2))
    place(s, whoosh(0.35, True, 300, 4000), 0)
    place(s, big_drum(1.4, 60, 0.9), 0.3)
    place(s, orch_hit([SA * 0.53, SA * 0.8], 1.0, 0.5), 0.3)
    S['whoosh_hit'] = reverb(s, 0.3)
    s = np.zeros((int(2.4 * SR), 2))
    for i, (f0, dd) in enumerate(((hz('P'), 0.35), (hz('M'), 0.35), (hz('m'), 0.35), (hz('G') * 0.94, 1.1))):
        x = wind(f0, dd, 'shehnai', 1.0, vib=7 if i == 3 else 5.5)
        place(s, x, i * 0.38, 1.0)
    S['sting_comic'] = reverb(s, 0.2)
    s = np.zeros((int(3.5 * SR), 2))
    place(s, big_drum(3.5, 45, 1.2), 0); place(s, cymbal(3.5), 0, 0.8)
    place(s, orch_hit([SA, SA * 1.5, SA * 2, SA * 3]), 0, 1.0)
    place(s, bell(1174, 3.0) * 0.6, 0.05, 1.0)
    S['title_hit'] = reverb(s, 0.4)
    return S


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true', help='overwrite files you put in audio/ yourself')
    a = ap.parse_args()
    keep = not a.force
    music = {'title': cue_title, 'morning': cue_morning, 'kitchen': cue_kitchen, 'sneaky': cue_sneaky,
             'tension': cue_tension, 'drama': cue_drama, 'sad': cue_sad, 'heroic': cue_heroic,
             'resolution': cue_resolution, 'finale': cue_finale, 'mystery': cue_mystery}
    marker = os.path.join(ROOT, 'audio', '.generated')
    gen = set(open(marker).read().split()) if os.path.exists(marker) else set()
    made = []
    for name, fn in music.items():
        p = os.path.join(ROOT, 'audio', 'music', name + '.wav')
        if os.path.exists(p) and keep and ('music/' + name) not in gen:
            continue
        save(p, fn(), 0.8); made.append('music/' + name)
        print('music', name)
    for name, x in sfx_all().items():
        p = os.path.join(ROOT, 'audio', 'sfx', name + '.wav')
        if os.path.exists(p) and keep and ('sfx/' + name) not in gen:
            continue
        save(p, x, 0.85); made.append('sfx/' + name)
    print('sfx', len(made) - len([m for m in made if m.startswith('music/')]))
    with open(marker, 'w') as f:
        f.write('\n'.join(sorted(gen | set(made))))


if __name__ == '__main__':
    main()
