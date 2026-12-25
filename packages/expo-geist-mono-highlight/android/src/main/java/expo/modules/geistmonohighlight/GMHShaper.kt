package expo.modules.geistmonohighlight

import android.content.Context
import android.graphics.Typeface
import android.graphics.fonts.Font
import android.graphics.fonts.FontFamily
import android.net.Uri
import android.os.Build
import androidx.annotation.RequiresApi
import java.io.File
import java.io.FileNotFoundException
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.nio.ByteBuffer
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CopyOnWriteArraySet
import java.util.concurrent.atomic.AtomicInteger
import java.util.zip.CRC32

/** Shaped glyphs, flattened over all lines: line `n` spans `lineOffsets[n] until lineOffsets[n + 1]`. */
class GMHShapedResult(
  /** Text the glyphs were shaped from, which [charIndex] points into. */
  val text: String,
  val lineOffsets: IntArray,
  val lineAdvances: FloatArray,
  val glyphs: IntArray,
  val colors: IntArray,
  val xEm: FloatArray,
  val yEm: FloatArray,
  val charIndex: IntArray,
  val shapingTimeMs: Double,
  val totalGlyphCount: Int,
  val maxColumns: Int
) {
  /** Zero only when the font family is not loaded. */
  val lineCount: Int get() = lineOffsets.size - 1
}

data class GMHVariation(val tag: Int, val value: Float)
data class GMHFeature(val tag: Int, val value: Int)
data class GMHColorOverride(val index: Int, val rgba: Int)

object GMHShaper {
  init {
    System.loadLibrary("gmh_shaper")
  }

  /** Platform-side counterpart of a font in the native HarfBuzz registry. */
  private class PlatformFont(
    val data: ByteBuffer?,
    val typeface: Typeface?,
    val monospaceAdvanceEm: Float
  ) {
    /** Fonts instantiated at specific axis values. Guarded by `this`. */
    val instances = HashMap<List<GMHVariation>, Font>()
  }

  // Animating an axis creates a new Font per step; keep only a bounded number of them.
  private const val MAX_FONT_INSTANCES = 16
  private const val HTTP_TIMEOUT_MS = 30_000

  private val platformFonts = ConcurrentHashMap<String, PlatformFont>()
  private val fontListeners = CopyOnWriteArraySet<(String) -> Unit>()
  private val version = AtomicInteger(0)

  /** Incremented whenever a family is loaded, replaced or unloaded. */
  val fontsVersion: Int get() = version.get()

  /** Listeners receive the affected family name, on an arbitrary thread. */
  fun addFontListener(listener: (String) -> Unit) {
    fontListeners.add(listener)
  }

  fun removeFontListener(listener: (String) -> Unit) {
    fontListeners.remove(listener)
  }

  private fun notifyFontsChanged(family: String) {
    version.incrementAndGet()
    fontListeners.forEach { it(family) }
  }

  private external fun nativeDecodeWoff2IfNeeded(fontBytes: ByteArray): ByteArray?
  private external fun nativeLoadFont(family: String, fontBytes: ByteArray): Boolean
  private external fun nativeUnloadFont(family: String): Boolean
  private external fun nativeIsFontLoaded(family: String): Boolean
  private external fun nativeGetLoadedFonts(): Array<String>
  private external fun nativeGetFontMeta(family: String): String
  private external fun nativeHarfBuzzVersion(): String

  private external fun nativeShape(
    family: String,
    text: String,
    varTags: IntArray,
    varVals: FloatArray,
    featTags: IntArray,
    featVals: IntArray,
    paletteIndex: Int,
    overrideIndices: IntArray,
    overrideColors: IntArray,
    fgRgba: Int
  ): Array<Any>

  private external fun nativeBenchmark(
    family: String,
    text: String,
    varTags: IntArray,
    varVals: FloatArray,
    featTags: IntArray,
    featVals: IntArray,
    paletteIndex: Int,
    overrideIndices: IntArray,
    overrideColors: IntArray,
    iterations: Int,
    warmup: Int
  ): DoubleArray

  fun makeTag(tag: String): Int {
    val c0 = if (tag.isNotEmpty()) tag[0].code and 0xFF else 0x20
    val c1 = if (tag.length > 1) tag[1].code and 0xFF else 0x20
    val c2 = if (tag.length > 2) tag[2].code and 0xFF else 0x20
    val c3 = if (tag.length > 3) tag[3].code and 0xFF else 0x20
    return (c0 shl 24) or (c1 shl 16) or (c2 shl 8) or c3
  }

  private fun tagToString(tag: Int): String =
    String(CharArray(4) { ((tag ushr (24 - it * 8)) and 0xFF).toChar() })

  private fun download(uri: String): ByteArray {
    val connection = URL(uri).openConnection()
    connection.connectTimeout = HTTP_TIMEOUT_MS
    connection.readTimeout = HTTP_TIMEOUT_MS
    try {
      if (connection is HttpURLConnection && connection.responseCode !in 200..299) {
        throw IOException("HTTP ${connection.responseCode} while downloading font $uri")
      }
      return connection.getInputStream().use { it.readBytes() }
    } finally {
      (connection as? HttpURLConnection)?.disconnect()
    }
  }

  private fun readRawResource(context: Context, name: String): ByteArray? {
    val resId = context.resources.getIdentifier(name, "raw", context.packageName)
    return if (resId == 0) null else context.resources.openRawResource(resId).use { it.readBytes() }
  }

  private fun readFontBytes(context: Context, uri: String): ByteArray {
    fun readAsset(path: String) = context.assets.open(path).use { it.readBytes() }

    return when {
      uri.startsWith("file:///android_asset/") -> readAsset(Uri.decode(uri.removePrefix("file:///android_asset/")))
      uri.startsWith("file:///android_res/raw/") -> {
        val name = uri.substringAfterLast('/').substringBeforeLast('.')
        readRawResource(context, name) ?: throw FileNotFoundException("No raw resource named '$name'")
      }
      uri.startsWith("file://") -> {
        val path = Uri.parse(uri).path ?: uri.removePrefix("file://")
        File(path).readBytes()
      }
      uri.startsWith("/") -> File(uri).readBytes()
      uri.startsWith("http://") || uri.startsWith("https://") -> download(uri)
      uri.startsWith("content://") || uri.startsWith("android.resource://") -> {
        context.contentResolver.openInputStream(Uri.parse(uri))?.use { it.readBytes() }
          ?: throw IllegalArgumentException("Could not open content URI: $uri")
      }
      uri.startsWith("asset://") -> readAsset(uri.removePrefix("asset://").removePrefix("/"))
      // React Native release bundles pack .ttf assets into res/raw/<name>
      else -> readRawResource(context, uri) ?: try {
        readAsset(uri)
      } catch (e: FileNotFoundException) {
        throw FileNotFoundException("Could not resolve font URI: $uri")
      }
    }
  }

  private fun createTypeface(context: Context, bytes: ByteArray, data: ByteBuffer?): Typeface? =
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && data != null) {
        val family = FontFamily.Builder(Font.Builder(data).build()).build()
        Typeface.CustomFallbackBuilder(family).build()
      } else {
        // Named by content, so a changed font never reuses (or overwrites) another font's file.
        val crc = CRC32().apply { update(bytes) }.value
        val dir = File(context.cacheDir, "gmh_fonts").apply { mkdirs() }
        val file = File(dir, "${crc.toString(16)}_${bytes.size}.ttf")
        if (file.length() != bytes.size.toLong()) {
          val partial = File.createTempFile("font", null, dir)
          partial.writeBytes(bytes)
          partial.renameTo(file)
        }
        Typeface.createFromFile(file)
      }
    } catch (_: Exception) {
      null
    }

  fun loadFont(context: Context, family: String, uri: String): Map<String, Any> {
    require(family.isNotEmpty()) { "Font family must not be empty" }
    val appCtx = context.applicationContext ?: context
    val rawBytes = readFontBytes(appCtx, uri)
    require(rawBytes.isNotEmpty()) { "Font file is empty: $uri" }
    val bytes = nativeDecodeWoff2IfNeeded(rawBytes)
      ?: throw IllegalStateException("Failed to decode WOFF2 font data for '$family' from $uri")

    // Keeps the HarfBuzz and platform halves in step when a family is loaded concurrently.
    val info = synchronized(this) {
      if (!nativeLoadFont(family, bytes)) {
        throw IllegalStateException("Invalid OpenType/TrueType font data for '$family' from $uri")
      }
      val meta = nativeGetFontMeta(family)
      val info = parseFontMeta(family, meta)
      val data = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        ByteBuffer.allocateDirect(bytes.size).apply {
          put(bytes)
          rewind()
        }
      } else {
        null
      }
      platformFonts[family] = PlatformFont(
        data = data,
        // Color fonts are never used for layout: their GSUB tables can stall the platform shaper.
        typeface = if (info["hasColorTables"] == true) null else createTypeface(appCtx, bytes, data),
        monospaceAdvanceEm = meta.split("|").getOrNull(2)?.toFloatOrNull() ?: 0f
      )
      info
    }

    notifyFontsChanged(family)
    return info
  }

  private fun parseFontMeta(family: String, meta: String): Map<String, Any> {
    val parts = meta.split("|")
    val paletteCount = parts.getOrNull(0)?.toIntOrNull() ?: 0
    val hasColorTables = (parts.getOrNull(1)?.toIntOrNull() ?: 0) != 0
    val axesStr = parts.getOrNull(3).orEmpty()
    val axes = if (axesStr.isEmpty()) {
      emptyList()
    } else {
      axesStr.split(";").mapNotNull { entry ->
        val f = entry.split(":")
        if (f.size == 4) {
          mapOf(
            "tag" to f[0],
            "minValue" to (f[1].toDoubleOrNull() ?: 0.0),
            "defaultValue" to (f[2].toDoubleOrNull() ?: 0.0),
            "maxValue" to (f[3].toDoubleOrNull() ?: 0.0)
          )
        } else null
      }
    }
    return mapOf(
      "family" to family,
      "harfbuzzVersion" to nativeHarfBuzzVersion(),
      "paletteCount" to paletteCount,
      "hasColorTables" to hasColorTables,
      "axes" to axes
    )
  }

  fun unloadFont(family: String): Boolean {
    val removed = synchronized(this) {
      platformFonts.remove(family)
      nativeUnloadFont(family)
    }
    if (removed) notifyFontsChanged(family)
    return removed
  }

  fun isFontLoaded(family: String): Boolean = nativeIsFontLoaded(family)

  fun getLoadedFonts(): List<String> = nativeGetLoadedFonts().toList()

  fun harfBuzzVersion(): String = nativeHarfBuzzVersion()

  /** Typeface for caret & selection metrics: a loaded plain font, a system font, or monospace. */
  fun getTypeface(family: String?): Typeface {
    if (family.isNullOrEmpty()) return Typeface.MONOSPACE
    platformFonts[family]?.let { return it.typeface ?: Typeface.MONOSPACE }
    // Unknown system families resolve to the default (proportional) typeface.
    val system = Typeface.create(family, Typeface.NORMAL)
    return if (system == null || system == Typeface.DEFAULT) Typeface.MONOSPACE else system
  }

  /** Shared advance of the font's basic glyphs in em, or 0 if it is not loaded or not monospaced. */
  fun getMonospaceAdvanceEm(family: String): Float = platformFonts[family]?.monospaceAdvanceEm ?: 0f

  /** Font to draw glyphs with, at the same axis values HarfBuzz shaped them with. */
  @RequiresApi(Build.VERSION_CODES.S)
  fun getAndroidFont(family: String, variations: List<GMHVariation>): Font? {
    val platformFont = platformFonts[family] ?: return null
    val data = platformFont.data ?: return null
    return synchronized(platformFont) {
      platformFont.instances[variations] ?: try {
        val builder = Font.Builder(data)
        if (variations.isNotEmpty()) {
          builder.setFontVariationSettings(
            variations.joinToString(",") { "'${tagToString(it.tag)}' ${it.value}" }
          )
        }
        val font = builder.build()
        if (platformFont.instances.size >= MAX_FONT_INSTANCES) platformFont.instances.clear()
        platformFont.instances[variations] = font
        font
      } catch (_: Exception) {
        null
      }
    }
  }

  /** [text] must use `\n` line endings for [GMHShapedResult.charIndex] to line up with it. */
  fun shape(
    family: String,
    text: String,
    variations: List<GMHVariation>,
    features: List<GMHFeature>,
    paletteIndex: Int,
    colorOverrides: List<GMHColorOverride>,
    fgRgba: Int
  ): GMHShapedResult {
    val varTags = IntArray(variations.size) { variations[it].tag }
    val varVals = FloatArray(variations.size) { variations[it].value }
    val featTags = IntArray(features.size) { features[it].tag }
    val featVals = IntArray(features.size) { features[it].value }
    val ovIdxs = IntArray(colorOverrides.size) { colorOverrides[it].index }
    val ovCols = IntArray(colorOverrides.size) { colorOverrides[it].rgba }

    val raw = nativeShape(
      family, text, varTags, varVals, featTags, featVals, paletteIndex, ovIdxs, ovCols, fgRgba
    )
    val stats = raw[6] as DoubleArray

    return GMHShapedResult(
      text = text,
      lineOffsets = raw[0] as IntArray,
      lineAdvances = raw[7] as FloatArray,
      glyphs = raw[1] as IntArray,
      colors = raw[2] as IntArray,
      xEm = raw[3] as FloatArray,
      yEm = raw[4] as FloatArray,
      charIndex = raw[5] as IntArray,
      shapingTimeMs = stats[0],
      totalGlyphCount = stats[1].toInt(),
      maxColumns = stats[2].toInt()
    )
  }

  fun benchmark(
    family: String,
    text: String,
    variations: List<GMHVariation>,
    features: List<GMHFeature>,
    paletteIndex: Int,
    colorOverrides: List<GMHColorOverride>,
    iterations: Int,
    warmup: Int
  ): Map<String, Any> {
    val varTags = IntArray(variations.size) { variations[it].tag }
    val varVals = FloatArray(variations.size) { variations[it].value }
    val featTags = IntArray(features.size) { features[it].tag }
    val featVals = IntArray(features.size) { features[it].value }
    val ovIdxs = IntArray(colorOverrides.size) { colorOverrides[it].index }
    val ovCols = IntArray(colorOverrides.size) { colorOverrides[it].rgba }

    val r = nativeBenchmark(
      family, text, varTags, varVals, featTags, featVals, paletteIndex, ovIdxs, ovCols, iterations, warmup
    )
    return mapOf(
      "minMs" to r[0],
      "medianMs" to r[1],
      "p95Ms" to r[2],
      "meanMs" to r[3],
      "maxMs" to r[4],
      "glyphsPerSec" to r[5],
      "glyphCount" to r[6].toInt(),
      "charCount" to r[7].toInt(),
      "lineCount" to r[8].toInt(),
      "iterations" to r[9].toInt()
    )
  }

  fun parseVariations(raw: List<Map<String, Any>>): List<GMHVariation> =
    raw.mapNotNull { m ->
      val tag = m["tag"] as? String ?: return@mapNotNull null
      val value = (m["value"] as? Number)?.toFloat() ?: return@mapNotNull null
      GMHVariation(makeTag(tag), value)
    }

  fun parseFeatures(raw: List<Map<String, Any>>): List<GMHFeature> =
    raw.mapNotNull { m ->
      val tag = m["tag"] as? String ?: return@mapNotNull null
      val value = (m["value"] as? Number)?.toInt() ?: return@mapNotNull null
      GMHFeature(makeTag(tag), value)
    }

  fun parseColorOverrides(raw: List<Map<String, Any>>): List<GMHColorOverride> =
    raw.mapNotNull { m ->
      val idx = (m["index"] as? Number)?.toInt() ?: return@mapNotNull null
      val rgba = (m["rgba"] as? Number)?.toLong()?.toInt() ?: return@mapNotNull null
      GMHColorOverride(idx, rgba)
    }
}
