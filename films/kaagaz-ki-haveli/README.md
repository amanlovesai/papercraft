# कागज़ की हवेली · Kaagaz Ki Haveli

**Episode 1: खीर में नमक (Salt in the Kheer).** A saas-bahu family serial in Hindi, made of paper. Every set,
character and prop is a printed card lit like a miniature, filmed through a macro lens.

> It is the new bahu Gauri's *pehli rasoi* (first cooking). Kaushalya Devi, the strict saas, promises her the
> family kangan if the kheer is good. Pinky, the jealous nanad, wanted those kangan and swaps the labels on the sugar
> and salt tins. The only witness is Babuji, who was stealing a laddoo he isn't allowed. Then comes the tasting, the
> thaali falls three times in slow motion, Babuji has to choose between his laddoo and the truth, and on the last
> night a mysterious guest arrives at the haveli's gate... *क्रमशः*

Length: about 6 minutes, 1280×720, 24 fps. 67 dialogue lines, Hindi subtitles with English below.

## The family

| | character | look |
|---|---|---|
| सास | **Kaushalya Devi**, the saas | green saree with the pallu over her head, gold glasses, the house keys |
| बहू | **Gauri**, the new bahu | red saree, sindoor, maang tikka, nath, green and red bangles |
| बेटा | **Raghav**, her husband | sky-blue kurta, puffy hair, thin moustache |
| ननद | **Pinky**, the nanad (villain) | magenta salwar suit, yellow dupatta, ponytail, jhumkas |
| ससुर | **Babuji (Dinanath)**, the sasur | cream kurta, brown vest, bald, white handlebar moustache, round glasses |
| | **Sutradhar**, the narrator | |

Story bible and beat sheet: [`story/STORY.md`](story/STORY.md). Screenplay: [`story/script.txt`](story/script.txt).

## Make the video

```bash
pip install playwright==1.63.0 numpy scipy        # Chromium via `playwright install chromium` if you don't have one
python tools/render.py                            # -> out/kaagaz-ki-haveli-ep01.mp4
```

`render.py` does everything in order:

1. **Score and sound effects** (`tools/gen_audio.py`): 11 music cues on synthesised Indian instruments (sitar,
   santoor, tabla, dholak, shehnai, bansuri, sarangi, tanpura, strings) and about 30 effects: puja bell, shankh,
   bangles, pressure cooker, the *dhum-ta-na* stings, the thaali crash, thunder and others. Generated once, into
   `audio/music` and `audio/sfx`.
2. **Timeline** (`tools/build_timeline.py`): compiles the screenplay against the voice files. Each line takes its
   voice's real length, cuts land on the dialogue, and the lip-sync envelope comes from the audio.
3. **Mix** (`tools/mix_audio.py`): music ducks under every line, effects sit at their levels, and a soft limiter
   catches peaks.
4. **Frames**: `web/index.html` draws any moment of the film as a pure function of time. Several headless
   browsers render the frames in parallel into `build/frames-*/` (cached, so only changed stretches redraw).
5. **Encode**: H.264 and AAC, loudness-normalised to -16 LUFS.

Useful options: `--from 120 --to 150` (a preview of one stretch), `--jobs 4`, `--w 1920 --h 1080`, and `--twos`
(12 drawings a second, the classic cut-out look, half the render time).

## Voices

The episode ships with **built-in voices** for all six characters, so it plays complete as it is. They are made
offline by a Hindi neural TTS (Kokoro-82M), with a different speaker, pitch, pace and processing for each character
(`tools/scratch_voices.py`, output in `audio/scratch/`).

To use better voices, follow the **prompt pack** in [`prompt-pack/PROMPT_PACK.md`](prompt-pack/PROMPT_PACK.md). It
gives a voice-design prompt per character, and each line's Hindi, Roman and English text with a delivery note and
suggested audio tags. `lines.csv` and `voices.json` hold the same for batch tools. Save each line as
`audio/dialogue/<ID>.wav` (or mp3/m4a/ogg/flac) and run `python tools/render.py` again. Your files replace the
built-in ones line by line, and the whole film re-times and re-lip-syncs itself to them.

You can also replace any music cue or effect: put a file with the same name in `audio/music/` or `audio/sfx/`.

## Editing the episode

The screenplay is plain text. Each scene sets its location and light. Directives stage the action (`@cast`,
`@walk`, `@enter`, `@shot`, `@zoom3`, `@zooms`, `@thaali`, `@flash`, `@prop`, `@music`, `@sfx`...), and each
dialogue line carries its emotion, gesture, shot and look. The header of `story/script.txt` documents them all.
Change a line or a shot and run `render.py`.

| file | what it is |
|---|---|
| `web/js/characters.js` | the five puppets: costumes, hair, jewellery, glasses |
| `web/js/puppet.js` | the face rig (15 emotions, 12 mouths, blinks, tears, sweat, blush) and the arm poses |
| `web/js/sets.js` | the haveli exterior (a pop-up that folds out of the page), the hall, the kitchen |
| `web/js/props.js` | newspaper, kangan, laddoo, spoon, the thaali |
| `web/js/director.js` | the film as a function of time: staging, acting, lip-sync, props, camera grammar |
| `web/js/overlay.js` | subtitles, title cards, the page-turn wipe, lightning, the replay strip |
| `web/js/stage.js` | renderer, lights per time of day, the lens (depth of field, grain, vignette) |
| `tools/frames.py` | review stills: `python tools/frames.py OUTDIR 12.5 80 200` |

Built on this repository's papercraft kit (`skills/papercraft`). Fonts: Baloo 2, Yatra One and Rozha One (SIL OFL).
