export type FontCategory =
  | 'Code & Docs'
  | 'Games & Interactive'
  | 'Writing & AI'
  | 'Privacy & Redaction'
  | 'Math & Visual'
  | 'Language & Fun';

export type FilterChipId = 'All' | 'Featured' | FontCategory;

export interface FilterChip {
  id: FilterChipId;
  label: string;
}

export const FILTER_CHIPS: FilterChip[] = [
  { id: 'All', label: 'All' },
  { id: 'Featured', label: '★ Featured' },
  { id: 'Code & Docs', label: 'Code & Docs' },
  { id: 'Games & Interactive', label: 'Games' },
  { id: 'Writing & AI', label: 'Writing & AI' },
  { id: 'Privacy & Redaction', label: 'Privacy' },
  { id: 'Math & Visual', label: 'Math & Visual' },
  { id: 'Language & Fun', label: 'Language' },
];

export interface FontAxisMeta {
  tag: string;
  min: number;
  default: number;
  max: number;
}

export interface FontPreset {
  label: string;
  text: string;
}

export interface FontEntry {
  id: string;
  name: string;
  fontFile: string;
  authorName: string;
  authorHandle: string;
  xUrl: string;
  demoUrl: string;
  tagline: string;
  category: FontCategory;
  featured: boolean;
  bundled: boolean;
  inputMode: 'inline' | 'staged';
  inputPlaceholder?: string;
  wordWrap?: boolean;
  defaultSize: number;
  fontKerning: 'auto' | 'normal' | 'none';
  writingMode: 'horizontal-tb' | 'vertical-lr' | 'vertical-rl';
  textOrientation: 'mixed' | 'upright' | 'sideways';
  preprocess: 'geist-markdown' | null;
  defaultVariations: Record<string, number>;
  axisLabels: Record<string, Record<string, string>>;
  presets: FontPreset[];
  stats: {
    sizeBytes: number;
    glyphCount: number;
    upem: number;
    gsubLookups: number;
    gposLookups: number;
    colrVersion: number | null;
    cpalPalettes: number;
    fvarAxes: FontAxisMeta[];
    shapeMs: number;
  };
}

export const CATEGORIES: ('All' | FontCategory)[] = [
  'All',
  'Code & Docs',
  'Games & Interactive',
  'Writing & AI',
  'Privacy & Redaction',
  'Math & Visual',
  'Language & Fun',
];

export const FONT_CATALOG: FontEntry[] = [
  {
    "id": "geist-mono-highlight",
    "name": "Geist Mono Highlight",
    "fontFile": "geist-mono-highlight.woff2",
    "authorName": "Shu Ding",
    "authorHandle": "shuding",
    "xUrl": "https://x.com/shuding/status/2135014212271550877",
    "demoUrl": "https://geist-mono-highlight.vercel.app/",
    "tagline": "Language-agnostic syntax highlighting inside a single OpenType color font with 6 themes and zero JavaScript.",
    "category": "Code & Docs",
    "featured": true,
    "bundled": true,
    "defaultSize": 15,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {
      "THME": 1
    },
    "axisLabels": {
      "THME": {
        "0": "Off",
        "1": "Vercel",
        "2": "Dracula",
        "3": "One Dark",
        "4": "Monokai",
        "5": "Tokyo Night",
        "6": "Mono"
      }
    },
    "presets": [
      {
        "label": "JavaScript",
        "text": "async function shape(font, text) {\n  // Zero-JS OpenType lexer\n  const tokens = [42, true, null];\n  return `Shaped ${text.length} chars`;\n}"
      },
      {
        "label": "Block Comment",
        "text": "/* Cross-line block comment\n * highlighted by GSUB rlig\n * across newlines! */\nconst pi = 3.14159;\nconsole.log('Hello', pi);"
      },
      {
        "label": "Python",
        "text": "def fib(n: int) -> int:\n    # Pure OpenType highlighting\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)"
      }
    ],
    "stats": {
      "sizeBytes": 857216,
      "glyphCount": 49563,
      "upem": 1000,
      "gsubLookups": 3603,
      "gposLookups": 129,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [
        {
          "tag": "THME",
          "min": 0,
          "default": 1,
          "max": 6
        },
        {
          "tag": "DPTH",
          "min": 0,
          "default": 0,
          "max": 100
        }
      ],
      "shapeMs": 5.57
    },
    "inputMode": "inline"
  },
  {
    "id": "geist-markdown",
    "name": "Geist Markdown",
    "fontFile": "geist-markdown.woff2",
    "authorName": "d2ac",
    "authorHandle": "d2ac__",
    "xUrl": "https://x.com/d2ac__/status/2135783038932205924",
    "demoUrl": "https://geist-markdown.vercel.app/",
    "tagline": "Full Markdown renderer in an OpenType font: headings, inline code chips, blockquotes, checkboxes, and tables.",
    "category": "Code & Docs",
    "featured": true,
    "bundled": true,
    "defaultSize": 14,
    "fontKerning": "none",
    "writingMode": "vertical-lr",
    "textOrientation": "sideways",
    "preprocess": "geist-markdown",
    "defaultVariations": {
      "MEAS": 36
    },
    "axisLabels": {},
    "presets": [
      {
        "label": "Document",
        "text": "# Geist Markdown\n\nA **full Markdown renderer** inside a single font.\n\n- [x] Headings & `inline code`\n- [x] Blockquotes & lists\n- [ ] JavaScript parser\n\n> Zero JS, pure GSUB + GPOS."
      },
      {
        "label": "Table & Code",
        "text": "## Specs\n\n| Feature | Value |\n| --- | --- |\n| GSUB | 2,124 |\n| Size | 159 KB |\n\n```ts\nconst md = true;\n```"
      }
    ],
    "stats": {
      "sizeBytes": 162892,
      "glyphCount": 17670,
      "upem": 500,
      "gsubLookups": 2124,
      "gposLookups": 2,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [
        {
          "tag": "MEAS",
          "min": 0,
          "default": 0,
          "max": 64
        }
      ],
      "shapeMs": 0.17
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type Markdown (# Heading, **bold**, `code`)..."
  },
  {
    "id": "wordle-sans",
    "name": "Wordle Sans",
    "fontFile": "wordle-sans.woff2",
    "authorName": "Wordle Sans",
    "authorHandle": "shuding",
    "xUrl": "https://wordle-sans.vercel.app/",
    "demoUrl": "https://wordle-sans.vercel.app/",
    "tagline": "A color font that plays Wordle — type 5-letter guesses and watch green, yellow, and gray tiles score live.",
    "category": "Games & Interactive",
    "featured": true,
    "bundled": true,
    "defaultSize": 28,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Guesses",
        "text": "CRANE\nSLATE\nAUDIO\nSTARE"
      },
      {
        "label": "Five Words",
        "text": "HELLO\nWORLD\nFONTS\nMAGIC"
      }
    ],
    "stats": {
      "sizeBytes": 42564,
      "glyphCount": 778,
      "upem": 1000,
      "gsubLookups": 89,
      "gposLookups": 4,
      "colrVersion": 0,
      "cpalPalettes": 3,
      "fvarAxes": [],
      "shapeMs": 0.07
    },
    "inputMode": "inline"
  },
  {
    "id": "bible-font",
    "name": "Bible Font",
    "fontFile": "bible-font.otf",
    "authorName": "Henry",
    "authorHandle": "left_pad",
    "xUrl": "https://x.com/left_pad/status/2136176771724931358",
    "demoUrl": "https://biblefont.henry.ink/",
    "tagline": "An entire Bible embedded in a font. Type a verse reference like John 3:16 at large opsz and the verse unfolds.",
    "category": "Language & Fun",
    "featured": true,
    "bundled": true,
    "defaultSize": 52,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {
      "opsz": 72,
      "LANG": 0,
      "wdth": 100
    },
    "axisLabels": {},
    "presets": [
      {
        "label": "John 3:16",
        "text": "John 3:16"
      },
      {
        "label": "Genesis 1:1",
        "text": "Genesis 1:1\nPsalm 23:1"
      },
      {
        "label": "Luke 2:11",
        "text": "This font knows Luke 2:11 by heart."
      }
    ],
    "stats": {
      "sizeBytes": 9215996,
      "glyphCount": 63532,
      "upem": 1000,
      "gsubLookups": 423,
      "gposLookups": 7,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [
        {
          "tag": "opsz",
          "min": 12,
          "default": 12,
          "max": 144
        },
        {
          "tag": "LANG",
          "min": 0,
          "default": 0,
          "max": 1
        },
        {
          "tag": "wdth",
          "min": 100,
          "default": 100,
          "max": 200
        }
      ],
      "shapeMs": 0
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type a verse like John 3:16 or Luke 2:11..."
  },
  {
    "id": "shellvetica",
    "name": "Shellvetica",
    "fontFile": "shellvetica.ttf",
    "authorName": "Nolen Royalty",
    "authorHandle": "itseieio",
    "xUrl": "https://eieio.games/shellvetica/",
    "demoUrl": "https://eieio.games/shellvetica/",
    "tagline": "A working Unix shell inside a font with 11,369 GSUB lookups — type commands and see output shaped by OpenType.",
    "category": "Games & Interactive",
    "featured": true,
    "bundled": true,
    "defaultSize": 22,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Commands",
        "text": "help\nls\npwd"
      },
      {
        "label": "Explore",
        "text": "whoami\necho hello"
      }
    ],
    "stats": {
      "sizeBytes": 4530956,
      "glyphCount": 44467,
      "upem": 264,
      "gsubLookups": 11369,
      "gposLookups": 64,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.1
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type a command like ls, help, pwd..."
  },
  {
    "id": "chess-mono",
    "name": "Chess Mono",
    "fontFile": "chess-mono.woff2",
    "authorName": "Aaroh Mankad",
    "authorHandle": "AarohMankad",
    "xUrl": "https://x.com/AarohMankad/status/2136209808755962078",
    "demoUrl": "https://aarohmankad.github.io/chess-mono/",
    "tagline": "Highlights and annotates chess PGN notation with color-coded pieces, captures, checks, and evaluations.",
    "category": "Games & Interactive",
    "featured": true,
    "bundled": true,
    "defaultSize": 22,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Immortal Game",
        "text": "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6\n4. Ba4 Nf6 5. O-O Be7 6. Re1 b5\n7. Bb3 d6 8. c3 O-O 9. h3 Na5"
      },
      {
        "label": "Scholar's Mate",
        "text": "1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0"
      }
    ],
    "stats": {
      "sizeBytes": 62128,
      "glyphCount": 6989,
      "upem": 1000,
      "gsubLookups": 785,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.78
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type chess moves like 1. e4 e5 2. Nf3..."
  },
  {
    "id": "slop-sans",
    "name": "Slop Sans",
    "fontFile": "slop-sans.woff2",
    "authorName": "Context",
    "authorHandle": "contextdev",
    "xUrl": "https://slopsans.context.dev/",
    "demoUrl": "https://slopsans.context.dev/",
    "tagline": "Automatically spots and highlights overused AI writing clichés like delve, tapestry, and seamless in real time.",
    "category": "Writing & AI",
    "featured": true,
    "bundled": true,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "AI Clichés",
        "text": "Let's delve into this rich tapestry of seamless synergy. In today's fast-paced digital landscape, it is crucial to foster holistic innovation and leverage cutting-edge paradigms."
      },
      {
        "label": "Clean vs Slop",
        "text": "Good writing is direct and clear. Bad writing leverages paradigm shifts to unlock transformative value across dynamic ecosystems."
      }
    ],
    "stats": {
      "sizeBytes": 726188,
      "glyphCount": 3413,
      "upem": 2048,
      "gsubLookups": 295,
      "gposLookups": 890,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.15
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "jetbrains-mono-highlight",
    "name": "JetBrains Mono Highlight",
    "fontFile": "jetbrains-mono-highlight.woff2",
    "authorName": "Community Port",
    "authorHandle": "shuding",
    "xUrl": "https://unofficial-jetbrains-mono-highlight.vercel.app/",
    "demoUrl": "https://unofficial-jetbrains-mono-highlight.vercel.app/",
    "tagline": "Unofficial JetBrains Mono port of the 3,603-lookup OpenType syntax highlighter with 6 variable THME themes.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 15,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {
      "THME": 2
    },
    "axisLabels": {
      "THME": {
        "0": "Off",
        "1": "Vercel",
        "2": "Dracula",
        "3": "One Dark",
        "4": "Monokai",
        "5": "Tokyo Night",
        "6": "Mono"
      }
    },
    "presets": [
      {
        "label": "Rust",
        "text": "fn main() {\n    let nums = vec![1, 2, 3, 4];\n    // Pure OpenType syntax highlighting\n    println!(\"sum = {}\", nums.iter().sum::<i32>());\n}"
      },
      {
        "label": "SQL",
        "text": "SELECT id, name, stars\nFROM fonts\nWHERE colr = true\nORDER BY stars DESC;"
      }
    ],
    "stats": {
      "sizeBytes": 846128,
      "glyphCount": 49563,
      "upem": 1000,
      "gsubLookups": 3603,
      "gposLookups": 129,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [
        {
          "tag": "THME",
          "min": 0,
          "default": 1,
          "max": 6
        },
        {
          "tag": "DPTH",
          "min": 0,
          "default": 0,
          "max": 100
        }
      ],
      "shapeMs": 6.25
    },
    "inputMode": "inline"
  },
  {
    "id": "mermaid-sans",
    "name": "Mermaid Sans",
    "fontFile": "mermaid-sans.woff2",
    "authorName": "Eric Clemmons",
    "authorHandle": "ericclemmons",
    "xUrl": "https://x.com/ericclemmons/status/2136537768490582145",
    "demoUrl": "https://mermaid-sans.ericclemmons.workers.dev/",
    "tagline": "A font with 3,750 GSUB lookups and 4 color palettes that renders Mermaid-style diagrams and flow arrows.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Flowchart",
        "text": "graph LR\n  A[Input] --> B{HarfBuzz}\n  B -->|COLR| C[Pixels]\n  B -->|GSUB| D[Glyphs]"
      },
      {
        "label": "Sequence",
        "text": "User -> App: Type text\nApp -> Font: Shape GSUB\nFont --> User: Color glyphs"
      }
    ],
    "stats": {
      "sizeBytes": 803696,
      "glyphCount": 65083,
      "upem": 500,
      "gsubLookups": 3750,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 4,
      "fvarAxes": [],
      "shapeMs": 1.92
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type Mermaid syntax (graph LR, A --> B)..."
  },
  {
    "id": "moonotype",
    "name": "Moonotype",
    "fontFile": "moonotype.woff2",
    "authorName": "J. Ross",
    "authorHandle": "jross",
    "xUrl": "https://moonotype.jross.dev/",
    "demoUrl": "https://moonotype.jross.dev/",
    "tagline": "5,246 GSUB lookups packing a full moon-phase & typographic system inside an OpenType color font.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 22,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Sample",
        "text": "2026-12-25\nFull Moon · New Moon\n0123456789"
      }
    ],
    "stats": {
      "sizeBytes": 643060,
      "glyphCount": 65144,
      "upem": 1000,
      "gsubLookups": 5246,
      "gposLookups": 2,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.44
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type dates or lunar phases..."
  },
  {
    "id": "comic-strip-font",
    "name": "Comic Strip Font",
    "fontFile": "comic-strip-font.woff2",
    "authorName": "Eric Clemmons",
    "authorHandle": "ericclemmons",
    "xUrl": "https://x.com/ericclemmons/status/2136537768490582145",
    "demoUrl": "https://comic-strip-font.ericclemmons.workers.dev/",
    "tagline": "Turns dialogue markup into comic strip panels, speech bubbles, and sound effects with COLR/CPAL.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 22,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Strip",
        "text": "[POW!] Look at this font!\n(thinking: no JS at all?)\n*BAM* Pure OpenType!"
      }
    ],
    "stats": {
      "sizeBytes": 291872,
      "glyphCount": 7652,
      "upem": 1000,
      "gsubLookups": 766,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.04
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type [POW!] or (thinking: ...)..."
  },
  {
    "id": "wire-geist",
    "name": "Wire Geist",
    "fontFile": "wire-geist.woff2",
    "authorName": "Eric Clemmons",
    "authorHandle": "ericclemmons",
    "xUrl": "https://x.com/ericclemmons/status/2136537768490582145",
    "demoUrl": "https://wire-geist.ericclemmons.workers.dev/",
    "tagline": "UI wireframing syntax inside a color font — type component shorthand and watch wireframe UI emerge.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Wireframe",
        "text": "[Header: Font Book]\n[Input: Search...] [Btn: Go]\n[Card] [Card] [Card]"
      }
    ],
    "stats": {
      "sizeBytes": 259296,
      "glyphCount": 16874,
      "upem": 1000,
      "gsubLookups": 653,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 1.35
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type wireframe UI components..."
  },
  {
    "id": "abacus",
    "name": "Abacus",
    "fontFile": "abacus.woff2",
    "authorName": "Arman",
    "authorHandle": "codingwitharman",
    "xUrl": "https://x.com/codingwitharman/status/2135739477004050832",
    "demoUrl": "https://fonts.arman.wtf/",
    "tagline": "An OpenType calculator font with 655 GSUB lookups that evaluates arithmetic right in the text shaper.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 26,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Arithmetic",
        "text": "12+34=\n7*8=\n100-42="
      },
      {
        "label": "More Math",
        "text": "2+2=\n9*9=\n15+27="
      }
    ],
    "stats": {
      "sizeBytes": 114208,
      "glyphCount": 5734,
      "upem": 2048,
      "gsubLookups": 655,
      "gposLookups": 9,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.97
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type math like 12+34= or 7*8=..."
  },
  {
    "id": "neural-digits",
    "name": "NeuralDigits",
    "fontFile": "neural-digits.woff2",
    "authorName": "Arman",
    "authorHandle": "codingwitharman",
    "xUrl": "https://x.com/codingwitharman/status/2135739477004050832",
    "demoUrl": "https://fonts.arman.wtf/",
    "tagline": "A tiny neural network compiled into OpenType substitution tables.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 26,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Digits",
        "text": "0 1 2 3 4 5 6 7 8 9"
      }
    ],
    "stats": {
      "sizeBytes": 125296,
      "glyphCount": 3013,
      "upem": 2048,
      "gsubLookups": 88,
      "gposLookups": 9,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type digits or expressions..."
  },
  {
    "id": "blorange",
    "name": "Blorange",
    "fontFile": "blorange.woff2",
    "authorName": "Arihant Bansal",
    "authorHandle": "arihantbansal",
    "xUrl": "https://x.com/arihantbansal/status/2136032734137176543",
    "demoUrl": "https://arihantbansal.github.io/blorange/",
    "tagline": "A font that is a neural network — 2,254 GSUB lookups with 3 color palettes classifying text as you type.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Classify",
        "text": "The quick brown fox jumps over the\nlazy dog. Orange and blue neural\nweights in OpenType."
      }
    ],
    "stats": {
      "sizeBytes": 315080,
      "glyphCount": 49211,
      "upem": 1000,
      "gsubLookups": 2254,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 3,
      "fvarAxes": [],
      "shapeMs": 1.48
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "touch-grass-mono",
    "name": "Touch Grass Mono",
    "fontFile": "touch-grass-mono.woff2",
    "authorName": "Touch Grass Mono",
    "authorHandle": "shuding",
    "xUrl": "https://touchgrass.font/",
    "demoUrl": "https://touchgrass.font/",
    "tagline": "Variable OpenType color font with GROW and WIND axes plus 6 palettes — sprout grass out of your monospace text.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 22,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {
      "GROW": 65,
      "WIND": 40
    },
    "axisLabels": {},
    "presets": [
      {
        "label": "Meadow",
        "text": "step outside and\ntouch some grass\nwhile coding"
      }
    ],
    "stats": {
      "sizeBytes": 247948,
      "glyphCount": 3299,
      "upem": 1000,
      "gsubLookups": 329,
      "gposLookups": 7,
      "colrVersion": 0,
      "cpalPalettes": 6,
      "fvarAxes": [
        {
          "tag": "GROW",
          "min": 0,
          "default": 100,
          "max": 100
        },
        {
          "tag": "WIND",
          "min": 0,
          "default": 0,
          "max": 100
        }
      ],
      "shapeMs": 0.02
    },
    "inputMode": "inline"
  },
  {
    "id": "cloaked-pii",
    "name": "Cloaked Sans PII",
    "fontFile": "cloaked-pii.woff2",
    "authorName": "Cloaked",
    "authorHandle": "abhijay_cloaked",
    "xUrl": "https://x.com/abhijay_cloaked/status/2136182321850302904",
    "demoUrl": "https://cloaked.com/models/cypher-pii",
    "tagline": "A 184 KB PII-detection model inside a font (2,742 GSUB lookups) that flags names, phones, emails, and SSNs.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 17,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "PII Sample",
        "text": "Will you call Will Smith?\nTry (212) 555-0128.\nEmail: maya.chen@example.com\nSSN: 123-45-6789"
      }
    ],
    "stats": {
      "sizeBytes": 184496,
      "glyphCount": 10684,
      "upem": 1000,
      "gsubLookups": 2742,
      "gposLookups": 0,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 5.89
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "pii-mono",
    "name": "PII Mono",
    "fontFile": "pii-mono.woff2",
    "authorName": "Inth Labs",
    "authorHandle": "inthlabs",
    "xUrl": "https://inth.com/labs/pii-font",
    "demoUrl": "https://inth.com/labs/pii-font",
    "tagline": "Highlights personal data (emails, phone numbers, IPs, cards, SSNs) natively in OpenType with Light & Dark palettes.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 16,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Customer Record",
        "text": "Hi, this is Kaylee Williams.\nEmail: kaylee@example.com\nPhone: (415) 555-0192\nIP: 192.168.1.42"
      }
    ],
    "stats": {
      "sizeBytes": 763640,
      "glyphCount": 11692,
      "upem": 1000,
      "gsubLookups": 1176,
      "gposLookups": 0,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.61
    },
    "inputMode": "inline"
  },
  {
    "id": "mask-mono",
    "name": "Mask Mono",
    "fontFile": "mask-mono.woff2",
    "authorName": "0x.build",
    "authorHandle": "0xbuild",
    "xUrl": "https://maskmono.0x.build/",
    "demoUrl": "https://maskmono.0x.build/",
    "tagline": "Automatically masks secret values after password:, token:, or api_key: using 353 GSUB lookups.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 16,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Secrets",
        "text": "password: supersecret123\npassword_policy: strict\napi_key: sk_live_987654321\nmy password is lemon"
      }
    ],
    "stats": {
      "sizeBytes": 98456,
      "glyphCount": 13242,
      "upem": 2048,
      "gsubLookups": 353,
      "gposLookups": 0,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.91
    },
    "inputMode": "inline"
  },
  {
    "id": "cloud-run-cost-mono",
    "name": "Cloud Run Cost Mono",
    "fontFile": "cloud-run-cost-mono.woff2",
    "authorName": "Cloud Run Cost",
    "authorHandle": "googlecloud",
    "xUrl": "https://cloud-run-cost-mono.web.app/",
    "demoUrl": "https://cloud-run-cost-mono.web.app/",
    "tagline": "A Cloud Run pricing calculator compiled into 895 GSUB lookups — type gcloud flags and see cost annotations.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 16,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "gcloud deploy",
        "text": "gcloud run deploy api \\\n  --cpu 2 --memory 4Gi \\\n  --min-instances 1 --max-instances 10"
      }
    ],
    "stats": {
      "sizeBytes": 177928,
      "glyphCount": 27773,
      "upem": 2048,
      "gsubLookups": 895,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.3
    },
    "inputMode": "inline"
  },
  {
    "id": "hyperfont",
    "name": "Hyperfont",
    "fontFile": "hyperfont.woff2",
    "authorName": "Hyperfont",
    "authorHandle": "shuding",
    "xUrl": "https://github.com/hyperfont",
    "demoUrl": "https://github.com/hyperfont",
    "tagline": "2,055 GSUB lookups turning plain text markup into rich styled hyperlinks and badges.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Links & Tags",
        "text": "Visit https://expo.dev for native apps.\nSee [OpenType Spec](https://learn.microsoft.com) #fonts"
      }
    ],
    "stats": {
      "sizeBytes": 593904,
      "glyphCount": 59558,
      "upem": 1000,
      "gsubLookups": 2055,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.17
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type HTML or UI markup..."
  },
  {
    "id": "marker",
    "name": "Marker",
    "fontFile": "marker.woff2",
    "authorName": "Marker",
    "authorHandle": "shuding",
    "xUrl": "https://github.com/marker",
    "demoUrl": "https://github.com/marker",
    "tagline": "Inline Markdown highlighter font with 2 CPAL palettes for bold, italic, code, and headings.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Markdown",
        "text": "# Heading\n**bold** *italic* `code`\n- bullet item\n> quote line"
      }
    ],
    "stats": {
      "sizeBytes": 318592,
      "glyphCount": 38785,
      "upem": 1000,
      "gsubLookups": 174,
      "gposLookups": 1,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.04
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type markup syntax..."
  },
  {
    "id": "emote-mono",
    "name": "Emote Mono",
    "fontFile": "emote-mono.woff2",
    "authorName": "Sanyam Punia",
    "authorHandle": "sanyampunia",
    "xUrl": "https://x.com/sanyampunia/status/2136100922829013411",
    "demoUrl": "https://emote-mono.sanyam.sh/",
    "tagline": "Turns :shortcode: tokens like :rocket:, :fire:, :check:, and :bug: into crisp color glyphs inside monospace text.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Deploy Log",
        "text": "Deploy finished :rocket:\nTests :check: Lint :check: Types :x:\nHotfix :fire: Bug :bug:"
      }
    ],
    "stats": {
      "sizeBytes": 119740,
      "glyphCount": 2758,
      "upem": 1000,
      "gsubLookups": 201,
      "gposLookups": 7,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.01
    },
    "inputMode": "inline"
  },
  {
    "id": "gamefont",
    "name": "GameFont",
    "fontFile": "gamefont.woff2",
    "authorName": "G. Kurt",
    "authorHandle": "gkurttech",
    "xUrl": "https://x.com/gkurttech/status/2136173009622663205",
    "demoUrl": "https://gkurt.com/gamefont",
    "tagline": "An interactive game engine with 1,912 GSUB + 73 GPOS lookups running inside a 175 KB OpenType color font.",
    "category": "Games & Interactive",
    "featured": false,
    "bundled": false,
    "defaultSize": 24,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Start",
        "text": "gamefont\nwasd"
      }
    ],
    "stats": {
      "sizeBytes": 179372,
      "glyphCount": 9490,
      "upem": 1000,
      "gsubLookups": 1912,
      "gposLookups": 73,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.01
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type game inputs (WASD / moves)..."
  },
  {
    "id": "snake-ttf",
    "name": "Snake.ttf",
    "fontFile": "snake-ttf.woff2",
    "authorName": "Arek Nawo",
    "authorHandle": "areknawo",
    "xUrl": "https://areknawo.github.io/snake-ttf/",
    "demoUrl": "https://areknawo.github.io/snake-ttf/",
    "tagline": "Classic Snake implemented as an OpenType state machine (342 GSUB lookups) driven by keystrokes.",
    "category": "Games & Interactive",
    "featured": false,
    "bundled": false,
    "defaultSize": 24,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Play",
        "text": "ddssaawwdd"
      }
    ],
    "stats": {
      "sizeBytes": 153420,
      "glyphCount": 37158,
      "upem": 168,
      "gsubLookups": 342,
      "gposLookups": 0,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.04
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type snake moves (wasd)..."
  },
  {
    "id": "fontemon",
    "name": "Fontemon",
    "fontFile": "fontemon.otf",
    "authorName": "Michael Mulet",
    "authorHandle": "taylor_",
    "xUrl": "https://x.com/taylor_/status/2136123582652588096",
    "demoUrl": "https://coderelay.io/fontemon.html",
    "tagline": "The legendary 2021 precursor: a complete monster-catching RPG in an OpenType font (2,914 GSUB lookups).",
    "category": "Games & Interactive",
    "featured": false,
    "bundled": false,
    "defaultSize": 32,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Title & Walk",
        "text": "aaaaaab"
      }
    ],
    "stats": {
      "sizeBytes": 1009392,
      "glyphCount": 4794,
      "upem": 1000,
      "gsubLookups": 2914,
      "gposLookups": 0,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.01
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type a/b or adventure inputs..."
  },
  {
    "id": "hexagone",
    "name": "Hexagone",
    "fontFile": "hexagone.woff2",
    "authorName": "Nolen Royalty",
    "authorHandle": "itseieio",
    "xUrl": "https://x.com/itseieio/status/2135776636939472990",
    "demoUrl": "https://eieio.games/blog/hexagone",
    "tagline": "Type any #RRGGBB hex color followed by = and OpenType converts it to RGB right before your eyes.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 24,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Hex to RGB",
        "text": "#FF0000=\n#00FF88=\n#1E90FF=\n#CAFE42="
      }
    ],
    "stats": {
      "sizeBytes": 70976,
      "glyphCount": 1806,
      "upem": 2048,
      "gsubLookups": 519,
      "gposLookups": 2,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.01
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type hex grid commands..."
  },
  {
    "id": "kut-mono-swatch",
    "name": "Kut Mono Swatch",
    "fontFile": "kut-mono-swatch.woff2",
    "authorName": "Jeffrey",
    "authorHandle": "jeffreyturns",
    "xUrl": "https://swatch.jeffreyturns.me/",
    "demoUrl": "https://swatch.jeffreyturns.me/",
    "tagline": "Renders inline color swatches next to hex color codes using OpenType COLR tables.",
    "category": "Math & Visual",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Palette",
        "text": "primary: #0070F3\naccent:  #FF0080\nsuccess: #17C964\nwarning: #F5A524"
      }
    ],
    "stats": {
      "sizeBytes": 295488,
      "glyphCount": 19311,
      "upem": 1000,
      "gsubLookups": 557,
      "gposLookups": 0,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.35
    },
    "inputMode": "inline"
  },
  {
    "id": "tokenizer-mono",
    "name": "Tokenizer Mono",
    "fontFile": "tokenizer-mono.woff2",
    "authorName": "Tokenizer Mono",
    "authorHandle": "shuding",
    "xUrl": "https://github.com/tokenizer-mono",
    "demoUrl": "https://github.com/tokenizer-mono",
    "tagline": "Visualizes LLM cl100k token boundaries with alternating color highlights right inside the font.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 16,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Prompt",
        "text": "Tokenization splits words like\nanthropomorphic and OpenType into\nsubword chunks."
      }
    ],
    "stats": {
      "sizeBytes": 1038460,
      "glyphCount": 25235,
      "upem": 1000,
      "gsubLookups": 55,
      "gposLookups": 4,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 4.04
    },
    "inputMode": "inline"
  },
  {
    "id": "delve-sans",
    "name": "Let's Delve Into This Sans",
    "fontFile": "delve-sans.woff2",
    "authorName": "Straybug",
    "authorHandle": "lookastraybug",
    "xUrl": "https://x.com/lookastraybug/status/2136198347920994633",
    "demoUrl": "https://delvesans.straybug.com/",
    "tagline": "Calls out classic LLM buzzwords with 127 GSUB contextual ligatures.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Buzzwords",
        "text": "Let's delve into this tapestry! It's a\ntestament to robust, pivotal,\nmultifaceted innovation."
      }
    ],
    "stats": {
      "sizeBytes": 176196,
      "glyphCount": 22251,
      "upem": 2048,
      "gsubLookups": 127,
      "gposLookups": 3,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.35
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "geist-proof",
    "name": "Geist Proof",
    "fontFile": "geist-proof.woff2",
    "authorName": "Sam Schooler",
    "authorHandle": "samschooler",
    "xUrl": "https://x.com/samschooler/status/2135760960820498847",
    "demoUrl": "https://geist-proof.sam.ink/",
    "tagline": "A proofreading color font (678 GSUB lookups) that marks typos, doubled words, and spacing glitches as you type.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Proofread",
        "text": "Teh quick brown fox jumped over the\nthe lazy dog  with  double spaces and\nrecieve."
      }
    ],
    "stats": {
      "sizeBytes": 2470576,
      "glyphCount": 13249,
      "upem": 1000,
      "gsubLookups": 325,
      "gposLookups": 14,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.51
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type text to proofread..."
  },
  {
    "id": "geist-auto",
    "name": "Geist Auto",
    "fontFile": "geist-auto.woff2",
    "authorName": "Sam Schooler",
    "authorHandle": "samschooler",
    "xUrl": "https://geist-auto.sam.ink/",
    "demoUrl": "https://geist-auto.sam.ink/",
    "tagline": "Autocorrect built directly into an OpenType color font — watch common typos fix themselves in the shaper.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Autocorrect",
        "text": "teh quick brown fox cant beleive how\nrecieve and seperate auto-fix."
      }
    ],
    "stats": {
      "sizeBytes": 2222184,
      "glyphCount": 50160,
      "upem": 1000,
      "gsubLookups": 70,
      "gposLookups": 14,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.73
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type text for OpenType autocomplete..."
  },
  {
    "id": "sans-spam",
    "name": "Sans Spam",
    "fontFile": "sans-spam.woff2",
    "authorName": "Danilo Woz",
    "authorHandle": "danilowoz",
    "xUrl": "https://danilowoz.com/sans-spam",
    "demoUrl": "https://danilowoz.com/sans-spam",
    "tagline": "A spam-detection font with 768 GPOS lookups that highlights suspicious phishing & spam phrases.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 17,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Spam Email",
        "text": "URGENT! Congratulations, you won a\nFREE prize! Click here now to claim\nyour wire transfer."
      }
    ],
    "stats": {
      "sizeBytes": 144360,
      "glyphCount": 3148,
      "upem": 2048,
      "gsubLookups": 6,
      "gposLookups": 768,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.03
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "sfw-sans",
    "name": "SFW Sans",
    "fontFile": "sfw-sans.woff2",
    "authorName": "SFW Sans",
    "authorHandle": "shuding",
    "xUrl": "https://sfwsans.com/",
    "demoUrl": "https://sfwsans.com/",
    "tagline": "Automatic profanity redaction in OpenType COLR — replaces spicy words with clean censor bars.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Clean Mode",
        "text": "What the hell, this damn font censors\ncrap automatically!"
      }
    ],
    "stats": {
      "sizeBytes": 151436,
      "glyphCount": 4869,
      "upem": 1000,
      "gsubLookups": 107,
      "gposLookups": 4,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.41
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "childsafe",
    "name": "Childsafe",
    "fontFile": "childsafe.woff2",
    "authorName": "Harpal Jadeja",
    "authorHandle": "harpaljadeja",
    "xUrl": "https://x.com/harpaljadeja/status/2135675508633505969",
    "demoUrl": "https://childsafe.harpaljadeja.com/",
    "tagline": "Variable-weight OpenType profanity filter font that keeps text family-friendly at the glyph layer.",
    "category": "Privacy & Redaction",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Filter Test",
        "text": "Keep every message friendly, even when\nsomeone types damn or hell."
      }
    ],
    "stats": {
      "sizeBytes": 214648,
      "glyphCount": 1134,
      "upem": 1000,
      "gsubLookups": 26,
      "gposLookups": 5,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [
        {
          "tag": "wght",
          "min": 200,
          "default": 400,
          "max": 1000
        }
      ],
      "shapeMs": 0.24
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "geist-meow",
    "name": "Geist Meow",
    "fontFile": "geist-meow.woff2",
    "authorName": "Dhruv",
    "authorHandle": "0xdhrv",
    "xUrl": "https://x.com/0xdhrv/status/2136167302391599611",
    "demoUrl": "https://geist-meow.dhrv.pw/",
    "tagline": "Variable font with 447 GSUB lookups that turns your words into playful cat meows.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 20,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Meow",
        "text": "Hello world! This serious enterprise\ndocument is actually a cat."
      }
    ],
    "stats": {
      "sizeBytes": 123116,
      "glyphCount": 5720,
      "upem": 1000,
      "gsubLookups": 447,
      "gposLookups": 14,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [
        {
          "tag": "wght",
          "min": 100,
          "default": 400,
          "max": 900
        }
      ],
      "shapeMs": 0.22
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "silent-letters",
    "name": "Silent Letters",
    "fontFile": "silent-letters.woff2",
    "authorName": "Jiiwon",
    "authorHandle": "jiiwon",
    "xUrl": "https://studio.jiiwon.com/silent-letters/",
    "demoUrl": "https://studio.jiiwon.com/silent-letters/",
    "tagline": "Gently dims silent letters in English words like knight, psychology, island, and subtle using COLR.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 22,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Silent Words",
        "text": "The honest knight knew subtle\npsychology on the autumn island while\nwhistling."
      }
    ],
    "stats": {
      "sizeBytes": 62400,
      "glyphCount": 1337,
      "upem": 1000,
      "gsubLookups": 56,
      "gposLookups": 14,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.25
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type words with silent letters (knight, island)..."
  },
  {
    "id": "millennial-sans",
    "name": "Millennial Sans",
    "fontFile": "millennial-sans.woff2",
    "authorName": "5x5 Studio",
    "authorHandle": "5x5studio",
    "xUrl": "https://millenial-sans.5x5.studio/",
    "demoUrl": "https://millenial-sans.5x5.studio/",
    "tagline": "Translates modern slang and corporate speak with 87 nostalgic GSUB substitutions.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 18,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Vibes",
        "text": "No cap, this font is literally iconic\nand living rent free in my head."
      }
    ],
    "stats": {
      "sizeBytes": 113280,
      "glyphCount": 1313,
      "upem": 1000,
      "gsubLookups": 87,
      "gposLookups": 14,
      "colrVersion": null,
      "cpalPalettes": 0,
      "fvarAxes": [],
      "shapeMs": 0.13
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "sans-claus",
    "name": "Sans Claus",
    "fontFile": "sans-claus.woff2",
    "authorName": "GT Workshop",
    "authorHandle": "gtworkshop",
    "xUrl": "https://sansclaus.gtworkshop.com/",
    "demoUrl": "https://sansclaus.gtworkshop.com/",
    "tagline": "A festive holiday color font with 87 GSUB lookups that sprinkles Christmas cheer on seasonal words.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 20,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Holiday",
        "text": "Merry Christmas! Ho ho ho from Santa,\nreindeer, snow, and gifts."
      }
    ],
    "stats": {
      "sizeBytes": 102028,
      "glyphCount": 5438,
      "upem": 2048,
      "gsubLookups": 87,
      "gposLookups": 2,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.02
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "recall-type",
    "name": "Recall Type",
    "fontFile": "recall-type.woff2",
    "authorName": "Recall Type",
    "authorHandle": "shuding",
    "xUrl": "https://recalltype.com/",
    "demoUrl": "https://recalltype.com/",
    "tagline": "A font that learns how you write — 242 GSUB color lookups highlighting style & brand terms.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 20,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Brand Copy",
        "text": "I am picking a color for the Paperfox\nlogo with warm, friendly copy."
      }
    ],
    "stats": {
      "sizeBytes": 39576,
      "glyphCount": 726,
      "upem": 2048,
      "gsubLookups": 242,
      "gposLookups": 6,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.08
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type a prompt to test recall..."
  },
  {
    "id": "etymoji",
    "name": "Etymoji",
    "fontFile": "etymoji.woff2",
    "authorName": "Osoleve",
    "authorHandle": "osoleve",
    "xUrl": "https://osoleve.github.io/magic-fonts/etymoji/",
    "demoUrl": "https://osoleve.github.io/magic-fonts/etymoji/",
    "tagline": "Color-codes English words by their linguistic origin (Latin, Greek, Old English, French) via 512 GSUB lookups.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 22,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Etymology",
        "text": "Philosophy, democracy, restaurant,\nwater, sky, and algorithm all came\nfrom different tongues."
      }
    ],
    "stats": {
      "sizeBytes": 2388072,
      "glyphCount": 55339,
      "upem": 2048,
      "gsubLookups": 512,
      "gposLookups": 4,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.1
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type words to see emoji etymology..."
  },
  {
    "id": "color-coded",
    "name": "Color Coded",
    "fontFile": "color-coded.woff2",
    "authorName": "Eric Lu",
    "authorHandle": "ericlu",
    "xUrl": "https://x.com/ericlu/status/2135610173821702576",
    "demoUrl": "https://mixfont.com/experiments/color-coded",
    "tagline": "Syntax highlighting color font built with Mixfont — 620 GSUB lookups for clean code highlighting.",
    "category": "Code & Docs",
    "featured": false,
    "bundled": false,
    "defaultSize": 15,
    "fontKerning": "none",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Code",
        "text": "const greet = (name) => {\n  // Color Coded font\n  return 'Hello ' + name;\n};"
      }
    ],
    "stats": {
      "sizeBytes": 1119928,
      "glyphCount": 65463,
      "upem": 1000,
      "gsubLookups": 620,
      "gposLookups": 0,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.29
    },
    "inputMode": "inline"
  },
  {
    "id": "inbox-sans",
    "name": "Inbox Sans",
    "fontFile": "inbox-sans.woff2",
    "authorName": "Karsten Palmer",
    "authorHandle": "KarstenPalmer",
    "xUrl": "https://x.com/KarstenPalmer/status/2136559638346928475",
    "demoUrl": "https://kbdevs.github.io/font-exploration/",
    "tagline": "Email triage in a font (728 GSUB lookups) — highlights urgent deadlines, action items, and senders.",
    "category": "Writing & AI",
    "featured": false,
    "bundled": false,
    "defaultSize": 17,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Inbox",
        "text": "URGENT: Please review the Q4 deck ASAP\nbefore Friday 5pm. FYI attached\ninvoice."
      }
    ],
    "stats": {
      "sizeBytes": 183248,
      "glyphCount": 10136,
      "upem": 1000,
      "gsubLookups": 728,
      "gposLookups": 14,
      "colrVersion": 0,
      "cpalPalettes": 1,
      "fvarAxes": [],
      "shapeMs": 0.67
    },
    "inputMode": "inline",
    "wordWrap": true
  },
  {
    "id": "poetry-kitab",
    "name": "Poetry Kitab",
    "fontFile": "poetry-kitab.woff2",
    "authorName": "Poetry Kitab",
    "authorHandle": "shuding",
    "xUrl": "https://poetrykitab.com/",
    "demoUrl": "https://poetrykitab.com/",
    "tagline": "Arabic prosody & poetic meter analyzer built into 582 GSUB + 85 GPOS OpenType color lookups.",
    "category": "Language & Fun",
    "featured": false,
    "bundled": false,
    "defaultSize": 24,
    "fontKerning": "normal",
    "writingMode": "horizontal-tb",
    "textOrientation": "mixed",
    "preprocess": null,
    "defaultVariations": {},
    "axisLabels": {},
    "presets": [
      {
        "label": "Classical Verse",
        "text": "قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ وَمَنْزِلِ"
      }
    ],
    "stats": {
      "sizeBytes": 133976,
      "glyphCount": 2410,
      "upem": 2048,
      "gsubLookups": 582,
      "gposLookups": 85,
      "colrVersion": 0,
      "cpalPalettes": 2,
      "fvarAxes": [],
      "shapeMs": 0.1
    },
    "inputMode": "staged",
    "inputPlaceholder": "Type poetic verse..."
  }
];
