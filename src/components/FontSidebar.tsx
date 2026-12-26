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
import {
  FILTER_CHIPS,
  type FilterChipId,
  type FontEntry,
} from '../data/catalog';
import { formatBytes } from '../utils/fontLoader';
import { MONO_UI, SYSTEM_UI, type MacTheme } from './MacChrome';

interface FontSidebarProps {
  fonts: FontEntry[];
  selectedId: string;
  search: string;
  category: FilterChipId;
  theme: MacTheme;
  isWide: boolean;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: FilterChipId) => void;
  onSelect: (font: FontEntry) => void;
}

export function FontSidebar({
  fonts,
  selectedId,
  search,
  category,
  theme,
  isWide,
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
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: theme.canvasBg,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={[styles.searchIcon, { color: theme.textMuted }]}>⌕</Text>
          <TextInput
            value={search}
            onChangeText={onSearchChange}
            placeholder="Search 44 OpenType fonts..."
            placeholderTextColor={theme.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[
              styles.searchInput,
              !isWide && styles.searchInputMobile,
              { color: theme.text },
            ]}
          />
          {search.length > 0 && (
            <Pressable
              onPress={() => onSearchChange('')}
              hitSlop={8}
              style={[styles.clearBtn, { backgroundColor: theme.badgeBg }]}
            >
              <Text style={[styles.clearBtnText, { color: theme.text }]}>×</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Category Filter Chips */}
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
          {FILTER_CHIPS.map((chip) => {
            const active = category === chip.id;
            return (
              <Pressable
                key={chip.id}
                onPress={() => onCategoryChange(chip.id)}
                style={[
                  styles.catChip,
                  !isWide && styles.catChipMobile,
                  {
                    borderColor: theme.border,
                    backgroundColor: active ? theme.invertedBg : theme.canvasBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    !isWide && styles.catChipTextMobile,
                    { color: active ? theme.invertedText : theme.text },
                  ]}
                >
                  {chip.label}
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
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No matching OpenType fonts.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const selected = isWide && item.id === selectedId;
          const badges: string[] = [];
          if (item.stats.colrVersion !== null) badges.push(`COLR${item.stats.colrVersion}`);
          if (item.stats.fvarAxes.length > 0) badges.push('fvar');
          if (item.writingMode === 'vertical-lr') badges.push('V-LR');
          if (item.stats.gsubLookups >= 1000) {
            badges.push(`${(item.stats.gsubLookups / 1000).toFixed(1)}k GSUB`);
          } else if (item.stats.gsubLookups > 0) {
            badges.push(`${item.stats.gsubLookups} GSUB`);
          }

          return (
            <Pressable
              onPress={() => onSelect(item)}
              style={({ pressed }) => [
                styles.row,
                !isWide && styles.rowMobile,
                {
                  borderBottomColor: theme.subtleBorder,
                  backgroundColor:
                    selected || (!isWide && pressed)
                      ? theme.invertedBg
                      : theme.canvasBg,
                },
              ]}
            >
              {({ pressed }) => {
                const inv = selected || (!isWide && pressed);
                return (
                  <View style={styles.rowInner}>
                    <View style={styles.rowMain}>
                      <View style={styles.rowTop}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.fontName,
                            !isWide && styles.fontNameMobile,
                            { color: inv ? theme.invertedText : theme.text },
                          ]}
                        >
                          {item.featured ? '★ ' : ''}
                          {item.name}
                        </Text>
                        <Text
                          style={[
                            styles.sizeLabel,
                            { color: inv ? theme.invertedText : theme.textMuted },
                          ]}
                        >
                          {formatBytes(item.stats.sizeBytes)}
                        </Text>
                      </View>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.tagline,
                          { color: inv ? theme.invertedText : theme.textMuted },
                        ]}
                      >
                        {item.tagline}
                      </Text>

                      <View style={styles.rowBottom}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.authorText,
                            { color: inv ? theme.invertedText : theme.textMuted },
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
                                  borderColor: inv
                                    ? theme.invertedText
                                    : theme.subtleBorder,
                                  backgroundColor: inv ? 'transparent' : theme.badgeBg,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.badgeText,
                                  { color: inv ? theme.invertedText : theme.badgeText },
                                ]}
                              >
                                {b}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    </View>

                    {!isWide && (
                      <Text
                        style={[
                          styles.chevron,
                          { color: inv ? theme.invertedText : theme.textMuted },
                        ]}
                      >
                        ›
                      </Text>
                    )}
                  </View>
                );
              }}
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
    padding: 9,
    borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 9,
    gap: 6,
  },
  searchIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
  searchInput: {
    flex: 1,
    height: 34,
    fontSize: 13,
    fontFamily: MONO_UI,
    paddingVertical: 0,
  },
  searchInputMobile: {
    height: 38,
    fontSize: 14,
  },
  clearBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 16,
  },
  catBar: {
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  catScroll: {
    paddingHorizontal: 9,
    gap: 6,
  },
  catChip: {
    borderWidth: 1.25,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  catChipMobile: {
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: SYSTEM_UI,
  },
  catChipTextMobile: {
    fontSize: 12,
  },
  listContent: {
    paddingBottom: 24,
  },
  row: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowMobile: {
    minHeight: 74,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'center',
  },
  rowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowMain: {
    flex: 1,
    gap: 3,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fontName: {
    fontSize: 13.5,
    fontWeight: '800',
    fontFamily: SYSTEM_UI,
    flex: 1,
  },
  fontNameMobile: {
    fontSize: 15,
  },
  sizeLabel: {
    fontSize: 10.5,
    fontFamily: MONO_UI,
  },
  tagline: {
    fontSize: 12,
    fontFamily: SYSTEM_UI,
    opacity: 0.9,
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 6,
  },
  authorText: {
    fontSize: 11,
    fontFamily: MONO_UI,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    fontFamily: MONO_UI,
  },
  chevron: {
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  emptyWrap: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    fontFamily: MONO_UI,
  },
});
