/** 本月最吉、最凶（只排先后，不改判定）。日期为 2026-12 实算。 */
import { eventMonth } from '../server/almanac';
import { bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { EVENT_LIST } from '../src/domain/almanacShared';

describe('本月最吉、最凶', () => {
  it('出行：最吉为上吉、无别书所忌的 7 日与 19 日并列；最凶为犯月忌、月破的 22 日', () => {
    const r = rankMonth(eventMonth('2026-12', 'chuxing').days);
    expect(r.best.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-19']);
    expect(bestWhy(r.best[0])).toBe('上吉；乙卯日在《出行通用吉日》之列；九星值人专，能解诸凶；没有别书所忌，只需留意黑道日');
    // 5 日理由更多，但有归忌（别书所忌）；26 日无黑道，但有往亡：都排在后面
    expect(r.worst.map((d) => d.date)).toEqual(['2026-12-22']);
    expect(worstWhy(r.worst[0])).toBe('犯月忌日；月破（破日）；破日，出行通用吉日所忌');
    // 为什么不是其他日子：排在后面的 3 天各说输在哪一条
    expect(r.behind).toEqual([
      { date: '2026-12-26', why: '有往亡日（别的古书对这件事所忌）' },
      { date: '2026-12-05', why: '有归忌日（别的古书对这件事所忌）' },
      { date: '2026-12-18', why: '有归忌日（别的古书对这件事所忌）' },
    ]);
  });
  it('搬家：只有一个吉日以上时也能排；忌日并列者都列出', () => {
    const r = rankMonth(eventMonth('2026-12', 'banjia').days);
    expect(r.best.map((d) => d.date)).toEqual(['2026-12-08']); // 吉、无任何留意，胜过有归忌（四书忌入宅）的上吉 5、18 日
    expect(bestWhy(r.best[0])).toBe('吉；丙辰日在《入宅移居吉日》之列；没有需要留意的');
    expect(r.worst.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-10']);
  });
  it('没有宜办的日子时最吉为空', () => {
    expect(rankMonth([{ date: '2026-12-01', level: '忌', reasons: [], cautions: [], ji: ['x'], lunarLabel: '', ganzhi: '', jianchu: '' }]).best).toEqual([]);
  });
  it('所有事项（婚嫁带一对生肖）都排得出最吉或最凶，且都有理由', () => {
    for (const e of EVENT_LIST) {
      const r = rankMonth(eventMonth('2026-12', e.id, e.id === 'jiaqu' ? { bride: '子', groom: '午' } : undefined).days);
      expect(r.best.length + r.worst.length).toBeGreaterThan(0);
      for (const d of r.best) expect(bestWhy(d).length).toBeGreaterThan(4);
      for (const d of r.worst) expect(worstWhy(d).startsWith('犯')).toBe(true);
    }
  });
});
