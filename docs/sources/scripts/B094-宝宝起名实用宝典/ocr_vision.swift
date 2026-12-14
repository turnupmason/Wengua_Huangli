// B094 附录历法表对图辅助：用 macOS Vision 识别扫描页文字，输出每个识别块的文字与位置（JSON 行）。
// 用法：swift ocr_vision.swift <png> [<png> ...]  → 每张图一行 {"file":…,"items":[{"t":文字,"x":左,"y":上,"w":宽,"h":高}]}（坐标为 0–1，原点左上）
// 只作对图辅助：识别结果与推算不合的格，再由人看图定（见 lifa_duitu.py）。
import Foundation
import Vision
import AppKit

for path in CommandLine.arguments.dropFirst() {
  guard let img = NSImage(contentsOfFile: path),
        let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    FileHandle.standardError.write("读不了 \(path)\n".data(using: .utf8)!); exit(1)
  }
  let req = VNRecognizeTextRequest()
  req.recognitionLevel = .accurate
  req.recognitionLanguages = ["zh-Hans"]
  req.usesLanguageCorrection = false
  try VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
  var items: [[String: Any]] = []
  for o in req.results ?? [] {
    guard let c = o.topCandidates(1).first else { continue }
    let b = o.boundingBox
    items.append(["t": c.string, "x": b.minX, "y": 1 - b.maxY, "w": b.width, "h": b.height])
  }
  let data = try JSONSerialization.data(withJSONObject: ["file": path, "items": items], options: [])
  print(String(data: data, encoding: .utf8)!)
}
