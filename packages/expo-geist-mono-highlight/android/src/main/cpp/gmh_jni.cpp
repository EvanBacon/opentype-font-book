#include <jni.h>
#include <cstdint>
#include <sstream>
#include <string>
#include <vector>

#include "GMHShaperCore.hpp"

namespace {

gmh::ShaperCore& getCore() {
  static gmh::ShaperCore core;
  return core;
}

// JNI's *UTFChars functions use "modified UTF-8", which encodes emoji as surrogate pairs that HarfBuzz
// rejects and that abort under CheckJNI on the way back. Always go through UTF-16 instead.
std::string jstringToStd(JNIEnv* env, jstring jstr) {
  if (!jstr) return std::string();
  const jsize length = env->GetStringLength(jstr);
  std::vector<jchar> chars(static_cast<size_t>(length));
  if (length > 0) env->GetStringRegion(jstr, 0, length, chars.data());
  return gmh::utf16ToUtf8(chars.data(), chars.size());
}

// `utf8` must be valid UTF-8, which everything produced by utf16ToUtf8 is.
jstring stdToJstring(JNIEnv* env, const std::string& utf8) {
  std::vector<jchar> out;
  out.reserve(utf8.size());
  for (size_t i = 0; i < utf8.size();) {
    const auto lead = static_cast<uint8_t>(utf8[i]);
    const size_t len = lead < 0x80 ? 1 : lead < 0xE0 ? 2 : lead < 0xF0 ? 3 : 4;
    uint32_t cp = len == 1 ? lead : lead & (0x7Fu >> len);
    for (size_t j = 1; j < len && i + j < utf8.size(); ++j) {
      cp = (cp << 6) | (static_cast<uint8_t>(utf8[i + j]) & 0x3Fu);
    }
    if (cp >= 0x10000) {
      out.push_back(static_cast<jchar>(0xD800 + ((cp - 0x10000) >> 10)));
      out.push_back(static_cast<jchar>(0xDC00 + ((cp - 0x10000) & 0x3FF)));
    } else {
      out.push_back(static_cast<jchar>(cp));
    }
    i += len;
  }
  return env->NewString(out.data(), static_cast<jsize>(out.size()));
}

// These return null with a pending OutOfMemoryError when allocation fails.
jintArray toJintArray(JNIEnv* env, const std::vector<jint>& values) {
  const auto size = static_cast<jsize>(values.size());
  jintArray arr = env->NewIntArray(size);
  if (arr && size > 0) env->SetIntArrayRegion(arr, 0, size, values.data());
  return arr;
}

jfloatArray toJfloatArray(JNIEnv* env, const std::vector<jfloat>& values) {
  const auto size = static_cast<jsize>(values.size());
  jfloatArray arr = env->NewFloatArray(size);
  if (arr && size > 0) env->SetFloatArrayRegion(arr, 0, size, values.data());
  return arr;
}

jdoubleArray toJdoubleArray(JNIEnv* env, const jdouble* values, jsize size) {
  jdoubleArray arr = env->NewDoubleArray(size);
  if (arr) env->SetDoubleArrayRegion(arr, 0, size, values);
  return arr;
}

gmh::ShapingOptions buildOptionsFromJNI(
    JNIEnv* env,
    jintArray varTags,
    jfloatArray varVals,
    jintArray featTags,
    jintArray featVals,
    jint paletteIndex,
    jintArray overrideIndices,
    jintArray overrideColors,
    jint fgRgba) {
  gmh::ShapingOptions opts;
  opts.paletteIndex = static_cast<int>(paletteIndex);
  opts.fgRGBA = static_cast<uint32_t>(fgRgba);

  if (varTags && varVals) {
    jsize n = env->GetArrayLength(varTags);
    jsize m = env->GetArrayLength(varVals);
    jsize len = n < m ? n : m;
    if (len > 0) {
      jint* tags = env->GetIntArrayElements(varTags, nullptr);
      jfloat* vals = env->GetFloatArrayElements(varVals, nullptr);
      if (tags && vals) {
        opts.variations.reserve(static_cast<size_t>(len));
        for (jsize i = 0; i < len; ++i) {
          gmh::TagValue tv;
          tv.tag = static_cast<uint32_t>(tags[i]);
          tv.value = static_cast<float>(vals[i]);
          opts.variations.push_back(tv);
        }
      }
      if (tags) env->ReleaseIntArrayElements(varTags, tags, JNI_ABORT);
      if (vals) env->ReleaseFloatArrayElements(varVals, vals, JNI_ABORT);
    }
  }

  if (featTags && featVals) {
    jsize n = env->GetArrayLength(featTags);
    jsize m = env->GetArrayLength(featVals);
    jsize len = n < m ? n : m;
    if (len > 0) {
      jint* tags = env->GetIntArrayElements(featTags, nullptr);
      jint* vals = env->GetIntArrayElements(featVals, nullptr);
      if (tags && vals) {
        opts.features.reserve(static_cast<size_t>(len));
        for (jsize i = 0; i < len; ++i) {
          gmh::FeatureSpec fs;
          fs.tag = static_cast<uint32_t>(tags[i]);
          fs.value = static_cast<uint32_t>(vals[i]);
          opts.features.push_back(fs);
        }
      }
      if (tags) env->ReleaseIntArrayElements(featTags, tags, JNI_ABORT);
      if (vals) env->ReleaseIntArrayElements(featVals, vals, JNI_ABORT);
    }
  }

  if (overrideIndices && overrideColors) {
    jsize n = env->GetArrayLength(overrideIndices);
    jsize m = env->GetArrayLength(overrideColors);
    jsize len = n < m ? n : m;
    if (len > 0) {
      jint* idxs = env->GetIntArrayElements(overrideIndices, nullptr);
      jint* cols = env->GetIntArrayElements(overrideColors, nullptr);
      if (idxs && cols) {
        for (jsize i = 0; i < len; ++i) {
          if (idxs[i] >= 0 && idxs[i] <= 0xFFFE) {
            opts.colorOverrides[static_cast<uint16_t>(idxs[i])] = static_cast<uint32_t>(cols[i]);
          }
        }
      }
      if (idxs) env->ReleaseIntArrayElements(overrideIndices, idxs, JNI_ABORT);
      if (cols) env->ReleaseIntArrayElements(overrideColors, cols, JNI_ABORT);
    }
  }

  return opts;
}

} // namespace

extern "C" {

JNIEXPORT jbyteArray JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeDecodeWoff2IfNeeded(
    JNIEnv* env, jobject /*thiz*/, jbyteArray fontBytes) {
  if (!fontBytes) return nullptr;
  jsize len = env->GetArrayLength(fontBytes);
  if (len <= 0) return nullptr;
  jbyte* ptr = env->GetByteArrayElements(fontBytes, nullptr);
  if (!ptr) return nullptr;
  const auto* raw = reinterpret_cast<const uint8_t*>(ptr);
  const auto size = static_cast<size_t>(len);
  if (!gmh::isWoff2(raw, size)) {
    env->ReleaseByteArrayElements(fontBytes, ptr, JNI_ABORT);
    return fontBytes;
  }
  std::string decoded;
  const bool ok = gmh::decodeWoff2IfNeeded(raw, size, decoded);
  env->ReleaseByteArrayElements(fontBytes, ptr, JNI_ABORT);
  if (!ok || decoded.empty()) return nullptr;
  jbyteArray out = env->NewByteArray(static_cast<jsize>(decoded.size()));
  if (!out) return nullptr;
  env->SetByteArrayRegion(out, 0, static_cast<jsize>(decoded.size()),
                          reinterpret_cast<const jbyte*>(decoded.data()));
  return out;
}

JNIEXPORT jboolean JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeLoadFont(
    JNIEnv* env, jobject /*thiz*/, jstring jFamily, jbyteArray fontBytes) {
  if (!jFamily || !fontBytes) return JNI_FALSE;
  std::string family = jstringToStd(env, jFamily);
  jsize len = env->GetArrayLength(fontBytes);
  if (len <= 0) return JNI_FALSE;
  jbyte* ptr = env->GetByteArrayElements(fontBytes, nullptr);
  if (!ptr) return JNI_FALSE;
  bool ok = getCore().loadFont(family, reinterpret_cast<const uint8_t*>(ptr), static_cast<size_t>(len));
  env->ReleaseByteArrayElements(fontBytes, ptr, JNI_ABORT);
  return ok ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jboolean JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeUnloadFont(
    JNIEnv* env, jobject /*thiz*/, jstring jFamily) {
  if (!jFamily) return JNI_FALSE;
  return getCore().unloadFont(jstringToStd(env, jFamily)) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jboolean JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeIsFontLoaded(
    JNIEnv* env, jobject /*thiz*/, jstring jFamily) {
  if (!jFamily) return JNI_FALSE;
  return getCore().isFontLoaded(jstringToStd(env, jFamily)) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jobjectArray JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeGetLoadedFonts(
    JNIEnv* env, jobject /*thiz*/) {
  auto names = getCore().getLoadedFonts();
  jclass strCls = env->FindClass("java/lang/String");
  if (!strCls) return nullptr;
  jobjectArray arr = env->NewObjectArray(static_cast<jsize>(names.size()), strCls, nullptr);
  if (!arr) return nullptr;
  for (size_t i = 0; i < names.size(); ++i) {
    jstring js = stdToJstring(env, names[i]);
    if (!js) return nullptr;
    env->SetObjectArrayElement(arr, static_cast<jsize>(i), js);
    env->DeleteLocalRef(js);
  }
  env->DeleteLocalRef(strCls);
  return arr;
}

JNIEXPORT jstring JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeGetFontMeta(
    JNIEnv* env, jobject /*thiz*/, jstring jFamily) {
  if (!jFamily) return env->NewStringUTF("");
  gmh::FontInfo info;
  if (!getCore().getFontInfo(jstringToStd(env, jFamily), &info)) {
    return env->NewStringUTF("");
  }
  // Format: paletteCount|hasColorTables(0/1)|monospaceAdvanceEm|tag:min:def:max;tag:min:def:max
  std::ostringstream ss;
  ss << info.paletteCount << "|" << (info.hasColorTables ? 1 : 0) << "|" << info.monospaceAdvanceEm << "|";
  for (size_t i = 0; i < info.axes.size(); ++i) {
    if (i > 0) ss << ";";
    ss << info.axes[i].tag << ":" << info.axes[i].minValue << ":"
       << info.axes[i].defaultValue << ":" << info.axes[i].maxValue;
  }
  std::string encoded = ss.str();
  return env->NewStringUTF(encoded.c_str());
}

JNIEXPORT jstring JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeHarfBuzzVersion(
    JNIEnv* env, jobject /*thiz*/) {
  std::string ver = getCore().harfbuzzVersion();
  return env->NewStringUTF(ver.c_str());
}

JNIEXPORT jobjectArray JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeShape(
    JNIEnv* env,
    jobject /*thiz*/,
    jstring jFamily,
    jstring jText,
    jintArray varTags,
    jfloatArray varVals,
    jintArray featTags,
    jintArray featVals,
    jint paletteIndex,
    jintArray overrideIndices,
    jintArray overrideColors,
    jint fgRgba) {
  std::string family = jstringToStd(env, jFamily);
  std::string text = jstringToStd(env, jText);
  gmh::ShapingOptions opts = buildOptionsFromJNI(
      env, varTags, varVals, featTags, featVals, paletteIndex, overrideIndices, overrideColors, fgRgba);

  gmh::ShapedResult res = getCore().shape(family, text, opts);

  const size_t lineCount = res.lines.size();
  size_t totalFlattened = 0;
  for (const auto& l : res.lines) {
    totalFlattened += l.glyphs.size();
  }

  std::vector<jint> lineOffsets;
  std::vector<jfloat> lineAdvances;
  std::vector<jint> glyphs;
  std::vector<jint> colors;
  std::vector<jfloat> xEm;
  std::vector<jfloat> yEm;
  std::vector<jint> charIndex;
  lineOffsets.reserve(lineCount + 1);
  lineAdvances.reserve(lineCount);
  glyphs.reserve(totalFlattened);
  colors.reserve(totalFlattened);
  xEm.reserve(totalFlattened);
  yEm.reserve(totalFlattened);
  charIndex.reserve(totalFlattened);

  for (const auto& line : res.lines) {
    lineOffsets.push_back(static_cast<jint>(glyphs.size()));
    lineAdvances.push_back(static_cast<jfloat>(line.advanceEm));
    glyphs.insert(glyphs.end(), line.glyphs.begin(), line.glyphs.end());
    xEm.insert(xEm.end(), line.xEm.begin(), line.xEm.end());
    yEm.insert(yEm.end(), line.yEm.begin(), line.yEm.end());
    charIndex.insert(charIndex.end(), line.charIndex.begin(), line.charIndex.end());
    for (const uint32_t rgba : line.colors) {
      // Convert 0xRRGGBBAA -> Android ARGB (0xAARRGGBB)
      colors.push_back(static_cast<jint>((rgba << 24) | (rgba >> 8)));
    }
  }
  lineOffsets.push_back(static_cast<jint>(glyphs.size()));

  const jdouble stats[3] = {
    res.shapingTimeMs,
    static_cast<jdouble>(res.totalGlyphCount),
    static_cast<jdouble>(res.maxColumns),
  };

  jclass objCls = env->FindClass("java/lang/Object");
  if (!objCls) return nullptr;
  jobjectArray out = env->NewObjectArray(8, objCls, nullptr);
  if (!out) return nullptr;

  // Stores and releases one array; false when it failed to allocate.
  auto put = [&](jsize index, jobject value) -> bool {
    if (!value) return false;
    env->SetObjectArrayElement(out, index, value);
    env->DeleteLocalRef(value);
    return true;
  };
  const bool ok = put(0, toJintArray(env, lineOffsets)) &&
                  put(1, toJintArray(env, glyphs)) &&
                  put(2, toJintArray(env, colors)) &&
                  put(3, toJfloatArray(env, xEm)) &&
                  put(4, toJfloatArray(env, yEm)) &&
                  put(5, toJintArray(env, charIndex)) &&
                  put(6, toJdoubleArray(env, stats, 3)) &&
                  put(7, toJfloatArray(env, lineAdvances));
  return ok ? out : nullptr;
}

JNIEXPORT jdoubleArray JNICALL
Java_expo_modules_geistmonohighlight_GMHShaper_nativeBenchmark(
    JNIEnv* env,
    jobject /*thiz*/,
    jstring jFamily,
    jstring jText,
    jintArray varTags,
    jfloatArray varVals,
    jintArray featTags,
    jintArray featVals,
    jint paletteIndex,
    jintArray overrideIndices,
    jintArray overrideColors,
    jint iterations,
    jint warmup) {
  std::string family = jstringToStd(env, jFamily);
  std::string text = jstringToStd(env, jText);
  gmh::ShapingOptions opts = buildOptionsFromJNI(
      env, varTags, varVals, featTags, featVals, paletteIndex, overrideIndices, overrideColors, static_cast<jint>(0xEDEDEDFFu));

  gmh::BenchmarkResult r = getCore().benchmark(family, text, opts, static_cast<int>(iterations), static_cast<int>(warmup));

  const jdouble values[10] = {
    r.minMs,
    r.medianMs,
    r.p95Ms,
    r.meanMs,
    r.maxMs,
    r.glyphsPerSec,
    static_cast<jdouble>(r.glyphCount),
    static_cast<jdouble>(r.charCount),
    static_cast<jdouble>(r.lineCount),
    static_cast<jdouble>(r.iterations),
  };

  return toJdoubleArray(env, values, 10);
}

} // extern "C"
