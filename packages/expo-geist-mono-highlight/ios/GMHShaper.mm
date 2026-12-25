#import "GMHShaper.h"
#include "GMHShaperCore.hpp"

#include <cstdio>
#include <mutex>
#include <string>
#include <unordered_map>
#include <vector>

NSNotificationName const GMHFontsDidChangeNotification = @"GMHFontsDidChangeNotification";
NSString *const GMHFontFamilyKey = @"family";

static NSString *const kErrorDomain = @"ExpoGeistMonoHighlight";

static void setError(NSError **error, NSInteger code, NSString *message) {
  if (error) {
    *error = [NSError errorWithDomain:kErrorDomain
                                 code:code
                             userInfo:@{NSLocalizedDescriptionKey: message}];
  }
}

// Not `UTF8String`: that truncates at embedded NULs and returns NULL for unpaired surrogates.
static std::string toStdString(NSString * _Nullable str) {
  const NSUInteger length = str.length;
  if (length == 0) return std::string();
  std::vector<unichar> chars(length);
  [str getCharacters:chars.data() range:NSMakeRange(0, length)];
  return gmh::utf16ToUtf8(chars.data(), length);
}

@implementation GMHShapedLine {
  NSInteger _glyphCount;
  NSInteger _charCount;
  float _advanceEm;
  NSData *_glyphsData;
  NSData *_colorsData;
  NSData *_xEmData;
  NSData *_yEmData;
}

- (instancetype)initWithGlyphs:(NSData *)glyphs
                        colors:(NSData *)colors
                           xEm:(NSData *)xEm
                           yEm:(NSData *)yEm
                    glyphCount:(NSInteger)glyphCount
                     charCount:(NSInteger)charCount
                     advanceEm:(float)advanceEm {
  if ((self = [super init])) {
    _glyphsData = glyphs;
    _colorsData = colors;
    _xEmData = xEm;
    _yEmData = yEm;
    _glyphCount = glyphCount;
    _charCount = charCount;
    _advanceEm = advanceEm;
  }
  return self;
}

@end

@implementation GMHShapedResult {
  NSArray<GMHShapedLine *> *_lines;
  double _shapingTimeMs;
  NSInteger _totalGlyphCount;
  NSInteger _maxColumns;
}

- (instancetype)initWithLines:(NSArray<GMHShapedLine *> *)lines
                shapingTimeMs:(double)shapingTimeMs
              totalGlyphCount:(NSInteger)totalGlyphCount
                   maxColumns:(NSInteger)maxColumns {
  if ((self = [super init])) {
    _lines = lines;
    _shapingTimeMs = shapingTimeMs;
    _totalGlyphCount = totalGlyphCount;
    _maxColumns = maxColumns;
  }
  return self;
}

@end

// Animating a size or axis creates a new CTFont per step; keep only a bounded number of them.
static constexpr size_t kMaxCachedCTFonts = 32;

struct GMHPlatformFont {
  CGFontRef cgFont = nullptr;
  NSString *postScriptName = nil;
  std::unordered_map<std::string, CTFontRef> ctFontCache; // Keyed by size + variations

  void clearCache() {
    for (auto &kv : ctFontCache) {
      if (kv.second) CFRelease(kv.second);
    }
    ctFontCache.clear();
  }

  void releaseAll() {
    clearCache();
    if (cgFont) {
      CGFontRelease(cgFont);
      cgFont = nullptr;
    }
    postScriptName = nil;
  }
};

static gmh::ShapingOptions buildShapingOptions(
    NSArray<NSDictionary<NSString *, id> *> *variations,
    NSArray<NSDictionary<NSString *, id> *> *features,
    NSInteger paletteIndex,
    NSArray<NSDictionary<NSString *, NSNumber *> *> *colorOverrides,
    uint32_t fgRGBA) {
  gmh::ShapingOptions opts;
  opts.paletteIndex = (int)paletteIndex;
  opts.fgRGBA = fgRGBA;

  for (NSDictionary<NSString *, id> *v in variations) {
    NSString *tagStr = v[@"tag"];
    NSNumber *valNum = v[@"value"];
    if ([tagStr isKindOfClass:[NSString class]] && [valNum isKindOfClass:[NSNumber class]]) {
      gmh::TagValue tv;
      tv.tag = gmh::makeTag(toStdString(tagStr).c_str());
      tv.value = valNum.floatValue;
      opts.variations.push_back(tv);
    }
  }

  for (NSDictionary<NSString *, id> *f in features) {
    NSString *tagStr = f[@"tag"];
    NSNumber *valNum = f[@"value"];
    if ([tagStr isKindOfClass:[NSString class]] && [valNum isKindOfClass:[NSNumber class]]) {
      gmh::FeatureSpec fs;
      fs.tag = gmh::makeTag(toStdString(tagStr).c_str());
      fs.value = valNum.unsignedIntValue;
      opts.features.push_back(fs);
    }
  }

  for (NSDictionary<NSString *, NSNumber *> *ov in colorOverrides) {
    NSNumber *idxNum = ov[@"index"];
    NSNumber *rgbaNum = ov[@"rgba"];
    if ([idxNum isKindOfClass:[NSNumber class]] && [rgbaNum isKindOfClass:[NSNumber class]]) {
      int idx = idxNum.intValue;
      if (idx >= 0 && idx <= 0xFFFE) {
        opts.colorOverrides[static_cast<uint16_t>(idx)] = static_cast<uint32_t>(rgbaNum.unsignedLongLongValue & 0xFFFFFFFFULL);
      }
    }
  }

  return opts;
}

static NSDictionary<NSString *, id> *fontInfoToDict(const gmh::FontInfo &info,
                                                    const std::string &hbVersion,
                                                    NSString * _Nullable psName) {
  NSMutableArray<NSDictionary<NSString *, id> *> *axesArr = [NSMutableArray arrayWithCapacity:info.axes.size()];
  for (const auto &ax : info.axes) {
    [axesArr addObject:@{
      @"tag": [NSString stringWithUTF8String:ax.tag.c_str()] ?: @"",
      @"minValue": @(ax.minValue),
      @"defaultValue": @(ax.defaultValue),
      @"maxValue": @(ax.maxValue),
    }];
  }
  NSMutableDictionary<NSString *, id> *dict = [@{
    @"family": [NSString stringWithUTF8String:info.family.c_str()] ?: @"",
    @"harfbuzzVersion": [NSString stringWithUTF8String:hbVersion.c_str()] ?: @"",
    @"paletteCount": @(info.paletteCount),
    @"hasColorTables": @(info.hasColorTables),
    @"axes": axesArr,
  } mutableCopy];
  if (psName) {
    dict[@"postScriptName"] = psName;
  }
  return dict;
}

@implementation GMHShaper {
  gmh::ShaperCore _core;
  std::mutex _registrationMutex; // Keeps the HarfBuzz and CoreText halves of load/unload in step
  std::mutex _platformMutex;     // Guards _platformFonts
  std::unordered_map<std::string, GMHPlatformFont> _platformFonts;
}

+ (instancetype)sharedShaper {
  static GMHShaper *shared = nil;
  static dispatch_once_t onceToken;
  dispatch_once(&onceToken, ^{
    shared = [[GMHShaper alloc] init];
  });
  return shared;
}

- (void)dealloc {
  std::lock_guard<std::mutex> lock(_platformMutex);
  for (auto &kv : _platformFonts) {
    kv.second.releaseAll();
  }
  _platformFonts.clear();
}

- (NSString *)harfbuzzVersion {
  std::string ver = _core.harfbuzzVersion();
  return [NSString stringWithUTF8String:ver.c_str()] ?: @"";
}

- (nullable NSData *)downloadFontDataFromURL:(NSURL *)url error:(NSError **)error {
  __block NSData *result = nil;
  __block NSError *failure = nil;
  dispatch_semaphore_t done = dispatch_semaphore_create(0);
  NSURLRequest *request = [NSURLRequest requestWithURL:url
                                           cachePolicy:NSURLRequestUseProtocolCachePolicy
                                       timeoutInterval:30];
  [[[NSURLSession sharedSession] dataTaskWithRequest:request
                                   completionHandler:^(NSData *data, NSURLResponse *response, NSError *taskError) {
    NSInteger status = [response isKindOfClass:[NSHTTPURLResponse class]]
      ? ((NSHTTPURLResponse *)response).statusCode
      : 200;
    if (taskError) {
      failure = taskError;
    } else if (status < 200 || status >= 300) {
      NSString *message = [NSString stringWithFormat:@"HTTP %ld while downloading font %@", (long)status, url];
      failure = [NSError errorWithDomain:kErrorDomain code:2 userInfo:@{NSLocalizedDescriptionKey: message}];
    } else {
      result = data;
    }
    dispatch_semaphore_signal(done);
  }] resume];
  dispatch_semaphore_wait(done, DISPATCH_TIME_FOREVER); // Bounded by the request timeout
  if (failure && error) *error = failure;
  return result;
}

- (nullable NSData *)readFontDataFromURI:(NSString *)uri error:(NSError **)error {
  if (uri.length == 0) {
    setError(error, 1, @"Empty font URI");
    return nil;
  }

  if ([uri hasPrefix:@"http://"] || [uri hasPrefix:@"https://"]) {
    NSURL *url = [NSURL URLWithString:uri];
    if (!url) {
      setError(error, 2, @"Invalid HTTP font URL");
      return nil;
    }
    return [self downloadFontDataFromURL:url error:error];
  }

  // Files are read rather than mapped: CoreGraphics keeps the bytes for the font's lifetime, and a
  // mapped file that is later truncated or overwritten in place would crash with SIGBUS.
  if ([uri hasPrefix:@"file://"]) {
    NSURL *url = [NSURL URLWithString:uri] ?: [NSURL fileURLWithPath:[uri substringFromIndex:7]];
    return [NSData dataWithContentsOfURL:url options:0 error:error];
  }

  if ([uri hasPrefix:@"/"]) {
    return [NSData dataWithContentsOfFile:uri options:0 error:error];
  }

  // Fallback: main bundle resource. The bundle is read-only, so mapping is safe.
  NSURL *bundleURL = [[NSBundle mainBundle] URLForResource:uri withExtension:nil];
  if (!bundleURL && uri.pathExtension.length == 0) {
    bundleURL = [[NSBundle mainBundle] URLForResource:uri withExtension:@"ttf"]
      ?: [[NSBundle mainBundle] URLForResource:uri withExtension:@"otf"]
      ?: [[NSBundle mainBundle] URLForResource:uri withExtension:@"woff2"];
  }
  if (bundleURL) {
    return [NSData dataWithContentsOfURL:bundleURL options:NSDataReadingMappedIfSafe error:error];
  }

  setError(error, 3, [NSString stringWithFormat:@"Could not resolve font URI: %@", uri]);
  return nil;
}

- (void)notifyFontsChanged:(NSString *)family {
  [[NSNotificationCenter defaultCenter] postNotificationName:GMHFontsDidChangeNotification
                                                      object:self
                                                    userInfo:@{GMHFontFamilyKey: family}];
}

- (nullable NSDictionary<NSString *, id> *)loadFontWithFamily:(NSString *)family
                                                          uri:(NSString *)uri
                                                        error:(NSError * _Nullable * _Nullable)error {
  if (family.length == 0) {
    setError(error, 4, @"Font family name must not be empty");
    return nil;
  }

  NSError *readError = nil;
  NSData *fontData = [self readFontDataFromURI:uri error:&readError];
  if (fontData.length == 0) {
    if (readError) {
      if (error) *error = readError;
    } else {
      setError(error, 5, [NSString stringWithFormat:@"Failed to read font bytes from %@", uri]);
    }
    return nil;
  }

  const uint8_t *rawBytes = static_cast<const uint8_t *>(fontData.bytes);
  if (gmh::isWoff2(rawBytes, fontData.length)) {
    std::string decoded;
    if (!gmh::decodeWoff2IfNeeded(rawBytes, fontData.length, decoded)) {
      setError(error, 6, [NSString stringWithFormat:@"Failed to decode WOFF2 font data in %@", uri]);
      return nil;
    }
    fontData = [NSData dataWithBytes:decoded.data() length:decoded.size()];
  }

  CGDataProviderRef provider = CGDataProviderCreateWithCFData((__bridge CFDataRef)fontData);
  CGFontRef cgFont = provider ? CGFontCreateWithDataProvider(provider) : nullptr;
  CGDataProviderRelease(provider);
  if (!cgFont) {
    setError(error, 7, [NSString stringWithFormat:@"Invalid OpenType/TrueType font data in %@", uri]);
    return nil;
  }
  NSString *psName = (__bridge_transfer NSString *)CGFontCopyPostScriptName(cgFont);

  std::string famKey = toStdString(family);
  gmh::FontInfo info;
  {
    std::lock_guard<std::mutex> registration(_registrationMutex);
    if (!_core.loadFont(famKey, static_cast<const uint8_t *>(fontData.bytes), fontData.length, &info)) {
      CGFontRelease(cgFont);
      setError(error, 8, @"HarfBuzz failed to parse font data");
      return nil;
    }
    std::lock_guard<std::mutex> lock(_platformMutex);
    GMHPlatformFont &slot = _platformFonts[famKey];
    slot.releaseAll();
    slot.cgFont = cgFont;
    slot.postScriptName = psName;
  }

  [self notifyFontsChanged:family];
  return fontInfoToDict(info, _core.harfbuzzVersion(), psName);
}

- (BOOL)unloadFontWithFamily:(NSString *)family {
  if (family.length == 0) return NO;
  std::string famKey = toStdString(family);
  bool removed = false;
  {
    std::lock_guard<std::mutex> registration(_registrationMutex);
    removed = _core.unloadFont(famKey);
    std::lock_guard<std::mutex> lock(_platformMutex);
    auto it = _platformFonts.find(famKey);
    if (it != _platformFonts.end()) {
      it->second.releaseAll();
      _platformFonts.erase(it);
    }
  }
  if (removed) [self notifyFontsChanged:family];
  return removed ? YES : NO;
}

- (BOOL)isFontLoadedForFamily:(NSString *)family {
  if (family.length == 0) return NO;
  std::string famKey = toStdString(family);
  return _core.isFontLoaded(famKey) ? YES : NO;
}

- (NSArray<NSString *> *)loadedFonts {
  auto names = _core.getLoadedFonts();
  NSMutableArray<NSString *> *arr = [NSMutableArray arrayWithCapacity:names.size()];
  for (const auto &n : names) {
    NSString *s = [NSString stringWithUTF8String:n.c_str()];
    if (s) [arr addObject:s];
  }
  return arr;
}

- (nullable NSDictionary<NSString *, id> *)fontInfoForFamily:(NSString *)family {
  if (family.length == 0) return nil;
  std::string famKey = toStdString(family);
  gmh::FontInfo info;
  if (!_core.getFontInfo(famKey, &info)) return nil;
  NSString *psName = [self postScriptNameForFamily:family];
  return fontInfoToDict(info, _core.harfbuzzVersion(), psName);
}

- (nullable NSString *)postScriptNameForFamily:(NSString *)family {
  if (family.length == 0) return nil;
  std::string famKey = toStdString(family);
  std::lock_guard<std::mutex> lock(_platformMutex);
  auto it = _platformFonts.find(famKey);
  if (it == _platformFonts.end()) return nil;
  return it->second.postScriptName;
}

- (CGFloat)monospaceAdvanceEmForFamily:(NSString *)family {
  gmh::FontInfo info;
  return _core.getFontInfo(toStdString(family), &info) ? info.monospaceAdvanceEm : 0;
}

- (nullable CTFontRef)copyCTFontForFamily:(NSString *)family
                                      size:(CGFloat)fontSize
                                variations:(NSArray<NSDictionary<NSString *, id> *> *)variations {
  if (family.length == 0) return nullptr;
  std::string famKey = toStdString(family);

  char buf[48];
  snprintf(buf, sizeof(buf), "%.3f", (double)fontSize);
  std::string cacheKey(buf);
  NSMutableDictionary<NSNumber *, NSNumber *> *axes = [NSMutableDictionary dictionary];
  for (NSDictionary<NSString *, id> *v in variations) {
    NSString *tag = v[@"tag"];
    NSNumber *value = v[@"value"];
    if (![tag isKindOfClass:[NSString class]] || ![value isKindOfClass:[NSNumber class]]) continue;
    const uint32_t tagValue = gmh::makeTag(toStdString(tag).c_str());
    axes[@(tagValue)] = value;
    snprintf(buf, sizeof(buf), ";%08x=%g", tagValue, value.doubleValue);
    cacheKey += buf;
  }

  std::lock_guard<std::mutex> lock(_platformMutex);
  auto it = _platformFonts.find(famKey);
  if (it == _platformFonts.end() || !it->second.cgFont) return nullptr;

  auto &cache = it->second.ctFontCache;
  auto cached = cache.find(cacheKey);
  if (cached != cache.end()) {
    return (CTFontRef)CFRetain(cached->second);
  }

  // Outlines must be drawn at the same axis position HarfBuzz shaped with.
  CTFontDescriptorRef descriptor = nullptr;
  if (axes.count > 0) {
    descriptor = CTFontDescriptorCreateWithAttributes(
      (__bridge CFDictionaryRef)@{(__bridge NSString *)kCTFontVariationAttribute: axes});
  }
  CTFontRef ctFont = CTFontCreateWithGraphicsFont(it->second.cgFont, fontSize, nullptr, descriptor);
  if (descriptor) CFRelease(descriptor);
  if (!ctFont) return nullptr;

  if (cache.size() >= kMaxCachedCTFonts) it->second.clearCache();
  cache[cacheKey] = (CTFontRef)CFRetain(ctFont);
  return ctFont;
}

- (nullable CTFontRef)copyPlainCTFontForFamily:(NSString *)family size:(CGFloat)fontSize {
  gmh::FontInfo info;
  if (!_core.getFontInfo(toStdString(family), &info) || info.hasColorTables) return nullptr;
  return [self copyCTFontForFamily:family size:fontSize variations:@[]];
}

- (GMHShapedResult *)shapeText:(NSString *)text
                        family:(NSString *)family
                    variations:(NSArray<NSDictionary<NSString *, id> *> *)variations
                      features:(NSArray<NSDictionary<NSString *, id> *> *)features
                  paletteIndex:(NSInteger)paletteIndex
                colorOverrides:(NSArray<NSDictionary<NSString *, NSNumber *> *> *)colorOverrides
                foregroundRGBA:(uint32_t)fgRGBA {
  // An unknown family yields zero lines; a loaded one always yields at least one.
  std::string input = toStdString(text);
  std::string famKey = toStdString(family);
  gmh::ShapingOptions opts = buildShapingOptions(variations, features, paletteIndex, colorOverrides, fgRGBA);

  gmh::ShapedResult shaped = _core.shape(famKey, input, opts);

  NSMutableArray<GMHShapedLine *> *lines = [NSMutableArray arrayWithCapacity:shaped.lines.size()];
  for (const auto &line : shaped.lines) {
    NSInteger count = (NSInteger)line.glyphs.size();
    [lines addObject:[[GMHShapedLine alloc]
      initWithGlyphs:[NSData dataWithBytes:line.glyphs.data() length:count * sizeof(CGGlyph)]
              colors:[NSData dataWithBytes:line.colors.data() length:count * sizeof(uint32_t)]
                 xEm:[NSData dataWithBytes:line.xEm.data() length:count * sizeof(float)]
                 yEm:[NSData dataWithBytes:line.yEm.data() length:count * sizeof(float)]
          glyphCount:count
           charCount:line.charCount
           advanceEm:line.advanceEm]];
  }

  return [[GMHShapedResult alloc] initWithLines:lines
                                  shapingTimeMs:shaped.shapingTimeMs
                                totalGlyphCount:shaped.totalGlyphCount
                                     maxColumns:shaped.maxColumns];
}

- (NSDictionary<NSString *, NSNumber *> *)benchmarkText:(NSString *)text
                                                 family:(NSString *)family
                                             variations:(NSArray<NSDictionary<NSString *, id> *> *)variations
                                               features:(NSArray<NSDictionary<NSString *, id> *> *)features
                                           paletteIndex:(NSInteger)paletteIndex
                                         colorOverrides:(NSArray<NSDictionary<NSString *, NSNumber *> *> *)colorOverrides
                                             iterations:(NSInteger)iterations
                                                 warmup:(NSInteger)warmup {
  std::string input = toStdString(text);
  std::string famKey = toStdString(family);
  gmh::ShapingOptions opts = buildShapingOptions(variations, features, paletteIndex, colorOverrides, 0xEDEDEDFFu);

  gmh::BenchmarkResult r = _core.benchmark(famKey, input, opts, (int)iterations, (int)warmup);
  return @{
    @"minMs": @(r.minMs),
    @"medianMs": @(r.medianMs),
    @"p95Ms": @(r.p95Ms),
    @"meanMs": @(r.meanMs),
    @"maxMs": @(r.maxMs),
    @"glyphsPerSec": @(r.glyphsPerSec),
    @"glyphCount": @(r.glyphCount),
    @"charCount": @(r.charCount),
    @"lineCount": @(r.lineCount),
    @"iterations": @(r.iterations),
  };
}

@end
