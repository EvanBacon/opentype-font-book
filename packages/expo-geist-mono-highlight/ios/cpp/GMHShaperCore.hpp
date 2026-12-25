#pragma once

#include <cstddef>
#include <cstdint>
#include <memory>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

struct hb_blob_t;
struct hb_face_t;
struct hb_font_t;

namespace gmh {

struct TagValue {
  uint32_t tag = 0;   // OpenType 4-byte tag (big-endian, e.g. HB_TAG('T','H','M','E'))
  float value = 0.0f;
};

struct FeatureSpec {
  uint32_t tag = 0;     // OpenType 4-byte tag (e.g. HB_TAG('k','e','r','n'))
  uint32_t value = 0;   // 0 = off, 1 = on, or alternate index
};

struct FontAxisInfo {
  std::string tag;
  float minValue = 0.0f;
  float defaultValue = 0.0f;
  float maxValue = 0.0f;
};

struct FontInfo {
  std::string family;
  size_t paletteCount = 0;
  bool hasColorTables = false;
  // Shared advance of ' ', 'i' and 'M' in em units, or 0 when the font is not monospaced.
  float monospaceAdvanceEm = 0.0f;
  std::vector<FontAxisInfo> axes;
};

struct ShapingOptions {
  std::vector<TagValue> variations;
  std::vector<FeatureSpec> features;
  int paletteIndex = 0;
  std::unordered_map<uint16_t, uint32_t> colorOverrides; // CPAL entry index -> 0xRRGGBBAA
  uint32_t fgRGBA = 0xEDEDEDFFu;
};

struct ShapedLine {
  std::vector<uint16_t> glyphs;
  std::vector<uint32_t> colors; // 0xRRGGBBAA
  std::vector<float> xEm;       // x offset from line origin in em units (multiply by fontSize)
  std::vector<float> yEm;       // y offset above the baseline in em units (GPOS mark positioning)
  std::vector<int32_t> charIndex; // UTF-16 index (in the normalized text) each glyph came from
  int32_t charCount = 0;
  float advanceEm = 0.0f;       // total pen advance along the inline axis in em units
};

struct ShapedResult {
  std::vector<ShapedLine> lines;
  double shapingTimeMs = 0.0;
  int32_t totalGlyphCount = 0;
  int32_t maxColumns = 0;
};

struct BenchmarkResult {
  double minMs = 0.0;
  double medianMs = 0.0;
  double p95Ms = 0.0;
  double meanMs = 0.0;
  double maxMs = 0.0;
  double glyphsPerSec = 0.0;
  int32_t glyphCount = 0;
  int32_t charCount = 0;
  int32_t lineCount = 0;
  int32_t iterations = 0;
};

inline uint32_t makeTag(const char* tagStr) {
  if (!tagStr) return 0;
  uint8_t c[4] = {0x20, 0x20, 0x20, 0x20};
  for (int i = 0; i < 4 && tagStr[i] != '\0'; ++i) {
    c[i] = static_cast<uint8_t>(tagStr[i]);
  }
  return (static_cast<uint32_t>(c[0]) << 24) |
         (static_cast<uint32_t>(c[1]) << 16) |
         (static_cast<uint32_t>(c[2]) << 8)  |
         static_cast<uint32_t>(c[3]);
}

// Strict UTF-16 -> UTF-8 conversion. Unpaired surrogates become U+FFFD and embedded NULs are kept,
// so platform strings survive the trip (unlike JNI "modified UTF-8" or NUL-terminated C strings).
std::string utf16ToUtf8(const uint16_t* text, size_t length);

// Returns true if data starts with the 4-byte WOFF2 signature ('wOF2').
bool isWoff2(const uint8_t* data, size_t size);

// If data is WOFF2, decodes it into outDecoded and returns true.
// If data is not WOFF2, leaves outDecoded empty and returns true.
// Returns false if data has the WOFF2 signature but fails to decode.
bool decodeWoff2IfNeeded(const uint8_t* data, size_t size, std::string& outDecoded);

/**
 * Thread-safe font registry + shaper.
 *
 * mutex_ only guards the family map. Each font carries its own mutex for its mutable hb_font_t, so
 * registry queries (which JS calls synchronously) never wait for an in-flight shaping pass, and
 * unloading a font while another thread shapes with it is safe: the shaper holds a reference.
 */
class ShaperCore {
public:
  ShaperCore() = default;
  ~ShaperCore() = default;

  ShaperCore(const ShaperCore&) = delete;
  ShaperCore& operator=(const ShaperCore&) = delete;

  bool loadFont(const std::string& family, const uint8_t* data, size_t size, FontInfo* outInfo = nullptr);
  bool unloadFont(const std::string& family);
  bool isFontLoaded(const std::string& family) const;
  std::vector<std::string> getLoadedFonts() const;
  bool getFontInfo(const std::string& family, FontInfo* outInfo) const;
  std::string harfbuzzVersion() const;

  ShapedResult shape(const std::string& family,
                     const std::string& text,
                     const ShapingOptions& options);

  BenchmarkResult benchmark(const std::string& family,
                            const std::string& text,
                            const ShapingOptions& options,
                            int iterations,
                            int warmup);

private:
  struct LoadedFont {
    hb_blob_t* blob = nullptr;
    hb_face_t* face = nullptr;
    hb_font_t* font = nullptr;
    float upem = 1000.0f;
    uint32_t spaceGlyph = 0;
    bool hasSpaceGlyph = false;
    uint32_t newlineGlyph = 0;
    bool hasNewlineGlyph = false;
    std::vector<std::vector<uint32_t>> palettes;
    FontInfo info;

    std::mutex shapeMutex; // Guards font (its variation coords are mutated per shape call)
    std::vector<TagValue> appliedVariations;

    LoadedFont() = default;
    ~LoadedFont();
    LoadedFont(const LoadedFont&) = delete;
    LoadedFont& operator=(const LoadedFont&) = delete;
  };

  std::shared_ptr<LoadedFont> findFont(const std::string& family) const;

  // Caller must hold font.shapeMutex.
  static ShapedResult shapeLocked(LoadedFont& font,
                                  const std::string& normalized,
                                  const ShapingOptions& options);

  static std::string normalizeLineEndings(const std::string& text);

  mutable std::mutex mutex_;
  std::unordered_map<std::string, std::shared_ptr<LoadedFont>> fonts_;
};

} // namespace gmh
