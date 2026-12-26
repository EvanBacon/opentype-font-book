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
  desktopBg: '#D4D4D4',
  windowBg: '#F6F6F4',
  canvasBg: '#FFFFFF',
  surfaceBg: '#EAEAE6',
  border: '#111111',
  subtleBorder: '#B8B8B2',
  shadow: '#111111',
  text: '#111111',
  textMuted: '#555550',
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
  desktopBg: '#16161A',
  windowBg: '#222228',
  canvasBg: '#111115',
  surfaceBg: '#2B2B33',
  border: '#8E8E98',
  subtleBorder: '#3C3C46',
  shadow: '#000000',
  text: '#F2F2F5',
  textMuted: '#A0A0AC',
  invertedBg: '#F2F2F5',
  invertedText: '#111115',
  stripeColor: '#666672',
  badgeBg: '#32323C',
  badgeText: '#E2E2EC',
  accentBg: '#F2F2F5',
  accentText: '#111115',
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
}

export function MacMenuBar({
  theme,
  fontCount,
  isWide,
  onToggleTheme,
  onRandomFont,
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
        <Text style={[styles.appleGlyph, { color: theme.text }]}></Text>
        <Text style={[styles.menuTitle, { color: theme.text }]}>Font Showcase &apos;84</Text>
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
          style={[
            styles.menuPill,
            { borderColor: theme.border, backgroundColor: theme.surfaceBg },
          ]}
        >
          <Text style={[styles.menuPillText, { color: theme.text }]}>
            {isWide ? `🎲 Surprise (${fontCount})` : `🎲 ${fontCount}`}
          </Text>
        </Pressable>
        <Pressable
          onPress={onToggleTheme}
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
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function MacWindow({
  title,
  subtitle,
  theme,
  onClose,
  style,
  children,
}: MacWindowProps) {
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
          style={[
            styles.titleBoxWrap,
            { backgroundColor: theme.windowBg },
          ]}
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
          <Text
            numberOfLines={1}
            style={[styles.titleText, { color: theme.text }]}
          >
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

        {/* Right Zoom Box */}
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
                { borderRightColor: theme.border, borderBottomColor: theme.border },
              ]}
            />
          </View>
        </View>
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
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        {
          borderColor: theme.border,
          backgroundColor: active || pressed ? theme.invertedBg : theme.canvasBg,
        },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          compact && styles.buttonTextCompact,
          { color: active ? theme.invertedText : theme.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menuBar: {
    height: 36,
    paddingHorizontal: 12,
    borderBottomWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  appleGlyph: {
    fontSize: 16,
    fontWeight: '700',
  },
  menuTitle: {
    fontSize: 13,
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
  menuPill: {
    borderWidth: 1.25,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  menuPillText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: MONO_UI,
  },
  windowOuter: {
    borderWidth: 1.75,
    borderRadius: 3,
    overflow: 'hidden',
    minWidth: 0,
    maxWidth: '100%',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  titleBar: {
    height: 28,
    borderBottomWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    position: 'relative',
  },
  stripesContainer: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: 6,
    bottom: 6,
    justifyContent: 'space-between',
  },
  stripeLine: {
    height: 1,
    opacity: 0.45,
  },
  titleBoxWrap: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    zIndex: 2,
  },
  titleBox: {
    width: 13,
    height: 13,
    borderWidth: 1.25,
  },
  zoomInner: {
    width: 6,
    height: 6,
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  titleLabelWrap: {
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    maxWidth: '78%',
    zIndex: 2,
  },
  titleText: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
  },
  subtitleText: {
    fontSize: 10.5,
    fontFamily: MONO_UI,
  },
  windowBody: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
  },
  button: {
    borderWidth: 1.25,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  buttonCompact: {
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  buttonText: {
    fontSize: 11.5,
    fontWeight: '700',
    fontFamily: MONO_UI,
  },
  buttonTextCompact: {
    fontSize: 10.5,
  },
});
