import Foundation
import Capacitor
import WidgetKit

/// 把往后 35 天每天一句和定好的日子存进 App 与小组件共用的本机文件，并让小组件重画（src/services/remind.ts）。
/// 不联网、不含生日。
class WidgetDataPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WidgetDataPlugin"
    let jsName = "WidgetData"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]

    @objc func set(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let url = Almanac.file else { return call.reject("unavailable") }
        do {
            try Data(json.utf8).write(to: url, options: .atomic)
            WidgetCenter.shared.reloadAllTimelines()
            call.resolve()
        } catch {
            call.reject("没能写入小组件数据。")
        }
    }
}
