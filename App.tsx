import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  FONT_CATALOG,
  type FontCategory,
  type FontEntry,
} from './src/data/catalog';
import {
  DARK_MAC_THEME,
  LIGHT_MAC_THEME,
  MacButton,
  MacMenuBar,
  MacWindow,
  MONO_UI,
  SYSTEM_UI,
} from './src/components/MacChrome';
import { FontSidebar } from './src/components/FontSidebar';
import { SpecimenPane } from './src/components/SpecimenPane';

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [dark, setDark] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(FONT_CATALOG[0].id);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | FontCategory>('All');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const theme = dark ? DARK_MAC_THEME : LIGHT_MAC_THEME;

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FONT_CATALOG.filter((f) => {
      if (category !== 'All' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.authorHandle.toLowerCase().includes(q) ||
        f.tagline.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const selectedFont: FontEntry = useMemo(
    () => FONT_CATALOG.find((f) => f.id === selectedId) ?? FONT_CATALOG[0],
    [selectedId]
  );

  const currentIndex = useMemo(
    () => FONT_CATALOG.findIndex((f) => f.id === selectedFont.id),
    [selectedFont.id]
  );

  const stepFont = (delta: number) => {
    const nextIdx = (currentIndex + delta + FONT_CATALOG.length) % FONT_CATALOG.length;
    setSelectedId(FONT_CATALOG[nextIdx].id);
  };

  const pickRandomFont = () => {
    const idx = Math.floor(Math.random() * FONT_CATALOG.length);
    setSelectedId(FONT_CATALOG[idx].id);
  };

  const handleSelect = (font: FontEntry) => {
    setSelectedId(font.id);
    setDrawerOpen(false);
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: theme.desktopBg }]}>
      <StatusBar style={dark ? 'light' : 'dark'} />

      {/* Classic Macintosh Top Menu Bar */}
      <MacMenuBar
        theme={theme}
        fontCount={FONT_CATALOG.length}
        isWide={isWide}
        onToggleTheme={() => setDark((d) => !d)}
        onRandomFont={pickRandomFont}
      />

      {/* Phone Compact Font Suitcase Bar */}
      {!isWide && (
        <View style={styles.mobileBar}>
          <Pressable
            onPress={() => setDrawerOpen(true)}
            style={[
              styles.mobilePickerBtn,
              {
                backgroundColor: theme.canvasBg,
                borderColor: theme.border,
              },
            ]}
          >
            <Text numberOfLines={1} style={[styles.mobilePickerTitle, { color: theme.text }]}>
              ☰ {selectedFont.name}
            </Text>
            <Text style={[styles.mobilePickerCount, { color: theme.textMuted }]}>
              {currentIndex + 1}/{FONT_CATALOG.length} ▾
            </Text>
          </Pressable>
          <View style={styles.mobileNavBtns}>
            <MacButton label="◀" theme={theme} compact onPress={() => stepFont(-1)} />
            <MacButton label="▶" theme={theme} compact onPress={() => stepFont(1)} />
          </View>
        </View>
      )}

      {/* Main Desktop Workspace */}
      <View style={[styles.workspace, isWide && styles.workspaceWide]}>
        {isWide && (
          <MacWindow
            title="Font Suitcase"
            subtitle={`${filteredFonts.length} of ${FONT_CATALOG.length}`}
            theme={theme}
            style={styles.sidebarWindow}
          >
            <FontSidebar
              fonts={filteredFonts}
              selectedId={selectedFont.id}
              search={search}
              category={category}
              theme={theme}
              onSearchChange={setSearch}
              onCategoryChange={setCategory}
              onSelect={handleSelect}
            />
          </MacWindow>
        )}

        <MacWindow
          title={selectedFont.name}
          subtitle={`${selectedFont.stats.glyphCount.toLocaleString()} glyphs`}
          theme={theme}
          style={styles.specimenWindow}
        >
          <SpecimenPane font={selectedFont} theme={theme} isWide={isWide} />
        </MacWindow>
      </View>

      {/* Phone Font Suitcase Modal */}
      <Modal
        visible={drawerOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <SafeAreaView style={styles.modalSafe}>
            <MacWindow
              title="Font Suitcase"
              subtitle={`${filteredFonts.length} OpenType Fonts`}
              theme={theme}
              onClose={() => setDrawerOpen(false)}
              style={styles.modalWindow}
            >
              <FontSidebar
                fonts={filteredFonts}
                selectedId={selectedFont.id}
                search={search}
                category={category}
                theme={theme}
                onSearchChange={setSearch}
                onCategoryChange={setCategory}
                onSelect={handleSelect}
              />
            </MacWindow>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
    paddingTop: Platform.OS === 'android' ? 28 : 0,
  },
  mobileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 6,
  },
  mobilePickerBtn: {
    flex: 1,
    height: 34,
    borderWidth: 1.5,
    borderRadius: 3,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobilePickerTitle: {
    fontSize: 13,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
    flex: 1,
  },
  mobilePickerCount: {
    fontSize: 11,
    fontFamily: MONO_UI,
    marginLeft: 6,
  },
  mobileNavBtns: {
    flexDirection: 'row',
    gap: 4,
  },
  workspace: {
    flex: 1,
    padding: 10,
    gap: 10,
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  },
  workspaceWide: {
    flexDirection: 'row',
    padding: 14,
    gap: 14,
  },
  sidebarWindow: {
    width: 310,
  },
  specimenWindow: {
    flex: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 12,
  },
  modalSafe: {
    flex: 1,
  },
  modalWindow: {
    flex: 1,
  },
});
