// B080《八字合婚》规则候选（docs/rules/candidates/B080-buqi.md）影响天数统计，2025-01-01 至 2028-12-31。
// 只读调用 apps/huangli/server 的 dayFacts、baishiJi；不改任何判定。
// 用法（Windows 下 vite-node 读不了中文路径，照 B050-s1-impact.ts 做法）：复制到 apps/huangli/.b080tmp/impact.ts，
//   在 apps/huangli 下跑 ./node_modules/.bin/vite-node .b080tmp/impact.ts，跑完删除 .b080tmp。
import { readFileSync } from 'node:fs';
import { dayFacts, baishiJi } from '../server/yuxiaji';

const Z = '子丑寅卯辰巳午未申酉戌亥';
const step = (z: string, n: number) => Z[(Z.indexOf(z) + n + 120) % 12];
const yb = JSON.parse(readFileSync(process.cwd() + '/../../docs/sources/data/B007-yuebiao.json', 'utf8'));

const days: ReturnType<typeof dayFacts>[] = [];
for (let t = Date.UTC(2025, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) days.push(dayFacts(new Date(t).toISOString().slice(0, 10)));
const n = (p: (f: (typeof days)[number]) => boolean) => days.filter(p).length;

const REN_NOW: Record<string, string> = { 乙: '辰', 丁: '未', 己: '未', 辛: '戌', 癸: '丑' }; // yuxiaji.ts / xiangzhu.ts REN 阴干
const REN_B080: Record<string, string> = { 乙: '寅', 丁: '巳', 己: '巳', 辛: '申', 癸: '亥' }; // B080 p182–183
console.log(`总天数 ${days.length}`);
for (const g of Object.keys(REN_NOW)) console.log(`羊刃 ${g}命：现行刃日（${REN_NOW[g]}）${n((f) => f.zhi === REN_NOW[g])} 天；本书刃日（${REN_B080[g]}）${n((f) => f.zhi === REN_B080[g])} 天`);
console.log(`天乙贵人 庚命：现行贵人日（丑未）${n((f) => '丑未'.includes(f.zhi))} 天；本书（寅午）${n((f) => '寅午'.includes(f.zhi))} 天`);

const xjTianyi = (f: (typeof days)[number]) => !!yb.months[String(f.monthNo)]?.日?.[f.ganzhi]?.吉神?.includes('天医');
const b080Tianyi = (f: (typeof days)[number]) => f.zhi === step(f.monthZhi, -1);
console.log(`天医日：本书（月建前一位）${n(b080Tianyi)} 天；《协纪》月表吉神天医 ${n(xjTianyi)} 天；两者同日 ${n((f) => b080Tianyi(f) && xjTianyi(f))} 天`);

const YINCHA = '丙子 丁丑 戊寅 辛卯 壬辰 癸巳 丙午 丁未 戊申 辛酉 壬戌 癸亥'.split(' ');
const GULUAN = '乙巳 丁巳 辛亥 戊申 壬寅 戊午 壬子 丙午'.split(' ');
const SHIE = '甲辰 乙巳 丙申 丁亥 戊戌 己丑 庚辰 辛巳 壬申 癸亥'.split(' ');
console.log(`阴差阳错 12 日柱：${n((f) => YINCHA.includes(f.ganzhi))} 天`);
console.log(`孤鸾 8 日柱：${n((f) => GULUAN.includes(f.ganzhi))} 天`);
const nowShie = (f: (typeof days)[number]) => baishiJi(f).some((w) => w.name === '十恶大败日');
console.log(`十恶大败：本书 10 日柱（不分年月）${n((f) => SHIE.includes(f.ganzhi))} 天；现行（年干×月，玉匣记）${n(nowShie)} 天；现行之日都在本书 10 柱内 ${days.filter(nowShie).every((f) => SHIE.includes(f.ganzhi))}`);
