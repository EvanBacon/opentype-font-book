#import <Foundation/Foundation.h>
#import <CoreText/CoreText.h>
#import <CoreGraphics/CoreGraphics.h>

NS_ASSUME_NONNULL_BEGIN

/// Posted (on an arbitrary thread) after a family is loaded, replaced or unloaded.
extern NSNotificationName const GMHFontsDidChangeNotification;
/// userInfo key holding the affected family name (NSString).
extern NSString *const GMHFontFamilyKey;

@interface GMHShapedLine : NSObject
@property (nonatomic, readonly) NSInteger glyphCount;
@property (nonatomic, readonly) NSInteger charCount;
@property (nonatomic, readonly) float advanceEm;
@property (nonatomic, readonly) NSData *glyphsData; // CGGlyph[glyphCount]
@property (nonatomic, readonly) NSData *colorsData; // uint32_t[glyphCount] (0xRRGGBBAA)
@property (nonatomic, readonly) NSData *xEmData;    // float[glyphCount] (em offset from line origin)
@property (nonatomic, readonly) NSData *yEmData;    // float[glyphCount] (em offset above baseline)
@end

@interface GMHShapedResult : NSObject
@property (nonatomic, readonly) NSArray<GMHShapedLine *> *lines;
@property (nonatomic, readonly) double shapingTimeMs;
@property (nonatomic, readonly) NSInteger totalGlyphCount;
@property (nonatomic, readonly) NSInteger maxColumns;
@end

@interface GMHShaper : NSObject

+ (instancetype)sharedShaper;

@property (nonatomic, readonly) NSString *harfbuzzVersion;

- (nullable NSDictionary<NSString *, id> *)loadFontWithFamily:(NSString *)family
                                                          uri:(NSString *)uri
                                                        error:(NSError * _Nullable * _Nullable)error;
- (BOOL)unloadFontWithFamily:(NSString *)family;
- (BOOL)isFontLoadedForFamily:(NSString *)family;
- (NSArray<NSString *> *)loadedFonts;
- (nullable NSDictionary<NSString *, id> *)fontInfoForFamily:(NSString *)family;
- (nullable NSString *)postScriptNameForFamily:(NSString *)family;

/// Shared advance of the font's basic glyphs in em units, or 0 if it is not loaded or not monospaced.
- (CGFloat)monospaceAdvanceEmForFamily:(NSString *)family;

/// Returns a +1 reference, so the font stays valid even if the family is unloaded on another thread.
- (nullable CTFontRef)copyCTFontForFamily:(NSString *)family
                                      size:(CGFloat)fontSize
                                variations:(NSArray<NSDictionary<NSString *, id> *> *)variations CF_RETURNS_RETAINED;

/// Like `copyCTFontForFamily:`, but nil for color fonts: their GSUB tables can stall CoreText layout.
- (nullable CTFontRef)copyPlainCTFontForFamily:(NSString *)family
                                          size:(CGFloat)fontSize CF_RETURNS_RETAINED;

- (GMHShapedResult *)shapeText:(NSString *)text
                        family:(NSString *)family
                    variations:(NSArray<NSDictionary<NSString *, id> *> *)variations
                      features:(NSArray<NSDictionary<NSString *, id> *> *)features
                  paletteIndex:(NSInteger)paletteIndex
                colorOverrides:(NSArray<NSDictionary<NSString *, NSNumber *> *> *)colorOverrides
                foregroundRGBA:(uint32_t)fgRGBA;

- (NSDictionary<NSString *, NSNumber *> *)benchmarkText:(NSString *)text
                                                 family:(NSString *)family
                                             variations:(NSArray<NSDictionary<NSString *, id> *> *)variations
                                               features:(NSArray<NSDictionary<NSString *, id> *> *)features
                                           paletteIndex:(NSInteger)paletteIndex
                                         colorOverrides:(NSArray<NSDictionary<NSString *, NSNumber *> *> *)colorOverrides
                                             iterations:(NSInteger)iterations
                                                 warmup:(NSInteger)warmup;

@end

NS_ASSUME_NONNULL_END
