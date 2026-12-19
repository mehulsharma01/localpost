# Ads by Mayur: reel style system

The house style for every **ads by Mayur** video. Use it whenever the ask is "create a video for ads by Mayur", and for any video that shows Meta ads or teaches ad-making.

**Scope:** ads by Mayur only. Do **not** use this for Glimsera (studio) or LocalPost.

Reference reels built with this system:
- "8 winning ads any brand can copy"
- "10 shoe video ads that worked"
- "Direct vs indirect ads"

---

## 1. Audience and voice

- **Audience:** UK and US DTC product brands (beauty, pet, shoes, jewellery) and ecommerce agencies.
- **Tone:** useful, not salesy. The value is real ads and real data.
- **Faceless.** Never put a name or the Instagram handle in the video, the last frame included.
- **Every number must be real** and come from a source we can name, such as the Meta Ad Library or a named study.
- **Never promise results** (sales, growth, "viral").
- **One idea per frame.** Short, plain words.
- **Real ads first.** Show the real ad with its brand, a LIVE pill, and its Library ID or start date.

## 2. Workflow (always in this order)

1. Research the real ads (Meta Ad Library) and real numbers.
2. Build the frames as HTML and render **snapshots** (`engine/render.js`). Send a contact sheet for approval. **Do not make the video before the snapshots are approved.**
3. After approval: voiceover, animation, sound, final MP4.
4. Build the lead-magnet doc the last frame promises (see section 8), and check that every item on the kit card is in the doc.
5. Do not generate anything in Higgsfield (or any paid AI tool) without explicit approval.

## 3. Design tokens

| Token | Value | Used for |
|---|---|---|
| Ink | `#0E120D` | dark frames, CTA box, pills |
| Lime | `#B6F07A` | accent words, numbers, rank dots, LIVE |
| Paper | `#F1F6EC` | light text on dark, light cards |
| Pale lime | `#E8FF9E` | kicker pill on sky frames |
| Muted | `#8F9A88` | secondary text, timeline ticks |

**Fonts** (Google Fonts):
- **Plus Jakarta Sans** 800: headlines, letter-spacing about -4px to -6px.
- **Instrument Serif** italic: the second half of a headline ("*with your phone.*", "*in the last 6 months.*"), usually in lime on dark or white on sky.
- **JetBrains Mono** 500: Library IDs, timeline months, small data.

**Canvas:** 1080×1920, 30 fps. Keep text out of the top 110 px and the bottom 300 px (Instagram UI).

## 4. Frame types (templates in `templates/`)

| Template | Use | Look |
|---|---|---|
| `hook_dark_wall.html` | Hook for a list reel | Big white headline with a lime word and a serif line. A tilted wall of real ads fades in from below. |
| `hook_sky_grid.html` | Hook for a comparison reel | Sky background, a grid of real ads, a paper card with the title and DIRECT/INDIRECT chips, and an ink pill line. |
| `ranked_ad.html` | One ad per frame in a ranked list | Blurred ad as the background with a vignette. Lime rank dot, BRAND, LIVE pill. The ad card has a play button and Library ID. A big lime "days live" number and a timeline bar. |
| `pair_direct_indirect.html` | Two ads side by side | Category pill, headline + serif lime word, big serif number. DIRECT (paper) and INDIRECT (lime) tags, IMAGE AD / VIDEO badges, days live. |
| `cta_kit_sky.html` | Last frame, always | Sky background, the "WHAT I DIDN'T SHOW" kicker, headline + serif line. A white kit card, tilted -2°, lists 3 items: item 1 clear, items 2–3 blurred, with a lime lock. Ink box: "Comment **KEYWORD**" / "and I'll send it to you." |

- **Rhythm:** the hook and CTA use the **sky** background; the frames in the middle are **dark**.
- **Images:** replace `assets/ad-N.jpg` with the real ad images. Keep the sky at `assets/sky.jpg` (cropped from the LocalPost Pexels sky photo).

## 5. Motion (`engine/anim2.js`, `engine/anim3.js`)

- **Seekable animation:** every frame uses the Web Animations API and exposes `window.seek(t)`, so the renderer can screenshot each 1/30 s.
- **Entrances:** the headline rises in with a clip reveal. Cards slide up with a slight tilt, and pills pop with a spring.
- **Counters** ("days live") count up with an ease-out.
- **Video ads play inside their cards** by swapping pre-extracted frames (`../clips/<id>/001.jpg …`).
- **Cuts land on the voice:** each frame starts as its word starts. Use the word timestamps from the voiceover.
- **Renderers:**
  - `node engine/animrender2.js <framesDir> <outDir> name:dur,...` uses `anim2.js` in `<framesDir>`.
  - `node engine/animrender3.js <outDir> engine/anim3.js <startIdx> /abs/file.html:dur ...`
- **Encode:** `ffmpeg -framerate 30 -i out/%05d.jpg -i vo.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart reel.mp4`

## 6. Voice and sound

- **Voice:** ElevenLabs, model `eleven_v4`, voice **Gaston** (`0mJVOspaTuBVkPCureHP`). The voice says the hook, then only the name of each item, then "Comment KEYWORD …".
- **Pace:** the same for every reel. Speed the raw voice with `atempo` to about **5 words per second of speech**: about 1.17× for reel 1, 1.21× for reel 2 and 1.14× for reel 3. Never 1.4× (too fast) or 1.0× (too slow).
- **Sound effects:** soft only, made with `engine/sfx.py`.
  - A soft pop 0.11 s before each cut.
  - A low soft hit on the #1 reveal.
  - A quiet two-note chime just before the comment screen.
  - No whooshes, no hiss, nothing on top of the words.

## 7. Captions (for the Instagram algorithm)

- The first line names the topic in searchable words: "Meta ad formats", "ecommerce brands", "shoe video ads".
- Then: who it's for, where the data comes from, a short list of the items, and "Comment KEYWORD and I'll DM you …".
- Use 5 hashtags or fewer, all about the niche (`#metaads #adcreative #dtcbrand …`).
- Add the reel title as alt text, pin a comment with the keyword, and reply to every keyword comment within the first hour.

## 8. The DM kit (lead magnet)

- Make a Google Doc in the same style: an ink cover with a lime eyebrow, a lime "Start here" box, and paper cards with the real ad image, rank pill, stat and link. Fill-in templates go in bordered boxes in mono type.
- Build it as HTML and upload it with conversion to Google Docs. Data-URI images are kept.
- Every item on the CTA kit card must be in the doc.
- Every ad links to the Meta Ad Library: `https://www.facebook.com/ads/library/?id=<ID>`.
