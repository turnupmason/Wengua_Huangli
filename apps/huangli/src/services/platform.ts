// iOS 壳在文档启动前就注入这个方法。普通页面只查宿主标记，不提前注册登录插件。
// 登录、支付仍由 native.ts 和 store.ts 使用 Capacitor SDK 判断。
export function hasNativeBridge(): boolean {
  return typeof window !== 'undefined' &&
    !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}
/** 存不下来时照实说的一句，各处同一个（D-0047 交主线 B1）。App 里没有浏览器、无痕这回事，多半是存储满了。壳在文档启动前就注入宿主标记，装载时判断得准。 */
export const NO_SAVE = hasNativeBridge() ? '没能存下来，手机存储空间可能满了，清一清再试一次。' : '没能存下来，请检查浏览器是否开了无痕模式。';
/** 存不下来、自己那一处又没写的（填生日、提醒的开关）：底栏上面冒一句（ui/Feel.tsx）。 */
export const saidNoSave = () => { window.dispatchEvent(new CustomEvent('huangli:said', { detail: NO_SAVE })); };
/** 微信、QQ、微博这类软件里打开的网页：不让网页存文件（图、日历、备份点了都没反应），Google 也不许在里面登录。 */
export const inChat = () => typeof navigator !== 'undefined' && !hasNativeBridge() && /MicroMessenger|\bQQ\/|Weibo|DingTalk|aweme|FBA[NV]|Instagram|\bLine\//.test(navigator.userAgent);
/** 怎么换到浏览器。 */
export const TO_BROWSER = '点右上角「…」，选「在浏览器打开」';
/** 手机没让发通知时照实说的一句。放这里：今日页不用为这一句把提醒那一包装进首屏；后面跟的按钮见 ui/NoNotify.tsx。 */
export const NO_NOTIFY = '手机没允许通知，现在发不出来。到手机「设置」里找到「问卦•黄历」，打开「通知」就好。';
