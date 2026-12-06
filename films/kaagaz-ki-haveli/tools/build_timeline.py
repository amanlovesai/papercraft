#!/usr/bin/env python3
"""Compile story/script.txt into build/timeline.json: every line, shot, cue and sound with its time.

Line lengths come from the voice files in audio/dialogue/<ID>.(wav|mp3|m4a|ogg|flac) when they exist (measured with
ffprobe, and their loudness per frame becomes the lip flaps), otherwise from an estimate of the Hindi text, with
procedural lip flaps. Re-run it after you add or change voice files; render.py runs it for you.

    python tools/build_timeline.py [--fps 24] [--report]
"""
import argparse, json, math, os, re, shutil, subprocess, sys, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, 'story', 'script.txt')
DIALOGUE = os.path.join(ROOT, 'audio', 'dialogue')
SCRATCH = os.path.join(ROOT, 'audio', 'scratch')     # the built-in voices (tools/scratch_voices.py); yours win
OUT = os.path.join(ROOT, 'build', 'timeline.json')
AUDIO_EXT = ('.wav', '.mp3', '.m4a', '.ogg', '.flac', '.aac', '.opus')

CHARS = ['saas', 'gauri', 'raghav', 'pinky', 'babuji']
BLOCKING = {'zoom3': 1.7, 'title': 4.5, 'wipe': 1.0, 'thaali': 6.6}
ZOOMS_EACH = 0.8
DEFAULT_PRE, DEFAULT_POST = 0.22, 0.32


def find_audio(line_id):
    for d in (DIALOGUE, SCRATCH):
        for ext in AUDIO_EXT:
            p = os.path.join(d, line_id + ext)
            if os.path.exists(p):
                return p
    return None


def probe_duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                         capture_output=True, text=True)
    return float(out.stdout.strip())


def audio_envelope(path, fps):
    """Mouth openness per frame (0..1) from the voice's loudness, with a little attack / release smoothing."""
    import numpy as np
    sr = 16000
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'],
                         capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    hop = sr / fps
    n = max(1, int(math.ceil(len(x) / hop)))
    rms = np.array([math.sqrt(float(np.mean(x[int(i * hop):int((i + 1) * hop)] ** 2)) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms + 1e-9)
    top = np.percentile(db, 95) if n > 4 else db.max()
    v = np.clip((db - (top - 30)) / 26.0, 0, 1)
    out, s = [], 0.0
    for a in v:
        s = s + (a - s) * (0.75 if a > s else 0.45)
        out.append(round(float(s), 3))
    return out


def syllables(text):
    """Rough Hindi syllable count: consonants not followed by a virama, plus independent vowels."""
    t = re.sub(r'[^ऀ-ॿ a-zA-Z]', ' ', text)
    n = 0
    for i, ch in enumerate(t):
        o = ord(ch)
        if 0x0915 <= o <= 0x0939 or o in (0x0958, 0x0959, 0x095A, 0x095B, 0x095C, 0x095D, 0x095E, 0x095F):
            nxt = t[i + 1] if i + 1 < len(t) else ''
            if nxt != '्':
                n += 1
        elif 0x0904 <= o <= 0x0914:
            n += 1
        elif ch.isascii() and ch.lower() in 'aeiouy':
            n += 1
    return max(1, n)


def estimate(text, delivery):
    """Seconds a serial actor takes: ~5.2 syllables a second, plus the dramatic pauses the dots ask for."""
    syl = syllables(text)
    dots = text.count('...') + text.count('…')
    commas = len(re.findall(r'[,।!?]', text))
    slow = 0.85 if re.search(r'slow|weighty|grand|dramatic pause|very slow', delivery, re.I) else 1.0
    fast = 1.15 if re.search(r'fast|quick|panicked', delivery, re.I) else 1.0
    d = 0.35 + syl / (5.2 * slow * fast) + 0.42 * dots + 0.16 * commas
    words = re.findall(r'[\u0900-\u097F]+', text)
    if words and all(w in ('हा', 'ही', 'हो') for w in words):
        d = 0.5 + 0.3 * len(words)                                 # laughs
    return round(d, 2)


def synth_envelope(line_id, text, dur, fps):
    """Lip flaps without a voice file: one open-close per syllable, silent at the dots and commas."""
    rnd = zlib.crc32(line_id.encode()) & 0xffffffff

    def r():
        nonlocal rnd
        rnd = (1103515245 * rnd + 12345) & 0x7fffffff
        return rnd / 0x7fffffff

    chunks = [c for c in re.split(r'\.\.\.|…|[,।!?]', text) if c.strip()]
    weights = [syllables(c) for c in chunks] or [1]
    total = sum(weights)
    n = max(1, int(round(dur * fps)))
    env = [0.0] * n
    gap = 0.22 * (len(chunks) - 1) if len(chunks) > 1 else 0
    speak = max(0.3, dur - 0.15 - gap)
    t = 0.08
    for c, w in zip(chunks, weights):
        span = speak * w / total
        for k in range(w):
            t0 = t + span * k / w
            peak = 0.55 + 0.45 * r()
            length = span / w
            for f in range(int(t0 * fps), min(n, int((t0 + length) * fps) + 1)):
                u = (f / fps - t0) / max(1e-3, length)
                if 0 <= u <= 1:
                    env[f] = max(env[f], peak * math.sin(math.pi * u) ** 0.8)
        t += span + 0.22
    return [round(v, 3) for v in env]


def parse_kv(tokens):
    kv, rest = {}, []
    for tok in tokens:
        if '=' in tok:
            k, v = tok.split('=', 1)
            kv[k] = v
        else:
            rest.append(tok)
    return kv, rest


def parse_pos(s):
    a = [float(v) for v in s.split(',')]
    return [a[0], a[1] if len(a) > 1 else 0.0]


def compile_script(fps=24):
    events, lines, scenes, sfx, music = [], [], [], [], []
    clock = 0.0
    scene = None
    shot = None                       # the current shot {type, subject}
    shot_start = 0.0
    on_stage = set()

    def set_shot(t, typ, subject='', extra=None):
        nonlocal shot, shot_start
        shot = {'type': typ, 'subject': subject}
        shot_start = t
        ev = {'t': round(t, 3), 'type': 'shot', 'shot': typ, 'subject': subject}
        if extra:
            ev.update(extra)
        events.append(ev)

    with open(SCRIPT, encoding='utf-8') as f:
        raw = f.read().splitlines()
    for n, line in enumerate(raw, 1):
        s = line.strip()
        if not s or s.startswith('#'):
            continue
        try:
            if s.startswith('SCENE'):
                kv, rest = parse_kv(s.split()[1:])
                if scene:
                    scene['end'] = round(clock, 3)
                scene = {'id': rest[0], 'set': kv.get('set', 'hall'), 'mood': kv.get('mood', 'day'), 'start': round(clock, 3)}
                scenes.append(scene)
                on_stage = set()
                events.append({'t': round(clock, 3), 'type': 'scene', 'id': scene['id'], 'set': scene['set'], 'mood': scene['mood']})
                continue
            if s.startswith('@'):
                parts = s[1:].split()
                cmd, args = parts[0], parts[1:]
                kv, rest = parse_kv(args)
                t = round(clock, 3)
                if cmd == 'wait':
                    clock += float(rest[0])
                elif cmd == 'cast':
                    for k, v in kv.items():
                        on_stage.add(k)
                        events.append({'t': t, 'type': 'cast', 'char': k, 'pos': parse_pos(v)})
                elif cmd == 'shot':
                    set_shot(clock, rest[0], rest[1] if len(rest) > 1 else '', {k: v for k, v in kv.items()})
                elif cmd == 'sfx':
                    sfx.append({'t': round(clock + float(kv.get('at', 0)), 3), 'name': rest[0], 'vol': float(kv.get('vol', 1))})
                elif cmd == 'sting':
                    sfx.append({'t': t, 'name': 'sting_' + rest[0], 'vol': 1.0, 'sting': True})
                    events.append({'t': t, 'type': 'sting', 'kind': rest[0]})
                elif cmd == 'music':
                    music.append({'t': t, 'cue': rest[0], 'fade': float(kv.get('fade', 1.2))})
                elif cmd in ('emo', 'pose', 'look'):
                    events.append({'t': t, 'type': cmd, 'char': rest[0], 'value': rest[1]})
                elif cmd == 'walk':
                    events.append({'t': t, 'type': 'walk', 'char': rest[0], 'pos': parse_pos(rest[1]), 'dur': float(rest[2])})
                    sfx.append({'t': t, 'name': 'footsteps_soft', 'vol': 0.55, 'dur': float(rest[2])})
                elif cmd == 'enter':
                    on_stage.add(rest[0])
                    events.append({'t': t, 'type': 'enter', 'char': rest[0], 'side': rest[1], 'pos': parse_pos(rest[2]), 'dur': float(rest[3])})
                    sfx.append({'t': t, 'name': 'footsteps_soft', 'vol': 0.6, 'dur': float(rest[3])})
                elif cmd == 'exit':
                    on_stage.discard(rest[0])
                    events.append({'t': t, 'type': 'exit', 'char': rest[0], 'side': rest[1], 'dur': float(rest[2])})
                    sfx.append({'t': t, 'name': 'footsteps_soft', 'vol': 0.6, 'dur': float(rest[2])})
                elif cmd == 'flash':
                    events.append({'t': t, 'type': 'flash'})
                    sfx.append({'t': t, 'name': 'thunder', 'vol': 1.0})
                elif cmd == 'prop':
                    events.append({'t': t, 'type': 'prop', 'name': rest[0], 'state': rest[1]})
                elif cmd == 'zoom3':
                    d = BLOCKING['zoom3']
                    events.append({'t': t, 'type': 'zoom3', 'char': rest[0], 'dur': d})
                    for k in range(3):
                        sfx.append({'t': round(t + k * 0.42, 3), 'name': f'zoom_hit{k + 1}', 'vol': 1.0, 'sting': True})
                    clock += d
                    set_shot(clock, 'close', rest[0])
                elif cmd == 'zooms':
                    who = rest[0].split(',')
                    events.append({'t': t, 'type': 'zooms', 'chars': who, 'each': ZOOMS_EACH})
                    for k in range(len(who)):
                        sfx.append({'t': round(t + k * ZOOMS_EACH, 3), 'name': 'whoosh_hit', 'vol': 0.95, 'sting': True})
                    clock += ZOOMS_EACH * len(who)
                    set_shot(clock, 'close', who[-1])
                elif cmd == 'thaali':
                    d = BLOCKING['thaali']
                    events.append({'t': t, 'type': 'thaali', 'dur': d})
                    for k in range(3):
                        sfx.append({'t': round(t + k * d / 3 + 0.25, 3), 'name': 'whoosh_slow', 'vol': 0.8})
                        sfx.append({'t': round(t + k * d / 3 + 1.55, 3), 'name': 'thaali_crash', 'vol': 1.0 - 0.15 * k})
                    clock += d
                    set_shot(clock, 'close', 'gauri')
                elif cmd == 'title':
                    events.append({'t': t, 'type': 'title', 'kind': rest[0], 'dur': BLOCKING['title']})
                    sfx.append({'t': t, 'name': 'title_hit' if rest[0] != 'end' else 'sting_dhum', 'vol': 0.9})
                    clock += BLOCKING['title']
                elif cmd == 'wipe':
                    events.append({'t': t, 'type': 'wipe', 'dur': BLOCKING['wipe']})
                    sfx.append({'t': t, 'name': 'page_turn', 'vol': 0.9})
                    clock += BLOCKING['wipe']
                else:
                    raise ValueError(f'unknown directive @{cmd}')
                continue
            # dialogue
            fields = [p.strip() for p in s.split('|')]
            head = fields[0].split()
            lid, speaker = head[0], head[1]
            kv, _ = parse_kv(head[2:])
            hindi, roman, english = fields[1], fields[2], fields[3]
            delivery = fields[4] if len(fields) > 4 else ''
            audio = find_audio(lid)
            if audio:
                dur = round(probe_duration(audio), 3)
                env = audio_envelope(audio, fps)
            else:
                dur = estimate(hindi, delivery)
                env = synth_envelope(lid, hindi, dur, fps)
            clock += float(kv.get('pre', DEFAULT_PRE))
            t = round(clock, 3)
            off = kv.get('off') == '1' or speaker == 'narrator'
            if 'shot' in kv:
                typ, _, subj = kv['shot'].partition(':')
                if typ in ('med', 'close', 'ecu') and not subj:
                    subj = speaker
                set_shot(clock - 0.12, typ, subj)
            elif not off and speaker in on_stage and shot is not None:
                featured = shot['subject'].split(',') if shot['subject'] else []
                long_wide = shot['type'].startswith('wide') and clock - shot_start > 4.0
                if (featured and speaker not in featured and shot['type'] not in ('wide', 'wideL', 'wideR')) or long_wide:
                    set_shot(clock - 0.12, 'med', speaker)
            for k in ('emo', 'pose', 'look'):
                if k in kv and not off:
                    events.append({'t': round(t - 0.1, 3), 'type': k, 'char': speaker, 'value': kv[k]})
            lines.append({'id': lid, 'speaker': speaker, 'start': t, 'end': round(t + dur, 3), 'dur': dur,
                          'hindi': hindi, 'roman': roman, 'english': english, 'delivery': delivery, 'off': off,
                          'audio': os.path.relpath(audio, ROOT) if audio else None, 'env': env,
                          'estimated': audio is None})
            events.append({'t': t, 'type': 'line', 'id': lid, 'char': speaker, 'dur': dur, 'off': off})
            clock += dur + float(kv.get('post', DEFAULT_POST))
        except Exception as e:  # noqa
            raise SystemExit(f'script.txt line {n}: {e}\n  {s}')
    clock += 0.6
    if scene:
        scene['end'] = round(clock, 3)
    events.sort(key=lambda e: e['t'])
    return {'fps': fps, 'duration': round(clock, 3), 'chars': CHARS, 'scenes': scenes, 'events': events,
            'lines': lines, 'sfx': sorted(sfx, key=lambda e: e['t']), 'music': music}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fps', type=int, default=24)
    ap.add_argument('--report', action='store_true')
    a = ap.parse_args()
    if not shutil.which('ffprobe'):
        print('note: ffprobe not found; voice files cannot be measured', file=sys.stderr)
    tl = compile_script(a.fps)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(tl, f, ensure_ascii=False)
    have = sum(1 for l in tl['lines'] if not l['estimated'])
    m, s = divmod(tl['duration'], 60)
    print(f'timeline: {len(tl["lines"])} lines ({have} with voice files, {len(tl["lines"]) - have} estimated), '
          f'{len(tl["events"])} events, {len(tl["sfx"])} sounds, {int(m)}:{s:04.1f} long -> {os.path.relpath(OUT, ROOT)}')
    if a.report:
        for sc in tl['scenes']:
            print(f'  {sc["id"]:4} {sc["set"]:9} {sc["start"]:7.1f} - {sc["end"]:7.1f}')


if __name__ == '__main__':
    main()
