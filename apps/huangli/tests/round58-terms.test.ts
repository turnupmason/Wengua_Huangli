/** 选日子名单、结论卡「好在…」「差在…」里会出现的行话都带白话：一条不过 12 个字，同一处只在头一次出现时说。 */
import { expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { EVENT_LIST, type EventId, type Zhu } from '../src/domain/almanacShared';
import { rowWhy } from '../src/domain/decisive';
import { backWhy } from '../src/domain/rank';
import { glossTerms, TERM_SHORT, termShort } from '../src/domain/termShort';

const g = (t: string, seen = new Set<string>(), max?: number) => glossTerms(t, seen, max);
it('每条白话不过 12 个字，不套括号', () => {
  for (const [k, v] of TERM_SHORT) { expect([...v].length, k).toBeLessThanOrEqual(12); expect(v, k).not.toMatch(/[（）]/); }
});
it('术语照留，白话跟在后面；说法一样的几位只说一次；再出现不说', () => {
  const seen = new Set<string>();
  expect(g('好在值日的毕宿', seen)).toBe('好在值日的毕宿（二十八宿里的吉宿）');
  expect(g('好在值日的房宿', seen)).toBe('好在值日的房宿');
  expect(g('好在天德、月德、母仓；差在《玉匣记》说不宜', seen)).toBe('好在天德、月德（大事小事都宜的吉神）、母仓（宜收账、栽种的吉神）；差在《玉匣记》说不宜');
  expect(g('好在月德、母仓', seen)).toBe('好在月德、母仓');
  expect(g('好在月德合；天赦', seen)).toBe('好在月德合；天赦'); // 天德、月德这几位说的是同一句，一屏只说一次
  expect(g('好在和你的生肖三合')).toBe('好在和你的生肖三合（三个生肖相配成一组）');
  expect(g('好在你出生年的「禄」日')).toBe('好在你出生年的「禄」日（主福气、财禄）');
  expect(g('差在老通书说这天逢「天火」「火星」「安门周堂的凶位」，稍有不利')).toBe('差在老通书说这天逢「天火」「火星」（古书说主火灾）「安门周堂的凶位」（按农历日子八天轮一回），稍有不利');
  expect(g('差在老通书说这天逢「大杀」「破群」「惊走日」')).toBe('差在老通书说这天逢「大杀」（忌盖牲口棚的日子）「破群」（古书说买禽畜不利）「惊走日」');
  expect(g('差在开日，又逢「天牛守冢」，稍有不利')).toBe('差在开日（建除十二日之一），又逢「天牛守冢」（忌修坟、添葬的日子），稍有不利');
});
it('放不下时先保术语；等级、已有括号的不加；没见过的名目照实说', () => {
  expect(g('好在天德、月德、母仓', new Set(), 26)).toBe('好在天德、月德（大事小事都宜的吉神）、母仓');
  expect(g('这天逢忌搬家的日子（归忌），所以只算「平」')).toBe('这天逢忌搬家的日子（归忌），所以只算「平」');
  expect(termShort('没听过煞').say).toBe('古书里的忌日名');
});
it('一年里每件事会出现的名目都有白话', () => {
  const none = new Map<string, string>(), Z = '子丑寅卯辰巳午未申酉戌亥', G = '甲乙丙丁戊己庚辛壬癸';
  EVENT_LIST.forEach((e, i) => { for (let m = 1; m <= 12; m++) {
    const a = (i * 7 + m * 5) % 60, zhu: Zhu | undefined = m % 2 ? { gz: G[a % 10] + Z[a % 12], shan: ['子', '午', '卯', '乾'][m % 4] } : undefined;
    for (const d of eventMonth(`2027-${String(m).padStart(2, '0')}`, e.id as EventId, e.id === 'jiaqu' ? { groom: Z[a % 12], bride: Z[(a + 4) % 12] } : undefined, e.id === 'jiaqu' ? undefined : zhu).days) for (const t of [rowWhy(d), backWhy(d)]) {
      const s = g(t);
      for (const [x] of s.matchAll(/[^；，]*（古书里的忌日名）/g)) none.set(x, `${e.id} ${d.date}`);
      if (t === s && !t.includes('（') /* 本来就带括号说明的 */ && /「(?!上吉|次吉|平|凶|大凶)[^「」]+」|[天月]德|天赦|天愿|母仓|黄道日|宿|[三六]合|太岁|岁破|三煞|贡杀/.test(t)) none.set(t, `${e.id} ${d.date} 没带白话`);
    }
  } });
  expect([...none]).toEqual([]);
}, 300000);
