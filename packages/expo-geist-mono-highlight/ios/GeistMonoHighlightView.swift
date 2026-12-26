import UIKit
import CoreText
import CoreGraphics
import ExpoModulesCore

/// TextKit 1 NSLayoutManager subclass that renders HarfBuzz-shaped OpenType COLR/CPAL
/// glyphs directly in UIKit's native text drawing pass, replacing monochrome fallback glyphs
/// while keeping UITextView's native scrolling, caret, selection, and IME intact.
private final class GMHLayoutManager: NSLayoutManager {
  /// Nil until shaped (or while the family is not loaded): plain text is drawn as a fallback.
  var shapedResult: GMHShapedResult?
  /// Family & axis values `shapedResult` was shaped with. Its glyph IDs are meaningless in any other font.
  var fontFamily: String = ""
  var variations: [[String: Any]] = []
  var lineStartUTF16Offsets: [Int] = [0]
  var visualLineStartUTF16Offsets: [Int]? = nil
  var fontSize: CGFloat = 13.5
  var showLineNumbers: Bool = false
  var isDarkPalette: Bool = true
  var plainFontDescent: CGFloat = 0
  var isVerticalWritingMode: Bool = false

  /// The font to draw shaped glyphs with, or nil when plain text should be drawn instead.
  private func shapedFont() -> CTFont? {
    guard shapedResult != nil else { return nil }
    return GMHShaper.shared().copyCTFont(forFamily: fontFamily, size: fontSize, variations: variations)
  }

  private func binarySearch(_ offsets: [Int], forUTF16Location loc: Int) -> Int {
    guard !offsets.isEmpty else { return 0 }
    var lo = 0
    var hi = offsets.count - 1
    while lo < hi {
      let mid = (lo + hi + 1) / 2
      if offsets[mid] <= loc {
        lo = mid
      } else {
        hi = mid - 1
      }
    }
    return lo
  }

  private func lineIndex(forUTF16Location loc: Int) -> Int {
    binarySearch(lineStartUTF16Offsets, forUTF16Location: loc)
  }

  private func shapedLineIndex(forUTF16Location loc: Int) -> Int {
    binarySearch(visualLineStartUTF16Offsets ?? lineStartUTF16Offsets, forUTF16Location: loc)
  }

  override func drawBackground(forGlyphRange glyphsToShow: NSRange, at origin: CGPoint) {
    super.drawBackground(forGlyphRange: glyphsToShow, at: origin)

    guard !isVerticalWritingMode, showLineNumbers, origin.x > 16 else { return }
    let lineCount = lineStartUTF16Offsets.count

    let gutterColor: UIColor = isDarkPalette
      ? UIColor(white: 1.0, alpha: 0.28)
      : UIColor(white: 0.0, alpha: 0.28)
    let numFont = UIFont.monospacedDigitSystemFont(ofSize: max(10, fontSize - 2), weight: .regular)
    let para = NSMutableParagraphStyle()
    para.alignment = .right
    let attrs: [NSAttributedString.Key: Any] = [
      .font: numFont,
      .foregroundColor: gutterColor,
      .paragraphStyle: para
    ]
    let gutterWidth = max(24, origin.x - 14)
    // Sit the numbers on the same baseline as the code next to them.
    let numberBottomInset = (shapedFont().map { CTFontGetDescent($0) } ?? plainFontDescent) + numFont.ascender

    var drawnLines = Set<Int>()
    enumerateLineFragments(forGlyphRange: glyphsToShow) { rect, _, _, glyphRange, _ in
      let charRange = self.characterRange(forGlyphRange: glyphRange, actualGlyphRange: nil)
      let lineIdx = self.lineIndex(forUTF16Location: charRange.location)
      guard lineIdx < lineCount, !drawnLines.contains(lineIdx) else { return }
      drawnLines.insert(lineIdx)

      let topY = origin.y + rect.origin.y
      let numRect = CGRect(
        x: 4,
        y: topY + rect.height - numberBottomInset,
        width: gutterWidth,
        height: numFont.lineHeight
      )
      ("\(lineIdx + 1)" as NSString).draw(in: numRect, withAttributes: attrs)
    }

    if extraLineFragmentRect.height > 0 {
      let extraLineIdx = lineCount - 1
      if extraLineIdx >= 0 && !drawnLines.contains(extraLineIdx) {
        let topY = origin.y + extraLineFragmentRect.origin.y
        let numRect = CGRect(
          x: 4,
          y: topY + extraLineFragmentRect.height - numberBottomInset,
          width: gutterWidth,
          height: numFont.lineHeight
        )
        ("\(extraLineIdx + 1)" as NSString).draw(in: numRect, withAttributes: attrs)
      }
    }
  }

  override func drawGlyphs(forGlyphRange glyphsToShow: NSRange, at origin: CGPoint) {
    if isVerticalWritingMode { return }
    // Only call super as a fallback, so monochrome glyphs never double-draw under shaped ones.
    guard let ctx = UIGraphicsGetCurrentContext(),
          let result = shapedResult,
          let ctFont = shapedFont() else {
      super.drawGlyphs(forGlyphRange: glyphsToShow, at: origin)
      return
    }

    let lines = result.lines
    if lines.isEmpty { return }

    let descent = CTFontGetDescent(ctFont)

    var batchGlyphs: [CGGlyph] = []
    var batchPositions: [CGPoint] = []
    batchGlyphs.reserveCapacity(128)
    batchPositions.reserveCapacity(128)

    ctx.saveGState()
    ctx.textMatrix = CGAffineTransform(scaleX: 1.0, y: -1.0)
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    ctx.setAllowsFontSmoothing(true)
    ctx.setShouldSmoothFonts(true)

    var drawnLines = Set<Int>()
    enumerateLineFragments(forGlyphRange: glyphsToShow) { rect, _, _, glyphRange, _ in
      let charRange = self.characterRange(forGlyphRange: glyphRange, actualGlyphRange: nil)
      let lineIdx = self.shapedLineIndex(forUTF16Location: charRange.location)
      guard lineIdx < lines.count, !drawnLines.contains(lineIdx) else { return }
      drawnLines.insert(lineIdx)

      let line = lines[lineIdx]
      let count = line.glyphCount
      if count == 0 { return }

      let baselineY = origin.y + rect.maxY - descent

      line.glyphsData.withUnsafeBytes { gBuf in
        line.colorsData.withUnsafeBytes { cBuf in
          line.xEmData.withUnsafeBytes { xBuf in
            line.yEmData.withUnsafeBytes { yBuf in
              guard let glyphsPtr = gBuf.bindMemory(to: CGGlyph.self).baseAddress,
                    let colorsPtr = cBuf.bindMemory(to: UInt32.self).baseAddress,
                    let xEmPtr = xBuf.bindMemory(to: Float.self).baseAddress,
                    let yEmPtr = yBuf.bindMemory(to: Float.self).baseAddress else {
                return
              }

              var currentColor = colorsPtr[0]
              batchGlyphs.removeAll(keepingCapacity: true)
              batchPositions.removeAll(keepingCapacity: true)

              let flushBatch = { (rgba: UInt32) in
                if batchGlyphs.isEmpty { return }
                let r = CGFloat((rgba >> 24) & 0xFF) / 255.0
                let g = CGFloat((rgba >> 16) & 0xFF) / 255.0
                let b = CGFloat((rgba >> 8) & 0xFF) / 255.0
                let a = CGFloat(rgba & 0xFF) / 255.0
                ctx.setFillColor(red: r, green: g, blue: b, alpha: a)
                batchGlyphs.withUnsafeBufferPointer { gp in
                  batchPositions.withUnsafeBufferPointer { pp in
                    if let gb = gp.baseAddress, let pb = pp.baseAddress {
                      CTFontDrawGlyphs(ctFont, gb, pb, batchGlyphs.count, ctx)
                    }
                  }
                }
                batchGlyphs.removeAll(keepingCapacity: true)
                batchPositions.removeAll(keepingCapacity: true)
              }

              for i in 0..<count {
                let c = colorsPtr[i]
                if c != currentColor {
                  flushBatch(currentColor)
                  currentColor = c
                }
                batchGlyphs.append(glyphsPtr[i])
                let x = origin.x + CGFloat(xEmPtr[i]) * self.fontSize
                let y = CGFloat(yEmPtr[i]) * self.fontSize - baselineY
                batchPositions.append(CGPoint(x: x, y: y))
              }
              flushBatch(currentColor)
            }
          }
        }
      }
    }

    ctx.restoreGState()
  }
}

/// Lightweight canvas subview inside GMHTextView used only when CSS writingMode is vertical-lr / vertical-rl.
/// TextKit 1 cannot lay out CSS vertical writing modes natively, so this draws HarfBuzz's shaped run
/// rotated 90° clockwise (for sideways orientation) and sizes GMHTextView.contentSize for smooth vertical scrolling.
private final class GMHVerticalCanvasView: UIView {
  var shapedResult: GMHShapedResult?
  var fontFamily: String = ""
  var variations: [[String: Any]] = []
  var fontSize: CGFloat = 13.5
  var lineHeightMultiplier: CGFloat = 1.65
  var writingMode: String = "horizontal-tb"
  var textOrientation: String = "mixed"
  var contentInsets: UIEdgeInsets = UIEdgeInsets(top: 12, left: 14, bottom: 20, right: 20)

  override init(frame: CGRect) {
    super.init(frame: frame)
    isOpaque = false
    backgroundColor = .clear
    isUserInteractionEnabled = false
    contentMode = .redraw
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }

  func computeDocumentSize(containerWidth: CGFloat) -> CGSize {
    guard let result = shapedResult, !result.lines.isEmpty else {
      return CGSize(width: max(containerWidth, 1), height: contentInsets.top + contentInsets.bottom + fontSize)
    }
    var maxAdvanceEm: Float = 0
    for line in result.lines {
      if line.advanceEm > maxAdvanceEm { maxAdvanceEm = line.advanceEm }
      let count = line.glyphCount
      if count > 0 {
        line.xEmData.withUnsafeBytes { xBuf in
          if let xPtr = xBuf.bindMemory(to: Float.self).baseAddress {
            for i in 0..<count {
              let endX = xPtr[i] + 1.5
              if endX > maxAdvanceEm { maxAdvanceEm = endX }
            }
          }
        }
      }
    }
    let height = ceil(CGFloat(maxAdvanceEm) * fontSize) + contentInsets.top + contentInsets.bottom + fontSize
    let lineStep = ceil(fontSize * lineHeightMultiplier)
    let minWidth = contentInsets.left + contentInsets.right + CGFloat(result.lines.count) * lineStep
    return CGSize(width: max(containerWidth, minWidth), height: max(height, fontSize * 2))
  }

  override func draw(_ rect: CGRect) {
    guard let ctx = UIGraphicsGetCurrentContext(),
          let result = shapedResult,
          !result.lines.isEmpty,
          let ctFont = GMHShaper.shared().copyCTFont(forFamily: fontFamily, size: fontSize, variations: variations) else {
      return
    }

    let ascent = CTFontGetAscent(ctFont)
    let descent = CTFontGetDescent(ctFont)
    let lineStep = ceil(fontSize * lineHeightMultiplier)
    let isRL = (writingMode == "vertical-rl")
    let cullTop = rect.minY - fontSize * 4
    let cullBottom = rect.maxY + fontSize * 4

    var batchGlyphs: [CGGlyph] = []
    var batchPositions: [CGPoint] = []
    batchGlyphs.reserveCapacity(256)
    batchPositions.reserveCapacity(256)

    ctx.saveGState()
    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    ctx.setAllowsFontSmoothing(true)
    ctx.setShouldSmoothFonts(true)

    for (lineIdx, line) in result.lines.enumerated() {
      let count = line.glyphCount
      if count == 0 { continue }

      let originX: CGFloat = isRL
        ? (bounds.width - contentInsets.right - ascent - CGFloat(lineIdx) * lineStep)
        : (contentInsets.left + descent + CGFloat(lineIdx) * lineStep)
      let originY: CGFloat = contentInsets.top

      ctx.saveGState()
      // CSS writing-mode: vertical-lr / vertical-rl with text-orientation: sideways rotates
      // the inline run 90° clockwise in UIKit's Y-down coordinate system:
      //   X_screen = originX + yEm * fontSize
      //   Y_screen = originY + xEm * fontSize
      ctx.translateBy(x: originX, y: originY)
      ctx.rotate(by: .pi / 2)
      ctx.textMatrix = CGAffineTransform(scaleX: 1.0, y: -1.0)

      line.glyphsData.withUnsafeBytes { gBuf in
        line.colorsData.withUnsafeBytes { cBuf in
          line.xEmData.withUnsafeBytes { xBuf in
            line.yEmData.withUnsafeBytes { yBuf in
              guard let glyphsPtr = gBuf.bindMemory(to: CGGlyph.self).baseAddress,
                    let colorsPtr = cBuf.bindMemory(to: UInt32.self).baseAddress,
                    let xEmPtr = xBuf.bindMemory(to: Float.self).baseAddress,
                    let yEmPtr = yBuf.bindMemory(to: Float.self).baseAddress else {
                return
              }

              var currentColor: UInt32 = 0
              var hasColor = false
              batchGlyphs.removeAll(keepingCapacity: true)
              batchPositions.removeAll(keepingCapacity: true)

              let flushBatch = { (rgba: UInt32) in
                if batchGlyphs.isEmpty { return }
                let r = CGFloat((rgba >> 24) & 0xFF) / 255.0
                let g = CGFloat((rgba >> 16) & 0xFF) / 255.0
                let b = CGFloat((rgba >> 8) & 0xFF) / 255.0
                let a = CGFloat(rgba & 0xFF) / 255.0
                ctx.setFillColor(red: r, green: g, blue: b, alpha: a)
                batchGlyphs.withUnsafeBufferPointer { gp in
                  batchPositions.withUnsafeBufferPointer { pp in
                    if let gb = gp.baseAddress, let pb = pp.baseAddress {
                      CTFontDrawGlyphs(ctFont, gb, pb, batchGlyphs.count, ctx)
                    }
                  }
                }
                batchGlyphs.removeAll(keepingCapacity: true)
                batchPositions.removeAll(keepingCapacity: true)
              }

              for i in 0..<count {
                let xPt = CGFloat(xEmPtr[i]) * self.fontSize
                let screenY = originY + xPt
                if screenY < cullTop || screenY > cullBottom { continue }

                let c = colorsPtr[i]
                if !hasColor {
                  currentColor = c
                  hasColor = true
                } else if c != currentColor {
                  flushBatch(currentColor)
                  currentColor = c
                }
                batchGlyphs.append(glyphsPtr[i])
                let yPt = CGFloat(yEmPtr[i]) * self.fontSize
                batchPositions.append(CGPoint(x: xPt, y: yPt))
              }
              if hasColor { flushBatch(currentColor) }
            }
          }
        }
      }

      ctx.restoreGState()
    }

    ctx.restoreGState()
  }
}

/// Single UITextView backed by TextKit 1 GMHLayoutManager — no nested UIScrollView or overlay views.
private final class GMHTextView: UITextView {
  let gmhLayoutManager: GMHLayoutManager
  let verticalCanvas = GMHVerticalCanvasView()
  var isVerticalWritingMode: Bool = false {
    didSet {
      gmhLayoutManager.isVerticalWritingMode = isVerticalWritingMode
      verticalCanvas.isHidden = !isVerticalWritingMode
      setNeedsLayout()
    }
  }

  init() {
    let textStorage = NSTextStorage()
    let layoutManager = GMHLayoutManager()
    textStorage.addLayoutManager(layoutManager)

    let textContainer = NSTextContainer(
      size: CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude)
    )
    textContainer.lineFragmentPadding = 0
    textContainer.widthTracksTextView = false
    textContainer.heightTracksTextView = false
    layoutManager.addTextContainer(textContainer)

    self.gmhLayoutManager = layoutManager
    super.init(frame: .zero, textContainer: textContainer)
    verticalCanvas.isHidden = true
    addSubview(verticalCanvas)
  }

  func syncVerticalCanvasLayout() -> CGSize {
    guard isVerticalWritingMode else { return contentSize }
    verticalCanvas.contentInsets = textContainerInset
    let docSize = verticalCanvas.computeDocumentSize(containerWidth: bounds.width)
    if verticalCanvas.frame.size != docSize || verticalCanvas.frame.origin != .zero {
      verticalCanvas.frame = CGRect(origin: .zero, size: docSize)
    }
    if contentSize != docSize {
      contentSize = docSize
    }
    verticalCanvas.setNeedsDisplay()
    return docSize
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    if isVerticalWritingMode {
      _ = syncVerticalCanvasLayout()
    }
  }

  required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }
}

/// Monotonic counter shared with the shaping queue so superseded passes can be skipped.
private final class ShapeGeneration: @unchecked Sendable {
  private let lock = NSLock()
  private var value: UInt64 = 0

  func advance() -> UInt64 {
    lock.lock()
    defer { lock.unlock() }
    value &+= 1
    return value
  }

  func isCurrent(_ generation: UInt64) -> Bool {
    lock.lock()
    defer { lock.unlock() }
    return value == generation
  }
}

/// Prop setters only record state; `commitProps()` runs once per React update and does the work,
/// so mounting or changing several props at once costs a single layout and shaping pass.
public final class GeistMonoHighlightView: ExpoView, UITextViewDelegate {
  let onChangeCode = EventDispatcher()
  let onShapeStats = EventDispatcher()

  /// Tab stops every N columns. Must match `kTabColumns` in GMHShaperCore.cpp.
  private static let tabColumns: CGFloat = 2

  private let textView = GMHTextView()
  private let shapeQueue = DispatchQueue(label: "dev.bacon.geistmonohighlight.shaper", qos: .userInteractive)
  private let shapeGeneration = ShapeGeneration()

  private var propCode: String = ""
  private var currentCode: String = ""
  private var currentFontFamily: String = ""
  private var currentPlainFontFamily: String?
  private var currentVariations: [[String: Any]] = []
  private var currentFeatures: [[String: Any]] = []
  private var currentPaletteIndex: Int = 0
  private var currentIsDarkPalette: Bool = true
  private var currentColorOverrides: [[String: NSNumber]] = []
  private var currentFontSize: CGFloat = 13.5
  private var currentLineHeightMultiplier: CGFloat = 1.65
  private var currentShowLineNumbers: Bool = false
  private var currentFgRGBA: UInt32 = 0xEDEDEDFF
  private var currentEditable: Bool = true
  private var currentSelectable: Bool = true
  private var currentWritingMode: String = "horizontal-tb"
  private var currentTextOrientation: String = "mixed"
  private var currentWordWrap: Bool = false
  private var lastLayoutWidth: CGFloat = 0

  private var isVerticalWritingMode: Bool {
    currentWritingMode == "vertical-lr" || currentWritingMode == "vertical-rl"
  }

  private var needsAttributes: Bool = true
  private var needsShape: Bool = true

  /// Number of user edits reported to JS, and the latest one JS has seen. A `code` prop rendered
  /// before JS saw the newest edit is stale and must not overwrite what the user typed.
  private var nativeEventCount: Int = 0
  private var mostRecentEventCount: Int = 0

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    backgroundColor = .clear

    textView.backgroundColor = .clear
    textView.tintColor = UIColor(red: 0.35, green: 0.65, blue: 1.0, alpha: 1.0)
    textView.isScrollEnabled = true
    textView.alwaysBounceVertical = true
    textView.alwaysBounceHorizontal = false
    textView.showsVerticalScrollIndicator = true
    textView.showsHorizontalScrollIndicator = true
    textView.keyboardDismissMode = .interactive
    textView.autocorrectionType = .no
    textView.autocapitalizationType = .none
    textView.spellCheckingType = .no
    textView.smartQuotesType = .no
    textView.smartDashesType = .no
    textView.smartInsertDeleteType = .no
    textView.delegate = self
    addSubview(textView)

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(fontsDidChange(_:)),
      name: .GMHFontsDidChange,
      object: nil
    )
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    textView.frame = bounds
    if currentWordWrap && !isVerticalWritingMode && bounds.width > 0 && abs(bounds.width - lastLayoutWidth) > 1.0 {
      lastLayoutWidth = bounds.width
      syncTextContainerWidth()
      scheduleShape()
    }
  }

  private func syncTextContainerWidth() {
    let shouldWrap = currentWordWrap && !isVerticalWritingMode
    textView.textContainer.widthTracksTextView = shouldWrap
    textView.showsHorizontalScrollIndicator = !shouldWrap
    if shouldWrap {
      let avail = max(40, textView.bounds.width - textView.textContainerInset.left - textView.textContainerInset.right)
      textView.textContainer.size = CGSize(width: avail, height: CGFloat.greatestFiniteMagnitude)
    } else {
      textView.textContainer.size = CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude)
    }
    let len = textView.textStorage.length
    if len > 0 {
      textView.layoutManager.invalidateLayout(forCharacterRange: NSRange(location: 0, length: len), actualCharacterRange: nil)
    }
  }

  // MARK: - Fonts

  /// Fonts may finish loading (or be replaced/unloaded) after the view mounted.
  @objc private func fontsDidChange(_ notification: Notification) {
    let family = notification.userInfo?[GMHFontFamilyKey] as? String
    DispatchQueue.main.async { [weak self] in
      guard let self, family == self.currentFontFamily || family == self.currentPlainFontFamily else { return }
      self.needsAttributes = true
      self.needsShape = true
      self.commitProps()
    }
  }

  private func plainUIFont() -> UIFont {
    if let family = currentPlainFontFamily, !family.isEmpty {
      if let font = GMHShaper.shared().copyPlainCTFont(forFamily: family, size: currentFontSize) {
        return font as UIFont
      }
      if let font = UIFont(name: family, size: currentFontSize) {
        return font
      }
    }
    return UIFont.monospacedSystemFont(ofSize: currentFontSize, weight: .regular)
  }

  private static func advance(of character: String, in font: UIFont) -> CGFloat {
    (character as NSString).size(withAttributes: [.font: font]).width
  }

  private func textAttributes() -> [NSAttributedString.Key: Any] {
    let font = plainUIFont()
    // The epsilon keeps `lineHeight / fontSize * fontSize` round-trip noise from adding a point.
    let lineHeight = ceil(currentFontSize * currentLineHeightMultiplier - 0.001)
    let plainAdvance = Self.advance(of: " ", in: font)
    let shapedAdvance = GMHShaper.shared().monospaceAdvanceEm(forFamily: currentFontFamily) * currentFontSize

    let para = NSMutableParagraphStyle()
    para.minimumLineHeight = lineHeight
    para.maximumLineHeight = lineHeight
    para.lineBreakMode = (currentWordWrap && !isVerticalWritingMode) ? .byWordWrapping : .byClipping
    para.alignment = .left
    para.baseWritingDirection = .leftToRight
    para.tabStops = []
    para.defaultTabInterval = Self.tabColumns * (shapedAdvance > 0 ? shapedAdvance : plainAdvance)

    var attrs: [NSAttributedString.Key: Any] = [
      .font: font,
      .foregroundColor: Self.uiColor(rgba: currentFgRGBA), // Only visible until the first shaped result
      .paragraphStyle: para
    ]
    // The caret & selection follow this font. If its columns differ from the shaped font's
    // (e.g. SF Mono vs Geist Mono), space them out so they don't drift apart along the line.
    let isPlainMonospaced = abs(Self.advance(of: "i", in: font) - Self.advance(of: "M", in: font)) < 0.001
    if shapedAdvance > 0, isPlainMonospaced, abs(shapedAdvance - plainAdvance) > 0.001 {
      attrs[.kern] = shapedAdvance - plainAdvance
    }
    return attrs
  }

  // MARK: - Text

  private static func normalizeLineEndings(_ text: String) -> String {
    guard text.utf16.contains(0x0D) else { return text }
    return text.replacingOccurrences(of: "\r\n", with: "\n").replacingOccurrences(of: "\r", with: "\n")
  }

  private static func computeLineStartOffsets(in text: String) -> [Int] {
    var offsets: [Int] = [0]
    var idx = 0
    for unit in text.utf16 {
      idx += 1
      if unit == 0x0A { // '\n'
        offsets.append(idx)
      }
    }
    return offsets
  }

  private func replaceText(_ text: String, selection: NSRange) {
    let attrs = textAttributes()
    currentCode = text
    textView.attributedText = NSAttributedString(string: text, attributes: attrs)
    textView.typingAttributes = attrs // Assigning attributedText resets these
    let length = (text as NSString).length
    let location = min(selection.location, length)
    textView.selectedRange = NSRange(location: location, length: min(selection.length, length - location))
    lineStartsDidChange()
  }

  private func lineStartsDidChange() {
    let offsets = Self.computeLineStartOffsets(in: currentCode)
    textView.gmhLayoutManager.lineStartUTF16Offsets = offsets

    var leftInset: CGFloat = 14
    if currentShowLineNumbers {
      let digits = max(2, String(offsets.count).count)
      leftInset = CGFloat(digits) * (currentFontSize * 0.62) + 28
    }
    let inset = UIEdgeInsets(top: 12, left: leftInset, bottom: 20, right: 20)
    if textView.textContainerInset != inset {
      textView.textContainerInset = inset
    }
  }

  /// Restyles in place, keeping the selection and undo history intact.
  private func applyAttributes() {
    let attrs = textAttributes()
    let storage = textView.textStorage
    storage.beginEditing()
    storage.setAttributes(attrs, range: NSRange(location: 0, length: storage.length))
    storage.endEditing()
    textView.typingAttributes = attrs

    textView.gmhLayoutManager.fontSize = currentFontSize
    textView.gmhLayoutManager.plainFontDescent = (attrs[.font] as? UIFont).map { -$0.descender } ?? 0
    textView.gmhLayoutManager.showLineNumbers = currentShowLineNumbers
    textView.verticalCanvas.fontSize = currentFontSize
    textView.verticalCanvas.lineHeightMultiplier = currentLineHeightMultiplier
    textView.verticalCanvas.writingMode = currentWritingMode
    textView.verticalCanvas.textOrientation = currentTextOrientation
    textView.isVerticalWritingMode = isVerticalWritingMode
    lineStartsDidChange()
    syncTextContainerWidth()
    if isVerticalWritingMode {
      _ = textView.syncVerticalCanvasLayout()
    }
    redraw()
  }

  private func redraw() {
    if isVerticalWritingMode {
      textView.verticalCanvas.setNeedsDisplay()
    }
    let length = textView.textStorage.length
    textView.gmhLayoutManager.invalidateDisplay(forCharacterRange: NSRange(location: 0, length: length))
    textView.setNeedsDisplay()
  }

  func commitProps() {
    // Never replace text under an active IME composition; the edit that ends it re-syncs.
    if mostRecentEventCount >= nativeEventCount, propCode != currentCode, textView.markedTextRange == nil {
      replaceText(propCode, selection: textView.selectedRange)
      needsShape = true
    }
    if needsAttributes {
      needsAttributes = false
      applyAttributes()
    }
    if needsShape {
      needsShape = false
      scheduleShape()
    }
  }

  private func scheduleShape() {
    let generation = shapeGeneration
    let gen = generation.advance()
    let code = currentCode
    let family = currentFontFamily
    let variations = currentVariations
    let features = currentFeatures
    let paletteIndex = currentPaletteIndex
    let overrides = currentColorOverrides
    let fg = currentFgRGBA
    var shapedInput = code
    var visualLineStarts: [Int]? = nil
    if currentWordWrap && !isVerticalWritingMode && textView.bounds.width > 0 {
      syncTextContainerWidth()
      let lm = textView.layoutManager
      lm.ensureLayout(for: textView.textContainer)
      let totalGlyphs = lm.numberOfGlyphs
      let nsText = code as NSString
      var starts: [Int] = []
      var slices: [String] = []
      if totalGlyphs > 0 {
        lm.enumerateLineFragments(forGlyphRange: NSRange(location: 0, length: totalGlyphs)) { _, _, _, glyphRange, _ in
          let charRange = lm.characterRange(forGlyphRange: glyphRange, actualGlyphRange: nil)
          let safeLoc = min(charRange.location, nsText.length)
          let safeLen = min(charRange.length, nsText.length - safeLoc)
          starts.append(safeLoc)
          var slice = nsText.substring(with: NSRange(location: safeLoc, length: safeLen))
          if slice.hasSuffix("\n") {
            slice.removeLast()
          }
          slices.append(slice)
        }
      }
      if !starts.isEmpty {
        visualLineStarts = starts
        shapedInput = slices.joined(separator: "\n")
      }
    }

    shapeQueue.async { [weak self] in
      guard generation.isCurrent(gen) else { return }
      let result = GMHShaper.shared().shapeText(
        shapedInput,
        family: family,
        variations: variations,
        features: features,
        paletteIndex: paletteIndex,
        colorOverrides: overrides,
        foregroundRGBA: fg
      )
      DispatchQueue.main.async {
        guard let self, generation.isCurrent(gen) else { return }
        let layoutManager = self.textView.gmhLayoutManager
        let isLoaded = !result.lines.isEmpty
        layoutManager.fontFamily = family
        layoutManager.variations = variations
        layoutManager.visualLineStartUTF16Offsets = visualLineStarts
        layoutManager.shapedResult = isLoaded ? result : nil
        self.textView.verticalCanvas.fontFamily = family
        self.textView.verticalCanvas.variations = variations
        self.textView.verticalCanvas.shapedResult = isLoaded ? result : nil
        var contentHeight: CGFloat = 0
        if self.isVerticalWritingMode {
          contentHeight = self.textView.syncVerticalCanvasLayout().height
        }
        self.redraw()
        guard isLoaded else { return }
        var stats: [String: Any] = [
          "shapingMs": result.shapingTimeMs,
          "glyphCount": result.totalGlyphCount,
          "lineCount": result.lines.count,
          "maxColumns": result.maxColumns
        ]
        if contentHeight > 0 {
          stats["contentHeight"] = contentHeight
        }
        self.onShapeStats(stats)
      }
    }
  }

  // MARK: - Prop Setters

  func setCode(_ code: String) {
    propCode = Self.normalizeLineEndings(code)
  }

  func setMostRecentEventCount(_ count: Int) {
    mostRecentEventCount = count
  }

  func setFontFamily(_ family: String) {
    guard family != currentFontFamily else { return }
    currentFontFamily = family
    needsAttributes = true
    needsShape = true
  }

  func setPlainFontFamily(_ family: String?) {
    guard family != currentPlainFontFamily else { return }
    currentPlainFontFamily = family
    needsAttributes = true
  }

  // Object props are re-sent on every render, so compare by value before re-shaping.
  func setVariations(_ variations: [[String: Any]]) {
    guard !(variations as NSArray).isEqual(to: currentVariations) else { return }
    currentVariations = variations
    needsShape = true
  }

  func setFeatures(_ features: [[String: Any]]) {
    guard !(features as NSArray).isEqual(to: currentFeatures) else { return }
    currentFeatures = features
    needsShape = true
  }

  func setPaletteIndex(_ index: Int) {
    guard index != currentPaletteIndex else { return }
    currentPaletteIndex = index
    needsShape = true
  }

  func setIsDarkPalette(_ isDark: Bool) {
    currentIsDarkPalette = isDark
    textView.gmhLayoutManager.isDarkPalette = isDark
    textView.indicatorStyle = isDark ? .white : .black
    let appearance: UIKeyboardAppearance = isDark ? .dark : .light
    if textView.keyboardAppearance != appearance {
      textView.keyboardAppearance = appearance
      if textView.isFirstResponder { textView.reloadInputViews() }
      redraw()
    }
  }

  func setColorOverrides(_ overrides: [[String: NSNumber]]) {
    guard overrides != currentColorOverrides else { return }
    currentColorOverrides = overrides
    needsShape = true
  }

  func setFontSize(_ size: CGFloat) {
    let clamped = max(1, min(512, size))
    guard clamped != currentFontSize else { return }
    currentFontSize = clamped
    needsAttributes = true
    if currentWordWrap { needsShape = true }
  }

  func setLineHeightMultiplier(_ mult: CGFloat) {
    let clamped = max(0.5, min(10, mult))
    guard clamped != currentLineHeightMultiplier else { return }
    currentLineHeightMultiplier = clamped
    needsAttributes = true
  }

  func setEditable(_ editable: Bool) {
    currentEditable = editable
    applyInteractionFlags()
  }

  func setSelectable(_ selectable: Bool) {
    currentSelectable = selectable
    applyInteractionFlags()
  }

  private func applyInteractionFlags() {
    // UIKit couples these two, so always set both. Editing requires selection.
    textView.isEditable = currentEditable
    textView.isSelectable = currentEditable || currentSelectable
  }

  func setScrollEnabled(_ enabled: Bool) {
    textView.isScrollEnabled = enabled
  }

  func setShowLineNumbers(_ show: Bool) {
    guard show != currentShowLineNumbers else { return }
    currentShowLineNumbers = show
    needsAttributes = true
  }

  func setForegroundColorHex(_ hex: String) {
    let parsed = Self.parseHexRGBA(hex)
    guard parsed != currentFgRGBA else { return }
    currentFgRGBA = parsed
    needsAttributes = true
    needsShape = true
  }

  func setWritingMode(_ mode: String) {
    guard mode != currentWritingMode else { return }
    currentWritingMode = mode
    needsAttributes = true
    needsShape = true
  }

  func setTextOrientation(_ orientation: String) {
    guard orientation != currentTextOrientation else { return }
    currentTextOrientation = orientation
    needsAttributes = true
  }

  func setWordWrap(_ wrap: Bool) {
    guard wrap != currentWordWrap else { return }
    currentWordWrap = wrap
    needsAttributes = true
    needsShape = true
  }

  /// JS always sends `#RRGGBBAA`.
  private static func parseHexRGBA(_ hex: String) -> UInt32 {
    guard hex.count == 9, hex.hasPrefix("#") else { return 0xEDEDEDFF }
    return UInt32(hex.dropFirst(), radix: 16) ?? 0xEDEDEDFF
  }

  private static func uiColor(rgba: UInt32) -> UIColor {
    UIColor(
      red: CGFloat((rgba >> 24) & 0xFF) / 255,
      green: CGFloat((rgba >> 16) & 0xFF) / 255,
      blue: CGFloat((rgba >> 8) & 0xFF) / 255,
      alpha: CGFloat(rgba & 0xFF) / 255
    )
  }

  // MARK: - UITextViewDelegate

  public func textViewDidChange(_: UITextView) {
    let raw = textView.text ?? ""
    if raw.utf16.contains(0x0D), textView.markedTextRange == nil {
      // Pasted CR/CRLF: normalize the text view itself, so its offsets keep matching the shaped lines.
      let beforeCaret = (raw as NSString).substring(to: textView.selectedRange.location)
      let caret = (Self.normalizeLineEndings(beforeCaret) as NSString).length
      replaceText(Self.normalizeLineEndings(raw), selection: NSRange(location: caret, length: 0))
    } else {
      currentCode = raw
      lineStartsDidChange()
    }
    needsShape = false
    scheduleShape()
    nativeEventCount += 1
    onChangeCode(["code": currentCode, "eventCount": nativeEventCount])
  }
}
