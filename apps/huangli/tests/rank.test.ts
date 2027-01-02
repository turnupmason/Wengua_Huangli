/** 最吉、最凶与理由：按综合评级（1.13.0 起；1.14.0 六票合看，D-0010）挑排第一、排最后的日子。日期为 2026-12 实算。 */
import { eventMonth } from '../server/almanac';
import { bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { tierTrace } from '../src/domain/plain';
import { EVENT_LIST, compareZonghe, isGood } from '../src/domain/almanacShared';

describe('最吉、最凶（诸书综合）', () => {
  it('出行：最吉 17 日（六票都说宜；18 日五票说宜，但逢归忌，1.26.0 起降一等成次吉）；最凶 31 日（五票说忌，董公未点名出行不计；协纪诸事不宜）', () => {
    const r = rankMonth(eventMonth('2026-12', 'chuxing').days);
    expect(r.best.map((d) => d.date)).toEqual(['2026-12-17']);
    // 第六轮 F-20（D-0023 第 9 点）：12/17 乙丑斗宿是伏断，值日宿不再当吉利理由
    expect(bestWhy(r.best[0])).toBe('「上吉」：可以办，很好，说到的 6 部古书都说可以；这天是黄道日。') // 1.43.0：《臞仙》宁日也算一票 // 1.28.0（D-0024 第 2 点）：《董公》细判点名出行，记一票 // 第四轮 F-55：第一句说人话; // 最吉日不列黑道、牛宿不吉（AI 用户 u4）
    // 1.34.0（D-0031）：同为大凶时说忌的旧书讲究多的排后（排序键第二项），13 日（4 部说忌、2 条讲究）排到 31 日（5 部说忌、1 条）后面成了最凶；31 日的说法照查
    // D-0037 Q3：12/22 逢横天伏断（《禽星易见》点名出行忌），同为大凶再排后一位，成了最凶（原 12-13）
    expect(r.worst.map((d) => d.date)).toEqual(['2026-12-22']);
    expect(r.worst[0].zonghe?.back).toContain('横天伏断（书上点名忌这件事）');
    const d31 = eventMonth('2026-12', 'chuxing').days.find((d) => d.date === '2026-12-31')!;
    expect(worstWhy(d31)).toMatch(/^「大凶」：说到的 5 部古书都说不宜；《协纪辨方书》写明这天「诸事不宜」[；。]/); // 1.21.0 青龙起例：31 日为黄道，不再列黑道
    expect(worstWhy(d31)).toContain('《玉匣记》说不宜：这天是月忌日（每月初五、十四、廿三），古书说诸事不宜。');
    // D-0022 第 3 点：出行逢往亡、归忌降一等
    const d18 = eventMonth('2026-12', 'chuxing').days.find((d) => d.date === '2026-12-18')!;
    expect(d18.zonghe!.tier).toBe('次吉');
    expect(tierTrace(d18).text).toContain('逢归忌（《协纪》忌远回、归家），降一等成「次吉」' /* fix16 B3-11 */);
  });
  it('最吉就是综合排序第一（与候选列表同序），最凶是最后', () => {
    const days = eventMonth('2026-12', 'banjia').days;
    const good = days.filter(isGood).sort(compareZonghe);
    const r = rankMonth(days);
    expect(r.best[0].date).toBe(good[0].date);
    const bad = days.filter((d) => !isGood(d)).sort(compareZonghe);
    expect(r.worst.map((d) => d.date)).toContain(bad[bad.length - 1].date);
  });
  it('所有事项（婚嫁带一对生肖）都排得出最吉或最凶，且都有理由', () => {
    for (const e of EVENT_LIST) {
      const r = rankMonth(eventMonth('2026-12', e.id, e.id === 'jiaqu' ? { bride: '子', groom: '午' } : undefined).days);
      expect(r.best.length + r.worst.length).toBeGreaterThan(0);
      for (const d of r.best) expect(bestWhy(d)).toMatch(/^「/);
      for (const d of r.worst) expect(worstWhy(d)).toMatch(/^「/);
    }
  });
});
