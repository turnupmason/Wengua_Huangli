// 端到端用的 iPhone 机型表（创始人 2026-12-10：只测 iPhone 17、18 系列及 Pro／Pro Max）。
// 默认：Playwright 自带的 17 系列；18 系列与 17 系列尺寸相同（创始人 2026-12-11），17 的结果同时代表 18。显示类结论以 Mac 上 iOS 模拟器为准（docs/ios/SIM-CHECK.md）。环境变量 HL_DEVICES 可改：逗号分隔，
// 写 Playwright 机型名（如「iPhone 17 Pro Max」），或自定义「名字=宽x可视高x屏高」（点，三倍屏），
// 例：HL_DEVICES="iPhone 17,iPhone 18 Pro Max=440x763x956"。iPhone 18 的尺寸以 Xcode 模拟器为准再填。
const { devices } = require('playwright');

const DEFAULT = ['iPhone 17', 'iPhone 17 Pro', 'iPhone 17 Pro Max'];

function deviceList() {
  const names = (process.env.HL_DEVICES || DEFAULT.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
  return names.map((n) => {
    const m = /^(.+?)=(\d+)x(\d+)x(\d+)$/.exec(n);
    if (m) {
      const base = devices['iPhone 17'];
      return { name: m[1].trim(), desc: { ...base, viewport: { width: +m[2], height: +m[3] }, screen: { width: +m[2], height: +m[4] } } };
    }
    if (!devices[n]) throw new Error(`机型「${n}」Playwright 里没有；请写成「${n}=宽x可视高x屏高」`);
    return { name: n, desc: devices[n] };
  });
}

module.exports = { deviceList, DEFAULT };
