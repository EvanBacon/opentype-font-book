import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  OpenTypeText,
  OpenTypeTextInput,
  type FontPalette,
  type ShapeStatsEvent,
} from 'expo-geist-mono-highlight';
import type { FontEntry } from '../data/catalog';
import {
  ensureFontLoaded,
  ensurePlainMonoLoaded,
  formatBytes,
  preprocessFontText,
} from '../utils/fontLoader';
import { MacButton, MONO_UI, SYSTEM_UI, type MacTheme } from './MacChrome';

const POINT_SIZES = [14, 18, 24, 32, 48];

function buildAxisSteps(min: number, max: number): number[] {
  const range = max - min;
  if (range <= 0) return [min];
  if (Number.isInteger(min) && Number.isInteger(max) && range <= 6) {
    return Array.from({ length: range + 1 }, (_, i) => min + i);
  }
  return Array.from(
    new Set(
      Array.from({ length: 5 }, (_, i) => Math.round(min + (range * i) / 4))
    )
  );
}

interface SpecimenPaneProps {
  font: FontEntry;
  theme: MacTheme;
  isWide: boolean;
}

export function SpecimenPane({ font, theme, isWide }: SpecimenPaneProps) {
  const [text, setText] = useState(font.presets[0]?.text ?? '');
  const [fontSize, setFontSize] = useState(font.defaultSize);
  const [paletteIndex, setPaletteIndex] = useState<number>(
    theme.dark && font.stats.cpalPalettes >= 2 ? 1 : 0
  );
  const [variations, setVariations] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const ax of font.stats.fvarAxes) {
      init[ax.tag] = font.defaultVariations[ax.tag] ?? ax.default;
    }
    return init;
  });
  const [loadedFamily, setLoadedFamily] = useState<string | null>(null);
  const [plainFamily, setPlainFamily] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [shapeStats, setShapeStats] = useState<ShapeStatsEvent | null>(null);
  const [editingMarkdown, setEditingMarkdown] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Track iOS/Android keyboard visibility for clean Done button & auto-collapsing inspector
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const subHide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  // Reset state whenever selected font changes
  useEffect(() => {
    setText(font.presets[0]?.text ?? '');
    setFontSize(font.defaultSize);
    setPaletteIndex(theme.dark && font.stats.cpalPalettes >= 2 ? 1 : 0);
    const nextVars: Record<string, number> = {};
    for (const ax of font.stats.fvarAxes) {
      nextVars[ax.tag] = font.defaultVariations[ax.tag] ?? ax.default;
    }
    setVariations(nextVars);
    setShapeStats(null);
    setEditingMarkdown(false);
  }, [font.id]);

  // Sync default light/dark palette when desktop theme toggles (for 2-palette Light/Dark fonts)
  useEffect(() => {
    if (font.stats.cpalPalettes >= 2) {
      setPaletteIndex(theme.dark ? 1 : 0);
    }
  }, [theme.dark, font.id]);

  // Lazily load the selected OpenType font
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setLoadedFamily(null);

    Promise.all([ensureFontLoaded(font), ensurePlainMonoLoaded()])
      .then(([fam, plain]) => {
        if (cancelled) return;
        setLoadedFamily(fam);
        setPlainFamily(plain);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [font.id]);

  const fontPalette: FontPalette = useMemo(() => {
    if (font.stats.cpalPalettes <= 1) return 'normal';
    if (paletteIndex === 0) return 'light';
    if (paletteIndex === 1) return 'dark';
    return paletteIndex;
  }, [font.stats.cpalPalettes, paletteIndex]);

  const renderedText = useMemo(
    () => preprocessFontText(text, font.preprocess),
    [text, font.preprocess]
  );

  const isVertical = font.writingMode === 'vertical-lr';
  const isStaged = font.inputMode === 'staged';
  const canvasDark = font.stats.cpalPalettes >= 2 ? paletteIndex === 1 : theme.dark;
  const canvasBg = canvasDark ? '#0D0D11' : '#FFFFFF';
  const canvasFg = canvasDark ? '#F0F0F5' : '#141418';

  const setAxisValue = (tag: string, val: number) => {
    setVariations((prev) => ({ ...prev, [tag]: val }));
  };

  const showInspectorBody = inspectorOpen && (isWide || !keyboardVisible);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Preset & Action Strip */}
      <View
        style={[
          styles.toolbar,
          { borderBottomColor: theme.subtleBorder, backgroundColor: theme.surfaceBg },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.toolbarScroll}
          style={styles.toolbarScrollFlex}
        >
          {font.presets.map((preset) => (
            <MacButton
              key={preset.label}
              label={preset.label}
              active={text === preset.text}
              theme={theme}
              compact
              onPress={() => setText(preset.text)}
            />
          ))}
          {isVertical && (
            <MacButton
              label={editingMarkdown ? 'Preview' : 'Full Editor'}
              active={editingMarkdown}
              theme={theme}
              compact
              onPress={() => setEditingMarkdown((v) => !v)}
            />
          )}
          <MacButton
            label="Reset"
            theme={theme}
            compact
            onPress={() => setText(font.presets[0]?.text ?? '')}
          />
        </ScrollView>

        {keyboardVisible && (
          <View style={styles.doneBtnWrap}>
            <MacButton
              label="Done"
              active
              theme={theme}
              compact
              onPress={() => Keyboard.dismiss()}
            />
          </View>
        )}
      </View>

      {/* Staged Native Input Bar for Ligature-Expanding / Layout-Transforming Fonts */}
      {isStaged && !editingMarkdown && (
        <View
          style={[
            styles.stagedBar,
            {
              backgroundColor: theme.windowBg,
              borderBottomColor: theme.subtleBorder,
            },
          ]}
        >
          <View
            style={[
              styles.stagedInputWrap,
              {
                backgroundColor: theme.canvasBg,
                borderColor: theme.border,
              },
            ]}
          >
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={font.inputPlaceholder ?? `Type text for ${font.name}...`}
              placeholderTextColor={theme.textMuted}
              multiline={isVertical || text.includes('\n')}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType={isVertical ? 'default' : 'done'}
              blurOnSubmit={!isVertical}
              style={[
                styles.stagedInput,
                { color: theme.text },
              ]}
            />
            {text.length > 0 && (
              <Pressable
                onPress={() => setText('')}
                hitSlop={8}
                style={[styles.clearBtn, { backgroundColor: theme.badgeBg }]}
              >
                <Text style={[styles.clearBtnText, { color: theme.text }]}>×</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Live Interactive OpenType Specimen Stage */}
      <View
        style={[
          styles.canvasFrame,
          {
            backgroundColor: canvasBg,
            borderBottomColor: theme.border,
          },
        ]}
      >
        {loading ? (
          <View style={styles.centerOverlay}>
            <ActivityIndicator size="small" color={canvasFg} />
            <Text style={[styles.loadingText, { color: canvasFg }]}>
              Loading {font.name} ({formatBytes(font.stats.sizeBytes)})...
            </Text>
          </View>
        ) : loadError ? (
          <View style={styles.centerOverlay}>
            <Text style={[styles.errorText, { color: '#D32F2F' }]}>
              Could not load font: {loadError}
            </Text>
          </View>
        ) : loadedFamily ? (
          isVertical ? (
            editingMarkdown ? (
              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.rawEditor,
                  { color: canvasFg, fontFamily: MONO_UI, fontSize: 13.5 },
                ]}
              />
            ) : (
              <ScrollView
                style={styles.canvasFill}
                keyboardDismissMode="interactive"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.verticalCanvasContent}
              >
                <OpenTypeText
                  fontFamily={loadedFamily}
                  fontVariationSettings={variations}
                  fontKerning={font.fontKerning}
                  fontPalette={fontPalette}
                  writingMode={font.writingMode}
                  textOrientation={font.textOrientation}
                  color={canvasFg}
                  fontSize={fontSize}
                  lineHeight={Math.round(fontSize * 1.45)}
                  editable={false}
                  selectable={false}
                  scrollEnabled={false}
                  onShapeStats={setShapeStats}
                  style={styles.verticalView}
                >
                  {renderedText}
                </OpenTypeText>
              </ScrollView>
            )
          ) : isStaged ? (
            <OpenTypeText
              value={renderedText}
              fontFamily={loadedFamily}
              plainFontFamily={plainFamily}
              fontVariationSettings={variations}
              fontKerning={font.fontKerning}
              fontPalette={fontPalette}
              writingMode={font.writingMode}
              textOrientation={font.textOrientation}
              color={canvasFg}
              fontSize={fontSize}
              lineHeight={Math.round(fontSize * 1.38)}
              editable={false}
              selectable={false}
              scrollEnabled
              wordWrap={Boolean(font.wordWrap)}
              onShapeStats={setShapeStats}
              style={styles.inputCanvas}
            />
          ) : (
            <OpenTypeTextInput
              value={renderedText}
              onChangeText={setText}
              fontFamily={loadedFamily}
              plainFontFamily={plainFamily}
              fontVariationSettings={variations}
              fontKerning={font.fontKerning}
              fontPalette={fontPalette}
              writingMode={font.writingMode}
              textOrientation={font.textOrientation}
              color={canvasFg}
              fontSize={fontSize}
              lineHeight={Math.round(fontSize * 1.5)}
              editable
              scrollEnabled
              wordWrap={Boolean(font.wordWrap)}
              onShapeStats={setShapeStats}
              style={styles.inputCanvas}
            />
          )
        ) : null}
      </View>

      {/* Collapsible Controls & Get Info Drawer Header */}
      <Pressable
        onPress={() => {
          if (keyboardVisible) Keyboard.dismiss();
          setInspectorOpen((v) => !v);
        }}
        style={[
          styles.inspectorHeader,
          {
            backgroundColor: theme.surfaceBg,
            borderBottomColor: showInspectorBody ? theme.subtleBorder : 'transparent',
          },
        ]}
      >
        <Text style={[styles.inspectorHeaderTitle, { color: theme.text }]}>
          {showInspectorBody ? '▾ Controls & Get Info' : '▸ Controls & Get Info'}
        </Text>
        <Text style={[styles.inspectorHeaderMeta, { color: theme.textMuted }]}>
          {fontSize}pt
          {shapeStats ? ` · ${shapeStats.shapingMs.toFixed(1)}ms` : ''}
        </Text>
      </Pressable>

      {/* Steve Jobs Font Controls + Get Info Inspector */}
      {showInspectorBody && (
        <ScrollView
          style={[styles.inspectorScroll, { backgroundColor: theme.windowBg }]}
          contentContainerStyle={styles.inspectorContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Point Size Row */}
          <View style={styles.controlRow}>
            <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
              SIZE ({fontSize})
            </Text>
            <View style={styles.controlGroup}>
              <MacButton
                label="−"
                theme={theme}
                compact
                onPress={() => setFontSize((s) => Math.max(10, s - 4))}
              />
              {POINT_SIZES.map((sz) => (
                <MacButton
                  key={sz}
                  label={String(sz)}
                  active={fontSize === sz}
                  theme={theme}
                  compact
                  onPress={() => setFontSize(sz)}
                />
              ))}
              <MacButton
                label="+"
                theme={theme}
                compact
                onPress={() => setFontSize((s) => Math.min(96, s + 4))}
              />
            </View>
          </View>

          {/* CPAL Palette Selector */}
          {font.stats.cpalPalettes >= 2 && (
            <View style={styles.controlRow}>
              <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
                PALETTE
              </Text>
              <View style={styles.controlGroup}>
                {Array.from({ length: font.stats.cpalPalettes }, (_, i) => {
                  const label =
                    i === 0 ? 'Light (0)' : i === 1 ? 'Dark (1)' : `Palette ${i}`;
                  return (
                    <MacButton
                      key={i}
                      label={label}
                      active={paletteIndex === i}
                      theme={theme}
                      compact
                      onPress={() => setPaletteIndex(i)}
                    />
                  );
                })}
              </View>
            </View>
          )}

          {/* Dynamic Variable Font Axes (fvar) */}
          {font.stats.fvarAxes.map((ax) => {
            const current = variations[ax.tag] ?? ax.default;
            const labelMap = font.axisLabels[ax.tag];
            const isDiscreteNamed = Boolean(
              labelMap && Object.keys(labelMap).length > 0
            );
            const steps = isDiscreteNamed
              ? Object.keys(labelMap).map((k) => Number(k))
              : buildAxisSteps(ax.min, ax.max);

            return (
              <View key={ax.tag} style={styles.controlRow}>
                <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
                  {ax.tag} ({Math.round(current)})
                </Text>
                <View style={styles.controlGroup}>
                  {steps.map((val) => {
                    const lbl = labelMap?.[String(val)] ?? String(val);
                    return (
                      <MacButton
                        key={val}
                        label={lbl}
                        active={Math.round(current) === val}
                        theme={theme}
                        compact
                        onPress={() => setAxisValue(ax.tag, val)}
                      />
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Classic Macintosh "Get Info" Box */}
          <View
            style={[
              styles.infoBox,
              {
                borderColor: theme.subtleBorder,
                backgroundColor: theme.surfaceBg,
              },
            ]}
          >
            <Text style={[styles.tagline, { color: theme.text }]}>
              {font.tagline}
            </Text>
            <View style={styles.metaRow}>
              <Text style={[styles.metaText, { color: theme.textMuted }]}>
                By {font.authorName} (@{font.authorHandle}) · {font.category}
              </Text>
              <View style={styles.linkRow}>
                <Pressable onPress={() => Linking.openURL(font.xUrl)}>
                  <Text style={[styles.linkText, { color: theme.text }]}>
                    X Post ↗
                  </Text>
                </Pressable>
                {font.demoUrl ? (
                  <Pressable onPress={() => Linking.openURL(font.demoUrl)}>
                    <Text style={[styles.linkText, { color: theme.text }]}>
                      Demo Site ↗
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
            <View
              style={[
                styles.telemetryRow,
                { borderTopColor: theme.subtleBorder },
              ]}
            >
              <Text style={[styles.telemetryText, { color: theme.textMuted }]}>
                {font.stats.glyphCount.toLocaleString()} glyphs ·{' '}
                {font.stats.gsubLookups.toLocaleString()} GSUB ·{' '}
                {font.stats.gposLookups.toLocaleString()} GPOS ·{' '}
                {font.stats.colrVersion !== null
                  ? `COLR v${font.stats.colrVersion}`
                  : 'Monochrome'}{' '}
                · {formatBytes(font.stats.sizeBytes)}
                {shapeStats
                  ? ` · Shaped ${shapeStats.glyphCount} glyphs in ${shapeStats.shapingMs.toFixed(1)} ms`
                  : ''}
              </Text>
            </View>
          </View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
  },
  toolbar: {
    borderBottomWidth: 1,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolbarScrollFlex: {
    flex: 1,
  },
  toolbarScroll: {
    paddingHorizontal: 10,
    gap: 6,
    alignItems: 'center',
  },
  doneBtnWrap: {
    paddingHorizontal: 8,
  },
  stagedBar: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1.5,
  },
  stagedInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: Platform.OS === 'ios' ? 7 : 4,
    gap: 8,
  },
  stagedInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: MONO_UI,
    maxHeight: 72,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 17,
  },
  canvasFrame: {
    flex: 1,
    minHeight: 180,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
    borderBottomWidth: 1.5,
  },
  canvasFill: {
    flex: 1,
    minWidth: 0,
    width: '100%',
  },
  inputCanvas: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
    padding: 12,
  },
  verticalCanvasContent: {
    padding: 14,
    minHeight: 300,
  },
  verticalView: {
    minHeight: 320,
    width: '100%',
  },
  rawEditor: {
    flex: 1,
    padding: 14,
    textAlignVertical: 'top',
  },
  centerOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 20,
  },
  loadingText: {
    fontSize: 12,
    fontFamily: MONO_UI,
  },
  errorText: {
    fontSize: 12,
    fontFamily: MONO_UI,
    textAlign: 'center',
  },
  inspectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  inspectorHeaderTitle: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
  },
  inspectorHeaderMeta: {
    fontSize: 11,
    fontFamily: MONO_UI,
  },
  inspectorScroll: {
    maxHeight: Platform.OS === 'web' ? 270 : 230,
  },
  inspectorContent: {
    padding: 10,
    gap: 8,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  controlLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    fontFamily: MONO_UI,
    minWidth: 70,
  },
  controlGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: 4,
    padding: 9,
    marginTop: 2,
    gap: 6,
  },
  tagline: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: SYSTEM_UI,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    fontSize: 11,
    fontFamily: MONO_UI,
  },
  linkRow: {
    flexDirection: 'row',
    gap: 12,
  },
  linkText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_UI,
    textDecorationLine: 'underline',
  },
  telemetryRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  telemetryText: {
    fontSize: 10.5,
    fontFamily: MONO_UI,
  },
});
