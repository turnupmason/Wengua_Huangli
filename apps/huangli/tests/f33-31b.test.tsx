// 超大／标准／App 三份实拍反馈里新加的判断，每条留一个
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { banTo } from '../src/ui/dianji/tools/XiufangTool';
import { isMarried } from '../src/ui/dianji/tools/BenmingTool';
import { bornSum } from '../src/ui/dianji/toolBase';
import { zuoqiIcs } from '../src/domain/zuoqi';
import { leafAnswer } from '../server/almanac';
import { leafDay } from '../src/domain/leafDay';
import { pubSay, talkOf } from '../src/domain/talk';
import { Bits, tidy } from '../src/ui/tidy';

describe('修房动土：整年别动的写「今年」和忌到哪天', () => {
  const f = (fang: string) => ({ fang, shan: '', where: '' as never });
  it('2026 年正南坐太岁：忌到 2027 年立春前一天；不犯整年忌的给空', () => {
    expect(banTo(2026, f('午'))).toBe('2027-02-03');
    expect(['卯', '酉', '艮', '坤', '巽', '乾'].some((x) => banTo(2026, f(x)) === '')).toBe(true);
  });
});
it('本命与流年：「我家」已婚的两位、填在长辈里的不列「想结婚的」；单身、订婚、孩子、外人不算', () => {
  const j = { birth: '1990-01-01', nvBirth: '1991-06-01', elders: [{ role: '爸爸', year: 1960 }] } as never;
  const me = (jia: object) => isMarried(jia as never, { who: '丈夫', birth: '1990-01-01', byear: '1990' });
  expect(me(j)).toBe(true);
  expect(me({ ...(j as object), single: true })).toBe(false);
  expect(me({ ...(j as object), engaged: true })).toBe(false);
  expect(isMarried(j, { who: '小明', birth: '2018-03-01', byear: '2018' })).toBe(false);
});
it('做七都过了：下一个忌日也能进日历', () => {
  const [e] = zuoqiIcs([{ label: '忌日', day: 0, date: '2027-03-19' }] as never, '外公');
  expect(e.date).toBe('2027-03-19');
  expect(e.title).toContain('忌日');
});
it('摘要条的生辰：填了时刻的都带上', () => {
  expect(bornSum('2026-03-05', '09:30')).toBe('2026年3月5日 09:30生');
  expect(bornSum('2026-03-05', '')).toBe('2026年3月5日生');
});
it('吉日忌里有开业、签约的：首页和分享都说「平常事」，不说「日子吉利」（365 天）', () => {
  let n = 0;
  for (let i = 0; i < 365; i++) {
    const x = leafDay(leafAnswer(new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10)));
    if (!x.sm || x.yi.some((v) => /签约|开业|搬家|结婚|装修|动工|订婚|安床|入职/.test(v))) continue;
    n++;
    for (const s of [talkOf({ ...x, ji: [] } /* 首页只留他查过的那几件 */, undefined).say, pubSay(x)]) expect([x.d, s]).toEqual([x.d, expect.not.stringMatching(/日子吉利|好日子|日子好/)]);
  }
  expect(n).toBeGreaterThan(10);
});
it('断行：字义按「；，、」分短语；十个字以上的整块在顿号后断开，日期、带钟点的括号不拆', () => {
  const nw = (el: HTMLElement) => [...el.querySelectorAll('.alm-nw')].map((x) => x.textContent);
  expect(nw(render(<Bits>朝廷；宫廷，庭院</Bits>).container)).toEqual(['朝廷；', '宫廷，', '庭院']);
  const p = (t: string) => nw(render(<p>{tidy(t)}</p>).container);
  expect(p('12月24日、12月26日、12月28日都行')[0]).toBe('12月24日、');
  expect(p('修造，忌到2027年2月3日。这一方').some((x) => x!.includes('2027年2月3日'))).toBe(true);
  expect(p('巳时（9–11 点，上午）：大凶')[0]).toMatch(/）：$/);
});
