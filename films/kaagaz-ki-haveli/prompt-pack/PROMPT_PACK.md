# कागज़ की हवेली — Voice Prompt Pack (Episode 1: खीर में नमक)

67 lines, 6 voices. Generate each line as its own audio file, name it exactly as listed (`S1_03.wav`, `.mp3` is fine too) and drop it into `audio/dialogue/`. Then run

```bash
python tools/render.py            # re-times the film to your voices, lip-syncs, mixes, renders
```

Every line's length, the cuts, the lip flaps and the music ducking follow your files automatically: you do not need to hit the target seconds (they are only the placeholder timing of the current cut).

The episode already plays with **built-in voices** (offline Hindi neural TTS, `audio/scratch/`, made by `tools/scratch_voices.py`). Any file you put in `audio/dialogue/` replaces the built-in one for that line only, so you can upgrade the voices one character, or one line, at a time.

## Tips for generating

- **One voice per character**, the same voice for all of that character's lines (consistency matters more than anything). Design it once with the voice prompt below (e.g. ElevenLabs *Voice Design*, or pick a close library voice), save it, then generate every line with it.
- Use a **multilingual / Hindi-capable model** (e.g. ElevenLabs *Multilingual v2* or *v3*). Paste the **Hindi (Devanagari)** text; the Roman line is only for you to check pronunciation.
- Put the **delivery note** in the model's direction / style field if it has one (ElevenLabs v3: prefix with audio tags like `[whispers]`, `[angry]`, `[crying]`, `[laughs]`, `[gasps]`). Suggested tags are given per line.
- Keep 0.1-0.3 s of silence at the start and end at most; trim long tails.
- Mono or stereo, any sample rate: the mixer converts everything.
- Do a few takes of the big ones (S3_03 "नमक!!!", S2_10 evil laugh, S3_12 "रुको!!!", S3_20 crying) and keep the most over-the-top: it is a saas-bahu serial.

## The voices

### Sutradhar (Narrator) — `narrator` (6 lines)

*male, 45-55*

> **Voice design prompt:** Deep, rich, resonant Indian male voice-over artist in his 50s, the classic Hindi TV serial narrator. Slow, weighty, theatrical delivery with long dramatic pauses, warm bass, crisp Hindi diction, studio-quality close microphone, no background noise.

Suggested settings: stability 0.55, similarity 0.8, style exaggeration 0.45, speed 0.9.

### Kaushalya Devi (Maa-ji, the saas) — `saas` (21 lines)

*female, 58-62*

> **Voice design prompt:** Mature Indian woman around 60, the strict matriarch of a joint family in a Hindi TV drama. Deep, regal, commanding alto voice with authority and gravitas; can turn icy, furious or tender. Pure Hindi diction with a slight North Indian (Delhi/UP) flavour, theatrical and expressive, clear studio recording.

Suggested settings: stability 0.4, similarity 0.8, style exaggeration 0.6, speed 0.92.

### Gauri (the new bahu) — `gauri` (12 lines)

*female, 23-26*

> **Voice design prompt:** Young Indian woman in her mid-20s, the sweet and sincere new daughter-in-law of a Hindi TV serial. Soft, warm, melodious voice, gentle and respectful, a little shy, capable of heartfelt crying. Clear standard Hindi, emotional and natural, clean studio recording.

Suggested settings: stability 0.45, similarity 0.8, style exaggeration 0.5, speed 0.95.

### Raghav (the beta) — `raghav` (6 lines)

*male, 27-30*

> **Voice design prompt:** Indian man around 28, a friendly, slightly goofy mama's boy in a Hindi family comedy. Bright, boyish baritone, eager and warm, cracks into nervous stammering under pressure. Natural everyday Hindi, light comic timing, clean studio recording.

Suggested settings: stability 0.45, similarity 0.75, style exaggeration 0.45, speed 1.0.

### Pinky (the scheming nanad) — `pinky` (10 lines)

*female, 20-23*

> **Voice design prompt:** Young Indian woman about 21, the dramatic, scheming younger sister-in-law of a Hindi TV serial. Bright, sharp, slightly nasal and theatrical; switches between fake-sweet, whiny and a hissing villain whisper, with a big over-the-top evil laugh. Modern urban Hindi with a sprinkle of English, clean studio recording.

Suggested settings: stability 0.35, similarity 0.75, style exaggeration 0.7, speed 1.0.

### Babuji / Dinanath (the sasur) — `babuji` (12 lines)

*male, 63-68*

> **Voice design prompt:** Elderly Indian man around 65, a lovable retired grandfather with a sweet tooth in a Hindi family comedy. Gravelly, warm, slightly husky voice; comic, sheepish and mumbling, but able to boom heroically. Old-school Hindi with a North Indian accent, clean studio recording.

Suggested settings: stability 0.45, similarity 0.8, style exaggeration 0.55, speed 0.92.

## Lines, in film order


### Scene S0 — exterior, dawn

**`N_01.wav`** — Sutradhar · ~5.2s

> शहर के बीचों-बीच... एक हवेली है। कागज़ की हवेली।
>
> *Shehar ke beechon-beech... ek haveli hai. Kaagaz ki haveli.*  
> In the heart of the city stands a mansion... a mansion made of paper.

Delivery: Deep dramatic TV voice-over, slow; pause at the dots; weight on "कागज़ की हवेली".

**`N_02.wav`** — Sutradhar · ~5.8s

> जहाँ रिश्ते कागज़ जैसे नाज़ुक हैं... और साज़िशें, उतनी ही तीखी।
>
> *Jahaan rishte kaagaz jaise naazuk hain... aur saazishein, utni hi teekhi.*  
> Where relationships are as fragile as paper... and conspiracies just as sharp.

Delivery: Ominous, a smile in the voice on "साज़िशें".

**`N_03.wav`** — Sutradhar · ~4.6s

> और आज इस हवेली में है... नई बहू की पहली रसोई!
>
> *Aur aaj is haveli mein hai... nayi bahu ki pehli rasoi!*  
> And today, in this mansion... it is the new bride's first cooking!

Delivery: Building excitement, big finish on "पहली रसोई".


### Scene S1 — hall, day

**`S1_01.wav`** — Gauri · ~1.4s

> प्रणाम माँजी।
>
> *Pranaam Maa-ji.*  
> Good morning, Mother. (with respect)

Delivery: Soft, sweet, respectful young woman; gentle smile.  ·  tag: `[cheerful]`

**`S1_02.wav`** — Kaushalya Devi · ~2.0s

> सदा सुहागन रहो, बहू।
>
> *Sada suhaagan raho, bahu.*  
> May you always be blessed, daughter-in-law.

Delivery: Regal matriarch blessing, warm but formal, slow.  ·  tag: `[proud]`

**`S1_03.wav`** — Kaushalya Devi · ~3.5s

> सुनो सब! आज इस घर की नई बहू की पहली रसोई है।
>
> *Suno sab! Aaj is ghar ki nayi bahu ki pehli rasoi hai.*  
> Listen, everyone! Today is the new bride's first cooking in this house.

Delivery: Loud announcement to the whole house, commanding.  ·  tag: `[stern]`

**`S1_04.wav`** — Raghav · ~3.3s

> पहली रसोई? वाह! तो आज कुछ मीठा बनेगा?
>
> *Pehli rasoi? Waah! Toh aaj kuch meetha banega?*  
> First cooking? Wow! So something sweet today?

Delivery: Cheerful, boyish, excited.  ·  tag: `[cheerful]`

**`S1_05.wav`** — Kaushalya Devi · ~5.9s

> मीठा नहीं राघव... खीर! हमारे खानदान की मशहूर केसर-बादाम वाली खीर।
>
> *Meetha nahin Raghav... kheer! Hamaare khaandaan ki mash-hoor kesar-baadaam waali kheer.*  
> Not just sweet, Raghav... kheer! Our family's famous saffron-almond kheer.

Delivery: Proud, savouring each word, a dramatic pause before "खीर".  ·  tag: `[proud]`

**`S1_06.wav`** — Babuji / Dinanath · ~3.2s

> खीर? अहा! मेरे लिए एक बड़ी कटोरी...
>
> *Kheer? Aha! Mere liye ek badi katori...*  
> Kheer? Aha! A big bowl for me...

Delivery: Old man suddenly delighted, greedy and playful, voice rising.  ·  tag: `[cheerful]`

**`S1_07.wav`** — Kaushalya Devi · ~3.5s

> आपके लिए एक चम्मच भी नहीं! शुगर तीन सौ है आपकी!
>
> *Aapke liye ek chammach bhi nahin! Sugar teen sau hai aapki!*  
> Not even a spoon for you! Your sugar is three hundred!

Delivery: Sharp scolding wife, fast and loud.  ·  tag: `[angry]`

**`S1_08.wav`** — Babuji / Dinanath · ~3.8s

> तीन सौ... तो क्या? इंसान जीना छोड़ दे?
>
> *Teen sau... toh kya? Insaan jeena chhod de?*  
> Three hundred... so what? Should a man stop living?

Delivery: Sulky, comic self-pity, mumbling.  ·  tag: `[sad]`

**`S1_09.wav`** — Kaushalya Devi · ~6.9s

> और सुनो... अगर खीर मुझे पसंद आई, तो ये खानदानी कंगन... आज से गौरी के।
>
> *Aur suno... agar kheer mujhe pasand aayi, toh yeh khaandaani kangan... aaj se Gauri ke.*  
> And listen... if I like the kheer, these ancestral bangles... are Gauri's from today.

Delivery: Ceremonial, slow, weighty; a long pause before "आज से गौरी के".  ·  tag: `[proud]`

**`S1_10.wav`** — Pinky · ~4.4s

> क्या?! दादी वाले कंगन?! माँ, वो कंगन तो आपने मुझे देने का वादा किया था!
>
> *Kya?! Daadi waale kangan?! Maa, woh kangan toh aapne mujhe dene ka vaada kiya tha!*  
> What?! Grandma's bangles?! Mom, you promised those bangles to me!

Delivery: Young woman, outraged, whiny and dramatic, almost shrieking.  ·  tag: `[gasps]`

**`S1_11.wav`** — Kaushalya Devi · ~5.8s

> पिंकी... खानदानी कंगन हमेशा घर की बहू के हाथ में जाते हैं। यही रीत है।
>
> *Pinky... khaandaani kangan hamesha ghar ki bahu ke haath mein jaate hain. Yahi reet hai.*  
> Pinky... the family bangles always go to the bride of the house. That is the tradition.

Delivery: Firm, final, calm authority.  ·  tag: `[stern]`

**`S1_12.wav`** — Gauri · ~4.8s

> माँजी, मैं पूरी कोशिश करूँगी। आपका सिर कभी झुकने नहीं दूँगी।
>
> *Maa-ji, main poori koshish karoongi. Aapka sir kabhi jhukne nahin doongi.*  
> Mother, I will try my very best. I will never let your head bow in shame.

Delivery: Earnest, a little nervous, sincere promise.  ·  tag: `[nervous]`

**`S1_13.wav`** — Pinky · ~5.1s

> कोशिश तो तुम करोगी, भाभी... पर खीर बनेगी... मेरी मर्ज़ी से!
>
> *Koshish toh tum karogi, bhabhi... par kheer banegi... meri marzi se!*  
> You will try, sister-in-law... but the kheer will turn out... the way I want!

Delivery: Villain aside to camera: low, scheming whisper that ends in a hiss.  ·  tag: `[whispers]`


### Scene S2 — kitchen, day

**`S2_01.wav`** — Gauri · ~6.0s

> दूध उबल गया, चावल पक गए... अब बस इलायची, केसर... और चीनी!
>
> *Doodh ubal gaya, chaawal pak gaye... ab bas ilaayachi, kesar... aur cheeni!*  
> The milk has boiled, the rice is cooked... now just cardamom, saffron... and sugar!

Delivery: Happy, humming to herself while cooking, ticking off a list.  ·  tag: `[cheerful]`

**`S2_02.wav`** — Raghav · ~6.2s

> हम्म... खुशबू तो बड़ी अच्छी आ रही है। खीर की... या खीर बनाने वाली की?
>
> *Hmm... khushboo toh badi achhi aa rahi hai. Kheer ki... ya kheer banaane waali ki?*  
> Hmm... something smells lovely. The kheer... or the one making it?

Delivery: Romantic, teasing, filmy flirt.  ·  tag: `[cheerful]`

**`S2_03.wav`** — Gauri · ~2.4s

> धत्! माँजी ने सुन लिया तो...
>
> *Dhat! Maa-ji ne sun liya toh...*  
> Stop it! If Mother hears you...

Delivery: Shy giggle, embarrassed, whispering.  ·  tag: `[laughs]`

**`S2_04.wav`** — Kaushalya Devi (off-screen) · ~2.5s

> राघव! कहाँ है तू? मेरा चश्मा ढूँढ!
>
> *Raghav! Kahaan hai tu? Mera chashma dhoondh!*  
> Raghav! Where are you? Find my glasses!

Delivery: Off-screen shout from another room, loud and bossy.

**`S2_05.wav`** — Raghav · ~0.7s

> आया माँ!
>
> *Aaya Maa!*  
> Coming, Mom!

Delivery: Panicked, instant obedience, already running.  ·  tag: `[nervous]`

**`S2_06.wav`** — Gauri · ~3.6s

> अरे! केसर तो पूजा घर में ही रह गया। अभी लाती हूँ।
>
> *Arre! Kesar toh pooja ghar mein hi reh gaya. Abhi laati hoon.*  
> Oh! I left the saffron in the prayer room. I'll get it now.

Delivery: Light, remembering something, quick.

**`S2_07.wav`** — Babuji / Dinanath · ~3.9s

> बस एक लड्डू... डॉक्टर को कौन बताएगा?
>
> *Bas ek laddoo... doctor ko kaun bataayega?*  
> Just one laddoo... who's going to tell the doctor?

Delivery: Conspiratorial whisper to camera, giddy and guilty.  ·  tag: `[whispers]`

**`S2_08.wav`** — Babuji / Dinanath · ~1.9s

> अरे बाप रे! कोई आ रहा है!
>
> *Arre baap re! Koi aa raha hai!*  
> Oh my god! Someone's coming!

Delivery: Panicked whisper, very fast.  ·  tag: `[nervous]`

**`S2_09.wav`** — Pinky · ~6.9s

> चीनी के डिब्बे पे "नमक"... और नमक के डिब्बे पे "चीनी"। अब देखती हूँ भाभी, कंगन कैसे पहनोगी!
>
> *Cheeni ke dibbe pe "namak"... aur namak ke dibbe pe "cheeni". Ab dekhti hoon bhabhi, kangan kaise pehnogi!*  
> "Salt" on the sugar tin... and "sugar" on the salt tin. Now let's see how you wear those bangles, sister-in-law!

Delivery: Gleeful villain whisper, savouring the plan, then sharper.  ·  tag: `[whispers]`

**`S2_10.wav`** — Pinky · ~1.3s

> हा हा हा हा हा!
>
> *Ha ha ha ha ha!*  
> (evil laugh)

Delivery: Classic TV-villain laugh, rising, five beats.  ·  tag: `[laughs]`

**`S2_11.wav`** — Babuji / Dinanath · ~1.8s

> म्म्फ़! पिंकी...?!
>
> *Mmmf! Pinky...?!*  
> (mouth full) Mmmf! Pinky...?!

Delivery: Mouth full of laddoo, muffled shock.  ·  tag: `[gasps]`

**`S2_12.wav`** — Babuji / Dinanath · ~6.9s

> बताऊँ तो लड्डू की चोरी पकड़ी जाएगी... न बताऊँ तो बहू फँस जाएगी... हे भगवान!
>
> *Bataaoon toh laddoo ki chori pakdi jaayegi... na bataaoon toh bahu phans jaayegi... he Bhagwaan!*  
> If I tell, my laddoo theft gets caught... if I don't, the bride is trapped... oh God!

Delivery: Comic dilemma, whiny, ends in a helpless wail.  ·  tag: `[nervous]`

**`S2_13.wav`** — Gauri · ~4.1s

> तीन चम्मच चीनी... और थोड़ा सा प्यार। खीर तैयार!
>
> *Teen chammach cheeni... aur thoda sa pyaar. Kheer taiyaar!*  
> Three spoons of sugar... and a little love. The kheer is ready!

Delivery: Proud, happy, satisfied, sing-song.  ·  tag: `[cheerful]`


### Scene S3 — hall, afternoon

**`N_04.wav`** — Sutradhar · ~3.0s

> और फिर आई... वो घड़ी।
>
> *Aur phir aayi... woh ghadi.*  
> And then came... that moment.

Delivery: Very slow, suspenseful, almost a whisper.

**`S3_01.wav`** — Gauri · ~5.9s

> माँजी, आपकी पहली रसोई की खीर... मेरा मतलब, मेरी पहली रसोई की खीर।
>
> *Maa-ji, aapki pehli rasoi ki kheer... mera matlab, meri pehli rasoi ki kheer.*  
> Mother, your first-cooking kheer... I mean, my first-cooking kheer.

Delivery: Nervous, trips over the words, embarrassed little laugh.  ·  tag: `[laughs]`

**`S3_02.wav`** — Kaushalya Devi · ~4.5s

> देखते हैं बहू... खानदान की इज़्ज़त का स्वाद कैसा है।
>
> *Dekhte hain bahu... khaandaan ki izzat ka swaad kaisa hai.*  
> Let's see, bahu... how the family's honour tastes.

Delivery: Cold, testing, slow and grand.  ·  tag: `[stern]`

**`S3_03.wav`** — Kaushalya Devi · ~1.4s

> थू! ये क्या है?! नमक!!!
>
> *Thoo! Yeh kya hai?! NAMAK!!!*  
> Yuck! What is this?! SALT!!!

Delivery: Spits, then a full-throated furious roar on "नमक".  ·  tag: `[angry]`

**`S3_04.wav`** — Gauri · ~3.9s

> नमक?! नहीं माँजी... मैंने तो चीनी डाली थी!
>
> *Namak?! Nahin Maa-ji... maine toh cheeni daali thi!*  
> Salt?! No, Mother... I put in sugar!

Delivery: Horrified disbelief, voice breaking.  ·  tag: `[gasps]`

**`S3_05.wav`** — Pinky · ~5.1s

> हाय भाभी! पहली ही रसोई में नमक? आपने तो पूरे खानदान की नाक कटवा दी!
>
> *Haaye bhabhi! Pehli hi rasoi mein namak? Aapne toh poore khaandaan ki naak katwa di!*  
> Oh no, sister-in-law! Salt in your very first cooking? You've shamed the whole family!

Delivery: Fake sympathy, sugary-poisonous, theatrical gasp at "हाय".  ·  tag: `[whispers]`

**`S3_06.wav`** — Kaushalya Devi · ~6.5s

> तीन पीढ़ियों से इस घर में खीर बन रही है... आज तक किसी ने ऐसा अपमान नहीं किया!
>
> *Teen peedhiyon se is ghar mein kheer ban rahi hai... aaj tak kisi ne aisa apmaan nahin kiya!*  
> For three generations kheer has been made in this house... no one has ever insulted it like this!

Delivery: Furious, wounded pride, slow burn rising to a shout.  ·  tag: `[angry]`

**`S3_07.wav`** — Raghav · ~3.4s

> माँ... शायद... गलती से...
>
> *Maa... shaayad... galti se...*  
> Mom... maybe... by mistake...

Delivery: Timid, stammering, trying to calm her.  ·  tag: `[nervous]`

**`S3_08.wav`** — Kaushalya Devi · ~2.9s

> चुप रहो राघव! आज तुम बीच में नहीं बोलोगे!
>
> *Chup raho Raghav! Aaj tum beech mein nahin bologe!*  
> Quiet, Raghav! Today you will not interrupt!

Delivery: Snapping, explosive, cutting him off.  ·  tag: `[angry]`

**`S3_09.wav`** — Gauri · ~6.7s

> माँजी, मेरा विश्वास कीजिए... मैंने अपने हाथों से चीनी के डिब्बे से डाली थी...
>
> *Maa-ji, mera vishwaas keejiye... maine apne haathon se cheeni ke dibbe se daali thi...*  
> Mother, please believe me... I put it in with my own hands, from the sugar tin...

Delivery: Crying, sobbing between words, pleading.  ·  tag: `[crying]`

**`S3_10.wav`** — Kaushalya Devi · ~3.3s

> बस! वो कंगन अब इस घर की बहू को नहीं मिलेंगे।
>
> *Bas! Woh kangan ab is ghar ki bahu ko nahin milenge.*  
> Enough! The bride of this house will not get those bangles now.

Delivery: Cold verdict, final, turning away.  ·  tag: `[stern]`

**`S3_11.wav`** — Pinky · ~1.6s

> यस! कंगन तो अब मेरे!
>
> *Yes! Kangan toh ab mere!*  
> Yes! The bangles are mine now!

Delivery: Gleeful whisper to camera, barely containing herself.  ·  tag: `[whispers]`

**`S3_12.wav`** — Babuji / Dinanath · ~1.0s

> रुको!!!
>
> *Ruko!!!*  
> STOP!!!

Delivery: Booming heroic shout, an old man finding his courage.  ·  tag: `[shouting]`

**`S3_13.wav`** — Babuji / Dinanath · ~7.2s

> बहू की कोई गलती नहीं है। मैंने अपनी आँखों से देखा... पिंकी ने डिब्बे बदले थे!
>
> *Bahu ki koi galti nahin hai. Maine apni aankhon se dekha... Pinky ne dibbe badle the!*  
> The bride did nothing wrong. I saw it with my own eyes... Pinky switched the tins!

Delivery: Heroic, slow and grand, pointing; dramatic pause before "पिंकी".  ·  tag: `[shouting]`

**`S3_14.wav`** — Kaushalya Devi · ~0.8s

> पिंकी?!
>
> *Pinky?!*  
> Pinky?!

Delivery: Stunned gasp of a mother.  ·  tag: `[gasps]`

**`S3_15.wav`** — Pinky · ~5.0s

> झूठ! पापा झूठ बोल रहे हैं! ...वैसे पापा, आप रसोई में कर क्या रहे थे?
>
> *Jhooth! Papa jhooth bol rahe hain! ...Waise Papa, aap rasoi mein kar kya rahe the?*  
> Lies! Papa is lying! ...By the way, Papa, what were YOU doing in the kitchen?

Delivery: Panicked denial, then sly counter-attack, slowing down.  ·  tag: `[nervous]`

**`S3_16.wav`** — Babuji / Dinanath · ~4.8s

> मैं...? वो... मैं तो... पानी पीने...
>
> *Main...? Woh... main toh... paani peene...*  
> Me...? Well... I was just... drinking water...

Delivery: Caught, sweating, stammering.  ·  tag: `[nervous]`

**`S3_17.wav`** — Kaushalya Devi · ~4.2s

> पानी? तो आपकी मूँछों पे ये लड्डू का चूरा क्या कर रहा है?
>
> *Paani? Toh aapki moonchhon pe yeh laddoo ka choora kya kar raha hai?*  
> Water? Then what are these laddoo crumbs doing on your moustache?

Delivery: Slow, icy, detective-like suspicion.  ·  tag: `[suspicious]`

**`S3_18.wav`** — Babuji / Dinanath · ~2.4s

> ...एक लड्डू, भाग्यवान। बस एक।
>
> *...Ek laddoo, bhaagyawaan. Bas ek.*  
> ...One laddoo, my dear. Just one.

Delivery: Tiny guilty voice, sheepish, comic.  ·  tag: `[sheepish]`

**`S3_19.wav`** — Kaushalya Devi · ~3.7s

> और तुम पिंकी! सच-सच बताओ... वरना...
>
> *Aur tum Pinky! Sach-sach bataao... varna...*  
> And you, Pinky! Tell the truth... or else...

Delivery: Threatening, low and dangerous.  ·  tag: `[angry]`

**`S3_20.wav`** — Pinky · ~4.2s

> सॉरी माँ! मुझे वो कंगन चाहिए थे... मैंने ही डिब्बे बदले।
>
> *Sorry Maa! Mujhe woh kangan chahiye the... maine hi dibbe badle.*  
> Sorry, Mom! I wanted those bangles... I'm the one who switched the tins.

Delivery: Breaks down wailing, over-the-top serial crying.  ·  tag: `[crying]`


### Scene S4 — hall, evening

**`S4_01.wav`** — Kaushalya Devi · ~5.7s

> गौरी, बेटा... मुझसे भूल हो गई। मैंने बिना सोचे तुम पर इल्ज़ाम लगा दिया।
>
> *Gauri, beta... mujhse bhool ho gayi. Maine bina soche tum par ilzaam laga diya.*  
> Gauri, my child... I made a mistake. I blamed you without thinking.

Delivery: Softened, regretful, gentle — the strict voice melting.  ·  tag: `[sad]`

**`S4_02.wav`** — Gauri · ~4.1s

> माँजी, बड़ों के आशीर्वाद में ही बहू की जीत होती है।
>
> *Maa-ji, badon ke aashirwaad mein hi bahu ki jeet hoti hai.*  
> Mother, a bride's victory lies only in her elders' blessings.

Delivery: Warm, tearful smile, humble.  ·  tag: `[cheerful]`

**`S4_03.wav`** — Kaushalya Devi · ~3.9s

> ये लो... खानदानी कंगन। आज से ये तुम्हारे।
>
> *Yeh lo... khaandaani kangan. Aaj se yeh tumhaare.*  
> Take these... the family bangles. From today they are yours.

Delivery: Proud, loving, ceremonial.  ·  tag: `[proud]`

**`S4_04.wav`** — Kaushalya Devi · ~3.7s

> और पिंकी! एक महीने तक घर के सारे बर्तन तुम धोओगी।
>
> *Aur Pinky! Ek mahine tak ghar ke saare bartan tum dhoogi.*  
> And Pinky! For one month, you will wash all the dishes in the house.

Delivery: Stern but with a hidden smile, sentencing.  ·  tag: `[stern]`

**`S4_05.wav`** — Pinky · ~2.8s

> एक महीना?! माँ... मेरे नाखून!
>
> *Ek mahina?! Maa... mere naakhoon!*  
> A whole month?! Mom... my nails!

Delivery: Comic horror, whining, dramatic.  ·  tag: `[gasps]`

**`S4_06.wav`** — Kaushalya Devi · ~4.1s

> और आप... एक महीने तक लड्डू बंद। सिर्फ़ करेले का जूस।
>
> *Aur aap... ek mahine tak laddoo band. Sirf karele ka juice.*  
> And you... no laddoos for a month. Only bitter-gourd juice.

Delivery: Dry, deadpan, enjoying it a little.  ·  tag: `[stern]`

**`S4_07.wav`** — Babuji / Dinanath · ~4.4s

> करेला?! हे भगवान... सच बोलने की इतनी बड़ी सज़ा!
>
> *Karela?! He Bhagwaan... sach bolne ki itni badi saza!*  
> Bitter gourd?! Oh God... such a big punishment for telling the truth!

Delivery: Comic despair, wailing at the heavens.  ·  tag: `[gasps]`

**`S4_08.wav`** — Raghav · ~3.8s

> तो फिर... खीर दोबारा बने? इस बार सब मिलकर!
>
> *Toh phir... kheer dobaara bane? Is baar sab milkar!*  
> So then... shall we make the kheer again? This time all together!

Delivery: Bright, hopeful, peace-maker.  ·  tag: `[cheerful]`

**`S4_09.wav`** — Gauri · ~4.1s

> हाँ! और इस बार... चीनी मैं ख़ुद चखकर डालूँगी!
>
> *Haan! Aur is baar... cheeni main khud chakhkar daaloongi!*  
> Yes! And this time... I'll taste the sugar myself before I add it!

Delivery: Playful, cheeky, laughing at herself.  ·  tag: `[laughs]`

**`S4_10.wav`** — Kaushalya Devi · ~1.1s

> हा हा हा!
>
> *Ha ha ha!*  
> (laughs)

Delivery: Hearty, warm matriarch laugh.  ·  tag: `[laughs]`

**`S4_11.wav`** — Babuji / Dinanath · ~1.1s

> हो हो हो!
>
> *Ho ho ho!*  
> (laughs)

Delivery: Big belly laugh of an old man.  ·  tag: `[laughs]`

**`S4_12.wav`** — Raghav · ~0.8s

> हा हा!
>
> *Ha ha!*  
> (laughs)

Delivery: Young man's happy laugh.  ·  tag: `[laughs]`

**`S4_13.wav`** — Pinky · ~1.0s

> ही ही ही!
>
> *Hee hee hee!*  
> (giggles)

Delivery: Girlish giggle.  ·  tag: `[laughs]`

**`S4_14.wav`** — Gauri · ~1.1s

> हा हा हा!
>
> *Ha ha ha!*  
> (laughs)

Delivery: Sweet happy laugh.  ·  tag: `[laughs]`


### Scene S5 — exterior, night

**`N_05.wav`** — Sutradhar · ~5.0s

> खीर तो फिर से बन गई... पर क्या पिंकी सच में सुधरेगी?
>
> *Kheer toh phir se ban gayi... par kya Pinky sach mein sudhregi?*  
> The kheer was made again... but will Pinky really change?

Delivery: Slow, teasing, mysterious.

**`S5_01.wav`** — Kaushalya Devi · ~2.1s

> ये... ये तो...!
>
> *Yeh... yeh toh...!*  
> This... this is...!

Delivery: Stunned whisper, breath caught.  ·  tag: `[gasps]`

**`N_06.wav`** — Sutradhar · ~5.6s

> कौन है ये मेहमान? जानने के लिए देखिए... कागज़ की हवेली!
>
> *Kaun hai yeh mehmaan? Jaanne ke liye dekhiye... Kaagaz Ki Haveli!*  
> Who is this guest? To find out, watch... Kaagaz Ki Haveli!

Delivery: Big TV voice-over cliffhanger, grand finish on the title.


## Optional extra vocal sounds

The film already has synthesized effects, but these vocal one-shots make it funnier if you have them. Drop them in `audio/sfx/` with these names and they replace the synthesized ones:

- `gulp.wav` — Maa-ji swallowing a spoon of kheer (1 s)
- `throat.wav` — Babuji clearing his throat dramatically, "ahem ahem" (1.2 s)
- `gasp_group.wav` — a family gasping together (1 s)

