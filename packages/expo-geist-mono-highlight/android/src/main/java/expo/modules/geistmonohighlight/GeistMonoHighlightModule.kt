package expo.modules.geistmonohighlight

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class GeistMonoHighlightModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GeistMonoHighlight")

    // Downloads and benchmarks can take seconds, so keep them off the queue shared by all Expo modules.
    AsyncFunction("loadFont") Coroutine { family: String, uri: String ->
      val ctx = appContext.reactContext
        ?: throw IllegalStateException("React context unavailable")
      withContext(Dispatchers.IO) {
        GMHShaper.loadFont(ctx, family, uri)
      }
    }

    Function("unloadFont") { family: String ->
      GMHShaper.unloadFont(family)
    }

    Function("isFontLoaded") { family: String ->
      GMHShaper.isFontLoaded(family)
    }

    Function("getLoadedFonts") {
      GMHShaper.getLoadedFonts()
    }

    Function("getInfo") {
      val loaded = GMHShaper.getLoadedFonts()
      mapOf(
        "platform" to "android",
        "harfbuzzVersion" to GMHShaper.harfBuzzVersion(),
        "loadedFonts" to loaded,
        "fontLoaded" to loaded.isNotEmpty()
      )
    }

    AsyncFunction("shapeText") {
      family: String,
      text: String,
      variations: List<Map<String, Any>>,
      features: List<Map<String, Any>>,
      paletteIndex: Int,
      colorOverrides: List<Map<String, Any>>,
      fgRgba: Double ->
      val fg = fgRgba.toLong().toInt()
      val res = GMHShaper.shape(
        family = family,
        text = text,
        variations = GMHShaper.parseVariations(variations),
        features = GMHShaper.parseFeatures(features),
        paletteIndex = paletteIndex,
        colorOverrides = GMHShaper.parseColorOverrides(colorOverrides),
        fgRgba = fg
      )
      mapOf(
        "shapingMs" to res.shapingTimeMs,
        "glyphCount" to res.totalGlyphCount,
        "lineCount" to res.lineCount,
        "maxColumns" to res.maxColumns
      )
    }

    AsyncFunction("benchmark") Coroutine {
      family: String,
      text: String,
      variations: List<Map<String, Any>>,
      features: List<Map<String, Any>>,
      paletteIndex: Int,
      colorOverrides: List<Map<String, Any>>,
      iterations: Int,
      warmup: Int ->
      withContext(Dispatchers.Default) {
        GMHShaper.benchmark(
          family = family,
          text = text,
          variations = GMHShaper.parseVariations(variations),
          features = GMHShaper.parseFeatures(features),
          paletteIndex = paletteIndex,
          colorOverrides = GMHShaper.parseColorOverrides(colorOverrides),
          iterations = iterations,
          warmup = warmup
        )
      }
    }

    View(GeistMonoHighlightView::class) {
      Events("onChangeCode", "onShapeStats")

      OnViewDidUpdateProps { view: GeistMonoHighlightView ->
        view.commitProps()
      }

      Prop("mostRecentEventCount") { view: GeistMonoHighlightView, count: Int ->
        view.setMostRecentEventCount(count)
      }

      Prop("code") { view: GeistMonoHighlightView, code: String ->
        view.setCode(code)
      }

      Prop("fontFamily") { view: GeistMonoHighlightView, family: String ->
        view.setFontFamily(family)
      }

      Prop("plainFontFamily") { view: GeistMonoHighlightView, family: String? ->
        view.setPlainFontFamily(family)
      }

      Prop("variations") { view: GeistMonoHighlightView, variations: List<Map<String, Any>> ->
        view.setVariations(variations)
      }

      Prop("features") { view: GeistMonoHighlightView, features: List<Map<String, Any>> ->
        view.setFeatures(features)
      }

      Prop("paletteIndex") { view: GeistMonoHighlightView, index: Int ->
        view.setPaletteIndex(index)
      }

      Prop("isDarkPalette") { view: GeistMonoHighlightView, isDark: Boolean ->
        view.setIsDarkPalette(isDark)
      }

      Prop("colorOverrides") { view: GeistMonoHighlightView, overrides: List<Map<String, Any>> ->
        view.setColorOverrides(overrides)
      }

      Prop("fontSize") { view: GeistMonoHighlightView, size: Double ->
        view.setFontSize(size.toFloat())
      }

      Prop("lineHeightMultiplier") { view: GeistMonoHighlightView, mult: Double ->
        view.setLineHeightMultiplier(mult.toFloat())
      }

      Prop("editable") { view: GeistMonoHighlightView, editable: Boolean ->
        view.setEditable(editable)
      }

      Prop("selectable") { view: GeistMonoHighlightView, selectable: Boolean ->
        view.setSelectable(selectable)
      }

      Prop("scrollEnabled") { view: GeistMonoHighlightView, enabled: Boolean ->
        view.setScrollEnabled(enabled)
      }

      Prop("showLineNumbers") { view: GeistMonoHighlightView, show: Boolean ->
        view.setShowLineNumbers(show)
      }

      Prop("foregroundColorHex") { view: GeistMonoHighlightView, hex: String ->
        view.setForegroundColorHex(hex)
      }

      Prop("writingMode") { view: GeistMonoHighlightView, mode: String ->
        view.setWritingMode(mode)
      }

      Prop("textOrientation") { view: GeistMonoHighlightView, orientation: String ->
        view.setTextOrientation(orientation)
      }
    }
  }
}
