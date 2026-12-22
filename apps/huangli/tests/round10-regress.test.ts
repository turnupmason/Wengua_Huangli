/** 第十轮改完后请人复走，新报的问题。 */
import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { dreamThemes, oldBooks, themeTitle } from '../src/domain/dreamPlain';

describe('A 组：找方位、解梦', () => {
  it('搜「方位」「喜神」给今天的方位，链接直接停在方位卡；装修的方位不算', () => {
    for (const q of ['方位', '今天的方位', '喜神', '财位']) {
      const r = searchEvents(q, new Date(2026, 11, 22, 10));
      expect(r.none, q).toMatch(/^今天财神在/);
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
