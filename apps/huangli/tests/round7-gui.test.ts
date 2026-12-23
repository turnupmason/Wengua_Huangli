/** 第五轮收尾 gui 组：待核实条目里能直接改的说法（不改等级）。 */
import { eventMonth } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { bjLocal, jieLocalDay } from '../src/domain/almanacShared';
import { jiaojieOf } from '../src/domain/jiaojie';
import { tierTrace } from '../src/domain/plain';

describe('O-03 y2：海外交节那句按当地日子说', () => {
  it('当地前一天就交了：这天整天在交节以后', () => {
    const s = bjLocal(jiaojieOf('2026-12-07'), '2026-12-07', 'America/New_York');
    expect(jieLocalDay(s, '2026-12-07')).toBe('当地 12月6日 21:53（北京时间 12月7日 10:53）交大雪：当地这一整天都在交节以后，按节气算十一月') // 第九轮 iOS 终版：北京已是另一天，写日期 // 补做2（x17-T2）：先当地后北京;
  });
  it('当地后一天才交：整天在交节以前；同一天的照旧', () => {
    expect(jieLocalDay('北京时间 23:40（当地 1月6日 0:40）交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月', '2027-01-05')).toBe(
      '北京时间 23:40（当地 1月6日 0:40）交小寒：这天照历书算十二月；当地的时辰都还在交节以前，按十一月排' /* 十七轮 r05-30-3：和顶上的「辛丑月」对得上 */,
    );
    const bj = jiaojieOf('2026-12-07');
    expect(jieLocalDay(bj, '2026-12-07')).toBe(bj);
    const london = bjLocal(bj, '2026-12-07', 'Europe/London');
    expect(jieLocalDay(london, '2026-12-07')).toBe(london);
  });
});

describe('F-55：已是上吉的，相合不再升也写出来', () => {
  it('满月酒 12/30：几部书已定上吉，三合不升，空亡降一等', () => {
    const d = eventMonth('2026-12', 'manyue', undefined, { gz: '丙午' }).days.find((x) => x.date === '2026-12-30')!;
    expect(d.zonghe!.tier).toBe('次吉');
    const t = tierTrace(d);
    expect(t.exact).toBe(true);
    // 规则组 F-21：「很合：……，但已经是上吉，不再往上升」与降等分两步（分享里不写前一步，见 round9-jt-pick A-10）
    expect(t.steps).toHaveLength(2);
    expect(t.steps[0]).toMatch(/不再往上升/);
    expect(t.steps[1]).toMatch(/降一等成「次吉」$/);
  });
});

describe('F-103：《臞仙》因河魁不表态，别家说宜仍大吉，写明两说', () => {
  it('2027-03-06 坟坐午山安葬巳时', () => {
    const h = shichenOf('2027-03-06', 'anzang', { fen: '午' }).hours.find((x) => x.zhi === '巳')!;
    expect(h.verdict).toBe('大吉');
    expect(h.bad.join()).toContain('河魁');
    expect(h.notes.join()).toMatch(/逢河魁；《鳌头》说和黄道、贵人同到仍可用，《协纪》《鳌头》《宗镜》说宜、没有书说忌，所以仍算大吉/) // 1.38.0 第 11 条;
  });
});
