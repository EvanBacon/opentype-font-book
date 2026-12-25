import { requireNativeModule } from 'expo-modules-core';
import { Image } from 'react-native';

import {
  parseFontFeatureSettings,
  parseFontPalette,
  parseFontVariationSettings,
  resolveForegroundRgba,
} from './cssFontProps';
import type {
  FontSource,
  LoadedFontInfo,
  ModuleInfo,
  NativeBenchmarkResult,
  ParsedColorOverride,
  ParsedFeature,
  ParsedVariation,
  ShapeOptions,
  ShapeTextResult,
} from './GeistMonoHighlight.types';

interface NativeGeistMonoHighlightModule {
  loadFont(family: string, uri: string): Promise<LoadedFontInfo>;
  unloadFont(family: string): boolean;
  isFontLoaded(family: string): boolean;
  getLoadedFonts(): string[];
  getInfo(): ModuleInfo;
  shapeText(
    family: string,
    text: string,
    variations: ParsedVariation[],
    features: ParsedFeature[],
    paletteIndex: number,
    colorOverrides: ParsedColorOverride[],
    fgRgba: number
  ): Promise<ShapeTextResult>;
  benchmark(
    family: string,
    text: string,
    variations: ParsedVariation[],
    features: ParsedFeature[],
    paletteIndex: number,
    colorOverrides: ParsedColorOverride[],
    iterations: number,
    warmup: number
  ): Promise<NativeBenchmarkResult>;
}

const NativeModule = requireNativeModule<NativeGeistMonoHighlightModule>('GeistMonoHighlight');

function resolveFontSourceUri(source: FontSource): string {
  if (typeof source === 'string') return source;
  if (typeof source === 'number') {
    const resolved = Image.resolveAssetSource(source);
    if (!resolved?.uri) {
      throw new Error(`Could not resolve font asset module ID: ${source}`);
    }
    return resolved.uri;
  }
  if (source && typeof source === 'object' && typeof source.uri === 'string') {
    return source.uri;
  }
  throw new Error('Invalid font source: expected require(...) asset ID, URI string, or { uri }');
}

/**
 * Load an OpenType font (.ttf / .otf) into the native HarfBuzz + platform font registry
 * under the given `family` name (mirrors `new FontFace(family, source)` + `document.fonts.add`).
 */
export async function loadFont(family: string, source: FontSource): Promise<LoadedFontInfo> {
  const uri = resolveFontSourceUri(source);
  return NativeModule.loadFont(family, uri);
}

/**
 * Unload a previously registered font family and release its native resources.
 */
export function unloadFont(family: string): boolean {
  return NativeModule.unloadFont(family);
}

/**
 * Returns true if the given font family is currently loaded in the native registry.
 */
export function isFontLoaded(family: string): boolean {
  return NativeModule.isFontLoaded(family);
}

/**
 * Returns all currently loaded font family names.
 */
export function getLoadedFonts(): string[] {
  return NativeModule.getLoadedFonts();
}

export function getInfo(): ModuleInfo {
  return NativeModule.getInfo();
}

function assertFontLoaded(family: string): void {
  if (!NativeModule.isFontLoaded(family)) {
    throw new Error(`Font family "${family}" is not loaded. Call loadFont() first.`);
  }
}

export async function shapeText(
  text: string,
  options: ShapeOptions
): Promise<ShapeTextResult> {
  assertFontLoaded(options.fontFamily);
  const variations = parseFontVariationSettings(options.fontVariationSettings);
  const features = parseFontFeatureSettings(options.fontFeatureSettings, options.fontKerning);
  const pal = parseFontPalette(options.fontPalette);
  const fgRgba = resolveForegroundRgba(options.color, pal.isDark);
  return NativeModule.shapeText(
    options.fontFamily,
    text,
    variations,
    features,
    pal.paletteIndex,
    pal.colorOverrides,
    fgRgba
  );
}

export async function benchmark(
  text: string,
  options: ShapeOptions & { iterations?: number; warmup?: number }
): Promise<NativeBenchmarkResult> {
  assertFontLoaded(options.fontFamily);
  const variations = parseFontVariationSettings(options.fontVariationSettings);
  const features = parseFontFeatureSettings(options.fontFeatureSettings, options.fontKerning);
  const pal = parseFontPalette(options.fontPalette);
  return NativeModule.benchmark(
    options.fontFamily,
    text,
    variations,
    features,
    pal.paletteIndex,
    pal.colorOverrides,
    options.iterations ?? 30,
    options.warmup ?? 5
  );
}

export default NativeModule;
