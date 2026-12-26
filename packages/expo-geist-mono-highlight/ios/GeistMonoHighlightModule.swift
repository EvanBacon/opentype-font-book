import ExpoModulesCore

/// Expo runs async functions of all modules on one serial queue by default. Font downloads and
/// benchmarks can take seconds, so keep them from blocking everyone else.
private let workQueue = DispatchQueue(
  label: "dev.bacon.geistmonohighlight.work",
  qos: .userInitiated,
  attributes: .concurrent
)

public class GeistMonoHighlightModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GeistMonoHighlight")

    AsyncFunction("loadFont") { (family: String, uri: String) -> [String: Any] in
      do {
        return try GMHShaper.shared().loadFont(withFamily: family, uri: uri)
      } catch {
        throw Exception(
          name: "FontLoadException",
          description: "Failed to load font '\(family)': \(error.localizedDescription)",
          code: "ERR_FONT_LOAD"
        )
      }
    }
    .runOnQueue(workQueue)

    Function("unloadFont") { (family: String) -> Bool in
      return GMHShaper.shared().unloadFont(withFamily: family)
    }

    Function("isFontLoaded") { (family: String) -> Bool in
      return GMHShaper.shared().isFontLoaded(forFamily: family)
    }

    Function("getLoadedFonts") { () -> [String] in
      return GMHShaper.shared().loadedFonts()
    }

    Function("getInfo") { () -> [String: Any] in
      let shaper = GMHShaper.shared()
      let loaded = shaper.loadedFonts()
      return [
        "platform": "ios",
        "harfbuzzVersion": shaper.harfbuzzVersion,
        "loadedFonts": loaded,
        "fontLoaded": !loaded.isEmpty,
      ]
    }

    AsyncFunction("shapeText") { (
      family: String,
      text: String,
      variations: [[String: Any]],
      features: [[String: Any]],
      paletteIndex: Int,
      colorOverrides: [[String: NSNumber]],
      fgRgba: Double
    ) -> [String: Any] in
      let fg = UInt32(exactly: fgRgba) ?? 0xEDEDEDFF
      let res = GMHShaper.shared().shapeText(
        text,
        family: family,
        variations: variations,
        features: features,
        paletteIndex: paletteIndex,
        colorOverrides: colorOverrides,
        foregroundRGBA: fg
      )
      return [
        "shapingMs": res.shapingTimeMs,
        "glyphCount": res.totalGlyphCount,
        "lineCount": res.lines.count,
        "maxColumns": res.maxColumns,
      ]
    }
    .runOnQueue(workQueue)

    AsyncFunction("benchmark") { (
      family: String,
      text: String,
      variations: [[String: Any]],
      features: [[String: Any]],
      paletteIndex: Int,
      colorOverrides: [[String: NSNumber]],
      iterations: Int,
      warmup: Int
    ) -> [String: Any] in
      let raw = GMHShaper.shared().benchmarkText(
        text,
        family: family,
        variations: variations,
        features: features,
        paletteIndex: paletteIndex,
        colorOverrides: colorOverrides,
        iterations: iterations,
        warmup: warmup
      )
      var out: [String: Any] = [:]
      for (k, v) in raw {
        out[k] = v.doubleValue
      }
      out["glyphCount"] = raw["glyphCount"]?.intValue ?? 0
      out["charCount"] = raw["charCount"]?.intValue ?? 0
      out["lineCount"] = raw["lineCount"]?.intValue ?? 0
      out["iterations"] = raw["iterations"]?.intValue ?? 0
      return out
    }
    .runOnQueue(workQueue)

    View(GeistMonoHighlightView.self) {
      Events("onChangeCode", "onShapeStats")

      OnViewDidUpdateProps { (view: GeistMonoHighlightView) in
        view.commitProps()
      }

      Prop("mostRecentEventCount") { (view: GeistMonoHighlightView, count: Int) in
        view.setMostRecentEventCount(count)
      }

      Prop("code") { (view: GeistMonoHighlightView, code: String) in
        view.setCode(code)
      }

      Prop("fontFamily") { (view: GeistMonoHighlightView, family: String) in
        view.setFontFamily(family)
      }

      Prop("plainFontFamily") { (view: GeistMonoHighlightView, family: String?) in
        view.setPlainFontFamily(family)
      }

      Prop("variations") { (view: GeistMonoHighlightView, variations: [[String: Any]]) in
        view.setVariations(variations)
      }

      Prop("features") { (view: GeistMonoHighlightView, features: [[String: Any]]) in
        view.setFeatures(features)
      }

      Prop("paletteIndex") { (view: GeistMonoHighlightView, index: Int) in
        view.setPaletteIndex(index)
      }

      Prop("isDarkPalette") { (view: GeistMonoHighlightView, isDark: Bool) in
        view.setIsDarkPalette(isDark)
      }

      Prop("colorOverrides") { (view: GeistMonoHighlightView, overrides: [[String: NSNumber]]) in
        view.setColorOverrides(overrides)
      }

      Prop("fontSize") { (view: GeistMonoHighlightView, size: Double) in
        view.setFontSize(CGFloat(size))
      }

      Prop("lineHeightMultiplier") { (view: GeistMonoHighlightView, mult: Double) in
        view.setLineHeightMultiplier(CGFloat(mult))
      }

      Prop("editable") { (view: GeistMonoHighlightView, editable: Bool) in
        view.setEditable(editable)
      }

      Prop("selectable") { (view: GeistMonoHighlightView, selectable: Bool) in
        view.setSelectable(selectable)
      }

      Prop("scrollEnabled") { (view: GeistMonoHighlightView, enabled: Bool) in
        view.setScrollEnabled(enabled)
      }

      Prop("showLineNumbers") { (view: GeistMonoHighlightView, show: Bool) in
        view.setShowLineNumbers(show)
      }

      Prop("foregroundColorHex") { (view: GeistMonoHighlightView, hex: String) in
        view.setForegroundColorHex(hex)
      }

      Prop("writingMode") { (view: GeistMonoHighlightView, mode: String) in
        view.setWritingMode(mode)
      }

      Prop("textOrientation") { (view: GeistMonoHighlightView, orientation: String) in
        view.setTextOrientation(orientation)
      }

      Prop("wordWrap") { (view: GeistMonoHighlightView, wrap: Bool) in
        view.setWordWrap(wrap)
      }
    }
  }
}
