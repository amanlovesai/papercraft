#!/usr/bin/env python3
"""Write the voice prompt pack from the screenplay: prompt-pack/PROMPT_PACK.md, lines.csv, voices.json.

    python tools/make_prompt_pack.py
"""
import csv, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_timeline import compile_script, ROOT  # noqa: E402

OUT = os.path.join(ROOT, 'prompt-pack')

VOICES = {
    'narrator': {
        'name': 'Sutradhar (Narrator)', 'gender': 'male', 'age': '45-55',
        'design': 'Deep, rich, resonant Indian male voice-over artist in his 50s, the classic Hindi TV serial narrator. '
                  'Slow, weighty, theatrical delivery with long dramatic pauses, warm bass, crisp Hindi diction, '
                  'studio-quality close microphone, no background noise.',
        'tts': {'stability': 0.55, 'similarity': 0.8, 'style': 0.45, 'speed': 0.9},
    },
    'saas': {
        'name': 'Kaushalya Devi (Maa-ji, the saas)', 'gender': 'female', 'age': '58-62',
        'design': 'Mature Indian woman around 60, the strict matriarch of a joint family in a Hindi TV drama. Deep, '
                  'regal, commanding alto voice with authority and gravitas; can turn icy, furious or tender. Pure '
                  'Hindi diction with a slight North Indian (Delhi/UP) flavour, theatrical and expressive, clear studio '
                  'recording.',
        'tts': {'stability': 0.4, 'similarity': 0.8, 'style': 0.6, 'speed': 0.92},
    },
    'gauri': {
        'name': 'Gauri (the new bahu)', 'gender': 'female', 'age': '23-26',
        'design': 'Young Indian woman in her mid-20s, the sweet and sincere new daughter-in-law of a Hindi TV serial. '
                  'Soft, warm, melodious voice, gentle and respectful, a little shy, capable of heartfelt crying. '
                  'Clear standard Hindi, emotional and natural, clean studio recording.',
        'tts': {'stability': 0.45, 'similarity': 0.8, 'style': 0.5, 'speed': 0.95},
    },
    'raghav': {
        'name': 'Raghav (the beta)', 'gender': 'male', 'age': '27-30',
        'design': 'Indian man around 28, a friendly, slightly goofy mama\'s boy in a Hindi family comedy. Bright, '
                  'boyish baritone, eager and warm, cracks into nervous stammering under pressure. Natural everyday '
                  'Hindi, light comic timing, clean studio recording.',
        'tts': {'stability': 0.45, 'similarity': 0.75, 'style': 0.45, 'speed': 1.0},
    },
    'pinky': {
        'name': 'Pinky (the scheming nanad)', 'gender': 'female', 'age': '20-23',
        'design': 'Young Indian woman about 21, the dramatic, scheming younger sister-in-law of a Hindi TV serial. '
                  'Bright, sharp, slightly nasal and theatrical; switches between fake-sweet, whiny and a hissing '
                  'villain whisper, with a big over-the-top evil laugh. Modern urban Hindi with a sprinkle of English, '
                  'clean studio recording.',
        'tts': {'stability': 0.35, 'similarity': 0.75, 'style': 0.7, 'speed': 1.0},
    },
    'babuji': {
        'name': 'Babuji / Dinanath (the sasur)', 'gender': 'male', 'age': '63-68',
        'design': 'Elderly Indian man around 65, a lovable retired grandfather with a sweet tooth in a Hindi family '
                  'comedy. Gravelly, warm, slightly husky voice; comic, sheepish and mumbling, but able to boom '
                  'heroically. Old-school Hindi with a North Indian accent, clean studio recording.',
        'tts': {'stability': 0.45, 'similarity': 0.8, 'style': 0.55, 'speed': 0.92},
    },
}

ORDER = ['narrator', 'saas', 'gauri', 'raghav', 'pinky', 'babuji']


def main():
    tl = compile_script(24)
    os.makedirs(OUT, exist_ok=True)
    lines = tl['lines']
    with open(os.path.join(OUT, 'voices.json'), 'w', encoding='utf-8') as f:
        json.dump(VOICES, f, ensure_ascii=False, indent=2)
    with open(os.path.join(OUT, 'lines.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f)
        w.writerow(['file', 'id', 'character', 'voice', 'hindi', 'roman', 'english', 'delivery', 'target_seconds'])
        for l in lines:
            w.writerow([l['id'] + '.wav', l['id'], l['speaker'], VOICES[l['speaker']]['name'], l['hindi'], l['roman'],
                        l['english'], l['delivery'], l['dur']])
    md = []
    md.append('# कागज़ की हवेली — Voice Prompt Pack (Episode 1: खीर में नमक)\n')
    md.append(f'{len(lines)} lines, 6 voices. Generate each line as its own audio file, name it exactly as listed '
              '(`S1_03.wav`, `.mp3` is fine too) and drop it into `audio/dialogue/`. Then run\n\n'
              '```bash\npython tools/render.py            # re-times the film to your voices, lip-syncs, mixes, renders\n```\n\n'
              'Every line\'s length, the cuts, the lip flaps and the music ducking follow your files automatically: '
              'you do not need to hit the target seconds (they are only the placeholder timing of the current cut).\n\n'
              'The episode already plays with **built-in voices** (offline Hindi neural TTS, `audio/scratch/`, made by '
              '`tools/scratch_voices.py`). Any file you put in `audio/dialogue/` replaces the built-in one for that line '
              'only, so you can upgrade the voices one character, or one line, at a time.\n')
    md.append('## Tips for generating\n')
    md.append('- **One voice per character**, the same voice for all of that character\'s lines (consistency matters more '
              'than anything). Design it once with the voice prompt below (e.g. ElevenLabs *Voice Design*, or pick a '
              'close library voice), save it, then generate every line with it.\n'
              '- Use a **multilingual / Hindi-capable model** (e.g. ElevenLabs *Multilingual v2* or *v3*). Paste the '
              '**Hindi (Devanagari)** text; the Roman line is only for you to check pronunciation.\n'
              '- Put the **delivery note** in the model\'s direction / style field if it has one (ElevenLabs v3: '
              'prefix with audio tags like `[whispers]`, `[angry]`, `[crying]`, `[laughs]`, `[gasps]`). Suggested tags '
              'are given per line.\n'
              '- Keep 0.1-0.3 s of silence at the start and end at most; trim long tails.\n'
              '- Mono or stereo, any sample rate: the mixer converts everything.\n'
              '- Do a few takes of the big ones (S3_03 "नमक!!!", S2_10 evil laugh, S3_12 "रुको!!!", S3_20 crying) and keep the most over-the-top: it is a saas-bahu serial.\n')
    md.append('## The voices\n')
    for k in ORDER:
        v = VOICES[k]
        n = sum(1 for l in lines if l['speaker'] == k)
        md.append(f'### {v["name"]} — `{k}` ({n} lines)\n')
        md.append(f'*{v["gender"]}, {v["age"]}*\n')
        md.append(f'> **Voice design prompt:** {v["design"]}\n')
        t = v['tts']
        md.append(f'Suggested settings: stability {t["stability"]}, similarity {t["similarity"]}, style exaggeration '
                  f'{t["style"]}, speed {t["speed"]}.\n')
    md.append('## Lines, in film order\n')
    tag = {'angry': '[angry]', 'shocked': '[gasps]', 'crying': '[crying]', 'evil': '[whispers]', 'sly': '[whispers]',
           'nervous': '[nervous]', 'happy': '[cheerful]', 'sad': '[sad]', 'shy': '[shy]', 'proud': '[proud]',
           'stern': '[stern]', 'determined': '[shouting]', 'suspicious': '[suspicious]', 'sheepish': '[sheepish]'}
    scene = None
    emo_of = {}
    for e in tl['events']:
        if e['type'] == 'emo':
            emo_of.setdefault((e['char'], round(e['t'] + 0.1, 3)), e['value'])
    for l in lines:
        sc = next(s for s in tl['scenes'] if s['start'] <= l['start'] < s['end'])
        if sc['id'] != scene:
            scene = sc['id']
            md.append(f'\n### Scene {scene} — {sc["set"]}, {sc["mood"]}\n')
        emo = emo_of.get((l['speaker'], l['start']), '')
        if 'laugh' in l['delivery'].lower() or 'giggle' in l['delivery'].lower():
            sug = '[laughs]'
        else:
            sug = tag.get(emo, '')
        md.append(f'**`{l["id"]}.wav`** — {VOICES[l["speaker"]]["name"].split(" (")[0]}'
                  f'{" (off-screen)" if l["off"] and l["speaker"] != "narrator" else ""} · ~{l["dur"]:.1f}s\n')
        md.append(f'> {l["hindi"]}\n>\n> *{l["roman"]}*  \n> {l["english"]}\n')
        md.append(f'Delivery: {l["delivery"]}{"  ·  tag: `" + sug + "`" if sug else ""}\n')
    md.append('\n## Optional extra vocal sounds\n')
    md.append('The film already has synthesized effects, but these vocal one-shots make it funnier if you have them. '
              'Drop them in `audio/sfx/` with these names and they replace the synthesized ones:\n\n'
              '- `gulp.wav` — Maa-ji swallowing a spoon of kheer (1 s)\n'
              '- `throat.wav` — Babuji clearing his throat dramatically, "ahem ahem" (1.2 s)\n'
              '- `gasp_group.wav` — a family gasping together (1 s)\n')
    with open(os.path.join(OUT, 'PROMPT_PACK.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')
    print(f'prompt pack: {len(lines)} lines -> prompt-pack/PROMPT_PACK.md, lines.csv, voices.json')


if __name__ == '__main__':
    main()
