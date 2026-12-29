/**
 * iOS 壳（Capacitor，RELEASE R8）：包现有网页构建（npm run build:app → dist/）。
 * appId 与 App Store Connect、Apple Developer 的 App ID 一致（R6 建议值）；App 内不提梅花易数（D-0005）。
 * 接口走线上 https://wengualabs.com/huangli/api（.env.app 的 VITE_API_BASE），黄历 Worker 的 ALLOWED_ORIGINS 要含 capacitor://localhost。
 */
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.wengualabs.huangli',
  appName: '问卦•黄历',
  webDir: 'dist',
  // 长按链接不弹网页预览：App 里弹出来的是一个打不开的内部地址
  ios: { contentInset: 'never', allowsLinkPreview: false },
};

export default config;
