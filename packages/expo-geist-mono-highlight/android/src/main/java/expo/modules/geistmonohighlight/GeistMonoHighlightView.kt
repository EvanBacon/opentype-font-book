package expo.modules.geistmonohighlight

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.fonts.Font
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.text.Editable
import android.text.InputType
import android.text.Spannable
import android.text.SpannableString
import android.text.Spanned
import android.text.TextWatcher
import android.text.method.ArrowKeyMovementMethod
import android.text.method.ScrollingMovementMethod
import android.text.style.TabStopSpan
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import androidx.annotation.RequiresApi
import androidx.appcompat.widget.AppCompatEditText
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Single AppCompatEditText subclass that lets Android handle native scrolling, selection,
 * caret, and IME while drawing HarfBuzz-shaped OpenType COLR/CPAL glyphs directly for only
 * the visible lines in onDraw — zero nested ScrollViews or dual-view overlays.
 */
private class GMHEditText(context: Context) : AppCompatEditText(context) {
  /** Null until shaped (or while the family is not loaded): the plain text shows as a fallback. */
  var shapedResult: GMHShapedResult? = null
    private set

  /** Family & axis values [shapedResult] was shaped with. Its glyph IDs only make sense in that font. */
  private var shapedFamily: String = ""
  private var shapedVariations: List<GMHVariation> = emptyList()

  var plainColor: Int = Color.TRANSPARENT
    set(value) {
      field = value
      updateTextColor()
    }
  var fontSizeDp: Float = 13.5f
  var showLineNumbers: Boolean = false
  var isDarkPalette: Boolean = true
  var scrollEnabledFlag: Boolean = true
  var writingMode: String = "horizontal-tb"
  var textOrientation: String = "mixed"
  var lineHeightMultiplier: Float = 1.65f

  val isVerticalWritingMode: Boolean
    get() = writingMode == "vertical-lr" || writingMode == "vertical-rl"

  fun computeVerticalContentHeightPx(): Int {
    val result = shapedResult ?: return 0
    if (result.lineCount <= 0) return 0
    val fontSizePx = fontSizeDp * density
    var maxAdvanceEm = 0f
    for (adv in result.lineAdvances) {
      if (adv > maxAdvanceEm) maxAdvanceEm = adv
    }
    for (x in result.xEm) {
      val endX = x + 1.5f
      if (endX > maxAdvanceEm) maxAdvanceEm = endX
    }
    return ceil(maxAdvanceEm * fontSizePx + fontSizePx).toInt()
  }

  private val density = resources.displayMetrics.density
  private val glyphPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG)
  private val numPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
    textAlign = Paint.Align.RIGHT
  }
  private var batchGlyphs = IntArray(256)
  private var batchPositions = FloatArray(512)

  fun setShaped(result: GMHShapedResult?, family: String, variations: List<GMHVariation>) {
    shapedResult = result
    shapedFamily = family
    shapedVariations = variations
    updateTextColor()
    invalidate()
  }

  /** The text itself is only visible while there are no shaped glyphs to draw over it. */
  private fun updateTextColor() {
    val color = if (shapedResult != null) Color.TRANSPARENT else plainColor
    if (currentTextColor != color) setTextColor(color)
  }

  override fun scrollTo(x: Int, y: Int) {
    if (scrollEnabledFlag) super.scrollTo(x, y) else super.scrollTo(0, 0)
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (scrollEnabledFlag && (canScrollVertically(-1) || canScrollVertically(1) || canScrollHorizontally(-1) || canScrollHorizontally(1))) {
      parent?.requestDisallowInterceptTouchEvent(true)
    }
    return super.onTouchEvent(event)
  }

  override fun onDraw(canvas: Canvas) {
    // Let AppCompatEditText draw native selection highlight, cursor/caret, and handles.
    super.onDraw(canvas)

    val textLayout = layout ?: return

    val layoutLineCount = textLayout.lineCount
    if (layoutLineCount <= 0) return

    val padTop = extendedPaddingTop
    val padLeft = compoundPaddingLeft
    val clip = canvas.clipBounds

    val firstLine = max(0, textLayout.getLineForVertical(max(0, clip.top - padTop)))
    val lastLine = min(layoutLineCount - 1, textLayout.getLineForVertical(max(0, clip.bottom - padTop)))

    val fontSizePx = fontSizeDp * density
    val plainTypeface = typeface

    if (isVerticalWritingMode) {
      glyphPaint.textSize = fontSizePx
      glyphPaint.typeface = plainTypeface
      val result = shapedResult ?: return
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val androidFont = GMHShaper.getAndroidFont(shapedFamily, shapedVariations)
        if (androidFont != null) {
          drawVerticalShaped(canvas, result, padLeft.toFloat(), padTop.toFloat(), fontSizePx, clip, androidFont)
          return
        }
      }
      return
    }

    if (showLineNumbers) {
      numPaint.color = if (isDarkPalette) Color.argb(72, 255, 255, 255) else Color.argb(72, 0, 0, 0)
      numPaint.textSize = max(10f, fontSizeDp - 2f) * density
      numPaint.typeface = plainTypeface
      val gutterRight = max(24f * density, padLeft - 14f * density)
      for (lineIdx in firstLine..lastLine) {
        val baseline = padTop + textLayout.getLineBaseline(lineIdx).toFloat()
        canvas.drawText((lineIdx + 1).toString(), gutterRight, baseline, numPaint)
      }
    }

    glyphPaint.textSize = fontSizePx
    glyphPaint.typeface = plainTypeface

    val result = shapedResult ?: return
    val lastShapedLine = min(lastLine, result.lineCount - 1)

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val androidFont = GMHShaper.getAndroidFont(shapedFamily, shapedVariations)
      if (androidFont != null) {
        for (lineIdx in firstLine..lastShapedLine) {
          val baseline = padTop + textLayout.getLineBaseline(lineIdx).toFloat()
          drawShapedLine(canvas, result, lineIdx, padLeft.toFloat(), baseline, fontSizePx, androidFont)
        }
        return
      }
    }

    for (lineIdx in firstLine..lastShapedLine) {
      val baseline = padTop + textLayout.getLineBaseline(lineIdx).toFloat()
      drawPlainLine(canvas, result, lineIdx, padLeft.toFloat(), baseline, fontSizePx)
    }
  }

  @RequiresApi(Build.VERSION_CODES.S)
  private fun drawVerticalShaped(
    canvas: Canvas,
    result: GMHShapedResult,
    padLeft: Float,
    padTop: Float,
    fontSizePx: Float,
    clip: android.graphics.Rect,
    font: Font
  ) {
    val fm = Paint.FontMetrics()
    font.getMetrics(glyphPaint, fm)
    val lineStep = ceil(fontSizePx * lineHeightMultiplier)
    val isRL = writingMode == "vertical-rl"
    val cullTop = clip.top - fontSizePx * 4f
    val cullBottom = clip.bottom + fontSizePx * 4f

    for (lineIdx in 0 until result.lineCount) {
      val start = result.lineOffsets[lineIdx]
      val end = result.lineOffsets[lineIdx + 1]
      if (start >= end) continue

      val originX = if (isRL) {
        width - compoundPaddingRight - (-fm.ascent) - lineIdx * lineStep
      } else {
        padLeft + fm.descent + lineIdx * lineStep
      }
      val originY = padTop

      canvas.save()
      // CSS writing-mode: vertical-lr / vertical-rl with text-orientation: sideways rotates
      // the inline run 90° clockwise in Android's Y-down Canvas:
      //   X_screen = originX + yEm * fontSizePx
      //   Y_screen = originY + xEm * fontSizePx
      canvas.translate(originX, originY)
      canvas.rotate(90f)

      var i = start
      while (i < end) {
        val screenY = originY + result.xEm[i] * fontSizePx
        if (screenY < cullTop || screenY > cullBottom) {
          i++
          continue
        }
        val color = result.colors[i]
        var count = 0
        while (i < end && result.colors[i] == color) {
          val sy = originY + result.xEm[i] * fontSizePx
          if (sy < cullTop || sy > cullBottom) {
            i++
            continue
          }
          if (count >= batchGlyphs.size) {
            batchGlyphs = batchGlyphs.copyOf(batchGlyphs.size * 2)
            batchPositions = batchPositions.copyOf(batchPositions.size * 2)
          }
          batchGlyphs[count] = result.glyphs[i]
          batchPositions[count * 2] = result.xEm[i] * fontSizePx
          batchPositions[count * 2 + 1] = -result.yEm[i] * fontSizePx
          count++
          i++
        }
        if (count > 0) {
          glyphPaint.color = color
          canvas.drawGlyphs(batchGlyphs, 0, batchPositions, 0, count, font, glyphPaint)
        }
      }

      canvas.restore()
    }
  }

  @RequiresApi(Build.VERSION_CODES.S)
  private fun drawShapedLine(
    canvas: Canvas,
    result: GMHShapedResult,
    lineIdx: Int,
    left: Float,
    baseline: Float,
    fontSizePx: Float,
    font: Font
  ) {
    val end = result.lineOffsets[lineIdx + 1]
    var i = result.lineOffsets[lineIdx]
    while (i < end) {
      // One draw call per run of equally colored glyphs.
      val color = result.colors[i]
      var count = 0
      while (i < end && result.colors[i] == color) {
        if (count >= batchGlyphs.size) {
          batchGlyphs = batchGlyphs.copyOf(batchGlyphs.size * 2)
          batchPositions = batchPositions.copyOf(batchPositions.size * 2)
        }
        batchGlyphs[count] = result.glyphs[i]
        batchPositions[count * 2] = left + result.xEm[i] * fontSizePx
        batchPositions[count * 2 + 1] = baseline - result.yEm[i] * fontSizePx
        count++
        i++
      }
      glyphPaint.color = color
      canvas.drawGlyphs(batchGlyphs, 0, batchPositions, 0, count, font, glyphPaint)
    }
  }

  /**
   * API < 31 cannot draw glyphs by ID, so draw the source characters in the plain font instead, using
   * the shaped positions and colors.
   */
  private fun drawPlainLine(
    canvas: Canvas,
    result: GMHShapedResult,
    lineIdx: Int,
    left: Float,
    baseline: Float,
    fontSizePx: Float
  ) {
    val text = result.text
    val start = result.lineOffsets[lineIdx]
    val end = result.lineOffsets[lineIdx + 1]
    for (i in start until end) {
      val from = result.charIndex[i]
      if (i > start && result.charIndex[i - 1] == from) continue // Another layer of the same glyph
      if (from >= text.length) continue

      // Up to the next glyph's character, so that all characters of a ligature are drawn.
      var next = i + 1
      while (next < end && result.charIndex[next] <= from) next++
      val limit = if (next < end) result.charIndex[next] else text.length
      var to = from
      while (to < limit && !text[to].isWhitespace()) to++
      if (to == from) continue

      glyphPaint.color = result.colors[i]
      canvas.drawText(
        text, from, to,
        left + result.xEm[i] * fontSizePx,
        baseline - result.yEm[i] * fontSizePx,
        glyphPaint
      )
    }
  }
}

/**
 * Prop setters only record state; [commitProps] runs once per React update and does the work, so
 * mounting or changing several props at once costs a single layout and shaping pass.
 */
class GeistMonoHighlightView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private companion object {
    /** Tab stops every N columns. Must match `kTabColumns` in GMHShaperCore.cpp. */
    const val TAB_COLUMNS = 2
    const val MAX_TAB_STOPS = 64

    const val CODE_INPUT_TYPE = InputType.TYPE_CLASS_TEXT or
      InputType.TYPE_TEXT_FLAG_MULTI_LINE or
      InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS

    /**
     * Shared by all views and never shut down: views can be detached and re-attached (navigation,
     * list recycling), so their executor must outlive any single attachment.
     */
    val shapeExecutor = Executors.newSingleThreadExecutor { runnable ->
      Thread(runnable, "GMHShaper").apply { isDaemon = true }
    }
  }

  private val onChangeCode by EventDispatcher()
  private val onShapeStats by EventDispatcher()

  private val mainHandler = Handler(Looper.getMainLooper())
  private val shapeGen = AtomicInteger(0)

  private val editText = GMHEditText(context)
  private val density = resources.displayMetrics.density

  private var propCode: String = ""
  private var currentCode: String = ""
  private var currentFontFamily: String = ""
  private var currentPlainFontFamily: String? = null
  private var currentVariations: List<GMHVariation> = emptyList()
  private var currentFeatures: List<GMHFeature> = emptyList()
  private var currentPaletteIndex: Int = 0
  private var currentColorOverrides: List<GMHColorOverride> = emptyList()
  private var currentFontSize: Float = 13.5f
  private var currentLineHeightMultiplier: Float = 1.65f
  private var currentShowLineNumbers: Boolean = false
  private var currentEditable: Boolean = true
  private var currentSelectable: Boolean = true
  private var currentScrollEnabled: Boolean = true
  private var currentFgRgba: Int = 0xEDEDEDFF.toInt()
  private var currentWritingMode: String = "horizontal-tb"
  private var currentTextOrientation: String = "mixed"
  private var verticalExtraBottomPx: Int = 0
  private var isUpdatingFromJS: Boolean = false

  private var needsMetrics: Boolean = true
  private var needsInteractionFlags: Boolean = true
  private var needsShape: Boolean = true

  /** Width of one tab in px, as currently applied to the text. */
  private var tabWidthPx: Float = 0f
  private var committedFontsVersion: Int = -1

  /**
   * Number of user edits reported to JS, and the latest one JS has seen. A `code` prop rendered
   * before JS saw the newest edit is stale and must not overwrite what the user typed.
   */
  private var nativeEventCount: Int = 0
  private var mostRecentEventCount: Int = 0

  private val fontListener: (String) -> Unit = { family ->
    mainHandler.post {
      if (family == currentFontFamily || family == currentPlainFontFamily) refreshFonts()
    }
  }

  // React Native ignores requestLayout() from native children; let ExpoView lay out the EditText.
  override val shouldUseAndroidLayout: Boolean
    get() = true

  init {
    setBackgroundColor(Color.TRANSPARENT)

    editText.setBackgroundColor(Color.TRANSPARENT)
    editText.highlightColor = Color.argb(90, 90, 165, 255)
    editText.gravity = Gravity.TOP or Gravity.START
    // Glyphs are drawn from the left edge, so keep the layout LTR in RTL locales and paragraphs too.
    editText.layoutDirection = View.LAYOUT_DIRECTION_LTR
    editText.textDirection = View.TEXT_DIRECTION_LTR
    editText.includeFontPadding = false

    editText.addTextChangedListener(object : TextWatcher {
      override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
      override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {}
      override fun afterTextChanged(s: Editable?) {
        if (isUpdatingFromJS || s == null) return
        normalizeLineEndings(s)
        val text = s.toString()
        if (text == currentCode) return
        currentCode = text
        updatePadding()
        scheduleShape()
        nativeEventCount++
        onChangeCode(mapOf("code" to text, "eventCount" to nativeEventCount))
      }
    })

    addView(
      editText,
      LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.MATCH_PARENT)
    )
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    GMHShaper.addFontListener(fontListener)
    // Fonts may have changed while detached.
    if (committedFontsVersion != -1 && committedFontsVersion != GMHShaper.fontsVersion) refreshFonts()
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    GMHShaper.removeFontListener(fontListener)
  }

  /** Fonts may finish loading (or be replaced/unloaded) after the view mounted. */
  private fun refreshFonts() {
    needsMetrics = true
    needsShape = true
    commitProps()
  }

  private inline fun updatingFromJS(block: () -> Unit) {
    isUpdatingFromJS = true
    try {
      block()
    } finally {
      isUpdatingFromJS = false
    }
  }

  /** Converts pasted CR/CRLF in place, so text offsets keep matching the shaped lines. */
  private fun normalizeLineEndings(text: Editable) = updatingFromJS {
    for (i in text.length - 1 downTo 0) {
      if (text[i] != '\r') continue
      if (i + 1 < text.length && text[i + 1] == '\n') {
        text.delete(i, i + 1)
      } else {
        text.replace(i, i + 1, "\n")
      }
    }
  }

  private fun setTabStops(text: Spannable) {
    text.getSpans(0, text.length, TabStopSpan::class.java).forEach { text.removeSpan(it) }
    for (n in 1..MAX_TAB_STOPS) {
      text.setSpan(
        TabStopSpan.Standard((n * tabWidthPx).roundToInt()),
        0,
        text.length,
        Spanned.SPAN_INCLUSIVE_INCLUSIVE
      )
    }
  }

  private fun replaceText(text: String) {
    val selectionStart = editText.selectionStart
    val selectionEnd = editText.selectionEnd
    currentCode = text
    updatingFromJS {
      editText.setText(SpannableString(text).also { setTabStops(it) })
      if (selectionStart >= 0 && selectionEnd >= 0) {
        editText.setSelection(min(selectionStart, text.length), min(selectionEnd, text.length))
      }
    }
    updatePadding()
  }

  private fun updatePadding() {
    val left = if (currentShowLineNumbers) {
      val digits = max(2, (currentCode.count { it == '\n' } + 1).toString().length)
      ((digits * currentFontSize * 0.62f + 28f) * density).toInt()
    } else {
      (14f * density).toInt()
    }
    val top = (12f * density).toInt()
    val rightAndBottom = (20f * density).toInt()
    if (editText.paddingLeft != left || editText.paddingTop != top) {
      editText.setPadding(left, top, rightAndBottom, rightAndBottom)
    }
  }

  private fun applyTextMetrics() {
    val typeface = GMHShaper.getTypeface(currentPlainFontFamily)
    val measurePaint = Paint().apply {
      this.typeface = typeface
      textSize = 1000f
    }
    val plainAdvanceEm = measurePaint.measureText(" ") / 1000f
    val isPlainMonospaced = abs(measurePaint.measureText("i") - measurePaint.measureText("M")) < 1f
    val shapedAdvanceEm = GMHShaper.getMonospaceAdvanceEm(currentFontFamily)

    editText.typeface = typeface
    editText.setTextSize(TypedValue.COMPLEX_UNIT_DIP, currentFontSize)
    editText.fontSizeDp = currentFontSize
    editText.lineHeightMultiplier = currentLineHeightMultiplier
    editText.showLineNumbers = currentShowLineNumbers
    editText.writingMode = currentWritingMode
    editText.textOrientation = currentTextOrientation
    // The caret & selection follow the plain font. If its columns differ from the shaped font's,
    // space them out so they don't drift apart along the line.
    val spacing = if (shapedAdvanceEm > 0f && isPlainMonospaced) shapedAdvanceEm - plainAdvanceEm else 0f
    editText.letterSpacing = if (abs(spacing) > 0.0005f) spacing else 0f

    // Equivalent to setLineHeight(), which needs API 28. The epsilon keeps rounding noise from the
    // `lineHeight / fontSize * fontSize` round trip from adding a pixel.
    val lineHeight = ceil(currentFontSize * currentLineHeightMultiplier * density - 0.001f)
    editText.setLineSpacing(lineHeight - editText.paint.getFontMetricsInt(null), 1f)

    val columnEm = if (shapedAdvanceEm > 0f) shapedAdvanceEm else plainAdvanceEm
    val tabWidth = TAB_COLUMNS * columnEm * currentFontSize * density
    if (tabWidth != tabWidthPx) {
      tabWidthPx = tabWidth
      // Changing tab stops does not invalidate an existing text layout, so set the text again.
      replaceText(currentCode)
    }
    updatePadding()
    editText.invalidate()
  }

  private fun applyInteractionFlags() = updatingFromJS {
    editText.scrollEnabledFlag = currentScrollEnabled
    editText.isVerticalScrollBarEnabled = currentScrollEnabled
    editText.isHorizontalScrollBarEnabled = currentScrollEnabled

    val canSelect = currentEditable || currentSelectable
    if (currentEditable) {
      // Also installs the matching key listener. Setting a key listener directly would replace the
      // input type and drop NO_SUGGESTIONS.
      editText.inputType = CODE_INPUT_TYPE
    } else {
      editText.keyListener = null
      editText.setTextIsSelectable(currentSelectable)
    }
    editText.isCursorVisible = currentEditable
    editText.movementMethod = when {
      // Selection requires a movement method that supports it. This one scrolls as well.
      canSelect -> ArrowKeyMovementMethod.getInstance()
      currentScrollEnabled -> ScrollingMovementMethod.getInstance()
      else -> null
    }
    editText.isFocusable = canSelect
    editText.isFocusableInTouchMode = canSelect
    editText.isLongClickable = canSelect
    // Lines never wrap: layout lines must map 1:1 to shaped lines.
    editText.setHorizontallyScrolling(true)
  }

  fun commitProps() {
    committedFontsVersion = GMHShaper.fontsVersion
    if (needsInteractionFlags) {
      needsInteractionFlags = false
      applyInteractionFlags()
    }
    if (needsMetrics) {
      needsMetrics = false
      applyTextMetrics()
    }
    if (mostRecentEventCount >= nativeEventCount && propCode != currentCode) {
      replaceText(propCode)
      needsShape = true
    }
    if (needsShape) {
      needsShape = false
      scheduleShape()
    }
  }

  private fun scheduleShape() {
    val gen = shapeGen.incrementAndGet()
    val code = currentCode
    val family = currentFontFamily
    val variations = currentVariations
    val features = currentFeatures
    val paletteIndex = currentPaletteIndex
    val overrides = currentColorOverrides
    val fg = currentFgRgba

    shapeExecutor.execute {
      if (shapeGen.get() != gen) return@execute
      val res = GMHShaper.shape(family, code, variations, features, paletteIndex, overrides, fg)
      mainHandler.post {
        if (shapeGen.get() != gen) return@post
        val isLoaded = res.lineCount > 0
        editText.setShaped(if (isLoaded) res else null, family, variations)
        var contentHeightDp = 0.0
        if (editText.isVerticalWritingMode && isLoaded) {
          val docPx = editText.computeVerticalContentHeightPx()
          val basePad = ((12f + 20f) * density).roundToInt()
          val layoutH = editText.layout?.height ?: 0
          val extra = max(0, docPx - layoutH)
          if (extra != verticalExtraBottomPx) {
            verticalExtraBottomPx = extra
            updatePadding()
          }
          contentHeightDp = (docPx + basePad).toDouble() / density.toDouble()
        } else if (verticalExtraBottomPx != 0) {
          verticalExtraBottomPx = 0
          updatePadding()
        }
        if (!isLoaded) return@post
        val stats = mutableMapOf<String, Any>(
          "shapingMs" to res.shapingTimeMs,
          "glyphCount" to res.totalGlyphCount,
          "lineCount" to res.lineCount,
          "maxColumns" to res.maxColumns
        )
        if (contentHeightDp > 0.0) {
          stats["contentHeight"] = contentHeightDp
        }
        onShapeStats(stats)
      }
    }
  }

  fun setCode(code: String) {
    propCode = code.replace("\r\n", "\n").replace("\r", "\n")
  }

  fun setMostRecentEventCount(count: Int) {
    mostRecentEventCount = count
  }

  fun setFontFamily(family: String) {
    if (family == currentFontFamily) return
    currentFontFamily = family
    needsMetrics = true
    needsShape = true
  }

  fun setPlainFontFamily(family: String?) {
    if (family == currentPlainFontFamily) return
    currentPlainFontFamily = family
    needsMetrics = true
  }

  // Object props are re-sent on every render, so compare by value before re-shaping.
  fun setVariations(variations: List<Map<String, Any>>) {
    val parsed = GMHShaper.parseVariations(variations)
    if (parsed == currentVariations) return
    currentVariations = parsed
    needsShape = true
  }

  fun setFeatures(features: List<Map<String, Any>>) {
    val parsed = GMHShaper.parseFeatures(features)
    if (parsed == currentFeatures) return
    currentFeatures = parsed
    needsShape = true
  }

  fun setPaletteIndex(index: Int) {
    if (index == currentPaletteIndex) return
    currentPaletteIndex = index
    needsShape = true
  }

  fun setIsDarkPalette(isDark: Boolean) {
    if (isDark == editText.isDarkPalette) return
    editText.isDarkPalette = isDark
    editText.invalidate()
  }

  fun setColorOverrides(overrides: List<Map<String, Any>>) {
    val parsed = GMHShaper.parseColorOverrides(overrides)
    if (parsed == currentColorOverrides) return
    currentColorOverrides = parsed
    needsShape = true
  }

  fun setFontSize(size: Float) {
    val clamped = max(1f, min(512f, size))
    if (clamped == currentFontSize) return
    currentFontSize = clamped
    needsMetrics = true
  }

  fun setLineHeightMultiplier(mult: Float) {
    val clamped = max(0.5f, min(10f, mult))
    if (clamped == currentLineHeightMultiplier) return
    currentLineHeightMultiplier = clamped
    needsMetrics = true
  }

  fun setEditable(editable: Boolean) {
    if (editable == currentEditable) return
    currentEditable = editable
    needsInteractionFlags = true
  }

  fun setSelectable(selectable: Boolean) {
    if (selectable == currentSelectable) return
    currentSelectable = selectable
    needsInteractionFlags = true
  }

  fun setScrollEnabled(enabled: Boolean) {
    if (enabled == currentScrollEnabled) return
    currentScrollEnabled = enabled
    needsInteractionFlags = true
  }

  fun setShowLineNumbers(show: Boolean) {
    if (show == currentShowLineNumbers) return
    currentShowLineNumbers = show
    needsMetrics = true
  }

  fun setForegroundColorHex(hex: String) {
    val parsed = parseHexRgba(hex)
    editText.plainColor = (parsed shl 24) or (parsed ushr 8)
    if (parsed == currentFgRgba) return
    currentFgRgba = parsed
    needsShape = true
  }

  /** JS always sends `#RRGGBBAA`. */
  private fun parseHexRgba(hex: String): Int =
    hex.takeIf { it.length == 9 && it[0] == '#' }?.substring(1)?.toLongOrNull(16)?.toInt()
      ?: 0xEDEDEDFF.toInt()

  fun setWritingMode(mode: String) {
    if (mode == currentWritingMode) return
    currentWritingMode = mode
    needsMetrics = true
    needsShape = true
  }

  fun setTextOrientation(orientation: String) {
    if (orientation == currentTextOrientation) return
    currentTextOrientation = orientation
    needsMetrics = true
  }
}
