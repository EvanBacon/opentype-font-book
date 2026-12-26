import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

export interface MacTheme {
  dark: boolean;
  desktopBg: string;
  windowBg: string;
  canvasBg: string;
  surfaceBg: string;
  border: string;
  subtleBorder: string;
  shadow: string;
  text: string;
  textMuted: string;
  invertedBg: string;
  invertedText: string;
  stripeColor: string;
  badgeBg: string;
  badgeText: string;
  accentBg: string;
  accentText: string;
}

export const LIGHT_MAC_THEME: MacTheme = {
  dark: false,
  desktopBg: '#D6D6D2',
  windowBg: '#F6F6F4',
  canvasBg: '#FFFFFF',
  surfaceBg: '#EAEAE5',
  border: '#111111',
  subtleBorder: '#BDBDB6',
  shadow: '#111111',
  text: '#111111',
  textMuted: '#575752',
  invertedBg: '#111111',
  invertedText: '#FFFFFF',
  stripeColor: '#111111',
  badgeBg: '#E6E6E0',
  badgeText: '#111111',
  accentBg: '#111111',
  accentText: '#FFFFFF',
};

export const DARK_MAC_THEME: MacTheme = {
  dark: true,
  desktopBg: '#141418',
  windowBg: '#202026',
  canvasBg: '#101014',
  surfaceBg: '#2A2A32',
  border: '#8A8A96',
  subtleBorder: '#3B3B45',
  shadow: '#000000',
  text: '#F2F2F5',
  textMuted: '#A0A0AC',
  invertedBg: '#F2F2F5',
  invertedText: '#101014',
  stripeColor: '#62626E',
  badgeBg: '#30303A',
  badgeText: '#E2E2EC',
  accentBg: '#F2F2F5',
  accentText: '#101014',
};

export const MONO_UI = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
});

export const SYSTEM_UI = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: '-apple-system, BlinkMacSystemFont, "Geneva", "Chicago", "Helvetica Neue", sans-serif',
});

interface MacMenuBarProps {
  theme: MacTheme;
  fontCount: number;
  isWide: boolean;
  onToggleTheme: () => void;
  onRandomFont: () => void;
  onBack?: () => void;
  backLabel?: string;
}

export function MacMenuBar({
  theme,
  fontCount,
  isWide,
  onToggleTheme,
  onRandomFont,
  onBack,
  backLabel = 'Fonts',
}: MacMenuBarProps) {
  return (
    <View
      style={[
        styles.menuBar,
        {
          backgroundColor: theme.canvasBg,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.menuLeft}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={8}
            style={({ pressed }) => [
              styles.backPill,
              {
                borderColor: theme.border,
                backgroundColor: pressed ? theme.invertedBg : theme.surfaceBg,
              },
            ]}
          >
            {({ pressed }) => (
              <Text
                style={[
                  styles.backPillText,
                  { color: pressed ? theme.invertedText : theme.text },
                ]}
              >
                ‹ {backLabel}
              </Text>
            )}
          </Pressable>
        ) : (
          <View style={styles.brandRow}>
            <Text style={[styles.appleGlyph, { color: theme.text }]}></Text>
            <Text style={[styles.menuTitle, { color: theme.text }]}>
              Font Book &apos;84
            </Text>
          </View>
        )}

        {isWide && (
          <>
            <Text style={[styles.menuItem, { color: theme.textMuted }]}>File</Text>
            <Text style={[styles.menuItem, { color: theme.textMuted }]}>Edit</Text>
            <Text style={[styles.menuItem, { color: theme.textMuted }]}>Font</Text>
            <Text style={[styles.menuItem, { color: theme.textMuted }]}>Size</Text>
            <Text style={[styles.menuItem, { color: theme.textMuted }]}>Palette</Text>
          </>
        )}
      </View>

      <View style={styles.menuRight}>
        <Pressable
          onPress={onRandomFont}
          hitSlop={6}
          style={({ pressed }) => [
            styles.menuPill,
            {
              borderColor: theme.border,
              backgroundColor: pressed ? theme.invertedBg : theme.surfaceBg,
            },
          ]}
        >
          {({ pressed }) => (
            <Text
              style={[
                styles.menuPillText,
                { color: pressed ? theme.invertedText : theme.text },
              ]}
            >
              {isWide ? `🎲 Surprise (${fontCount})` : `🎲 ${fontCount}`}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={onToggleTheme}
          hitSlop={6}
          style={[
            styles.menuPill,
            {
              borderColor: theme.border,
              backgroundColor: theme.dark ? theme.invertedBg : theme.surfaceBg,
            },
          ]}
        >
          <Text
            style={[
              styles.menuPillText,
              { color: theme.dark ? theme.invertedText : theme.text },
            ]}
          >
            {theme.dark ? '☀ Light' : '☾ Dark'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

interface MacWindowProps {
  title: string;
  subtitle?: string;
  theme: MacTheme;
  onClose?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function MacWindow({
  title,
  subtitle,
  theme,
  onClose,
  onPrev,
  onNext,
  style,
  children,
}: MacWindowProps) {
  const showNav = Boolean(onPrev || onNext);

  return (
    <View
      style={[
        styles.windowOuter,
        {
          backgroundColor: theme.windowBg,
          borderColor: theme.border,
          shadowColor: theme.shadow,
        },
        style,
      ]}
    >
      {/* Classic Macintosh Pinstriped Title Bar */}
      <View
        style={[
          styles.titleBar,
          {
            backgroundColor: theme.windowBg,
            borderBottomColor: theme.border,
          },
        ]}
      >
        {/* Pinstripes behind title */}
        <View style={styles.stripesContainer} pointerEvents="none">
          {[0, 1, 2, 3, 4].map((idx) => (
            <View
              key={idx}
              style={[styles.stripeLine, { backgroundColor: theme.stripeColor }]}
            />
          ))}
        </View>

        {/* Left Close Box */}
        <Pressable
          onPress={onClose}
          disabled={!onClose}
          hitSlop={8}
          style={[styles.titleBoxWrap, { backgroundColor: theme.windowBg }]}
        >
          <View
            style={[
              styles.titleBox,
              { borderColor: theme.border, backgroundColor: theme.canvasBg },
            ]}
          />
        </Pressable>

        {/* Centered Title Label */}
        <View style={[styles.titleLabelWrap, { backgroundColor: theme.windowBg }]}>
          <Text numberOfLines={1} style={[styles.titleText, { color: theme.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[styles.subtitleText, { color: theme.textMuted }]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Right: Prev/Next Stepper or Classic Zoom Box */}
        {showNav ? (
          <View style={[styles.titleNavWrap, { backgroundColor: theme.windowBg }]}>
            <Pressable
              onPress={onPrev}
              hitSlop={6}
              style={({ pressed }) => [
                styles.titleNavBtn,
                {
                  borderColor: theme.border,
                  backgroundColor: pressed ? theme.invertedBg : theme.canvasBg,
                },
              ]}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.titleNavGlyph,
                    { color: pressed ? theme.invertedText : theme.text },
                  ]}
                >
                  ‹
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={onNext}
              hitSlop={6}
              style={({ pressed }) => [
                styles.titleNavBtn,
                {
                  borderColor: theme.border,
                  backgroundColor: pressed ? theme.invertedBg : theme.canvasBg,
                },
              ]}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.titleNavGlyph,
                    { color: pressed ? theme.invertedText : theme.text },
                  ]}
                >
                  ›
                </Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={[styles.titleBoxWrap, { backgroundColor: theme.windowBg }]}>
            <View
              style={[
                styles.titleBox,
                { borderColor: theme.border, backgroundColor: theme.canvasBg },
              ]}
            >
              <View
                style={[
                  styles.zoomInner,
                  {
                    borderRightColor: theme.border,
                    borderBottomColor: theme.border,
                  },
                ]}
              />
            </View>
          </View>
        )}
      </View>

      <View style={styles.windowBody}>{children}</View>
    </View>
  );
}

interface MacButtonProps {
  label: string;
  active?: boolean;
  theme: MacTheme;
  onPress: () => void;
  compact?: boolean;
}

export function MacButton({
  label,
  active = false,
  theme,
  onPress,
  compact = false,
}: MacButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          borderColor: theme.border,
          backgroundColor: active || pressed ? theme.invertedBg : theme.canvasBg,
        },
      ]}
    >
      {({ pressed }) => (
        <Text
          style={[
            styles.buttonText,
            compact && styles.buttonTextCompact,
            { color: active || pressed ? theme.invertedText : theme.text },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menuBar: {
    height: 42,
    paddingHorizontal: 10,
    borderBottomWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  appleGlyph: {
    fontSize: 17,
    fontWeight: '700',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
    letterSpacing: -0.2,
  },
  menuItem: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: SYSTEM_UI,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backPill: {
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  backPillText: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
  },
  menuPill: {
    borderWidth: 1.25,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  menuPillText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: SYSTEM_UI,
  },
  windowOuter: {
    borderWidth: 2,
    borderRadius: 4,
    overflow: 'hidden',
    minWidth: 0,
    maxWidth: '100%',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 0,
      },
      android: {
        elevation: 3,
      },
      default: {
        boxShadow: '3px 3px 0px rgba(0,0,0,0.22)',
      },
    }),
  },
  titleBar: {
    height: 34,
    borderBottomWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    position: 'relative',
  },
  stripesContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    gap: 2.5,
    paddingHorizontal: 6,
    opacity: 0.22,
  },
  stripeLine: {
    height: 1,
    width: '100%',
  },
  titleBoxWrap: {
    paddingHorizontal: 4,
    zIndex: 2,
  },
  titleBox: {
    width: 14,
    height: 14,
    borderWidth: 1.5,
  },
  zoomInner: {
    width: 7,
    height: 7,
    borderRightWidth: 1.25,
    borderBottomWidth: 1.25,
  },
  titleLabelWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingHorizontal: 10,
    maxWidth: '66%',
    zIndex: 2,
  },
  titleText: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
    flexShrink: 1,
  },
  subtitleText: {
    fontSize: 11,
    fontFamily: MONO_UI,
  },
  titleNavWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 4,
    zIndex: 2,
  },
  titleNavBtn: {
    width: 26,
    height: 24,
    borderWidth: 1.5,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleNavGlyph: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
    marginTop: -1,
  },
  windowBody: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
  },
  button: {
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCompact: {
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  buttonText: {
    fontSize: 12.5,
    fontWeight: '700',
    fontFamily: SYSTEM_UI,
  },
  buttonTextCompact: {
    fontSize: 11.5,
  },
});
