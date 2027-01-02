/**
 * 规则集 1.34.0（D-0031，R-YXJ-1X0-001）：只提醒的旧书讲究放进结论——说忌的每条同级排后、两条以上降一等；说吉的排前；纯说明不进结论。
 */
import { describe, expect, it } from 'vitest';
import { TIP_DOWN, tipKind, tipName, tipSay, tipOnly } from '../src/domain/almanacShared';
import { eventMonth, judgeAs } from '../server/almanac';
import { beforeJieOf } from '../server/zonghe';
import { dayFacts, jieInHours, judge, oldMonthFacts } from '../server/yuxiaji';
import { tierTrace } from '../src/domain/plain';


describe('认法', () => {
  it('说忌、说吉、纯说明、不是只提醒的', () => {
    expect(tipKind('这天是建日：旧书说建日、破日诸事不宜，只提醒')).toBe('J');
    expect(tipKind('《剋择讲义》：这天逢天贼日：书说用丙日丙时、明星时或娄金狗时可制，只提醒（等级不变）')).toBe('J');
    expect(tipKind('这天的天干在这个月处于「死」（日干休囚）：有的书说动工、安葬宜日干旺相，只提醒')).toBe('J');
    expect(tipKind('这天的天干当令（日干旺相）：《造命宗镜集》说动工、安葬日干旺相为好，只提醒')).toBe('G');
    expect(tipKind('天贼日：这里照通书的排法；《协纪辨方书》《星历考原》另有一种排法，两说的日子不全相同，只说明')).toBe('S');
    expect(tipKind('送亲的人：按新娘的生肖（属鼠）算，属蛇、鸡、牛的不去送亲，只提醒')).toBe(null);
    expect(tipKind('往亡日：《协纪辨方书》《剋择讲义》均忌嫁娶；《玉匣记》不忌，合看降一等')).toBe(null);
    expect(tipKind('紫白到坐山（坎宫）：本月三碧退气。……同等的日子排在后面，等级不变')).toBe(null);
  });
  it('显示去掉「只提醒、等级不变」，纯说明照旧；短名', () => {
    const s = tipSay('《剋择讲义》：这天逢天贼日：书说用丙日丙时、明星时或娄金狗时可制，只提醒（等级不变）');
    expect(s).not.toMatch(/只提醒|等级不变/);
    expect(s.endsWith('可制')).toBe(true);
    const t = '天贼日：这里照通书的排法；另有一种排法，只说明';
    expect(tipSay(t)).toBe(t);
    expect(tipName('《剋择讲义》：这天逢地贼日，书说可以制化，只提醒（等级不变）')).toBe('地贼日');
    expect(tipName('这天的天干在这个月处于「囚」（日干休囚）：有的书说……只提醒')).toBe('日干休囚');
    expect(tipName('《剋择讲义》：这天逢朱雀中、离别日，书说可以制化或只是两书说法相反，只提醒（等级不变）')).toBe('朱雀中和离别日');
    expect(tipName('只提醒：日支申冲妻子本命寅')).toBe('');
    expect(tipName('不动工只提醒：房子坐向（子山）今年逢岁破')).toBe('');
  });
});

describe('放进结论（2025–2026 搬家、开业、安葬逐日）', () => {
  const evs = ['banjia', 'kaiye', 'anzang'] as const;
  const months = ['2025-01', '2025-06', '2026-03', '2026-11'];
  it('说忌两条以上的降一等并写明理由；不到两条的不因此降', () => {
    let hit = 0;
    for (const ev of evs) for (const mo of months) for (const d of (eventMonth(mo, ev) as any).days) {
      const nJ = judgeAs(ev, d.date).cautions.filter((c) => tipKind(c) === 'J').length;
      const said = (d.zonghe.why as string[]).some((w) => /^另有 \d+ 条旧书讲究说这天不宜/.test(w));
      if (said) { hit++; expect(nJ, `${ev} ${d.date}`).toBeGreaterThanOrEqual(TIP_DOWN); }
      if (nJ < TIP_DOWN) expect(said, `${ev} ${d.date}`).toBe(false);
    }
    expect(hit).toBeGreaterThan(5);
  });
  it('排序键第二项＝说吉条数 − 说忌条数；同级同前项时说忌多的排后', () => {
    for (const ev of evs) for (const d of (eventMonth('2025-06', ev) as any).days) {
      const cs = judgeAs(ev, d.date).cautions;
      expect(d.zonghe.key[1], `${ev} ${d.date}`).toBe(cs.filter((c) => tipKind(c) === 'G').length - cs.filter((c) => tipKind(c) === 'J').length);
    }
  });
  // 1.40.0（D-0035 F03 B，R-YXJ-2D0-002）：搬家不动土，叠讲究只排序不降等；动土的事照旧降（破土动工 2027-01-14 见 rule-1400）
  // 1.43.0 换例：原例 2025-01-09 是「天宁」，《臞仙》改算一票宜，成了上吉
  it('边界例：2026-04-22 搬家入宅（天贼日、入宅周堂值亡）1.34.0 次吉→平；1.40.0 起回到次吉、排序照旧算说忌条数', () => {
    const d = (eventMonth('2026-04', 'banjia') as any).days.find((x: any) => x.date === '2026-04-22');
    expect(d.zonghe.tier).toBe('次吉');
    expect(d.zonghe.why.join('；')).not.toMatch(/另有 \d+ 条旧书讲究/);
    expect(d.zonghe.key[1]).toBeLessThanOrEqual(-2);
    expect(d.cautions.filter(tipOnly).length).toBeGreaterThanOrEqual(2);
  });
});

describe('2026-12-15 定的三处与补做（D-0031 追加）', () => {
  it('冲家人本命、冲房子坐向是「我家」那一层（各有只提醒的裁决），不算旧书讲究', () => {
    expect(tipKind('只提醒：日支申冲妻子本命寅')).toBe(null);
    expect(tipKind('只提醒：日支申冲主祭的人本命寅（甲寅命与日柱庚申天克地冲）')).toBe(null);
    expect(tipKind('只提醒：当日子日冲房子坐向（午山）')).toBe(null);
    expect(tipKind('《剋择讲义》：这天逢地贼日，书说可以制化，只提醒（等级不变）')).toBe('J');
  });
  it('升降一句：叠讲究那一等放最后说（服务器也是最后降）', () => {
    for (const ev of ['banjia', 'kaiye', 'anchuang'] as const) for (const d of (eventMonth('2027-03', ev) as any).days) {
      const st = tierTrace(d).steps;
      const i = st.findIndex((s) => s.startsWith('另有'));
      if (i >= 0) expect(i, `${ev} ${d.date}`).toBe(st.length - 1);
    }
  });
  it('交节前按上个月重判也叠讲究（日课定在交节前的时辰用这一份）', () => {
    let hit = 0;
    for (let m = 1; m <= 12; m++) for (const ev of ['banjia', 'kaiye', 'dongtu', 'anchuang'] as const) {
      const mo = `2027-${String(m).padStart(2, '0')}`;
      for (const d of (eventMonth(mo, ev) as any).days) {
        if (!jieInHours(d.date)) continue;
        const old = beforeJieOf(d.date, ev)?.old;
        if (!old) continue;
        const nJ = [...judge(ev, d.date, undefined, oldMonthFacts(dayFacts(d.date), jieInHours(d.date)!.name)).cautions, ...(old.zonghe.xz?.notes ?? [])].filter((c) => tipKind(c) === 'J').length;
        const said = old.zonghe.why.some((w: string) => w.startsWith('另有'));
        if (said) { hit++; expect(nJ, `${ev} ${d.date}`).toBeGreaterThanOrEqual(TIP_DOWN); }
        else if (!['凶', '大凶'].includes(old.zonghe.tier)) expect(nJ, `${ev} ${d.date}`).toBeLessThan(TIP_DOWN); // 已是凶的不再往下降
      }
    }
    expect(hit).toBeGreaterThan(0);
  });
});
