/**
 * 选事分组（界面）：除「常用」外各组合起来恰好覆盖全部事项，每项只归一组；「常用」里的事都真实存在。
 */
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS } from '../src/domain/almanacShared';

describe('选事分组', () => {
  const all = EVENT_LIST.map((e) => e.id).filter((id) => !HIDDEN_EVENTS.includes(id)).sort();
  it('除「常用」外，每个事项（不显示的牛马羊四项除外）恰好在一个分组里', () => {
    const rest = EVENT_GROUPS.filter((g) => g.label !== '常用').flatMap((g) => g.ids);
    expect([...rest].sort()).toEqual(all);
    expect(new Set(rest).size).toBe(rest.length);
  });
  it('「常用」是第一组，且只含已有事项', () => {
    expect(EVENT_GROUPS[0].label).toBe('常用');
    for (const id of EVENT_GROUPS[0].ids) expect(all).toContain(id);
  });
  it('每组不超过 12 个，手机四列最多三行', () => {
    for (const g of EVENT_GROUPS) expect(g.ids.length).toBeLessThanOrEqual(12);
  });
});
