// iOS 壳在文档启动前就注入这个方法。普通页面只查宿主标记，不提前注册登录插件。
// 登录、支付仍由 native.ts 和 store.ts 使用 Capacitor SDK 判断。
export function hasNativeBridge(): boolean {
  return typeof window !== 'undefined' &&
    !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
}
