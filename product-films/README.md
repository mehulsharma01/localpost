# AI product films: clean video ad style

Inspiration library and playbook for **clean, natural, story-led AI video ads for products**, such as perfume, shoes, jewellery, bags and beauty.

- **No UI, no overlays, no on-screen text.** The film carries the ad.
- **Different from the ads by Mayur reel style** (`adsbymayur/`), which is only for reels that show or teach Meta ads.

Nothing here is generated automatically. Every paid generation needs approval first (see "Workflow").

---

## 1. Inspiration reels (saved 2026-12-19)

| # | Reel | Account | Format | What happens | How it was made (per caption) |
|---|---|---|---|---|---|
| 1 | [DhBwFeNvl7M](https://www.instagram.com/reel/DhBwFeNvl7M/) | ai.elisalun | 90s rom-com moment | Two best friends run into a Christmas sale, arms full of shopping bags. "We said no shopping this month… then everything was on sale." | AI video |
| 2 | [DfGGlF4T_ad](https://www.instagram.com/reel/DfGGlF4T_ad/) | beatle.ai | Horror-comedy | A ghost crawls out of a TV because it can't resist the body wash. "Some products are worth crawling out of the TV for." Opens on a "STEAL PROMPT" product cover. | Seedance in Higgsfield |
| 3 | [Dg6B1K6gouF](https://www.instagram.com/reel/Dg6B1K6gouF/) | jamillia.ai | Festive storytelling | Warm close-up of a model at Christmas, a red handbag in the background, with soft bokeh and a smile. | AI video |
| 4 | [Dg5YTNFRw49](https://www.instagram.com/reel/Dg5YTNFRw49/) | rubashakra | Holiday character | Santa holds a gift box of luxury sneakers: "Sorry Santa, these shoes are mine…" | AI video |
| 5 | [Dfm7sESIRD1](https://www.instagram.com/reel/Dfm7sESIRD1/) | hesamious | **One take, iPhone look** | Someone films her unboxing through a lit window at night. She notices, and the curtain closes. 14 s, one take. | Seedance 2.5. Inputs: model photo + product photos + location images + master prompt |
| 6 | [DgqPZjzIXjz](https://www.instagram.com/reel/DgqPZjzIXjz/) | pesochnitsa.ai | Holiday trend | A model with a branded shopping bag in a Christmas living room, with Santa in an armchair. | Seedance 2.5 with 4 photos: Santa reference, face, outfit, product. 9:16, 15 s |
| 7 | [DhGR7Y4Rg9y](https://www.instagram.com/reel/DhGR7Y4Rg9y/) | aleksiss5 | Quiet luxury mood | Coming home after the Christmas rush: fireplace, stacked candle boxes, a quiet evening. | AI video |
| 8 | [DfxARq3x51w](https://www.instagram.com/reel/DfxARq3x51w/) | hesamious | **Drama/action + macro** | "She ruined the outfit. Wrong move." A fight with slow-motion macro shots of a ring, earrings and a bracelet. 9 cuts in one prompt. | Seedance 2.5 |
| 9 | [Dfpn2aQibhH](https://www.instagram.com/reel/Dfpn2aQibhH/) | barchevskaia.socials | Elevator mirror outfit | Face reference + outfit reference become a confident elevator mirror video. | Higgsfield Genjutsu |
| 10 | [DgKMJPlButH](https://www.instagram.com/reel/DgKMJPlButH/) | picsartpink | **2D animation × real model** | A winter fairy tale: hand-drawn bunnies deliver designer shoes, and a real model steps into the painted world. | AI video |
| 11 | [Dc3qBnzSTim](https://www.instagram.com/reel/Dc3qBnzSTim/) | fnmo.ai | **Surreal scale stunt** | A model in a yellow dress hangs from a crane hook high above a city street, holding a yellow bag. | AI video, labelled "not an official ad, a showcase" |

---

## 2. The formats we can reuse

1. **Lifestyle micro-story (rom-com / cosy moment).** A relatable moment with a punchline caption, such as besties at a sale or coming home to a candle. The product is part of the scene, not pushed. *Reels 1, 3, 7.*
2. **"Worth it" comedy.** Something impossible happens because the product is irresistible. Line: *"Some X are worth Y for."* Use our own twist, not their ghost: for perfume, a portrait leaning out of its painting, a statue stepping off its plinth, or a mannequin leaving the shop window. *Reel 2.*
3. **Seasonal character.** Santa, a holiday trend or a seasonal mascot interacts with the product, and the model wins it. Ride the trend while it's live. *Reels 4, 6.*
4. **Voyeur one-take (iPhone look).** One continuous handheld shot from outside, through a window or across a street. The subject notices the camera at the end. It feels real, not like an ad. *Reel 5.*
5. **Drama + macro.** A tense or funny conflict, with slow-motion macro cuts of the product between beats. Best for jewellery, watches and perfume. *Reel 8.*
6. **Outfit / mirror POV.** Face + outfit references, filmed as a natural mirror or elevator clip. Best for fashion, bags, shoes and sunglasses. *Reel 9.*
7. **Mixed worlds.** A real model inside a hand-drawn or animated world, with animated helpers presenting the product. *Reel 10.*
8. **Surreal scale stunt.** An impossible, poster-worthy image (giant scale, heights, physics), held for a beat. Built to stop the scroll and be shared. *Reel 11.*

## 3. What they have in common

- **A hook in the first second:** movement, a face, or something odd. No logos up front.
- **One clear story beat + a product hero moment,** usually near the end.
- **Natural, not ad-like:** real light, handheld or locked camera, real locations. Photoreal skin and believable physics.
- **Clean frame:** no supers or graphics. The caption carries the words.
- **Inputs:** model face + outfit + product (+ location or character reference) images and one detailed prompt. 9:16, 10–15 s.
- **Growth loop:** "Comment KEYWORD for the prompt" in the caption (reels 2, 5, 8, 9, 10).

## 4. Workflow (always)

1. **Pick a format** from section 2 and write our **own** concept. Never copy a film's character, scene or look, such as a specific horror-film ghost.
2. **Gather references:** model face, outfit sheet, product photo, and optional location. The product must match exactly: shape, colours, cap and label text.
3. **Write the prompt:** a shot-by-shot beat list, camera, light, location, and the exact product description. Add "no on-screen text".
4. **Price it** with `estimate_video_cost` and tell the user the credits. **Generate nothing without approval.**
5. **4-second test first** (Muse, about 4 credits) to check the model and product are accurate. **Every reference image must be attached.** A text-only prompt invents a different person; this cost us 8 credits once.
6. After the test is approved, make the full 10 s or 15 s film (Muse is about 1 credit per second at 720p).
7. Download it, check a frame sheet against the references, then send it.

**Tools:** Higgsfield **Muse Video 2.0** (generate / video_edit; image references; 4–30 s). Seedance (used by most of these reels) and Kling motion control are alternatives.

**Safety filter:** keep outfit wording plain ("red high-neck top", not "latex"). A blocked job is refunded, but it costs a turn.

## 5. Rules

- **Real brands only with permission.** Otherwise use our own or a client's product, or label it "concept ad, not affiliated".
- **AI models are never shown as a client's staff or customers.** No fake reviews, no fake before/afters, no invented numbers.
- **No promises** of sales, growth or "viral" in client-facing copy.
- Don't commit downloaded inspiration media to this public repo. Links only.
