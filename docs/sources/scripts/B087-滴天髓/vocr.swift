// macOS Vision 文字识别（只认横排）。用法：swift vocr.swift <图1> [图2 ...]  或  swift vocr.swift @<列表文件>
// 每图输出一行 JSON：{"img":路径,"obs":[[x,y,w,h,"文字"],...]}（坐标为 Vision 归一化，原点左下）。
import Foundation
import Vision
import AppKit
var paths = Array(CommandLine.arguments.dropFirst())
if paths.count == 1 && paths[0].hasPrefix("@") {
  paths = (try! String(contentsOfFile: String(paths[0].dropFirst()), encoding: .utf8)).split(separator: "\n").map(String.init)
}
for path in paths {
  guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
  let req = VNRecognizeTextRequest()
  req.recognitionLanguages = ["zh-Hant", "zh-Hans"]
  req.recognitionLevel = .accurate
  req.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([req])
  var obs: [[Any]] = []
  for o in req.results ?? [] {
    let b = o.boundingBox
    obs.append([b.origin.x, b.origin.y, b.size.width, b.size.height, o.topCandidates(1)[0].string])
  }
  let d = try! JSONSerialization.data(withJSONObject: ["img": path, "obs": obs])
  print(String(data: d, encoding: .utf8)!)
  fflush(stdout)
}
