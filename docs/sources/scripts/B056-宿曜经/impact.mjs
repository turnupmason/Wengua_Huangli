// B056《宿曜经》S5 互核与 S7 影响天数（2025-01-01 至 2028-12-31，共 1461 天）。
// 宿曜月宿按经文推法（卷下 P20、P22）：宿(m,d) = 望宿(m) + (d − 15)，27 宿循环（无牛）；闰月按所闰之月的望宿（经未说，见盘点 S6）。
// 现行等级读 apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.29.0.json 的 zonghe／zongheJiaqu（A 上吉、B 次吉、P 平、X 凶、Z 大凶），只读。
// 用法：node impact.mjs [lunar-javascript 目录]   结果写 docs/sources/books/B056/yingxiang.md
// AI 录入整理；创始人 2026-12-06 授权默认审定。
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../../..');
const LUNAR = process.argv[2] ?? 'D:/Wengua_Huangli/apps/huangli/node_modules/lunar-javascript';
const { Solar } = createRequire(import.meta.url)(LUNAR);
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/huangli/tests/fixtures/baseline-yuxiaji-compat-1.29.0.json'), 'utf8'));
const xiu27 = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B056-27xiu.json'), 'utf8'));
const tab = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B056-tables.json'), 'utf8'));
const B043 = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/sources/data/B043-qinxing.json'), 'utf8'));

const X27 = xiu27.order27;
const JIAN = { 虚: '虛', 娄: '婁', 毕: '畢', 参: '參', 张: '張', 轸: '軫' }; // lunar-javascript 简体 → 经文繁体
const t = (s) => JIAN[s] ?? s;
const WANG = { 1: '翼', 2: '角', 3: '氐', 4: '心', 5: '箕', 6: '女', 7: '室', 8: '婁', 9: '昴', 10: '觜', 11: '鬼', 12: '星' };
const YAO = ['日', '月', '火', '水', '木', '金', '土']; // getWeek() 0 = 星期日 = 日曜
const yuexiu = (m, d) => X27[(((X27.indexOf(WANG[m]) + d - 15) % 27) + 27) % 27];

const days = [];
for (let s = Solar.fromYmd(2025, 1, 1); s.getYear() < 2029; s = s.next(1)) {
  const l = s.getLunar();
  const m = Math.abs(l.getMonth());
  const ymd = s.toYmd();
  const ym = ymd.slice(0, 7);
  const di = s.getDay() - 1;
  const g = (ev) => base.zonghe[ev]?.[ym]?.[di];
  days.push({ ymd, m, leap: l.getMonth() < 0, d: l.getDay(), yx: yuexiu(m, l.getDay()), x28: t(l.getXiu()), yao: YAO[s.getWeek()], g, gj: base.zongheJiaqu['子寅']?.[ym]?.[di] });
}
const out = [];
const P = (s) => out.push(s);
P('# B056《宿曜经》互核与影响天数（脚本生成）');
P('');
P('> 生成：`docs/sources/scripts/B056-宿曜经/impact.mjs`（lunar-javascript 1.7.7；现行等级取基线 yuxiaji-compat@1.29.0）。AI 录入整理；创始人 2026-12-06 授权默认审定。');
P(`> 范围：2025-01-01 至 2028-12-31，共 ${days.length} 天；其中闰月 ${days.filter((x) => x.leap).length} 天（闰月取望宿经未说，此处按所闰之月算）。`);
P('');

// 一、互核
P('## 一、互核');
const sun = days.filter((x) => ['房', '虛', '昴', '星'].includes(x.x28));
const sunBad = sun.filter((x) => x.yao !== '日');
P(`- 二十八宿值日与七曜（星期）同步：房虚昴星值日 ${sun.length} 天，其中不是日曜（星期日）的 ${sunBad.length} 天。《禽星易见》（B043）房日兔、虚日鼠、昴日鸡、星日马均属日；本书七曜直日「一日一易，七日一周」，日曜＝太阳直日＝星期日——三者一致。`);
const yaoMap = Object.fromEntries(B043.xiu28.map((q) => [t(q.xiu), q.yao]));
const yaoBad = days.filter((x) => yaoMap[x.x28] !== x.yao);
P(`- 逐日核：B043 二十八禽的七曜（角木、亢金……）与当日星期对应的七曜，${days.length} 天里不合 ${yaoBad.length} 天。`);
const same = days.filter((x) => x.yx === x.x28).length;
P(`- 宿曜二十七宿月宿与黄历二十八宿值日同一天相同的只有 ${same} 天（${((same / days.length) * 100).toFixed(1)}%），证明两套不可混用。`);
P('');

// 二、影响天数
P('## 二、按本书说法会被点名的日子，与现行综合等级（A 上吉／B 次吉）的交集');
P('');
P('| 候选 | 本书说法 | 点名天数 | 其中现行该事 A／B 的天数 | 现行该事 A／B 总天数 |');
P('|---|---|---|---|---|');
const AB = (c) => c === 'A' || c === 'B';
const row = (id, say, ev, pred, gradeOf) => {
  const gof = gradeOf ?? ((x) => x.g(ev));
  const hit = days.filter(pred);
  const hitAB = hit.filter((x) => AB(gof(x)));
  const allAB = days.filter((x) => AB(gof(x)));
  P(`| ${id} | ${say} | ${hit.length} | ${hitAB.length}（${ev}） | ${allAB.length} |`);
};
const ok14 = new Set([...'虛奎鬼井婁畢軫角亢氐房翼斗壁']);
row('B056-B01', '裁衣：月宿不在可裁 14 宿（P26）', 'caiyi', (x) => !ok14.has(x.yx));
row('B056-B01b', '裁衣：若改用黄历二十八宿值日套本歌', 'caiyi', (x) => !ok14.has(x.x28));
row('B056-B02', '女宿日初著新衣或致死（P10、P24）', 'caiyi', (x) => x.yx === '女');
const luocha = tab.ganlu_jingang_luocha_P15_P27['羅剎日'];
const ganlu = tab.ganlu_jingang_luocha_P15_P27['甘露日'];
const jingang = tab.ganlu_jingang_luocha_P15_P27['金剛峯日'];
const isLC = (x) => luocha[x.yao] === x.yx;
for (const ev of ['banjia', 'chuxing', 'kaiye']) row('B056-B03', '罗刹日不宜举百事（P15、P28）', ev, isLC);
row('B056-B03', '罗刹日不宜举百事（P15、P28）', '婚嫁(子寅)', isLC, (x) => x.gj);
row('B056-B04', '室宿日诸事并不宜作（卷下 P24；卷上「若為吉事，不宜」P11）', 'banjia', (x) => x.yx === '室');
row('B056-B04', '同上', '婚嫁(子寅)', (x) => x.yx === '室', (x) => x.gj);
row('B056-B05', '月曜（星期一）不宜婚嫁、入宅、结交（P13、P29）', 'banjia', (x) => x.yao === '月');
row('B056-B05', '同上', '婚嫁(子寅)', (x) => x.yao === '月', (x) => x.gj);
row('B056-B06', '火曜（星期二）成亲、著新衣、入宅不吉（卷下 P29）；卷上反列「結婚」为宜', '婚嫁(子寅)', (x) => x.yao === '火', (x) => x.gj);
row('B056-B06', '同上（入宅）', 'banjia', (x) => x.yao === '火');
row('B056-B07', '土曜（星期六）不宜结婚、冠带、出行（P14、P30）', '婚嫁(子寅)', (x) => x.yao === '土', (x) => x.gj);
row('B056-B07', '同上（出行）', 'chuxing', (x) => x.yao === '土');
row('B056-B08', '九日、廿四日凶猛日不宜入宅（P16、P19）', 'banjia', (x) => x.d === 9 || x.d === 24);
row('B056-B08', '九日、廿四日不宜削发／修理发（P16、P19）', 'titou', (x) => x.d === 9 || x.d === 24);
row('B056-B09', '初一十六、初六廿一、初七廿二、十四廿九不宜（远）行（P16–P19）', 'chuxing', (x) => [1, 16, 6, 21, 7, 22, 14, 29].includes(x.d));
row('B056-B10', '十二日、廿七日不宜放债取债（P16、P19）', 'shoucai', (x) => x.d === 12 || x.d === 27);
row('B056-B10b', '畢、心宿日不宜取债放债／出财（P8、P10、P23–P24）', 'shoucai', (x) => ['畢', '心'].includes(x.yx));
row('B056-B11', '安重宿（畢翼斗壁）不宜远行、剃头剪甲（P11、P25）', 'chuxing', (x) => [...'畢翼斗壁'].includes(x.yx));
row('B056-B11', '同上（剃头）', 'titou', (x) => [...'畢翼斗壁'].includes(x.yx));
row('B056-B12', '昴宿日不宜修理鬓发、远行（卷下 P23）', 'titou', (x) => x.yx === '昴');
row('B056-B13', '井宿日不宜合药服药（P8、P23）', 'qiuyi', (x) => x.yx === '井');
row('B056-B14', '木曜（星期四）不宜祭亡人、吊死、问病（卷下 P30）', 'jisi', (x) => x.yao === '木');
row('B056-B15', '行动禁闭：軫女鬼婁四宿日分别不得北东西南行（P26）', 'chuxing', (x) => [...'軫女鬼婁'].includes(x.yx));
const bai = { 4: 1, 8: 1, 11: 1, 15: 1, 18: 1, 22: 1, 25: 1, 29: 1 };
row('B056-B16', '白黑月凶时（入月 4 夜 8 昼 11 夜 15 昼 18 夜 22 昼 25 夜 29 昼）（P15、P18）', 'banjia', (x) => bai[x.d]);
P('');
P(`甘露日 ${days.filter((x) => ganlu[x.yao] === x.yx).length} 天、金刚峰日 ${days.filter((x) => jingang[x.yao] === x.yx).length} 天、罗刹日 ${days.filter(isLC).length} 天（期望各约 1461×7/189≈54）。`);
P('');
P('说明：「点名天数」是本书说法会说不宜的日子；只有方位的（太白游方、行动禁闭、宫出行方向）不改日子等级，列天数只为说明规模。');
fs.mkdirSync(path.join(ROOT, 'docs/sources/books/B056'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs/sources/books/B056/yingxiang.md'), out.join('\n') + '\n');
console.log(out.join('\n'));
