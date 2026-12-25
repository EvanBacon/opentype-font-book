import React from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CATEGORIES, type FontCategory, type FontEntry } from '../data/catalog';
import { formatBytes } from '../utils/fontLoader';
import { MONO_UI, SYSTEM_UI, type MacTheme } from './MacChrome';

interface FontSidebarProps {
  fonts: FontEntry[];
  selectedId: string;
  search: string;
  category: 'All' | FontCategory;
  theme: MacTheme;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: 'All' | FontCategory) => void;
  onSelect: (font: FontEntry) => void;
}

export function FontSidebar({
  fonts,
  selectedId,
  search,
  category,
  theme,
  onSearchChange,
  onCategoryChange,
  onSelect,
}: FontSidebarProps) {
  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View
        style={[
          styles.searchRow,
          { borderBottomColor: theme.subtleBorder, backgroundColor: theme.surfaceBg },
        ]}
      >
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          placeholder="Search 44 OpenType fonts..."
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.canvasBg,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
      </View>

      {/* Category Filter Strip */}
      <View
        style={[
          styles.catBar,
          { borderBottomColor: theme.subtleBorder, backgroundColor: theme.windowBg },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => onCategoryChange(cat)}
                style={[
                  styles.catChip,
                  {
                    borderColor: theme.border,
                    backgroundColor: active ? theme.invertedBg : theme.canvasBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    { color: active ? theme.invertedText : theme.text },
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Scrollable Font List */}
      <FlatList
        data={fonts}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No matching OpenType fonts.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const selected = item.id === selectedId;
          const badges: string[] = [];
          if (item.stats.colrVersion !== null) badges.push(`COLR${item.stats.colrVersion}`);
          if (item.stats.fvarAxes.length > 0) badges.push('fvar');
          if (item.writingMode === 'vertical-lr') badges.push('V-LR');
          if (item.stats.gsubLookups >= 1000) badges.push(`${(item.stats.gsubLookups / 1000).toFixed(1)}k GSUB`);
          else if (item.stats.gsubLookups > 0) badges.push(`${item.stats.gsubLookups} GSUB`);

          return (
            <Pressable
              onPress={() => onSelect(item)}
              style={[
                styles.row,
                {
                  borderBottomColor: theme.subtleBorder,
                  backgroundColor: selected ? theme.invertedBg : theme.canvasBg,
                },
              ]}
            >
              <View style={styles.rowTop}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.fontName,
                    { color: selected ? theme.invertedText : theme.text },
                  ]}
                >
                  {item.featured ? '★ ' : ''}
                  {item.name}
                </Text>
                <Text
                  style={[
                    styles.sizeLabel,
                    { color: selected ? theme.invertedText : theme.textMuted },
                  ]}
                >
                  {formatBytes(item.stats.sizeBytes)}
                </Text>
              </View>

              <View style={styles.rowBottom}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.authorText,
                    { color: selected ? theme.invertedText : theme.textMuted },
                  ]}
                >
                  @{item.authorHandle}
                </Text>
                <View style={styles.badgeRow}>
                  {badges.slice(0, 3).map((b) => (
                    <View
                      key={b}
                      style={[
                        styles.badge,
                        {
                          borderColor: selected ? theme.invertedText : theme.subtleBorder,
                          backgroundColor: selected ? 'transparent' : theme.badgeBg,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: selected ? theme.invertedText : theme.badgeText },
                        ]}
                      >
                        {b}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchRow: {
    padding: 8,
    borderBottomWidth: 1,
  },
  searchInput: {
    height: 32,
    borderWidth: 1.25,
    borderRadius: 3,
    paddingHorizontal: 9,
    fontSize: 12.5,
    fontFamily: MONO_UI,
  },
  catBar: {
    borderBottomWidth: 1,
    paddingVertical: 6,
  },
  catScroll: {
    paddingHorizontal: 8,
    gap: 5,
  },
  catChip: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  catChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    fontFamily: SYSTEM_UI,
  },
  listContent: {
    paddingBottom: 16,
  },
  row: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  fontName: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: SYSTEM_UI,
    flex: 1,
  },
  sizeLabel: {
    fontSize: 10,
    fontFamily: MONO_UI,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
    gap: 6,
  },
  authorText: {
    fontSize: 10.5,
    fontFamily: MONO_UI,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    fontFamily: MONO_UI,
  },
  emptyWrap: {
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    fontFamily: MONO_UI,
  },
});
