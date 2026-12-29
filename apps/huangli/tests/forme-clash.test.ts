/** 「今天对你」四格的话不和当天忌里写的打架（标准字号报告 11：忌里有「签约交易」，「花钱」却写「看好的大件，今天买」）：一整年、几种人、几种家里情况，一句一句过。生日虚构。 */
import { expect, it } from 'vitest';
import { leafOf, oftenOf } from '../server/almanac';
import { FOR_ME_EVENTS, forMe, type Now, type Tiers } from '../src/domain/forMe';

const plus = (d: string, n: number) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
/** 忌里写着这件事的那天，这些话不能出现。 */
const NO: Record<string, RegExp> = {
  签约交易: /大件|看好的(?!小)|看中的可以|谈价|^价钱合适|买卖|拍板|今天下单|珍宝|买件好的|购物车里的，可以付/, 买房置产: /看房|看车|车和房/, 宴客开席: /聚|凑个局|热闹|那顿饭|约人吃/,
  裁衣做衣: /新衣|外套|花衣服/, 收账纳财: /该收的|该要的|报销|去卖|挂出去/, 上书陈情: /该交的材料|报名、填单/, 入学拜师: /上课、培训|今天开个头/, 学手艺: /手艺|本事/, 拍照画像: /拍/, 室内装修: /修一修/, 栽种: /种点|绿植|换个盆/,
  出行远行: /出门合适|出门正好|想去哪，今天/,
};
it('365 天 × 5 个生日 × 5 种情况，四格（连备的那句）和当天的忌 0 处打架', () => {
  const bad: string[] = [];
  for (let i = 0; i < 365; i++) {
    const d = plus('2026-12-24', i), no = leafOf(d).ji.flatMap((x) => (NO[x] ? [[x, NO[x]] as const] : []));
    const t = Object.fromEntries(oftenOf(d, 1, FOR_ME_EVENTS.map((e) => ({ e }))).days[0].tiers.map((x, k) => [FOR_ME_EVENTS[k], x.tier])) as Tiers;
    for (const b of ['1996-06-15', '2004-03-02', '1970-01-20', '1988-10-01', '2015-05-05']) for (const h of [{}, { shop: true }, { open: true }, { wed: true }, { rest: true }] as Now[])
      for (const x of forMe(b, d, t, h)!.items) if (x.word !== '缓一缓') for (const s of [x.say, x.alt ?? '']) for (const [n, re] of no) if (re.test(s)) bad.push(`${d} 忌${n}｜${x.name}${x.word}：${s}`);
  }
  expect([...new Set(bad)]).toEqual([]);
}, 120000);
