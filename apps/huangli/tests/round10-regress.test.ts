/** 第十轮改完后请人复走，新报的问题。 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { hourLead } from '../src/domain/hourSay';
import { hunHeed } from '../src/ui/dianji/tools/HehunTool';
import TaishenDays from '../src/ui/TaishenDays';
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { dreamThemes, themeTitle } from '../src/domain/dreamPlain';

describe('A 组：找方位、解梦', () => {
  it('搜「方位」「喜神」给今天的方位，链接直接停在方位卡；装修的方位不算', () => {
    for (const q of ['方位', '今天的方位', '喜神', '财位']) {
      const r = searchEvents(q, new Date(2026, 11, 22, 10));
      expect(r.none, q).toMatch(q === '喜神' ? /^今天喜神在/ : /^今天财神在/); // 第三十三批 J4（r25h-5）：问喜神就答喜神在哪边
      expect(r.link?.href, q).toBe('#/today?to=fang');
    }
    expect(searchEvents('装修方位').link?.href).not.toBe('#/today?to=fang');
  });
  it('梦见前任结婚：不劝去选日子', () => {
    const l = dreamThemes('前任结婚了，我哭醒了');
    expect(themeTitle(l)).toContain('前任结婚');
    expect(l[0].t.todo).not.toContain('选日子');
  });
});

describe('第十轮回归 B–D 组', () => {
  it('p12-7：不推荐的时辰，逐时说明的头一句也不说「很好」', () => {
    const h = { zhi: '寅', range: '3–5 点', verdict: '大吉', notes: [], good: [], bad: [], ref: [], other: [] } as unknown as Parameters<typeof hourLead>[0];
    expect(hourLead(h)).not.toContain('不推荐');
    expect(hourLead(h, true)).toMatch(/不推荐$/);
  });
  it('p24：合婚清单把选日子里写着的老讲究先提一句', () => {
    const x = { level: '吉', zonghe: { tier: '上吉', why: ['这个月（节气月正月）对新郎不利，降一等成「次吉」'] }, cautions: ['另有闽台忌：披麻'] } as unknown as Parameters<typeof hunHeed>[0];
    expect(hunHeed(x)).toBe('这个月对新郎不利、逢披麻日');
    expect(hunHeed({ ...x, zonghe: undefined, cautions: [] } as typeof x)).toBe('');
  });
  it('p14：两周里卧室天天有讲究的，直接给最近能动的一天', () => {
    expect(renderToStaticMarkup(createElement(TaishenDays, { from: '2027-01-14' })).replace(/<[^>]+>/g, '')).toMatch(/\d+月\d+日起卧室可以动/);
  });
});
