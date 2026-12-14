// 在 macOS 上校验模拟器截屏。状态栏、启动图和加载骨架都不能算「今日」。
import Vision

for path in CommandLine.arguments.dropFirst() {
    let request = VNRecognizeTextRequest()
    request.recognitionLanguages = ["zh-Hans", "en-US"]
    try VNImageRequestHandler(url: URL(fileURLWithPath: path)).perform([request])
    let labels = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    let text = labels.joined().replacingOccurrences(of: " ", with: "")
    let date = text.contains("农历") || text.contains("黄道日") || text.contains("黑道日")
    let tabs = ["选日子", "推算", "日课单", "典籍"].filter { text.contains($0) }
    guard date && tabs.count >= 2 else {
        print("未识别日签或底部栏目：\(path)")
        exit(1)
    }
    print("已识别日签与底部栏目：\(path)")
}
