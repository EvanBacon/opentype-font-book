import React, { useMemo, useState } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  FONT_CATALOG,
  type FilterChipId,
  type FontEntry,
} from './src/data/catalog';
import {
  DARK_MAC_THEME,
  LIGHT_MAC_THEME,
  MacMenuBar,
  MacWindow,
} from './src/components/MacChrome';
import { FontSidebar } from './src/components/FontSidebar';
import { SpecimenPane } from './src/components/SpecimenPane';

export default function App() {
  const { width } = useWindowDimensions();
  const isWide = width >= 768;

  const [dark, setDark] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(FONT_CATALOG[0].id);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FilterChipId>('All');
  const [mobileScreen, setMobileScreen] = useState<'library' | 'specimen'>('library');

  const theme = dark ? DARK_MAC_THEME : LIGHT_MAC_THEME;

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FONT_CATALOG.filter((f) => {
      if (category === 'Featured' && !f.featured) return false;
      if (category !== 'All' && category !== 'Featured' && f.category !== category) {
        return false;
      }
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
    const nextIdx =
      (currentIndex + delta + FONT_CATALOG.length) % FONT_CATALOG.length;
    setSelectedId(FONT_CATALOG[nextIdx].id);
  };

  const pickRandomFont = () => {
    const idx = Math.floor(Math.random() * FONT_CATALOG.length);
    setSelectedId(FONT_CATALOG[idx].id);
    if (!isWide) {
      setMobileScreen('specimen');
    }
  };

  const handleSelect = (font: FontEntry) => {
    setSelectedId(font.id);
    if (!isWide) {
      setMobileScreen('specimen');
    }
  };

  const showMobileSpecimen = !isWide && mobileScreen === 'specimen';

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
        onBack={showMobileSpecimen ? () => setMobileScreen('library') : undefined}
        backLabel="Fonts"
      />

      {/* Main Workspace: 2-Pane Split View on Wide / Master-Detail on Phone */}
      <View style={[styles.workspace, isWide && styles.workspaceWide]}>
        {isWide ? (
          <>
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
                isWide
                onSearchChange={setSearch}
                onCategoryChange={setCategory}
                onSelect={handleSelect}
              />
            </MacWindow>

            <MacWindow
              title={selectedFont.name}
              subtitle={`${currentIndex + 1}/${FONT_CATALOG.length}`}
              theme={theme}
              onPrev={() => stepFont(-1)}
              onNext={() => stepFont(1)}
              style={styles.specimenWindow}
            >
              <SpecimenPane font={selectedFont} theme={theme} isWide />
            </MacWindow>
          </>
        ) : mobileScreen === 'library' ? (
          <MacWindow
            title="Font Suitcase"
            subtitle={`${filteredFonts.length} of ${FONT_CATALOG.length}`}
            theme={theme}
            style={styles.specimenWindow}
          >
            <FontSidebar
              fonts={filteredFonts}
              selectedId={selectedFont.id}
              search={search}
              category={category}
              theme={theme}
              isWide={false}
              onSearchChange={setSearch}
              onCategoryChange={setCategory}
              onSelect={handleSelect}
            />
          </MacWindow>
        ) : (
          <MacWindow
            title={selectedFont.name}
            subtitle={`${currentIndex + 1}/${FONT_CATALOG.length}`}
            theme={theme}
            onClose={() => setMobileScreen('library')}
            onPrev={() => stepFont(-1)}
            onNext={() => stepFont(1)}
            style={styles.specimenWindow}
          >
            <SpecimenPane font={selectedFont} theme={theme} isWide={false} />
          </MacWindow>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    maxWidth: '100%',
  },
  workspace: {
    flex: 1,
    padding: 8,
    gap: 8,
    width: '100%',
    maxWidth: '100%',
    minWidth: 0,
  },
  workspaceWide: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  sidebarWindow: {
    width: 330,
    flexShrink: 0,
  },
  specimenWindow: {
    flex: 1,
    minWidth: 0,
    maxWidth: '100%',
  },
});
