import type {
  FontSource,
  LoadedFontInfo,
  ModuleInfo,
  NativeBenchmarkResult,
  ShapeOptions,
  ShapeTextResult,
} from './GeistMonoHighlight.types';

const loadedFaces = new Map<string, FontFace>();

function resolveWebFontUrl(source: FontSource): string {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && typeof source.uri === 'string') {
    return source.uri;
  }
  throw new Error('On web, loadFont expects a URL string or { uri } source.');
}

export async function loadFont(family: string, source: FontSource): Promise<LoadedFontInfo> {
  const url = resolveWebFontUrl(source);
  const face = new FontFace(family, `url(${JSON.stringify(url)})`);
  const loaded = await face.load();
  // Reloading a family replaces it, like on native, instead of stacking a second face.
  const previous = loadedFaces.get(family);
  if (previous) document.fonts.delete(previous);
  document.fonts.add(loaded);
  loadedFaces.set(family, loaded);
  return {
    family,
    harfbuzzVersion: 'browser',
    paletteCount: 0,
    hasColorTables: true,
    axes: [],
  };
}

export function unloadFont(family: string): boolean {
  const face = loadedFaces.get(family);
  if (!face) return false;
  document.fonts.delete(face);
  loadedFaces.delete(family);
  return true;
}

export function isFontLoaded(family: string): boolean {
  return loadedFaces.has(family);
}

export function getLoadedFonts(): string[] {
  return Array.from(loadedFaces.keys()).sort();
}

export function getInfo(): ModuleInfo {
  const loaded = getLoadedFonts();
  return {
    platform: 'web',
    harfbuzzVersion: 'browser',
    loadedFonts: loaded,
    fontLoaded: loaded.length > 0,
  };
}

export async function shapeText(
  text: string,
  _options: ShapeOptions
): Promise<ShapeTextResult> {
  const lines = text.split(/\r\n?|\n/);
  const maxColumns = lines.reduce((m, l) => Math.max(m, l.length), 0);
  return {
    shapingMs: 0,
    glyphCount: text.length,
    lineCount: lines.length,
    maxColumns,
  };
}

export async function benchmark(
  text: string,
  options: ShapeOptions & { iterations?: number; warmup?: number }
): Promise<NativeBenchmarkResult> {
  const lines = text.split(/\r\n?|\n/);
  return {
    minMs: 0,
    medianMs: 0,
    p95Ms: 0,
    meanMs: 0,
    maxMs: 0,
    glyphsPerSec: 0,
    glyphCount: text.length,
    charCount: text.length,
    lineCount: lines.length,
    iterations: options.iterations ?? 1,
  };
}
