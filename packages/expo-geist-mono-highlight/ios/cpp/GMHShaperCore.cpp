#include "GMHShaperCore.hpp"

#include <algorithm>
#include <chrono>
#include <climits>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <numeric>

#include "hb.h"
#include "hb-ot.h"
#include "woff2/decode.h"

namespace gmh {

namespace {
constexpr int32_t kTabColumns = 2; // Keep in sync with the tab stops set by the platform views
}

ShaperCore::LoadedFont::~LoadedFont() {
  if (font) hb_font_destroy(font);
  if (face) hb_face_destroy(face);
  if (blob) hb_blob_destroy(blob);
}

std::string utf16ToUtf8(const uint16_t* text, size_t length) {
  std::string out;
  if (!text) return out;
  out.reserve(length + length / 8);
  for (size_t i = 0; i < length; ++i) {
    uint32_t cp = text[i];
    if (cp >= 0xD800 && cp <= 0xDFFF) {
      if (cp <= 0xDBFF && i + 1 < length && text[i + 1] >= 0xDC00 && text[i + 1] <= 0xDFFF) {
        cp = 0x10000 + ((cp - 0xD800) << 10) + (text[i + 1] - 0xDC00);
        ++i;
      } else {
        cp = 0xFFFD;
      }
    }
    if (cp < 0x80) {
      out.push_back(static_cast<char>(cp));
    } else if (cp < 0x800) {
      out.push_back(static_cast<char>(0xC0 | (cp >> 6)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else if (cp < 0x10000) {
      out.push_back(static_cast<char>(0xE0 | (cp >> 12)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    } else {
      out.push_back(static_cast<char>(0xF0 | (cp >> 18)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 12) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
      out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
    }
  }
  return out;
}


bool isWoff2(const uint8_t* data, size_t size) {
  return data != nullptr && size >= 4 &&
         data[0] == 'w' && data[1] == 'O' && data[2] == 'F' && data[3] == '2';
}

bool decodeWoff2IfNeeded(const uint8_t* data, size_t size, std::string& outDecoded) {
  outDecoded.clear();
  if (!isWoff2(data, size)) return true;

  constexpr size_t kMaxDecodedFontBytes = 64u * 1024u * 1024u;
  const size_t finalSize = woff2::ComputeWOFF2FinalSize(data, size);
  if (finalSize == 0 || finalSize > kMaxDecodedFontBytes) {
    return false;
  }

  outDecoded.resize(finalSize);
  woff2::WOFF2StringOut out(&outDecoded);
  out.SetMaxSize(kMaxDecodedFontBytes);
  if (!woff2::ConvertWOFF2ToTTF(data, size, &out)) {
    outDecoded.clear();
    return false;
  }
  outDecoded.resize(out.Size());
  return !outDecoded.empty();
}

bool ShaperCore::loadFont(const std::string& family, const uint8_t* data, size_t size, FontInfo* outInfo) {
  if (family.empty() || !data || size == 0 || size > UINT_MAX) return false;

  std::string decodedWoff2;
  if (isWoff2(data, size)) {
    if (!decodeWoff2IfNeeded(data, size, decodedWoff2)) return false;
    data = reinterpret_cast<const uint8_t*>(decodedWoff2.data());
    size = decodedWoff2.size();
    if (size == 0 || size > UINT_MAX) return false;
  }

  void* copy = std::malloc(size);
  if (!copy) return false;
  std::memcpy(copy, data, size);

  auto loaded = std::make_shared<LoadedFont>();
  LoadedFont& lf = *loaded;
  // hb_blob_create takes ownership of `copy` and releases it through std::free, even on failure.
  lf.blob = hb_blob_create(static_cast<const char*>(copy),
                           static_cast<unsigned int>(size),
                           HB_MEMORY_MODE_READONLY,
                           copy,
                           std::free);

  lf.face = hb_face_create(lf.blob, 0);
  // Malformed data yields HarfBuzz's inert empty face rather than null.
  if (!lf.face || hb_face_get_glyph_count(lf.face) == 0) {
    return false;
  }
  hb_face_make_immutable(lf.face);

  lf.font = hb_font_create(lf.face);
  if (!lf.font) return false;

  unsigned int upemVal = hb_face_get_upem(lf.face);
  lf.upem = (upemVal > 0) ? static_cast<float>(upemVal) : 1000.0f;

  auto advanceEm = [&lf](hb_codepoint_t unicode, hb_codepoint_t* outGlyph) -> float {
    if (!hb_font_get_nominal_glyph(lf.font, unicode, outGlyph)) return 0.0f;
    return static_cast<float>(hb_font_get_glyph_h_advance(lf.font, *outGlyph)) / lf.upem;
  };
  hb_codepoint_t spaceGlyph = 0;
  hb_codepoint_t probeGlyph = 0;
  const float spaceEm = advanceEm(' ', &spaceGlyph);
  lf.hasSpaceGlyph = spaceEm > 0.0f;
  lf.spaceGlyph = spaceGlyph;
  hb_codepoint_t nlGlyph = 0;
  lf.hasNewlineGlyph = hb_font_get_nominal_glyph(lf.font, '\n', &nlGlyph);
  lf.newlineGlyph = nlGlyph;
  if (lf.hasSpaceGlyph && advanceEm('i', &probeGlyph) == spaceEm && advanceEm('M', &probeGlyph) == spaceEm) {
    lf.info.monospaceAdvanceEm = spaceEm;
  }

  // Load all CPAL palettes
  unsigned int paletteCount = hb_ot_color_palette_get_count(lf.face);
  lf.palettes.resize(paletteCount);
  for (unsigned int p = 0; p < paletteCount; ++p) {
    unsigned int colorCount = hb_ot_color_palette_get_colors(lf.face, p, 0, nullptr, nullptr);
    if (colorCount == 0) continue;
    std::vector<hb_color_t> raw(colorCount);
    hb_ot_color_palette_get_colors(lf.face, p, 0, &colorCount, raw.data());
    lf.palettes[p].resize(colorCount);
    for (unsigned int i = 0; i < colorCount; ++i) {
      uint32_t r = hb_color_get_red(raw[i]);
      uint32_t g = hb_color_get_green(raw[i]);
      uint32_t b = hb_color_get_blue(raw[i]);
      uint32_t a = hb_color_get_alpha(raw[i]);
      lf.palettes[p][i] = (r << 24) | (g << 16) | (b << 8) | a;
    }
  }

  // Query fvar variation axes
  unsigned int axisCount = hb_ot_var_get_axis_count(lf.face);
  if (axisCount > 0) {
    std::vector<hb_ot_var_axis_info_t> rawAxes(axisCount);
    unsigned int fetched = axisCount;
    hb_ot_var_get_axis_infos(lf.face, 0, &fetched, rawAxes.data());
    lf.info.axes.reserve(fetched);
    for (unsigned int i = 0; i < fetched; ++i) {
      FontAxisInfo info;
      char tagChars[5];
      hb_tag_to_string(rawAxes[i].tag, tagChars);
      tagChars[4] = '\0';
      info.tag = std::string(tagChars);
      info.minValue = rawAxes[i].min_value;
      info.defaultValue = rawAxes[i].default_value;
      info.maxValue = rawAxes[i].max_value;
      lf.info.axes.push_back(std::move(info));
    }
  }

  lf.info.family = family;
  lf.info.paletteCount = lf.palettes.size();
  lf.info.hasColorTables = hb_ot_color_has_layers(lf.face) || hb_ot_color_has_paint(lf.face);
  if (outInfo) *outInfo = lf.info;

  // Swap under the lock, but let a replaced font be destroyed after releasing it.
  {
    std::lock_guard<std::mutex> lock(mutex_);
    fonts_[family].swap(loaded);
  }
  return true;
}

bool ShaperCore::unloadFont(const std::string& family) {
  std::shared_ptr<LoadedFont> removed;
  std::lock_guard<std::mutex> lock(mutex_);
  auto it = fonts_.find(family);
  if (it == fonts_.end()) return false;
  removed = std::move(it->second);
  fonts_.erase(it);
  return true;
}

std::shared_ptr<ShaperCore::LoadedFont> ShaperCore::findFont(const std::string& family) const {
  std::lock_guard<std::mutex> lock(mutex_);
  auto it = fonts_.find(family);
  return it == fonts_.end() ? nullptr : it->second;
}

bool ShaperCore::isFontLoaded(const std::string& family) const {
  return findFont(family) != nullptr;
}

std::vector<std::string> ShaperCore::getLoadedFonts() const {
  std::vector<std::string> names;
  {
    std::lock_guard<std::mutex> lock(mutex_);
    names.reserve(fonts_.size());
    for (const auto& kv : fonts_) {
      names.push_back(kv.first);
    }
  }
  std::sort(names.begin(), names.end());
  return names;
}

bool ShaperCore::getFontInfo(const std::string& family, FontInfo* outInfo) const {
  auto font = findFont(family);
  if (!font) return false;
  if (outInfo) *outInfo = font->info; // Immutable after load
  return true;
}

std::string ShaperCore::harfbuzzVersion() const {
  return std::string(hb_version_string());
}

std::string ShaperCore::normalizeLineEndings(const std::string& text) {
  std::string out;
  out.reserve(text.size());
  for (size_t i = 0; i < text.size(); ++i) {
    if (text[i] == '\r') {
      if (i + 1 < text.size() && text[i + 1] == '\n') {
        ++i;
      }
      out.push_back('\n');
    } else {
      out.push_back(text[i]);
    }
  }
  return out;
}

ShapedResult ShaperCore::shapeLocked(LoadedFont& font,
                                     const std::string& normalized,
                                     const ShapingOptions& options) {
  ShapedResult result;
  if (!font.font) return result;

  if (normalized.empty()) {
    result.lines.emplace_back();
    return result;
  }

  const auto t0 = std::chrono::steady_clock::now();

  // Apply arbitrary OpenType variation axis values (or reset to defaults if empty). Skipped when
  // unchanged, since setting them invalidates HarfBuzz's per-font caches.
  const bool sameVariations = std::equal(
    options.variations.begin(), options.variations.end(),
    font.appliedVariations.begin(), font.appliedVariations.end(),
    [](const TagValue& a, const TagValue& b) { return a.tag == b.tag && a.value == b.value; });
  if (!sameVariations) {
    std::vector<hb_variation_t> hbVars;
    hbVars.reserve(options.variations.size());
    for (const auto& v : options.variations) {
      hb_variation_t hv;
      hv.tag = v.tag;
      hv.value = v.value;
      hbVars.push_back(hv);
    }
    hb_font_set_variations(font.font, hbVars.data(), static_cast<unsigned int>(hbVars.size()));
    font.appliedVariations = options.variations;
  }

  float spaceAdvanceEm = 0.6f;
  if (font.hasSpaceGlyph) {
    spaceAdvanceEm =
      static_cast<float>(hb_font_get_glyph_h_advance(font.font, font.spaceGlyph)) / font.upem;
  }
  const float tabWidthEm = kTabColumns * spaceAdvanceEm;

  hb_buffer_t* buf = hb_buffer_create();
  // Keep one cluster per character. The default level merges e.g. a combining mark into a preceding
  // newline or space, which would make the mark look like a second newline below.
  hb_buffer_set_cluster_level(buf, HB_BUFFER_CLUSTER_LEVEL_CHARACTERS);
  hb_buffer_add_utf8(buf,
                     normalized.data(),
                     static_cast<int>(normalized.size()),
                     0,
                     static_cast<int>(normalized.size()));
  hb_buffer_set_direction(buf, HB_DIRECTION_LTR);
  hb_buffer_set_script(buf, HB_SCRIPT_LATIN);
  hb_buffer_set_language(buf, hb_language_from_string("en", 2));

  std::vector<hb_feature_t> hbFeats;
  hbFeats.reserve(options.features.size());
  for (const auto& f : options.features) {
    hb_feature_t hf;
    hf.tag = f.tag;
    hf.value = f.value;
    hf.start = 0;
    hf.end = static_cast<unsigned int>(-1);
    hbFeats.push_back(hf);
  }

  // `font-kerning: auto` leaves kerning to the implementation. Turn it off for monospaced fonts, where
  // it would only break the column grid. Geist Mono Highlight additionally uses `kern` to lay out
  // lines relative to each other, which misplaces every line after the first in our own line layout.
  const uint32_t kernTag = HB_TAG('k', 'e', 'r', 'n');
  const bool hasExplicitKern = std::any_of(
    options.features.begin(), options.features.end(),
    [](const FeatureSpec& f) { return f.tag == kernTag; });
  if (!hasExplicitKern && font.info.monospaceAdvanceEm > 0.0f) {
    hbFeats.push_back({kernTag, 0, HB_FEATURE_GLOBAL_START, HB_FEATURE_GLOBAL_END});
  }

  hb_shape(font.font,
           buf,
           hbFeats.empty() ? nullptr : hbFeats.data(),
           static_cast<unsigned int>(hbFeats.size()));

  unsigned int glyphCount = 0;
  hb_glyph_info_t* infos = hb_buffer_get_glyph_infos(buf, &glyphCount);
  hb_glyph_position_t* positions = hb_buffer_get_glyph_positions(buf, &glyphCount);

  const std::vector<uint32_t>* pal = nullptr;
  if (!font.palettes.empty()) {
    int idx = options.paletteIndex;
    // CSS Fonts 4: an out-of-range base-palette behaves as if 0 was specified.
    if (idx < 0 || idx >= static_cast<int>(font.palettes.size())) idx = 0;
    pal = &font.palettes[static_cast<size_t>(idx)];
  }

  ShapedLine currentLine;
  currentLine.glyphs.reserve(128);
  currentLine.colors.reserve(128);
  currentLine.xEm.reserve(128);

  int32_t col = 0;
  int32_t maxCols = 0;
  float penXEm = 0.0f;
  const float invUpem = 1.0f / font.upem;

  auto flushLine = [&]() {
    currentLine.charCount = col;
    currentLine.advanceEm = penXEm;
    if (col > maxCols) maxCols = col;
    result.lines.push_back(std::move(currentLine));
    currentLine = ShapedLine{};
    currentLine.glyphs.reserve(128);
    currentLine.colors.reserve(128);
    currentLine.xEm.reserve(128);
    col = 0;
    penXEm = 0.0f;
  };

  auto resolveColor = [&](uint16_t colorIdx) -> uint32_t {
    if (colorIdx == 0xFFFF) {
      return options.fgRGBA;
    }
    if (!options.colorOverrides.empty()) {
      auto ovIt = options.colorOverrides.find(colorIdx);
      if (ovIt != options.colorOverrides.end()) {
        return ovIt->second;
      }
    }
    if (pal && colorIdx < pal->size()) {
      return (*pal)[colorIdx];
    }
    return options.fgRGBA;
  };

  const size_t utf8Len = normalized.size();

  // UTF-8 byte offset -> UTF-16 index, so platforms can map glyphs back to their strings.
  std::vector<int32_t> utf16Index(utf8Len, 0);
  int32_t utf16Pos = 0;
  for (size_t b = 0; b < utf8Len; ++b) {
    const auto byte = static_cast<uint8_t>(normalized[b]);
    if ((byte & 0xC0) == 0x80) continue; // Clusters only ever point at lead bytes
    utf16Index[b] = utf16Pos;
    utf16Pos += (byte >= 0xF0) ? 2 : 1;
  }

  // Line breaks come from the text itself (not from glyphs), so lines stay in sync with the platform
  // text view no matter how GSUB expands or merges newline glyphs.
  size_t scanned = 0;
  auto flushLinesUpTo = [&](size_t end) {
    for (; scanned < end; ++scanned) {
      if (normalized[scanned] == '\n') flushLine();
    }
  };

  hb_ot_color_layer_t stackLayers[16];
  std::vector<hb_ot_color_layer_t> dynLayers;

  for (unsigned int i = 0; i < glyphCount; ++i) {
    uint32_t cluster = infos[i].cluster;
    char ch = (cluster < utf8Len) ? normalized[cluster] : 0;

    flushLinesUpTo(std::min<size_t>(cluster, utf8Len));

    if (ch == '\t') {
      // Advance to the next tab stop, like CSS `tab-size` and both native text views.
      col = (col / kTabColumns + 1) * kTabColumns;
      if (tabWidthEm > 0.0f) {
        penXEm = (std::floor(penXEm / tabWidthEm + 1e-3f) + 1.0f) * tabWidthEm;
      }
      continue;
    }

    hb_codepoint_t gid = infos[i].codepoint;
    unsigned int layerCount = 16;
    unsigned int totalLayers = hb_ot_color_glyph_get_layers(font.face, gid, 0, &layerCount, stackLayers);

    // Trust the shaped advance: combining marks & joiners are legitimately zero-width.
    const float advEm = static_cast<float>(positions[i].x_advance) * invUpem;

    if (ch == '\n') {
      // Newline glyphs are normally blank, but OpenType state-machine fonts (e.g. Geist Markdown)
      // can substitute a newline into a visible/COLR decoration (blockquote bars, horizontal rules).
      const bool isPlainNewline =
        totalLayers == 0 &&
        (gid == 0 ||
         (font.hasSpaceGlyph && gid == font.spaceGlyph) ||
         (font.hasNewlineGlyph && gid == font.newlineGlyph));
      if (isPlainNewline) continue;
    } else if (ch == ' ') {
      // Only skip plain space glyphs; keep spaces that GSUB turned into a COLR or substituted glyph
      // (e.g. inline code chip backgrounds behind spaces).
      const bool isPlainSpace =
        totalLayers == 0 &&
        (gid == 0 || (font.hasSpaceGlyph && gid == font.spaceGlyph));
      if (isPlainSpace) {
        col += 1;
        penXEm += advEm;
        continue;
      }
    }

    float glyphXEm = penXEm + static_cast<float>(positions[i].x_offset) * invUpem;
    const float glyphYEm = static_cast<float>(positions[i].y_offset) * invUpem;
    const int32_t srcIndex = cluster < utf8Len ? utf16Index[cluster] : 0;

    if (totalLayers > 0 && layerCount > 0) {
      const hb_ot_color_layer_t* layerPtr = stackLayers;
      if (totalLayers > 16) {
        dynLayers.resize(totalLayers);
        layerCount = totalLayers;
        hb_ot_color_glyph_get_layers(font.face, gid, 0, &layerCount, dynLayers.data());
        layerPtr = dynLayers.data();
      }
      for (unsigned int l = 0; l < layerCount; ++l) {
        currentLine.glyphs.push_back(static_cast<uint16_t>(layerPtr[l].glyph));
        currentLine.colors.push_back(resolveColor(static_cast<uint16_t>(layerPtr[l].color_index)));
        currentLine.xEm.push_back(glyphXEm);
        currentLine.yEm.push_back(glyphYEm);
        currentLine.charIndex.push_back(srcIndex);
      }
    } else {
      currentLine.glyphs.push_back(static_cast<uint16_t>(gid));
      currentLine.colors.push_back(options.fgRGBA);
      currentLine.xEm.push_back(glyphXEm);
      currentLine.yEm.push_back(glyphYEm);
      currentLine.charIndex.push_back(srcIndex);
    }

    if (ch != '\n') col += 1;
    penXEm += advEm;
  }

  flushLinesUpTo(utf8Len);
  flushLine();
  hb_buffer_destroy(buf);

  const auto t1 = std::chrono::steady_clock::now();
  result.shapingTimeMs = std::chrono::duration<double, std::milli>(t1 - t0).count();
  result.totalGlyphCount = static_cast<int32_t>(glyphCount);
  result.maxColumns = maxCols;
  return result;
}

ShapedResult ShaperCore::shape(const std::string& family,
                               const std::string& text,
                               const ShapingOptions& options) {
  std::string normalized = normalizeLineEndings(text);
  auto font = findFont(family);
  if (!font) return ShapedResult{};
  std::lock_guard<std::mutex> lock(font->shapeMutex);
  return shapeLocked(*font, normalized, options);
}

BenchmarkResult ShaperCore::benchmark(const std::string& family,
                                      const std::string& text,
                                      const ShapingOptions& options,
                                      int iterations,
                                      int warmup) {
  BenchmarkResult out;
  std::string normalized = normalizeLineEndings(text);
  const int safeIter = std::max(1, std::min(500, iterations));
  const int safeWarmup = std::max(0, std::min(50, warmup));

  auto font = findFont(family);
  if (!font) return out;

  // Lock per pass, so views using this font can still shape in between.
  auto shapeOnce = [&]() {
    std::lock_guard<std::mutex> lock(font->shapeMutex);
    return shapeLocked(*font, normalized, options);
  };

  for (int w = 0; w < safeWarmup; ++w) {
    (void)shapeOnce();
  }

  std::vector<double> samples;
  samples.reserve(static_cast<size_t>(safeIter));
  int32_t glyphCount = 0;
  int32_t lineCount = 0;

  for (int i = 0; i < safeIter; ++i) {
    ShapedResult res = shapeOnce();
    samples.push_back(res.shapingTimeMs);
    glyphCount = res.totalGlyphCount;
    lineCount = static_cast<int32_t>(res.lines.size());
  }

  std::sort(samples.begin(), samples.end());
  const double sum = std::accumulate(samples.begin(), samples.end(), 0.0);
  const size_t n = samples.size();
  const double median = (n % 2 == 1)
    ? samples[n / 2]
    : 0.5 * (samples[n / 2 - 1] + samples[n / 2]);
  const size_t p95Idx = (n * 95 + 99) / 100 - 1; // Nearest-rank

  out.minMs = samples.front();
  out.medianMs = median;
  out.p95Ms = samples[p95Idx];
  out.meanMs = sum / static_cast<double>(n);
  out.maxMs = samples.back();
  out.glyphCount = glyphCount;
  // UTF-16 length, matching JS `string.length`: one unit per non-continuation byte, two for 4-byte leads.
  for (const char c : normalized) {
    const auto byte = static_cast<uint8_t>(c);
    if ((byte & 0xC0) != 0x80) out.charCount += (byte >= 0xF0) ? 2 : 1;
  }
  out.lineCount = lineCount;
  out.iterations = safeIter;
  out.glyphsPerSec = (median > 0.0) ? (static_cast<double>(glyphCount) * 1000.0 / median) : 0.0;
  return out;
}

} // namespace gmh
