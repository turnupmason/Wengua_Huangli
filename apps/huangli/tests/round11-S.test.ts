import { describe, expect, it } from 'vitest';
import { crisisText, isCrisis } from '../src/domain/qiuzhu';

describe('第十一轮 S 组：轻生一类的话（r28-3）', () => {
  it('认得出，繁体也认', () => {
    for (const q of ['自杀', '自殺', '不想活', '不想活了', '活不下去了', '想死', '我想死了', '轻生', '活着没意思', '割腕', '想跳楼', '梦见自己自杀', '结束生命', '还不如死了'])
      expect(isCrisis(q), q).toBe(true);
  });
  it('平常话不误认', () => {
    for (const q of ['想死你了', '想死我了', '不想活动', '跳楼价', '搬家', '累死了', '死机', '去世', '手术', '结束生意', '求死党帮忙'])
      expect(isCrisis(q), q).toBe(false);
  });
  it('电话按地区给，认不出的只写当地急救电话', () => {
    expect(crisisText('cn').tel.map((t) => t.tel)).toEqual(['12356', '120', '110']);
    expect(crisisText('us').tel.map((t) => t.tel)).toEqual(['988', '911']);
    for (const r of ['', 'hk', 'my'] as const) { expect(crisisText(r).tel).toEqual([]); expect(crisisText(r).danger).toContain('当地急救电话'); }
  });
});
