#!/usr/bin/env python3
"""Mix the episode's soundtrack from build/timeline.json: dialogue (audio/dialogue), the score (audio/music, looped and
crossfaded per cue, ducked under every line) and the effects (audio/sfx). Writes build/mix.wav (48 kHz stereo).

    python tools/mix_audio.py [--music-db -21] [--duck-db 9] [--no-dialogue]
"""
import argparse, json, math, os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
_cache = {}


def load(path):
    """Any audio file -> float32 stereo at 48 kHz (ffmpeg decodes wav, mp3, m4a, ogg, flac ...)."""
    if path in _cache:
        return _cache[path]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    _cache[path] = x
    return x


def rms_db(x):
    """Loudness of the active part (above -50 dB of the peak), in dBFS."""
    m = np.abs(x).max() + 1e-9
    blk = 2400
    n = len(x) // blk
    if n == 0:
        return 20 * math.log10(float(np.sqrt(np.mean(x ** 2))) + 1e-9)
    r = np.sqrt(np.mean(x[:n * blk].reshape(n, blk, 2) ** 2, axis=(1, 2)))
    act = r[r > m * 10 ** (-50 / 20)]
    return 20 * math.log10(float(np.sqrt(np.mean(act ** 2))) + 1e-9) if len(act) else -90


def db(v):
    return 10 ** (v / 20)


def add(buf, x, t, gain=1.0):
    i = int(round(t * SR))
    if i < 0:
        x = x[-i:]; i = 0
    j = min(len(buf), i + len(x))
    if j > i:
        buf[i:j] += x[:j - i] * gain


def sfx_path(name):
    for ext in ('.wav', '.mp3', '.ogg', '.flac', '.m4a'):
        p = os.path.join(ROOT, 'audio', 'sfx', name + ext)
        if os.path.exists(p):
            return p
    return None


SFX_DB = {  # loudness of each effect class relative to dialogue level (dB)
    'sting': -1, 'zoom_hit': -2, 'whoosh': -6, 'thunder': 0, 'thaali_crash': -3, 'footstep': -18, 'tiptoe': -14,
    'cooker_whistle': -8, 'boil': -16, 'crickets': -20, 'page_turn': -10, 'title_hit': -2, 'default': -9,
}


def sfx_gain(name):
    for k, v in SFX_DB.items():
        if name.startswith(k):
            return v
    return SFX_DB['default']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--music-db', type=float, default=-24.0, help='music bed loudness (dialogue sits at -18)')
    ap.add_argument('--duck-db', type=float, default=8.0, help='how far the music dips under a line')
    ap.add_argument('--dialogue-db', type=float, default=-17.0)
    ap.add_argument('--no-dialogue', action='store_true')
    ap.add_argument('--out', default=os.path.join(ROOT, 'build', 'mix.wav'))
    a = ap.parse_args()
    tl = json.load(open(os.path.join(ROOT, 'build', 'timeline.json'), encoding='utf-8'))
    dur = tl['duration']
    N = int(dur * SR) + SR
    music = np.zeros((N, 2), np.float32)
    voice = np.zeros((N, 2), np.float32)
    fx = np.zeros((N, 2), np.float32)

    # ---- the score: each cue from its time until the next, looped, faded in and crossfaded out
    cues = tl['music']
    for i, c in enumerate(cues):
        if c['cue'] == 'stop':
            continue
        p = os.path.join(ROOT, 'audio', 'music', c['cue'] + '.wav')
        if not os.path.exists(p):
            print('missing music cue', c['cue']); continue
        x = load(p)
        g = db(a.music_db - rms_db(x))
        t0 = c['t']
        t1 = cues[i + 1]['t'] if i + 1 < len(cues) else dur
        nxt_fade = cues[i + 1]['fade'] if i + 1 < len(cues) else 2.0
        length = int((t1 - t0 + nxt_fade) * SR)
        reps = int(math.ceil(length / len(x))) + 1
        bed = np.tile(x, (reps, 1))[:length] if c['cue'] != 'title' else np.pad(x, ((0, max(0, length - len(x))), (0, 0)))[:length]
        fin = int(min(c['fade'], 0.05 if c['cue'] == 'title' else c['fade']) * SR)
        if fin:
            bed[:fin] *= np.linspace(0, 1, fin)[:, None]
        fo = int(nxt_fade * SR)
        if fo and fo < len(bed):
            bed[-fo:] *= np.linspace(1, 0, fo)[:, None]
        add(music, bed, t0, g)

    # ---- dialogue, and the ducking envelope (also for estimated lines, so the cut keeps its shape)
    duck = np.ones(N, np.float32)
    for l in tl['lines']:
        s, e = l['start'], l['end']
        i0, i1 = int((s - 0.12) * SR), int((e + 0.25) * SR)
        duck[max(0, i0):i1] = db(-a.duck_db)
        if l['audio'] and not a.no_dialogue:
            x = load(os.path.join(ROOT, l['audio']))
            add(voice, x, s, db(a.dialogue_db - rms_db(x)))
    # smooth the ducking: 120 ms down, 400 ms up
    sm = np.empty_like(duck)
    v = 1.0
    down, up = 1 - math.exp(-1 / (0.12 * SR)), 1 - math.exp(-1 / (0.4 * SR))
    for k in range(0, N, 48):                       # 1 ms steps are smooth enough and fast in Python
        target = duck[k]
        v += (target - v) * (1 - (1 - (down if target < v else up)) ** 48)
        sm[k:k + 48] = v
    music *= sm[:, None]

    # ---- effects
    dl = a.dialogue_db
    for s in tl['sfx']:
        name = s['name']
        if name == 'footsteps_soft':
            p = sfx_path('footstep_one')
            if not p:
                continue
            x = load(p)
            g = db(dl + sfx_gain('footstep') - rms_db(x)) * s['vol']
            n = max(1, int(s.get('dur', 1) / 0.34))
            for k in range(n):
                add(fx, x * (0.8 + 0.4 * ((k * 7919) % 10) / 10), s['t'] + 0.1 + k * 0.34, g)
            continue
        p = sfx_path(name)
        if not p:
            print('missing sfx', name); continue
        x = load(p)
        cls = 'sting' if s.get('sting') or name.startswith('sting') else name
        add(fx, x, s['t'], db(dl + sfx_gain(cls) - rms_db(x)) * s['vol'])

    mix = music + voice + fx
    peak = np.abs(mix).max() + 1e-9
    if peak > 0.97:                                  # gentle limiter: soft-clip only what pokes over
        mix = np.where(np.abs(mix) > 0.8, np.sign(mix) * (0.8 + 0.17 * np.tanh((np.abs(mix) - 0.8) / 0.17)), mix)
    mix = mix[:int(dur * SR)]
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
    have = sum(1 for l in tl['lines'] if l['audio'])
    print(f'mix: {dur:.1f} s, {have}/{len(tl["lines"])} voice files, peak {20 * math.log10(peak):.1f} dBFS -> {os.path.relpath(a.out, ROOT)}')


if __name__ == '__main__':
    main()
