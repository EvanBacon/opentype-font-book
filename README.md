# Font Showcase '84 — OpenType Font Book (Mobile & Web)

A Classic Macintosh / Steve Jobs–style OpenType font browser built with Expo (iOS, Android, and Web) showcasing **44 verified "app-in-a-font" OpenType experiments** — syntax highlighters, full Markdown renderers, Wordle, an entire Bible, a Unix shell, chess notation, AI slop detectors, calculators, PII redactors, and games running natively inside OpenType `GSUB`/`GPOS`/`COLR`/`CPAL`/`fvar` tables with zero JavaScript parsers.

Powered by [`expo-geist-mono-highlight`](https://github.com/EvanBacon/geist-mono-highlight-expo) (embedded HarfBuzz 15.2.0 + native WOFF2/Brotli decoding + CSS `font-variation-settings`, `font-palette`, `writing-mode: vertical-lr`, and `text-orientation: sideways` on iOS/Android, and native browser CSS on Web).

## Screenshots (iOS Simulator — Native HarfBuzz + COLR/CPAL)

| Geist Mono Highlight | Geist Markdown (Document Mode) | Wordle Sans |
| :---: | :---: | :---: |
| ![Geist Mono Highlight](assets/screenshots/01-geist-mono-highlight.png) | ![Geist Markdown](assets/screenshots/02-geist-markdown.png) | ![Wordle Sans](assets/screenshots/03-wordle-sans.png) |

| Bible Font (`John 3:16` → Full Verse) | Font Suitcase (44 OpenType Fonts) |
| :---: | :---: |
| ![Bible Font](assets/screenshots/04-bible-font.png) | ![Font Suitcase](assets/screenshots/05-font-suitcase.png) |

## Features

- **Classic 1984 Macintosh UI**: Apple menu bar, pinstriped window frames, square close/zoom boxes, hard drop shadows, Light (System 6 Platinum) & Dark (Graphite) themes, and responsive 2-pane Desktop/Web + compact Mobile Font Suitcase drawer.
- **Live Interactive OpenType Canvas**: Type directly into any font or tap curated presets to trigger each font's OpenType state machine in real time.
- **Steve Jobs Font Controls**: Classic point-size switcher (`12`–`32` pt + `−`/`+`), automatic `CPAL` color palette switcher, and dynamic `fvar` variable-axis controls (`THME`, `MEAS`, `opsz`, `GROW`, `WIND`, `wght`, etc.).
- **Offline Hero Fonts + Full Catalog**: 7 flagship fonts (`Geist Mono Highlight`, `Geist Markdown`, `Wordle Sans`, `Bible Font`, `Shellvetica`, `Chess Mono`, `Slop Sans`) are bundled directly for instant offline mobile rendering, while all 44 fonts are served from `public/fonts/` on Web and loaded on demand over HTTPS on Mobile with native C++ WOFF2 decoding.

## Run Locally

```bash
# Install dependencies & build embedded Expo module
npm install
npx tsc -p packages/expo-geist-mono-highlight/tsconfig.json

# Web (dev server or static export to dist/)
npm run web
npm run export:web

# iOS Simulator
npx expo prebuild --platform ios
npx expo run:ios

# Android Emulator / Device
npx expo prebuild --platform android
npx expo run:android
```

## Catalog (44 Verified OpenType Fonts)

Every font below was audited with `fontTools` and verified end-to-end through the C++17 HarfBuzz 15.2.0 shaper core.

| Font | Author | Category | GSUB Lookups | Features | Size | HarfBuzz Median |
| --- | --- | --- | ---: | --- | ---: | ---: |
| [**Geist Mono Highlight**](https://geist-mono-highlight.vercel.app/) | [@shuding](https://x.com/shuding/status/2135014212271550877) | Code & Docs | 3,603 | COLR v0, 2 CPAL, THME/DPTH | 837 KB | 5.57 ms |
| [**Geist Markdown**](https://geist-markdown.vercel.app/) | [@d2ac__](https://x.com/d2ac__/status/2135783038932205924) | Code & Docs | 2,124 | COLR v0, 2 CPAL, MEAS | 159 KB | 0.17 ms |
| [**Wordle Sans**](https://wordle-sans.vercel.app/) | [@shuding](https://wordle-sans.vercel.app/) | Games & Interactive | 89 | COLR v0, 3 CPAL | 42 KB | 0.07 ms |
| [**Bible Font**](https://biblefont.henry.ink/) | [@left_pad](https://x.com/left_pad/status/2136176771724931358) | Language & Fun | 423 | COLR v0, 1 CPAL, opsz/LANG/wdth | 8.8 MB | 0.00 ms |
| [**Shellvetica**](https://eieio.games/shellvetica/) | [@itseieio](https://eieio.games/shellvetica/) | Games & Interactive | 11,369 | COLR v0, 1 CPAL | 4.3 MB | 0.10 ms |
| [**Chess Mono**](https://aarohmankad.github.io/chess-mono/) | [@AarohMankad](https://x.com/AarohMankad/status/2136209808755962078) | Games & Interactive | 785 | COLR v0, 2 CPAL | 61 KB | 0.78 ms |
| [**Slop Sans**](https://slopsans.context.dev/) | [@contextdev](https://slopsans.context.dev/) | Writing & AI | 295 | COLR v0, 1 CPAL | 709 KB | 0.15 ms |
| [**JetBrains Mono Highlight**](https://unofficial-jetbrains-mono-highlight.vercel.app/) | [@shuding](https://unofficial-jetbrains-mono-highlight.vercel.app/) | Code & Docs | 3,603 | COLR v0, 2 CPAL, THME/DPTH | 826 KB | 6.25 ms |
| [**Mermaid Sans**](https://mermaid-sans.ericclemmons.workers.dev/) | [@ericclemmons](https://x.com/ericclemmons/status/2136537768490582145) | Code & Docs | 3,750 | COLR v0, 4 CPAL | 785 KB | 1.92 ms |
| [**Moonotype**](https://moonotype.jross.dev/) | [@jross](https://moonotype.jross.dev/) | Math & Visual | 5,246 | COLR v0, 2 CPAL | 628 KB | 0.44 ms |
| [**Comic Strip Font**](https://comic-strip-font.ericclemmons.workers.dev/) | [@ericclemmons](https://x.com/ericclemmons/status/2136537768490582145) | Math & Visual | 766 | COLR v0, 2 CPAL | 285 KB | 0.04 ms |
| [**Wire Geist**](https://wire-geist.ericclemmons.workers.dev/) | [@ericclemmons](https://x.com/ericclemmons/status/2136537768490582145) | Code & Docs | 653 | COLR v0, 2 CPAL | 253 KB | 1.35 ms |
| [**Abacus**](https://fonts.arman.wtf/) | [@codingwitharman](https://x.com/codingwitharman/status/2135739477004050832) | Math & Visual | 655 | COLR v0, 1 CPAL | 112 KB | 0.97 ms |
| [**NeuralDigits**](https://fonts.arman.wtf/) | [@codingwitharman](https://x.com/codingwitharman/status/2135739477004050832) | Math & Visual | 88 | COLR v0, 1 CPAL | 122 KB | 0.00 ms |
| [**Blorange**](https://arihantbansal.github.io/blorange/) | [@arihantbansal](https://x.com/arihantbansal/status/2136032734137176543) | Writing & AI | 2,254 | COLR v0, 3 CPAL | 308 KB | 1.48 ms |
| [**Touch Grass Mono**](https://touchgrass.font/) | [@shuding](https://touchgrass.font/) | Math & Visual | 329 | COLR v0, 6 CPAL, GROW/WIND | 242 KB | 0.02 ms |
| [**Cloaked Sans PII**](https://cloaked.com/models/cypher-pii) | [@abhijay_cloaked](https://x.com/abhijay_cloaked/status/2136182321850302904) | Privacy & Redaction | 2,742 | COLR v0, 1 CPAL | 180 KB | 5.89 ms |
| [**PII Mono**](https://inth.com/labs/pii-font) | [@inthlabs](https://inth.com/labs/pii-font) | Privacy & Redaction | 1,176 | COLR v0, 2 CPAL | 746 KB | 0.61 ms |
| [**Mask Mono**](https://maskmono.0x.build/) | [@0xbuild](https://maskmono.0x.build/) | Privacy & Redaction | 353 | GSUB | 96 KB | 0.91 ms |
| [**Cloud Run Cost Mono**](https://cloud-run-cost-mono.web.app/) | [@googlecloud](https://cloud-run-cost-mono.web.app/) | Code & Docs | 895 | COLR v0, 2 CPAL | 174 KB | 0.30 ms |
| [**Hyperfont**](https://github.com/hyperfont) | [@shuding](https://github.com/hyperfont) | Code & Docs | 2,055 | COLR v0, 2 CPAL | 580 KB | 0.17 ms |
| [**Marker**](https://github.com/marker) | [@shuding](https://github.com/marker) | Code & Docs | 174 | COLR v0, 2 CPAL | 311 KB | 0.04 ms |
| [**Emote Mono**](https://emote-mono.sanyam.sh/) | [@sanyampunia](https://x.com/sanyampunia/status/2136100922829013411) | Language & Fun | 201 | COLR v0, 1 CPAL | 117 KB | 0.01 ms |
| [**GameFont**](https://gkurt.com/gamefont) | [@gkurttech](https://x.com/gkurttech/status/2136173009622663205) | Games & Interactive | 1,912 | COLR v0, 1 CPAL | 175 KB | 0.01 ms |
| [**Snake.ttf**](https://areknawo.github.io/snake-ttf/) | [@areknawo](https://areknawo.github.io/snake-ttf/) | Games & Interactive | 342 | GSUB | 150 KB | 0.04 ms |
| [**Fontemon**](https://coderelay.io/fontemon.html) | [@taylor_](https://x.com/taylor_/status/2136123582652588096) | Games & Interactive | 2,914 | GSUB | 986 KB | 0.01 ms |
| [**Hexagone**](https://eieio.games/blog/hexagone) | [@itseieio](https://x.com/itseieio/status/2135776636939472990) | Math & Visual | 519 | GSUB | 69 KB | 0.01 ms |
| [**Kut Mono Swatch**](https://swatch.jeffreyturns.me/) | [@jeffreyturns](https://swatch.jeffreyturns.me/) | Math & Visual | 557 | COLR v0, 2 CPAL | 289 KB | 0.35 ms |
| [**Tokenizer Mono**](https://github.com/tokenizer-mono) | [@shuding](https://github.com/tokenizer-mono) | Writing & AI | 55 | COLR v0, 2 CPAL | 1014 KB | 4.04 ms |
| [**Let's Delve Into This Sans**](https://delvesans.straybug.com/) | [@lookastraybug](https://x.com/lookastraybug/status/2136198347920994633) | Writing & AI | 127 | GSUB | 172 KB | 0.35 ms |
| [**Geist Proof**](https://geist-proof.sam.ink/) | [@samschooler](https://x.com/samschooler/status/2135760960820498847) | Writing & AI | 325 | COLR v0, 2 CPAL | 2.4 MB | 0.51 ms |
| [**Geist Auto**](https://geist-auto.sam.ink/) | [@samschooler](https://geist-auto.sam.ink/) | Writing & AI | 70 | COLR v0, 2 CPAL | 2.1 MB | 0.73 ms |
| [**Sans Spam**](https://danilowoz.com/sans-spam) | [@danilowoz](https://danilowoz.com/sans-spam) | Privacy & Redaction | 6 | COLR v0, 1 CPAL | 141 KB | 0.03 ms |
| [**SFW Sans**](https://sfwsans.com/) | [@shuding](https://sfwsans.com/) | Privacy & Redaction | 107 | COLR v0, 2 CPAL | 148 KB | 0.41 ms |
| [**Childsafe**](https://childsafe.harpaljadeja.com/) | [@harpaljadeja](https://x.com/harpaljadeja/status/2135675508633505969) | Privacy & Redaction | 26 | wght | 210 KB | 0.24 ms |
| [**Geist Meow**](https://geist-meow.dhrv.pw/) | [@0xdhrv](https://x.com/0xdhrv/status/2136167302391599611) | Language & Fun | 447 | wght | 120 KB | 0.22 ms |
| [**Silent Letters**](https://studio.jiiwon.com/silent-letters/) | [@jiiwon](https://studio.jiiwon.com/silent-letters/) | Language & Fun | 56 | COLR v0, 1 CPAL | 61 KB | 0.25 ms |
| [**Millennial Sans**](https://millenial-sans.5x5.studio/) | [@5x5studio](https://millenial-sans.5x5.studio/) | Language & Fun | 87 | GSUB | 111 KB | 0.13 ms |
| [**Sans Claus**](https://sansclaus.gtworkshop.com/) | [@gtworkshop](https://sansclaus.gtworkshop.com/) | Language & Fun | 87 | COLR v0, 1 CPAL | 100 KB | 0.02 ms |
| [**Recall Type**](https://recalltype.com/) | [@shuding](https://recalltype.com/) | Writing & AI | 242 | COLR v0, 1 CPAL | 39 KB | 0.08 ms |
| [**Etymoji**](https://osoleve.github.io/magic-fonts/etymoji/) | [@osoleve](https://osoleve.github.io/magic-fonts/etymoji/) | Language & Fun | 512 | COLR v0, 1 CPAL | 2.3 MB | 0.10 ms |
| [**Color Coded**](https://mixfont.com/experiments/color-coded) | [@ericlu](https://x.com/ericlu/status/2135610173821702576) | Code & Docs | 620 | COLR v0, 1 CPAL | 1.1 MB | 0.29 ms |
| [**Inbox Sans**](https://kbdevs.github.io/font-exploration/) | [@KarstenPalmer](https://x.com/KarstenPalmer/status/2136559638346928475) | Writing & AI | 728 | COLR v0, 1 CPAL | 179 KB | 0.67 ms |
| [**Poetry Kitab**](https://poetrykitab.com/) | [@shuding](https://poetrykitab.com/) | Language & Fun | 582 | COLR v0, 2 CPAL | 131 KB | 0.10 ms |

## License

App code is MIT. Individual OpenType fonts remain the property and license of their respective authors (linked above).
