/** 盲审第二轮，修理甲：选日子的搜索和问话。 */
import { describe, expect, it } from 'vitest';
import { shenAsk } from '../src/domain/askRole';
import { loud, searchEvents, torn, uneasy } from '../src/domain/eventSearch';
import { toFanFor } from '../src/domain/fanti';
import { nextLunar, SHEN } from '../src/domain/lunarNext';
import { cardTitle, type CardOpts } from '../src/domain/pickCard';

const T = '2026-12-30', now = new Date(`${T}T10:00:00`), ask = (q: string) => searchEvents(q, now), ids = (q: string) => ask(q).hits.map((h) => h.id);

describe('问神诞', () => {
  it('日子和神诞表同一份；答完不说另挑、不接「错开一天」', () => {
    for (const [q, w] of [['妈祖生日', '天妃娘娘（妈祖）'], ['关公生日是哪天', '关圣帝君'], ['佛诞', '释迦佛'], ['弥勒佛生日', '弥勒佛'], ['地藏诞', '地藏王菩萨']] as const) {
      const r = ask(q), days = SHEN.find(([n]) => n === w)![1].filter((x) => !x[2] || /诞/.test(x[2]) /* 佛诞自己带名目（盲审七 y54f-12） */).map(([m, d]) => nextLunar(m, d, T));
      expect(days.some((d) => d.date === shenAsk(q, T)!.date && r.none!.includes(d.lunar)), q).toBe(true);
      expect(r.extra, q).toBeUndefined(); expect(r.none, q).not.toMatch(/大事不宜|错开/);
    }
    expect(ask('妈祖生日').none).toBe('妈祖生日是农历三月廿三，就是2027年4月29日（周四），那天照常拜，不用另挑。');
  });
  it('送神、接神不套括号；做牙不列正月', () => {
    for (const q of ['送神', '接神']) { expect(ask(q).none, q).toMatch(/不用另挑/); expect(ask(q).none, q).not.toMatch(/（[^）]*（/); }
    expect(searchEvents('初二、十六', new Date('2027-02-01T10:00:00')).none).not.toMatch(/2月7日|2月21日/); // 正月初二、十六不做牙
  });
});

it('去吃席是做客；自己请客照旧去宴客开席', () => {
  for (const q of ['明天去吃席行不行', '后天朋友结婚我去吃席要忌讳啥']) { expect(ask(q).none, q).toMatch(/^去吃席是做客/); expect(ask(q).hits, q).toEqual([]); expect(ask(q).extra, q).toBeUndefined(); }
  expect(ids('我家请客吃席哪天好')).toContain('yanke');
});
it('问合不合、一年的运气，后面不替他挑哪天', () => { for (const q of ['属鼠和属马合不合', '属鸡的明年运气咋样']) expect(ask(q).extra, q).toBeUndefined(); });
it('图个好运、随口逗一句的不摆求助电话；像求助的照摆', () => {
  for (const q of ['有没有好运的日子', '哪天运气好', '你是不是傻']) { expect(loud(q), q).toBe(false); expect(torn(q), q).toBe(false); expect(uneasy(q), q).toBe(false); }
  for (const q of ['有没有好运的日子我撑不下去了', '我是不是傻，活着没意思', '好运的日子还会有吗，不想活了']) expect(loud(q) || uneasy(q) || torn(q) || /电话|找人/.test(JSON.stringify(ask(q))), q).toBe(true);
});
it('号码、婴儿房、搬衣柜、营业、飞发、考试', () => {
  expect(ask('手机号尾号有4好不好').none).toMatch(/^号码吉不吉利/);
  for (const q of ['婴儿房', '宝宝房']) expect(ids(q), q).toEqual(['zhuangxiu', 'anchuang']);
  expect(ids('搬衣柜')).toEqual([]); expect(ask('搬衣柜').none).toMatch(/不用挑日子/);
  for (const q of ['营业', '做生意']) { expect(ids(q)[0], q).toBe('kaiye'); expect(ask(q).hits[0].note, q).toMatch(/天天都行/); }
  for (const q of ['飛髮', '飞发', '電髮']) expect(ids(q), q).toEqual(['titou']);
  expect(ask('考试').hits[0].note).toMatch(/填上哪天考/);
});
it('只问了几天的，标题写明是哪几天', () => {
  const o = { month: '2027-02', today: T, verb: '走' } as unknown as CardOpts;
  expect(cardTitle({ top: 0 }, { ...o, cut: { from: '2027-02-06', to: '2027-02-12' } }, '适合回老家')).toBe('照你说的，2月6日到12日没有适合回老家的好日子');
  expect(cardTitle({ top: 0 }, { ...o, cut: { from: '2027-02-01', to: '2027-02-28' } }, '适合回老家')).toBe('照你说的，2027年2月没有适合回老家的好日子');
});
it('繁体：手机上的按钮照台港系统叫法，古书里的不动', () => {
  const [tw, hk] = [toFanFor('tw'), toFanFor('hk')];
  for (const f of [tw, hk]) { expect(f('再点「添加小组件」')).toBe('再點「加入小工具」'); expect(f('点「自定」，选「锁定屏幕」')).toBe('點「自訂」，選「鎖定畫面」'); expect(f('设置')).toBe('設定'); expect(f('设置百官')).toBe('設置百官'); expect(f('舍本逐末')).toBe('捨本逐末'); expect(f('今天和 TA 好好吃')).toBe('今天和對方好好吃'); }
  expect(tw('公历')).toBe('國曆'); expect(tw('提车')).toBe('交車'); expect(hk('提车')).toBe('取車');
});
