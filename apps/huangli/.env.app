# iOS 壳（Capacitor）用的构建值：npm run build:app。公开值，不是密钥（与 .env.site 同一 Supabase 项目）。
# 页面在 capacitor://localhost 里，接口要写完整地址（黄历 Worker 的 ALLOWED_ORIGINS 须含 capacitor://localhost）。
VITE_API_BASE=https://wengualabs.com/huangli
VITE_SUPABASE_URL=https://yjrldtbxorarrfkndzzt.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_9CKsmwIBXhXb3Z7_kZwFGw__cZWV2uC
# App 内不能走网页付款（App Store 规则），所以不填 VITE_REVENUECAT_WEB_KEY；App 内购经 RevenueCat iOS SDK，见 docs/ios/IOS.md。
# RevenueCat → 问卦项目 → API keys → App Store 应用的 Public SDK key（appl_…，公开值）。填了 App 内才能开通会员；见 docs/ios/IOS.md 2.4。
VITE_REVENUECAT_IOS_KEY=
