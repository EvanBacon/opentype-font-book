import { requireNativeViewManager } from 'expo-modules-core';
import * as React from 'react';
import { PixelRatio, Platform, type NativeSyntheticEvent, type ViewProps } from 'react-native';

import {
  parseFontFeatureSettings,
  parseFontPalette,
  parseFontVariationSettings,
  resolveForegroundRgba,
} from './cssFontProps';
import type {
  OpenTypeTextBaseProps,
  OpenTypeTextInputProps,
  OpenTypeTextProps,
  ParsedColorOverride,
  ParsedFeature,
  ParsedVariation,
  ShapeStatsEvent,
  TextOrientation,
  WritingMode,
} from './GeistMonoHighlight.types';

type ChangeCodeEvent = NativeSyntheticEvent<{ code: string; eventCount: number }>;

interface NativeViewProps extends ViewProps {
  code: string;
  mostRecentEventCount: number;
  fontFamily: string;
  plainFontFamily?: string;
  variations: ParsedVariation[];
  features: ParsedFeature[];
  paletteIndex: number;
  isDarkPalette: boolean;
  colorOverrides: ParsedColorOverride[];
  fontSize: number;
  lineHeightMultiplier: number;
  editable: boolean;
  selectable: boolean;
  scrollEnabled: boolean;
  showLineNumbers: boolean;
  wordWrap: boolean;
  foregroundColorHex: string;
  writingMode: WritingMode;
  textOrientation: TextOrientation;
  onChangeCode?: (event: ChangeCodeEvent) => void;
  onShapeStats?: (event: NativeSyntheticEvent<ShapeStatsEvent>) => void;
}

const NativeView: React.ComponentType<NativeViewProps> =
  requireNativeViewManager('GeistMonoHighlight');

// Vertical text insets applied by both native views.
const VERTICAL_INSET = 12 + 20;

/** Height of all lines plus insets, matching how the native views round line heights. */
function getContentHeight(text: string, lineHeight: number): number {
  const lineCount = text.split(/\r\n?|\n/).length;
  const scale = Platform.OS === 'android' ? PixelRatio.get() : 1;
  const nativeLineHeight = Math.ceil(lineHeight * scale - 0.001) / scale;
  return Math.ceil(lineCount * nativeLineHeight + VERTICAL_INSET);
}

export function OpenTypeTextView({
  value,
  children,
  fontFamily,
  plainFontFamily,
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
  showLineNumbers = false,
  wordWrap = false,
  onChangeText,
  onShapeStats,
  style,
}: OpenTypeTextBaseProps & { value?: string; children?: string }) {
  const text = value ?? children ?? '';

  const variations = React.useMemo(
    () => parseFontVariationSettings(fontVariationSettings),
    [fontVariationSettings]
  );

  const features = React.useMemo(
    () => parseFontFeatureSettings(fontFeatureSettings, fontKerning),
    [fontFeatureSettings, fontKerning]
  );

  const palette = React.useMemo(
    () => parseFontPalette(fontPalette),
    [fontPalette]
  );

  const lineHeightMultiplier = lineHeight && fontSize > 0 ? lineHeight / fontSize : 1.65;

  const foregroundRgba = resolveForegroundRgba(color, palette.isDark);
  const foregroundColorHex = `#${foregroundRgba.toString(16).padStart(8, '0')}`;

  // Echoed back so native can tell whether `code` was rendered before or after the user's latest
  // edit. It also makes this re-render after each edit, which reverts edits the parent rejected.
  const [mostRecentEventCount, setMostRecentEventCount] = React.useState(0);
  const [verticalContentHeight, setVerticalContentHeight] = React.useState<number | undefined>(undefined);

  const handleChangeCode = React.useCallback(
    (event: ChangeCodeEvent) => {
      onChangeText?.(event.nativeEvent.code);
      setMostRecentEventCount(event.nativeEvent.eventCount);
    },
    [onChangeText]
  );

  const handleShapeStats = React.useCallback(
    (event: NativeSyntheticEvent<ShapeStatsEvent>) => {
      const h = event.nativeEvent.contentHeight;
      if (typeof h === 'number' && h > 0) {
        setVerticalContentHeight(Math.ceil(h));
      }
      onShapeStats?.(event.nativeEvent);
    },
    [onShapeStats]
  );

  return (
    <NativeView
      code={text}
      mostRecentEventCount={mostRecentEventCount}
      fontFamily={fontFamily}
      plainFontFamily={plainFontFamily}
      variations={variations}
      features={features}
      paletteIndex={palette.paletteIndex}
      isDarkPalette={palette.isDark}
      colorOverrides={palette.colorOverrides}
      fontSize={fontSize}
      lineHeightMultiplier={lineHeightMultiplier}
      editable={editable}
      selectable={selectable}
      scrollEnabled={scrollEnabled}
      showLineNumbers={showLineNumbers}
      wordWrap={wordWrap}
      foregroundColorHex={foregroundColorHex}
      writingMode={writingMode}
      textOrientation={textOrientation}
      onChangeCode={handleChangeCode}
      onShapeStats={handleShapeStats}
      // Native text does not size itself in Yoga. Without its own scrolling it needs its full height.
      style={
        scrollEnabled
          ? style
          : [
              {
                minHeight:
                  writingMode !== 'horizontal-tb' && verticalContentHeight
                    ? verticalContentHeight
                    : getContentHeight(text, fontSize * lineHeightMultiplier),
              },
              style,
            ]
      }
    />
  );
}

/**
 * Web-API OpenType color/variable font text component (read-only by default).
 * Uses embedded HarfBuzz + COLR/CPAL on iOS & Android and standard CSS on Web.
 */
export function OpenTypeText(props: OpenTypeTextProps) {
  return <OpenTypeTextView {...props} editable={props.editable ?? false} />;
}

/**
 * Web-API OpenType color/variable font text input component (editable by default).
 * Uses a single native UITextView/AppCompatEditText with HarfBuzz shaping on iOS & Android
 * and a standard CSS-styled <textarea> on Web.
 */
export function OpenTypeTextInput(props: OpenTypeTextInputProps) {
  return <OpenTypeTextView {...props} editable={props.editable ?? true} />;
}
