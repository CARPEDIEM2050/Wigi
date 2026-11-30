#!/usr/bin/env swift
/// Renders the launch-screen WIGI wordmark as Fraunces PNGs.
///
///   swift Scripts/render-launch-mark.swift
///
/// Writes light + dark 3x images into LaunchMark.imageset. Launch screens
/// cannot load custom fonts, so the storyboard shows this image instead.

import AppKit
import CoreText
import Foundation

let repo = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let fontURL = repo.appendingPathComponent(
    "Packages/KadoCore/Sources/KadoCore/Resources/Fonts/Fraunces[SOFT,WONK,opsz,wght].ttf"
)
let destDir = repo.appendingPathComponent(
    "Kado/Resources/Assets.xcassets/LaunchMark.imageset"
)

var registerError: Unmanaged<CFError>?
guard CTFontManagerRegisterFontsForURL(fontURL as CFURL, .process, &registerError) else {
    fputs("could not register Fraunces at \(fontURL.path)\n", stderr)
    exit(1)
}

let inkLight = NSColor(srgbRed: 0.106, green: 0.102, blue: 0.090, alpha: 1)
let inkDark = NSColor(srgbRed: 0.957, green: 0.937, blue: 0.902, alpha: 1)
let sageLight = NSColor(srgbRed: 0.208, green: 0.349, blue: 0.267, alpha: 1)
let sageDark = NSColor(srgbRed: 0.620, green: 0.745, blue: 0.663, alpha: 1)

func font(size: CGFloat) -> NSFont {
    let names = ["Fraunces-Regular", "Fraunces", "Fraunces Roman"]
    for name in names {
        if let font = NSFont(name: name, size: size) { return font }
    }
    return NSFont(name: "Times New Roman", size: size) ?? .systemFont(ofSize: size)
}

func render(ink: NSColor, sage: NSColor) -> Data {
    let scale: CGFloat = 3
    let width = Int(240 * scale)
    let height = Int(80 * scale)
    guard let rep = NSBitmapImageRep(
        bitmapDataPlanes: nil,
        pixelsWide: width,
        pixelsHigh: height,
        bitsPerSample: 8,
        samplesPerPixel: 4,
        hasAlpha: true,
        isPlanar: false,
        colorSpaceName: .deviceRGB,
        bytesPerRow: 0,
        bitsPerPixel: 0
    ) else {
        fputs("could not allocate bitmap\n", stderr)
        exit(1)
    }
    rep.size = NSSize(width: width, height: height)

    NSGraphicsContext.saveGraphicsState()
    guard let ctx = NSGraphicsContext(bitmapImageRep: rep) else {
        fputs("could not create graphics context\n", stderr)
        exit(1)
    }
    NSGraphicsContext.current = ctx
    ctx.imageInterpolation = .high
    ctx.shouldAntialias = true

    let word = "WIGI" as NSString
    let attrs: [NSAttributedString.Key: Any] = [
        .font: font(size: 44 * scale),
        .foregroundColor: ink,
        .kern: 8 * scale,
    ]
    let textSize = word.size(withAttributes: attrs)
    let origin = NSPoint(
        x: (CGFloat(width) - textSize.width) / 2,
        y: (CGFloat(height) - textSize.height) / 2 + 3 * scale
    )
    word.draw(at: origin, withAttributes: attrs)

    let barWidth = textSize.width * 0.22
    let barHeight = 2.25 * scale
    let bar = NSRect(
        x: (CGFloat(width) - barWidth) / 2,
        y: origin.y - 7 * scale,
        width: barWidth,
        height: barHeight
    )
    sage.setFill()
    NSBezierPath(roundedRect: bar, xRadius: barHeight / 2, yRadius: barHeight / 2).fill()

    NSGraphicsContext.restoreGraphicsState()

    guard let png = rep.representation(using: .png, properties: [:]) else {
        fputs("could not encode png\n", stderr)
        exit(1)
    }
    return png
}

try FileManager.default.createDirectory(at: destDir, withIntermediateDirectories: true)
try render(ink: inkLight, sage: sageLight)
    .write(to: destDir.appendingPathComponent("LaunchMark.png"))
try render(ink: inkDark, sage: sageDark)
    .write(to: destDir.appendingPathComponent("LaunchMark-Dark.png"))
print("wrote LaunchMark.png and LaunchMark-Dark.png")
