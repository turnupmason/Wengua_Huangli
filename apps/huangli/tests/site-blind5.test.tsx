import { describe, expect, it } from 'vitest';
import { eventMonth, suiPoOf } from '../server/almanac';
import { TU_WANG, isTuWang } from '../server/yuxiaji';
import { compareZonghe, tierOf, type EventId } from '../src/domain/almanacShared';
import { zeriPage } from '../server/zeri';

const first = (ev: EventId, m: string) => [...eventMonth(m, ev).days].sort(compareZonghe)[0];
/** 官网第二十五轮盲审：同级里先给没忌讳的；逢上的写明，等级不变。 */
describe('同级排后：岁破、土王用事', () => {
  it('同级里有不逢岁破的，不先写逢岁破的', () => {
    for (const [ev, m] of [['xiuchu', '2027-02'], ['zhuangxiu', '2027-06'], ['zuoce', '2027-06'], ['chuhuo', '2027-10']] as [EventId, string][]) expect(suiPoOf(ev, first(ev, m).date), `${ev} ${m}`).toBe(false);
  });
  it('《协纪》点名忌的事，逢土王用事都说一声、同级排后，不改等级', () => {
    for (const ev of Object.keys(TU_WANG) as EventId[]) for (const d of eventMonth('2027-01', ev).days) {
      expect(!!d.cautions.some((c) => c.includes(`《协纪辨方书》说忌${TU_WANG[ev]}`)), `${ev} ${d.date}`).toBe(isTuWang(d.date));
      expect(!!d.zonghe!.back?.some((x) => x.startsWith('土王用事')), `${ev} ${d.date}`).toBe(isTuWang(d.date));
    }
    expect(tierOf(eventMonth('2027-01', 'zaizhong').days.find((d) => d.date === '2027-01-29')!)).toBe('上吉');
  });
  it('没单独立规则的事不带', () => expect(eventMonth('2027-01', 'chuxing').days.some((d) => d.cautions.some((c) => c.includes('土王用事')))).toBe(false));
  it('事项页规则写明岁破', () => expect(zeriPage('/zeri/xiuchu', false, new Date('2026-12-31T04:00:00Z')).html).not.toContain('清明、过年和民间忌讳'));
});

describe('第二十五轮：头几位问到的', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('两人属相相冲：结婚、领证、订婚页都答，目录搜得到', () => {
    for (const p of ['jiaqu', 'lingzheng/2027-02', 'dinghun']) expect(html(p), p).toContain('id="chong"');
    expect(html('')).toContain('兔鸡相冲');
  });
  it('订婚全年表每行写冲谁', () => expect(html('dinghun').match(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g)!.length).toBeGreaterThanOrEqual(11));
  it('拆旧和室内装修分得清；元旦约不到人的给上班日', () => {
    expect(html('chaiwu')).toContain('href="/huangli/zeri/zhuangxiu">室内装修</a>');
    expect(html('chaiwu')).toMatch(/约不到人的看/);
  });
});
