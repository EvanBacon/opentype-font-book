import type {
  FontFeatureSettings,
  FontKerning,
  FontPalette,
  FontVariationSettings,
  ParsedColorOverride,
  ParsedFeature,
  ParsedVariation,
} from './GeistMonoHighlight.types';

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_COLOR_RE =
  /^rgba?\(\s*(\d*\.?\d+)\s*[,\s]\s*(\d*\.?\d+)\s*[,\s]\s*(\d*\.?\d+)\s*(?:[,/]\s*(\d*\.?\d+)(%)?\s*)?\)$/i;

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function tryParseCssColor(color: string): number | null {
  const trimmed = color.trim();
  if (trimmed.toLowerCase() === 'transparent') return 0;

  if (HEX_COLOR_RE.test(trimmed)) {
    let hex = trimmed.slice(1);
    if (hex.length <= 4) hex = hex.replace(/./g, '$&$&');
    if (hex.length === 6) hex += 'ff';
    return parseInt(hex, 16);
  }

  const rgb = RGB_COLOR_RE.exec(trimmed);
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1);
    return (
      ((clampByte(Number(rgb[1])) << 24) |
        (clampByte(Number(rgb[2])) << 16) |
        (clampByte(Number(rgb[3])) << 8) |
        clampByte(alpha * 255)) >>>
      0
    );
  }
  return null;
}

/**
 * Parse a CSS color (`#RGB`, `#RGBA`, `#RRGGBB`, `#RRGGBBAA`, `rgb()`, `rgba()` or `transparent`)
 * into an unsigned 32-bit 0xRRGGBBAA integer. Anything else yields `fallback`.
 */
export function parseCssColorToRgba(color: string, fallback = 0xedededff): number {
  return tryParseCssColor(color) ?? fallback >>> 0;
}

/**
 * Resolve the foreground color as 0xRRGGBBAA, defaulting to a color readable on the palette.
 */
export function resolveForegroundRgba(color: string | undefined, isDark: boolean): number {
  const fallback = isDark ? 0xedededff : 0x171717ff;
  return color ? parseCssColorToRgba(color, fallback) : fallback;
}

/**
 * Parse CSS `font-variation-settings` (string or record) into native HarfBuzz variation tuples.
 */
export function parseFontVariationSettings(
  input?: FontVariationSettings
): ParsedVariation[] {
  if (!input) return [];
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed || trimmed.toLowerCase() === 'normal') return [];
    const out: ParsedVariation[] = [];
    const re = /["']([\x20-\x7e]{4})["']\s+([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(trimmed)) !== null) {
      const value = Number(m[2]);
      if (Number.isFinite(value)) {
        out.push({ tag: m[1], value });
      }
    }
    return out;
  }

  const out: ParsedVariation[] = [];
  for (const [tag, value] of Object.entries(input)) {
    if (tag.length === 4 && typeof value === 'number' && Number.isFinite(value)) {
      out.push({ tag, value });
    }
  }
  return out;
}

/**
 * Format `fontVariationSettings` to a valid CSS string for web.
 */
export function formatFontVariationSettings(
  input?: FontVariationSettings
): string | undefined {
  if (!input) return undefined;
  if (typeof input === 'string') return input;
  const parts = Object.entries(input)
    .filter(([tag, val]) => tag.length === 4 && typeof val === 'number' && Number.isFinite(val))
    .map(([tag, val]) => `"${tag}" ${val}`);
  return parts.length > 0 ? parts.join(', ') : 'normal';
}

/**
 * Parse CSS `font-feature-settings` + `font-kerning` into native HarfBuzz feature tuples.
 */
export function parseFontFeatureSettings(
  input?: FontFeatureSettings,
  fontKerning?: FontKerning
): ParsedFeature[] {
  const byTag = new Map<string, number>();

  // Apply font-kerning first so explicit font-feature-settings "kern" can override it (per CSS Fonts 4)
  if (fontKerning === 'none') {
    byTag.set('kern', 0);
  } else if (fontKerning === 'normal') {
    byTag.set('kern', 1);
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed && trimmed.toLowerCase() !== 'normal') {
      const re = /["']([\x20-\x7e]{4})["'](?:\s+(on|off|\d+))?/gi;
      let m: RegExpExecArray | null;
      while ((m = re.exec(trimmed)) !== null) {
        const tag = m[1];
        const rawVal = m[2]?.toLowerCase();
        let val = 1;
        if (rawVal === 'off') val = 0;
        else if (rawVal === 'on' || rawVal === undefined) val = 1;
        else val = parseInt(rawVal, 10) || 0;
        byTag.set(tag, val);
      }
    }
  } else if (input && typeof input === 'object') {
    for (const [tag, rawVal] of Object.entries(input)) {
      if (tag.length !== 4) continue;
      if (typeof rawVal === 'boolean') {
        byTag.set(tag, rawVal ? 1 : 0);
      } else if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        byTag.set(tag, Math.max(0, Math.floor(rawVal)));
      }
    }
  }

  return Array.from(byTag.entries()).map(([tag, value]) => ({ tag, value }));
}

/**
 * Format `fontFeatureSettings` to a valid CSS string for web.
 */
export function formatFontFeatureSettings(
  input?: FontFeatureSettings
): string | undefined {
  if (!input) return undefined;
  if (typeof input === 'string') return input;
  const parts = Object.entries(input)
    .filter(([tag, val]) => tag.length === 4 && (typeof val === 'boolean' || Number.isFinite(val)))
    .map(([tag, val]) => `"${tag}" ${Math.max(0, Math.floor(Number(val)))}`);
  return parts.length > 0 ? parts.join(', ') : 'normal';
}

export interface ParsedPalette {
  paletteIndex: number;
  isDark: boolean;
  colorOverrides: ParsedColorOverride[];
}

function toPaletteIndex(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/**
 * Format `overrideColors` as a CSS `override-colors` value, dropping entries that are not a palette
 * index or whose color could break out of the generated `@font-palette-values` rule.
 */
export function formatOverrideColors(overrideColors?: Record<number, string>): string {
  return Object.entries(overrideColors ?? {})
    .filter(
      ([index, color]) =>
        /^\d+$/.test(index) && typeof color === 'string' && color.trim() && !/[;{}<>]/.test(color)
    )
    .map(([index, color]) => `${index} ${color.trim()}`)
    .join(', ');
}

/**
 * Parse CSS `font-palette` (including `@font-palette-values` object form) into native palette index + overrides.
 */
export function parseFontPalette(input?: FontPalette): ParsedPalette {
  if (input == null || input === 'normal' || input === 'light') {
    return { paletteIndex: 0, isDark: false, colorOverrides: [] };
  }
  if (input === 'dark') {
    return { paletteIndex: 1, isDark: true, colorOverrides: [] };
  }
  if (typeof input === 'number') {
    const idx = toPaletteIndex(input);
    return { paletteIndex: idx, isDark: idx === 1, colorOverrides: [] };
  }

  const base = input.basePalette;
  let paletteIndex = 0;
  let isDark = false;
  if (base === 'dark') {
    paletteIndex = 1;
    isDark = true;
  } else if (typeof base === 'number') {
    paletteIndex = toPaletteIndex(base);
    isDark = paletteIndex === 1;
  }

  const colorOverrides: ParsedColorOverride[] = [];
  if (input.overrideColors) {
    for (const [k, cssColor] of Object.entries(input.overrideColors)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && idx >= 0 && idx <= 0xfffe && typeof cssColor === 'string') {
        // Like CSS, ignore invalid colors and keep the palette's own entry.
        const rgba = tryParseCssColor(cssColor);
        if (rgba !== null) colorOverrides.push({ index: idx, rgba });
      }
    }
  }

  return { paletteIndex, isDark, colorOverrides };
}
