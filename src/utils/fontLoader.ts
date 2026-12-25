import { Platform } from 'react-native';
import { isFontLoaded, loadFont } from 'expo-geist-mono-highlight';
import type { FontEntry } from '../data/catalog';

const REMOTE_FONT_BASE =
  'https://raw.githubusercontent.com/EvanBacon/opentype-font-book/main/public/fonts';

// 7 flagship hero fonts bundled offline for instant iOS/Android rendering
const BUNDLED_ASSETS: Record<string, number> =
  Platform.OS === 'web'
    ? {}
    : {
        'geist-mono-highlight': require('../../assets/fonts/geist-mono-highlight.woff2'),
        'geist-markdown': require('../../assets/fonts/geist-markdown.woff2'),
        'wordle-sans': require('../../assets/fonts/wordle-sans.woff2'),
        'bible-font': require('../../assets/fonts/bible-font.otf'),
        shellvetica: require('../../assets/fonts/shellvetica.ttf'),
        'chess-mono': require('../../assets/fonts/chess-mono.woff2'),
        'slop-sans': require('../../assets/fonts/slop-sans.woff2'),
      };

const PLAIN_MONO_FAMILY = 'GeistMonoPlain';
let plainLoaded = false;

const inflight = new Map<string, Promise<void>>();

export async function ensurePlainMonoLoaded(): Promise<string | undefined> {
  if (Platform.OS === 'web') return undefined;
  if (plainLoaded || isFontLoaded(PLAIN_MONO_FAMILY)) {
    plainLoaded = true;
    return PLAIN_MONO_FAMILY;
  }
  await loadFont(PLAIN_MONO_FAMILY, require('../../assets/fonts/GeistMono-Regular.ttf'));
  plainLoaded = true;
  return PLAIN_MONO_FAMILY;
}

export function getNativeFontFamily(entry: FontEntry): string {
  return `FontBook_${entry.id.replace(/[^a-zA-Z0-9]/g, '_')}`;
}

export async function ensureFontLoaded(entry: FontEntry): Promise<string> {
  const family = getNativeFontFamily(entry);
  if (isFontLoaded(family)) return family;

  const existing = inflight.get(family);
  if (existing) {
    await existing;
    return family;
  }

  const task = (async () => {
    if (Platform.OS === 'web') {
      await loadFont(family, `/fonts/${entry.fontFile}`);
    } else if (BUNDLED_ASSETS[entry.id] != null) {
      await loadFont(family, BUNDLED_ASSETS[entry.id]);
    } else {
      await loadFont(family, `${REMOTE_FONT_BASE}/${entry.fontFile}`);
    }
  })();

  inflight.set(family, task);
  try {
    await task;
  } finally {
    inflight.delete(family);
  }
  return family;
}

const DRAWN_EMOJI = [
  ...'ℹ⏱☑⚠⚡⛔✅✏✔✖✨❌❓❗❤➡⭐🌐🎉🎯🏆🐛👀👇👉👋👍👎💡💪💬💭💻📁📄📅📈📉📊📋📌📚📝📦🔄🔍🔑🔒🔗🔥🔧🔴🔵🗑😅😊🙏🚀🚨🚫🛑🛠🟡🟢🤔🤖🧠🧩🧪',
];

/**
 * Geist Markdown document mode (MEAS > 0, writing-mode: vertical-lr) expects
 * leading U+240A, U+240A for line breaks, U+00A0 for spaces, and padded length >= 33.
 */
export function preprocessFontText(text: string, mode: FontEntry['preprocess']): string {
  if (mode === 'geist-markdown') {
    const withEmoji = text
      .replace(/\r\n?/g, '\n')
      .replace(
        /(?![©®™])\p{Extended_Pictographic}(?:\p{EMod}|\ufe0f|\u200d\p{Extended_Pictographic})*|\p{RI}{2}/gu,
        (emoji) => {
          const cp = emoji.codePointAt(0);
          const index = cp != null ? DRAWN_EMOJI.indexOf(String.fromCodePoint(cp)) : -1;
          return String.fromCodePoint(0x1fb3c + (index < 0 ? DRAWN_EMOJI.length : index));
        }
      )
      .replace(/\ufe0f?\u20e3/g, '');
    return ('\u240a' + withEmoji.replace(/\n/g, '\u240a').replace(/ /g, '\u00a0')).padEnd(
      33,
      '\u202f'
    );
  }
  return text;
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}
