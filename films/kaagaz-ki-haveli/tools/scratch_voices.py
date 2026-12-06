#!/usr/bin/env python3
"""Built-in Hindi voices for every line of the screenplay (offline neural TTS: Kokoro-82M, its Hindi voices).

Each character gets their own voice: a base speaker (or a blend of two), a pitch shift (rubberband), a pace, and a
little processing (the narrator gets a room). The delivery note of each line nudges the pace, the level and, for
crying lines, adds a tremble. Pauses at '...' are real pauses.

Files go to audio/scratch/<ID>.ogg (Opus). Anything you put in audio/dialogue/<ID>.* wins over these, line by line.

    python tools/scratch_voices.py              # all lines that have no scratch file yet
    python tools/scratch_voices.py --force      # redo all
    python tools/scratch_voices.py S3_03 S3_04  # just these

Needs: pip install kokoro-onnx soundfile; the model files kokoro-v1.0.int8.onnx and voices-v1.0.bin (from the
kokoro-onnx GitHub releases) in $KOKORO_DIR (default ~/tts or /home/user/tts).
"""
import csv, os, re, subprocess, sys, tempfile
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'scratch')
LINES = os.path.join(ROOT, 'prompt-pack', 'lines.csv')

# base voice (name or {name: weight}), speed, pitch ratio, extra ffmpeg filter
CAST = {
    'narrator': dict(voice={'hm_omega': 0.7, 'hm_psi': 0.3}, speed=0.9, pitch=0.93,
                     fx='bass=g=3:f=120,aecho=0.85:0.5:38|71:0.14|0.08'),
    'saas':     dict(voice={'hf_beta': 0.8, 'hf_alpha': 0.2}, speed=0.94, pitch=0.9, fx='bass=g=2:f=180'),
    'gauri':    dict(voice='hf_alpha', speed=0.98, pitch=1.04, fx=''),
    'pinky':    dict(voice={'hf_alpha': 0.45, 'hf_beta': 0.55}, speed=1.06, pitch=1.13, fx='treble=g=2:f=4000'),
    'raghav':   dict(voice='hm_psi', speed=1.02, pitch=1.03, fx=''),
    'babuji':   dict(voice='hm_omega', speed=0.9, pitch=0.86, fx='bass=g=2:f=150'),
}

FAST = ('fast', 'quick', 'rapid', 'panicked', 'snapping', 'explosive', 'instant', 'whiny', 'outraged')
SLOW = ('slow', 'weighty', 'grand', 'suspense', 'ceremonial', 'savouring', 'icy', 'pause')
LOUD = ('loud', 'shout', 'roar', 'booming', 'furious', 'commanding', 'explosive', 'big finish')
SOFT = ('whisper', 'soft', 'tiny', 'timid', 'mumbling')
CRY = ('crying', 'sobbing', 'wailing', 'voice breaking', 'tearful')


def kokoro():
    from kokoro_onnx import Kokoro
    for d in (os.environ.get('KOKORO_DIR'), os.path.expanduser('~/tts'), '/home/user/tts'):
        if d and os.path.exists(os.path.join(d, 'kokoro-v1.0.int8.onnx')):
            return Kokoro(os.path.join(d, 'kokoro-v1.0.int8.onnx'), os.path.join(d, 'voices-v1.0.bin'))
    sys.exit('Kokoro model files not found: set KOKORO_DIR')


def style(K, v):
    if isinstance(v, str):
        return v
    return sum(K.get_voice_style(n) * w for n, w in v.items())


def synth(K, text, voice, speed):
    """Synthesize, with real pauses at '...' and short ones at commas inside long lines."""
    parts = [p.strip() for p in re.split(r'\.\.\.|…', text)]
    out, sr = [], 24000
    for i, p in enumerate(parts):
        if not re.search(r'[ऀ-ॿA-Za-z]', p):
            continue
        a, sr = K.create(p, voice=voice, speed=speed, lang='hi')
        a = trim(np.asarray(a, dtype=np.float32), sr)
        out.append(a)
        if i < len(parts) - 1:
            out.append(np.zeros(int(sr * 0.36), np.float32))
    if not out:
        return np.zeros(int(sr * 0.3), np.float32), sr
    return np.concatenate(out), sr


def trim(a, sr, thr=0.012):
    env = np.convolve(np.abs(a), np.ones(240) / 240, 'same')
    idx = np.where(env > thr)[0]
    if not len(idx):
        return a
    s, e = max(0, idx[0] - int(0.03 * sr)), min(len(a), idx[-1] + int(0.08 * sr))
    return a[s:e]


def has(d, words):
    d = d.lower()
    return any(w in d for w in words)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    rows = list(csv.DictReader(open(LINES, encoding='utf-8-sig')))
    if args:
        rows = [r for r in rows if r['id'] in args]
    K = kokoro()
    for r in rows:
        dst = os.path.join(OUT, r['id'] + '.ogg')
        if os.path.exists(dst) and not force and not args:
            continue
        c = CAST[r['character']]
        d = r['delivery']
        speed = c['speed'] * (1.1 if has(d, FAST) else 1) * (0.92 if has(d, SLOW) else 1)
        pitch = c['pitch'] * (1.03 if has(d, LOUD) else 1)
        gain = 2.5 if has(d, LOUD) else (-4.5 if has(d, SOFT) else 0)
        text = r['hindi'].replace('"', '').replace('“', '').replace('”', '')
        a, sr = synth(K, text, style(K, c['voice']), speed)
        with tempfile.TemporaryDirectory() as td:
            src = os.path.join(td, 'a.wav')
            import soundfile as sf
            sf.write(src, a, sr)
            fx = [f'rubberband=pitch={pitch:.3f}:pitchq=quality:formant=shifted', 'highpass=f=70']
            if has(d, CRY):
                fx.append('vibrato=f=6.5:d=0.22')
            if c['fx']:
                fx.append(c['fx'])
            fx += ['acompressor=threshold=-20dB:ratio=3:attack=8:release=120', f'volume={gain}dB',
                   'apad=pad_dur=0.06']
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-af', ','.join(fx), '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '64k', dst],
                           check=True)
        print(f"{r['id']:6s} {r['character']:8s} {len(a) / sr:5.2f}s  {r['roman'][:50]}")


if __name__ == '__main__':
    main()
