// B020《四民月令》规则候选影响天数（2025–2028）＋社日、臘日、初伏落在哪个农历月的推法核对。只读，不改代码。
// 运行（仓库根目录）：node "docs/sources/scripts/B020-四民月令/B020-impact.mjs" [lunar-javascript 所在 node_modules 目录]
//   默认用 apps/huangli/node_modules（工作树没装依赖时传主检出的 node_modules 路径）。
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const nm = process.argv[2] ?? path.join(root, 'apps/huangli/node_modules');
const { Solar } = createRequire(path.join(nm, 'x.js'))('lunar-javascript');

const days = [];
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() <= 2028; s = s.next(1)) days.push(s);
const ymd = (s) => s.toYmd();
const count = (f) => days.filter(f).length;
const L = (s) => s.getLunar();
const jqDays = (name) => days.filter((s) => L(s).getJieQi() === name);
const near = (name, k) => new Set(jqDays(name).flatMap((s) => Array.from({ length: 2 * k + 1 }, (_, i) => ymd(s.next(i - k)))));

const out = {};
out['C07／C13 四年总日数（每天都有的提示、资料）'] = days.length;
// C01 伐木：现行 notes 在节气月寅至戌（monthNo<10）都引《四民月令》「正月至六月不可伐」；申酉戌三个月本书并不禁伐
out['C01 伐木提示在申酉戌月误引本书（天）'] = count((s) => '申酉戌'.includes(L(s).getMonthZhi()));
out['C01 伐木提示寅至未月（本书确禁，天）'] = count((s) => '寅卯辰巳午未'.includes(L(s).getMonthZhi()));
out['C01 十一月（子月）本书说可伐、现行无提示（天）'] = count((s) => L(s).getMonthZhi() === '子');
// C06 种瓜宜戊辰：现行栽种表无戊辰
out['C06 戊辰日（天）'] = count((s) => L(s).getDayInGanZhi() === '戊辰');
// C10 求子：二分二至前后各五日分寝（春分、夏至、冬至；本书无秋分）
const qin = new Set([...near('春分', 5), ...near('夏至', 5), ...near('冬至', 5)]);
out['C10 春分夏至冬至前后各五日（天）'] = count((s) => qin.has(ymd(s)));
// C04/C05 社日与次日、夏至次日
const she = days.filter((s) => L(s).getOtherFestivals().some((n) => n === '春社' || n === '秋社'));
out['C04 春社秋社（天）'] = she.length;
out['C05 社日次日＋夏至次日（天）'] = new Set([...she.map((s) => ymd(s.next(1))), ...jqDays('夏至').map((s) => ymd(s.next(1)))]).size;
// C08 臘日（冬至后第三戌；B013）
const la = [];
for (const dz of jqDays('冬至')) {
  let n = 0;
  for (let s = dz.next(1); ; s = s.next(1)) if (L(s).getDayZhi() === '戌' && ++n === 3) { la.push(s); break; }
}
// 推法核对：社日、臘日、初伏落在哪个农历月
const lm = (arr, name) => arr.map((s) => `${ymd(s)}${name ? name(s) : ''}＝农历${L(s).getMonthInChinese()}月`);
const chu = days.filter((s) => { const f = L(s).getFu(); return f && f.getName() === '初伏' && f.getIndex() === 1; });
console.log(JSON.stringify(out, null, 1));
console.log('社日：', lm(she, (s) => L(s).getOtherFestivals().find((n) => n.endsWith('社'))).join('；'));
console.log('臘日（冬至后第三戌）：', lm(la).join('；'));
console.log('初伏首日：', lm(chu).join('；'));
