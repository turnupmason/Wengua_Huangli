// B020《四民月令》候选按现行综合评级（规则集 1.29.0）逐日实算：C06 种瓜戊辰、C09 十月上辛酿冬酒与协纪「酝酿」忌辛。只读，不改代码。
// 运行（仓库根目录）：apps/huangli/node_modules/.bin/vite-node --root . "docs/sources/scripts/B020-四民月令/B020-impact-zonghe.ts"
import { eventMonth } from '../../../../apps/huangli/server/almanac';
import { dayFacts } from '../../../../apps/huangli/server/yuxiaji';

const months: string[] = [];
for (let y = 2025; y <= 2028; y++) for (let m = 1; m <= 12; m++) months.push(`${y}-${String(m).padStart(2, '0')}`);
const all = (ev: 'zaojiu' | 'zaizhong') => months.flatMap((mm) => eventMonth(mm, ev).days);
// dayFacts：农历月 lunarMonth（闰月为负）、农历日 lunarDay、日干 gan、日干支 ganzhi
const L = (d: string) => { const f = dayFacts(d); return { getMonth: () => f.lunarMonth, getDay: () => f.lunarDay, getDayGan: () => f.gan, getDayInGanZhi: () => f.ganzhi }; };
const tally = (arr: { zonghe?: { tier: string } }[]) => arr.reduce<Record<string, number>>((o, j) => ((o[j.zonghe!.tier] = (o[j.zonghe!.tier] ?? 0) + 1), o), {});

const jiu = all('zaojiu');
console.assert(jiu.length === 1461, `天数 ${jiu.length}`);
const xin = jiu.filter((j) => L(j.date).getDayGan() === '辛');
const xinNo = xin.filter((j) => j.zonghe!.no.includes('协纪辨方书'));
// 上辛＝农历十月（非闰）第一个辛日
const shangxin = jiu.filter((j) => { const l = L(j.date); return l.getMonth() === 10 && l.getDayGan() === '辛' && l.getDay() <= 10; });
console.log(`C09 辛日 ${xin.length} 天，其中协纪一票记「忌」${xinNo.length} 天；辛日造酒综合等级：`, tally(xin));
console.log('C09 非辛日造酒综合等级：', tally(jiu.filter((j) => L(j.date).getDayGan() !== '辛')));
console.log('C09 农历十月上辛（本书酿冬酒）：', shangxin.map((j) => `${j.date} ${L(j.date).getDayInGanZhi()} ${j.zonghe!.tier} 忌：${j.zonghe!.no.join('、') || '无'}`).join('；'));
console.log('C09 七月七日：', jiu.filter((j) => { const l = L(j.date); return l.getMonth() === 7 && l.getDay() === 7; }).map((j) => `${j.date} ${j.zonghe!.tier}`).join('；'));

const zz = all('zaizhong');
const wc = zz.filter((j) => L(j.date).getDayInGanZhi() === '戊辰');
console.log(`C06 戊辰 ${wc.length} 天，栽种综合等级：`, tally(wc), '；专项：', wc.reduce<Record<string, number>>((o, j) => ((o[j.level] = (o[j.level] ?? 0) + 1), o), {}));
