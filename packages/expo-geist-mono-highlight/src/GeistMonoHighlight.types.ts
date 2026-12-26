import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Any font source accepted by `loadFont`:
 * - React Native `require('./MyFont.ttf')` asset module ID
 * - `file://` URI, local filesystem path, or `https://` URL
 * - `{ uri: string }` object
 */
export type FontSource = number | string | { uri: string };

export interface FontAxisInfo {
  tag: string;
  minValue: number;
  defaultValue: number;
  maxValue: number;
}

export interface LoadedFontInfo {
  family: string;
  harfbuzzVersion: string;
  paletteCount: number;
  hasColorTables: boolean;
  axes: FontAxisInfo[];
  postScriptName?: string;
}

/**
 * Mirrors CSS `font-variation-settings`:
 * either a CSS string like `'"THME" 1, "wght" 500'` / `'normal'`,
 * or an object map like `{ THME: 1 }`.
 */
export type FontVariationSettings = string | Record<string, number>;

/**
 * Mirrors CSS `font-feature-settings`:
 * either a CSS string like `'"rlig" 1, "ss01" 1, "kern" 0'` / `'normal'`,
 * or an object map like `{ rlig: true, kern: false }`.
 */
export type FontFeatureSettings = string | Record<string, number | boolean>;

/**
 * Mirrors CSS `font-kerning`.
 */
export type FontKerning = 'auto' | 'normal' | 'none';

/**
 * Mirrors CSS `writing-mode`.
 * `'vertical-lr'` with `textOrientation: 'sideways'` rotates the inline run 90° clockwise
 * so HarfBuzz's inline advance runs vertically top-to-bottom (used by fonts like Geist Markdown).
 */
export type WritingMode = 'horizontal-tb' | 'vertical-lr' | 'vertical-rl';

/**
 * Mirrors CSS `text-orientation`.
 */
export type TextOrientation = 'mixed' | 'upright' | 'sideways';

/**
 * Mirrors CSS `@font-palette-values`:
 * selects a base CPAL palette and optionally overrides individual palette color indices.
 */
export interface FontPaletteValues {
  /** Base CPAL palette: `'light'` (index 0), `'dark'` (index 1), or any numeric palette index. */
  basePalette?: 'light' | 'dark' | number;
  /** Map of 0-based CPAL color entry index -> CSS color. Native supports hex, `rgb()` and `rgba()`; invalid colors are ignored. */
  overrideColors?: Record<number, string>;
}

/**
 * Mirrors CSS `font-palette`.
 */
export type FontPalette = 'normal' | 'light' | 'dark' | number | FontPaletteValues;

export interface ParsedVariation {
  tag: string;
  value: number;
}

export interface ParsedFeature {
  tag: string;
  value: number;
}

export interface ParsedColorOverride {
  index: number;
  rgba: number;
}

export interface ShapeOptions {
  fontFamily: string;
  fontVariationSettings?: FontVariationSettings;
  fontFeatureSettings?: FontFeatureSettings;
  fontKerning?: FontKerning;
  fontPalette?: FontPalette;
  color?: string;
}

export interface ShapeStatsEvent {
  shapingMs: number;
  glyphCount: number;
  lineCount: number;
  maxColumns: number;
  /** Shaped content height in pt/dp (especially useful in vertical writing modes). */
  contentHeight?: number;
}

export interface OpenTypeTextBaseProps {
  /** Registered font family loaded via `loadFont(family, source)`. */
  fontFamily: string;
  /**
   * Optional plain monochrome outline font family (loaded via `loadFont` or system font name)
   * used for native caret & selection layout metrics. Falls back to system monospace if omitted.
   * Color fonts are not supported here.
   */
  plainFontFamily?: string;
  /** CSS `font-variation-settings`, e.g. `'"THME" 1'` or `{ THME: 1 }`. */
  fontVariationSettings?: FontVariationSettings;
  /** CSS `font-feature-settings`, e.g. `'"ss01" 1'` or `{ ss01: true }`. */
  fontFeatureSettings?: FontFeatureSettings;
  /** CSS `font-kerning` (`'auto' | 'normal' | 'none'`). */
  fontKerning?: FontKerning;
  /** CSS `font-palette` (`'normal' | 'light' | 'dark' | number | { basePalette, overrideColors }`). */
  fontPalette?: FontPalette;
  /** CSS `writing-mode` (`'horizontal-tb' | 'vertical-lr' | 'vertical-rl'`, default `'horizontal-tb'`). */
  writingMode?: WritingMode;
  /** CSS `text-orientation` (`'mixed' | 'upright' | 'sideways'`, default `'mixed'`). */
  textOrientation?: TextOrientation;
  /** Fallback foreground color for CPAL 0xFFFF foreground entries & monochrome glyphs. */
  color?: string;
  /** Font size in dp/pt (default 13.5). */
  fontSize?: number;
  /** Line height in dp/pt. If omitted, defaults to `fontSize * 1.65`. */
  lineHeight?: number;
  /** Enable text editing (true for `OpenTypeTextInput`, false for `OpenTypeText`). */
  editable?: boolean;
  /** Enable native text selection when not editable (default true). */
  selectable?: boolean;
  /** Enable built-in native scrolling (default true). Set false inside a parent ScrollView to size to the text. */
  scrollEnabled?: boolean;
  /** Optional gutter line numbers aligned to native line baselines (default false, native only). */
  showLineNumbers?: boolean;
  /** Wrap horizontal prose at word boundaries inside the view width (default false on native, true on web). */
  wordWrap?: boolean;
  /** Called when the user edits text (when `editable={true}`). */
  onChangeText?: (text: string) => void;
  /** Called after each native HarfBuzz shaping pass with timing and glyph telemetry (native only). */
  onShapeStats?: (stats: ShapeStatsEvent) => void;
  style?: StyleProp<ViewStyle>;
}

export interface OpenTypeTextProps extends OpenTypeTextBaseProps {
  children?: string;
  value?: string;
}

export interface OpenTypeTextInputProps extends OpenTypeTextBaseProps {
  value: string;
}

export interface ModuleInfo {
  platform: 'ios' | 'android' | 'web';
  harfbuzzVersion: string;
  loadedFonts: string[];
  fontLoaded: boolean;
}

export interface ShapeTextResult {
  shapingMs: number;
  glyphCount: number;
  lineCount: number;
  maxColumns: number;
}

export interface NativeBenchmarkResult {
  minMs: number;
  medianMs: number;
  p95Ms: number;
  meanMs: number;
  maxMs: number;
  glyphsPerSec: number;
  glyphCount: number;
  charCount: number;
  lineCount: number;
  iterations: number;
}

export interface BenchmarkCorpusItem {
  id: string;
  label: string;
  description: string;
  iterations: number;
  warmup: number;
  code: string;
}

export interface BenchmarkCaseResult extends NativeBenchmarkResult {
  id: string;
  label: string;
  description: string;
  jsBaselineMedianMs: number;
  jsBaselineTokens: number;
}

export interface BenchmarkSuiteResult {
  platform: 'ios' | 'android' | 'web';
  harfbuzzVersion: string;
  fontFamily: string;
  fontVariationSettings?: FontVariationSettings;
  fontPalette?: FontPalette;
  totalSuiteMs: number;
  cases: BenchmarkCaseResult[];
}
