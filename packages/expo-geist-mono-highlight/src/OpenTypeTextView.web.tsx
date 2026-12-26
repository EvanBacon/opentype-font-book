import * as React from 'react';
import { View } from 'react-native';

import {
  formatFontFeatureSettings,
  formatFontVariationSettings,
  formatOverrideColors,
  parseFontPalette,
} from './cssFontProps';
import type {
  FontPalette,
  OpenTypeTextBaseProps,
  OpenTypeTextInputProps,
  OpenTypeTextProps,
} from './GeistMonoHighlight.types';

/**
 * Resolve `fontPalette` to a CSS `font-palette` value, injecting an `@font-palette-values` rule for
 * palettes that have no keyword (numeric indices and color overrides).
 */
function useCssFontPalette(fontFamily: string, fontPalette?: FontPalette): string {
  const name = `--ot-palette-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  let css: string | null = null;
  if (fontPalette != null && typeof fontPalette !== 'string') {
    const overrides =
      typeof fontPalette === 'object' ? formatOverrideColors(fontPalette.overrideColors) : '';
    css = [
      `@font-palette-values ${name} {`,
      `  font-family: ${JSON.stringify(fontFamily)};`,
      `  base-palette: ${parseFontPalette(fontPalette).paletteIndex};`,
      overrides && `  override-colors: ${overrides};`,
      '}',
    ]
      .filter(Boolean)
      .join('\n');
  }

  // Keyed on the CSS text, so inline `fontPalette` objects don't re-inject the rule every render.
  React.useInsertionEffect(() => {
    if (!css) return;
    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
    return () => styleEl.remove();
  }, [css]);

  if (css) return name;
  return fontPalette === 'light' || fontPalette === 'dark' ? fontPalette : 'normal';
}

export function OpenTypeTextView({
  value,
  children,
  fontFamily,
  fontVariationSettings,
  fontFeatureSettings,
  fontKerning,
  fontPalette,
  writingMode = 'horizontal-tb',
  textOrientation = 'mixed',
  color,
  fontSize = 13.5,
  lineHeight,
  editable = false,
  selectable = true,
  scrollEnabled = true,
  wordWrap,
  onChangeText,
  style,
}: OpenTypeTextBaseProps & { value?: string; children?: string }) {
  const text = value ?? children ?? '';
  const cssPalette = useCssFontPalette(fontFamily, fontPalette);
  const isDark = parseFontPalette(fontPalette).isDark;
  const isVertical = writingMode === 'vertical-lr' || writingMode === 'vertical-rl';

  const textCss: React.CSSProperties = {
    // Quoted, since family names may contain characters that are not valid CSS identifiers.
    fontFamily: `${JSON.stringify(fontFamily)}, monospace`,
    fontSize,
    lineHeight: `${lineHeight || Math.ceil(fontSize * 1.65)}px`,
    color: color ?? (isDark ? '#ededed' : '#171717'),
    fontVariationSettings: formatFontVariationSettings(fontVariationSettings),
    fontFeatureSettings: formatFontFeatureSettings(fontFeatureSettings),
    fontKerning: fontKerning ?? 'auto',
    fontPalette: cssPalette,
    writingMode,
    textOrientation,
    tabSize: 2,
    margin: 0,
    padding: '12px 20px 20px 14px',
    overflow: scrollEnabled ? 'auto' : 'hidden',
    // Vertical document fonts keep `pre` so OpenType owns line breaks.
    // Ligature-expanding fonts can opt out of wrapping with wordWrap={false}.
    whiteSpace: isVertical || wordWrap === false ? 'pre' : 'pre-wrap',
    overflowWrap: isVertical ? undefined : 'break-word',
    wordBreak: isVertical ? undefined : 'break-word',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    resize: 'none',
    boxSizing: 'border-box',
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
    // Fill the container when it has a size, otherwise fit the text.
    flex: scrollEnabled ? '1 1 auto' : '1 0 auto',
    minHeight: 0,
    userSelect: editable || selectable ? 'text' : 'none',
  };

  // `style` belongs to a View, like on native, so React Native-only styles (`paddingHorizontal`,
  // arrays, ...) work and sizing/background are not clobbered by the text styles above.
  return (
    <View
      style={[
        { overflow: 'hidden', width: '100%', maxWidth: '100%', minWidth: 0 },
        style,
      ]}
    >
      {editable ? (
        <textarea
          value={text}
          onChange={(e) => onChangeText?.(e.target.value)}
          rows={text.split('\n').length}
          wrap={isVertical || wordWrap === false ? 'off' : 'soft'}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          style={textCss}
        />
      ) : (
        <pre style={textCss}>{text}</pre>
      )}
    </View>
  );
}

export function OpenTypeText(props: OpenTypeTextProps) {
  return <OpenTypeTextView {...props} editable={props.editable ?? false} />;
}

export function OpenTypeTextInput(props: OpenTypeTextInputProps) {
  return <OpenTypeTextView {...props} editable={props.editable ?? true} />;
}
