// 认截图上的字：read <图> → 每行「离底边多高（0 最底、1 最顶）<Tab>字」。ios-walk.sh 用来认底栏和系统提示。
import Foundation
import Vision
let ask = VNRecognizeTextRequest()
ask.recognitionLanguages = ["zh-Hans"]
ask.usesLanguageCorrection = false
do { try VNImageRequestHandler(url: URL(fileURLWithPath: CommandLine.arguments[1])).perform([ask]) } catch { print("0\t认不了：\(error)"); exit(1) }
for r in ask.results ?? [] { if let t = r.topCandidates(1).first { print(String(format: "%.3f\t%@", r.boundingBox.midY, t.string)) } }
