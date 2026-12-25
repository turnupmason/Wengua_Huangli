/** 先画好第一屏的几页：地址 → 文件名（build-first.ts、first-draw.ts、first-hint.js 同一份）。按事的是官网介绍页、专题页上点得最多的几件。 */
export const FIRST_PAGES: Record<string, string> = { '#/today': 'today', '#/pick': 'pick', 
  ...Object.fromEntries(['titou', 'banjia', 'kaiye', 'qiyue', 'chuxing', 'jiaqu', 'kaoshi', 'zhuangxiu', 'dinghun', 'qiuyi'].map((e) => [`#/pick?e=${e}`, `pick-${e}`])), '#/pick?e=jiaqu&lz=1': 'pick-lingzheng' };
/** 前几页先画。 */
export const MAIN = 4;
/** 在哪些时区画，要紧的排前面（时间不够从后面少画起）；台湾、香港画繁体的，只给那里用繁体的手机。 */
export const FIRST_ZONES: Record<string, string> = { 'Asia/Shanghai': 'zh-CN', 'America/New_York': 'zh-CN', 'America/Los_Angeles': 'zh-CN', 'America/Chicago': 'zh-CN',
  'America/Toronto': 'zh-CN', 'America/Vancouver': 'zh-CN', 'Asia/Taipei': 'zh-TW', 'Asia/Hong_Kong': 'zh-HK' };
