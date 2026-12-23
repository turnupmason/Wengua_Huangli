/** 第六轮回归后修复（规则组第二轮）：A-03 规则、C-08 排序、F 区说法与新发现（逐日、逐句断言）。 */
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { shichenOf } from '../server/shichen';
import { baishiJi, dayFacts } from '../server/yuxiaji';
import { YUEJI_YI } from '../server/zonghe';
import { noHourDay, tierOf, tuiYiBu, type EventId } from '../src/domain/almanacShared';
import { dayScope, plainCaution } from '../src/domain/plain';
import { noCandWhy } from '../src/domain/pro';
import { RANK_RULE, bestCaution, bestWhy, rankMonth, worstWhy } from '../src/domain/rank';
import { detailCautions, heedItems, hoursLine } from '../src/domain/share';
import { verdictOf } from '../src/ui/common';

const days = (m: string, e: EventId, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(m, e, undefined, zhu).days;
const MONTHS = ['2026-12', '2027-01', '2027-02', '2027-03'];
const names = (d: string) => baishiJi(dayFacts(d)).map((w) => w.name);
const RULE: Partial<Record<EventId, EventId>> = { titai: 'titou', manyue: 'yanke' };

describe('A-03：月忌日卷十所宜十事、杨公忌日常小事（2026-12 到 2027-03 逐日）', () => {
  it('月忌日（不逢月破）：《协纪》只写诸事不宜的，十事这一票按卷十算说可以，不定大凶；逢月破的照月破', () => {
    let seen = 0;
    for (const m of MONTHS)
      for (const e of [...YUEJI_YI, 'titai', 'manyue'] as EventId[])
        for (const d of days(m, e)) {
          const ns = names(d.date);
          if (!ns.includes('月忌日')) continue;
          const xj = duizhaoOf(d.date, RULE[e] ?? e).books.find((b) => b.id === 'xieji')!;
          if (ns.some((n) => n.startsWith('月破'))) expect(tierOf(d), `${e} ${d.date} 月破`).toBe('大凶');
          else {
            seen++;
            expect(xj.hits.includes('诸事不宜'), `${e} ${d.date}`).toBe(false);
            expect(d.zonghe!.dengdi, `${e} ${d.date}`).not.toBe('下下');
            expect(d.zonghe!.why).toContain('月忌日：《协纪辨方书》卷十说月忌日宜这件事，不算忌（只提醒）');
          }
        }
    expect(seen).toBeGreaterThan(50);
  });
  it('样例：理发、剃胎头 2026-12-31 大凶→平；2026-12-22、2027-02-10（月破）仍大凶', () => {
    const t = (e: EventId, d: string) => tierOf(days(d.slice(0, 7), e).find((x) => x.date === d)!);
    // 1.31.0（D-0027 第 1 条）：这天又是受死日——《剋择讲义》整容剃头表与《鳌头》卷三剃头篇同说，理发、剃胎头不能用（封顶凶）；月忌仍不算（否则是大凶）
    expect(t('titou', '2026-12-31')).toBe('凶');
    expect(t('titai', '2026-12-31')).toBe('凶');
    expect(t('titou', '2026-12-22')).toBe('大凶');
    expect(t('titai', '2027-02-10')).toBe('大凶');
  });
  it('杨公忌：理发、洗浴、看病、考试、剃胎头不降等，只提醒', () => {
    let seen = 0;
    for (const m of MONTHS)
      for (const e of ['titou', 'muyu', 'qiuyi', 'kaoshi', 'titai'] as EventId[])
        for (const d of days(m, e)) {
          if (!names(d.date).includes('杨公忌日')) continue;
          seen++;
          expect(d.zonghe!.why.some((w) => w.startsWith('杨公忌日，降一等')), `${e} ${d.date}`).toBe(false);
          expect(d.zonghe!.why).toContain('杨公忌日：只管大事，这件事不降等（只提醒）');
        }
    expect(seen).toBe(25); // 5 个杨公忌日 × 5 件事
    expect(tierOf(days('2026-12', 'qiuyi').find((x) => x.date === '2026-12-29')!)).toBe('上吉');
  });
  it('页面：「这一天本身怎么样」小事不说「已按老规矩降一等」；最该避开的一天不列不算的月忌、不接「照常可以办」', () => {
    expect(dayScope('黄道', '除', ['杨公忌日'], '天德', false)).toContain('这件事是小事，不降等');
    expect(dayScope('黄道', '除', ['杨公忌日'], '天德', false)).not.toContain('已按老规矩降一等');
    for (const m of MONTHS)
      for (const w of rankMonth(days(m, 'titou')).worst) {
        expect(worstWhy(w)).not.toContain('照常可以办');
        if (w.zonghe!.why.some((x) => x.startsWith('月忌日：'))) expect(worstWhy(w)).not.toContain('月忌日（每月初五');
      }
  });
});

describe('C-08、A-33、新发现 3：时段里没有能用时辰的「平」不当好日子', () => {
  const w2 = { gz: '甲戌', nv: '丙子' };
  it('室内装修 2027-03-09（阿峰家）白天没有能用的时辰：不当相对好一点、不进可以考虑', () => {
    // 1.30.0（D-0026 第 1 条，R-YXJ-1T0-001）：室内装修改按《剋择讲义》修宅表，原样例 2027-01-11 逢火星（《鳌头》同说）不能用、成凶，改用同情形的 3 月 9 日
    expect(tierOf(days('2027-01', 'zhuangxiu', w2).find((d) => d.date === '2027-01-11')!)).toBe('凶');
    const ds = days('2027-03', 'zhuangxiu', w2);
    const d11 = ds.find((d) => d.date === '2027-03-09')!;
    expect(tierOf(d11)).toBe('平');
    expect(noHourDay(d11)).toBe(true);
    expect(rankMonth(ds).best.map((d) => d.date)).not.toContain('2027-03-09');
    expect(verdictOf(d11)).toBe('但白天没有合适的时辰：约好了的照常办，没约的另挑一天');
    // 1.34.0（D-0031）：不填资料的 1/5 另有两条说忌的旧书讲究降成凶，改看同样白天没时辰的 2027-11-08
    expect(verdictOf(days('2027-11', 'zhuangxiu').find((d) => d.date === '2027-11-08')!)).toMatch(/^但这件事的时段里没有能用的时辰/);
  });
  it('退一步不推时段里没有能用时辰的（坟坐子山 2027-01 不首推 1/5）', () => {
    const t = tuiYiBu(days('2027-01', 'anzang', { fen: '子' }), true);
    expect(t.length).toBeGreaterThan(0);
    expect(t.every((d) => !noHourDay(d))).toBe(true);
    expect(t[0].date).not.toBe('2027-01-05');
  });
  it('分享的时辰不写页面标「不推荐」的（逢旬空等）', () => {
    const h = [{ zhi: '辰', verdict: '吉', range: '07–09', bad: ['旬中空亡（本事所忌）'] }, { zhi: '丑', verdict: '大吉', range: '01–03' }] as never;
    expect(hoursLine(h, undefined, '辰巳午未申酉')).not.toContain('辰时');
  });
});

describe('F 区与新发现：同一结论只说一次', () => {
  it('F-01、新发现 1：降了一等的往亡、归忌，最吉卡第一句说，「要留意」不再说', () => {
    const d = days('2026-12', 'chuxing').find((x) => x.date === '2026-12-18')!;
    expect(`${bestWhy(d)}${bestCaution(d)}`.match(/降一等|降了一等/g)?.length).toBe(1);
    const b = days('2026-12', 'banjia', { gz: '壬寅', nv: '甲辰' }).find((x) => x.date === '2026-12-26')!;
    expect(bestCaution(b)).not.toMatch(/已降一等/);
  });
  it('新发现 2：已经是凶的，「留意」不说「已降一等」', () => {
    for (const ds of ['2027-01-09', '2027-01-10']) {
      const d = days('2027-01', 'banjia').find((x) => x.date === ds)!;
      if (['凶', '大凶'].includes(tierOf(d))) expect(detailCautions(d, 'banjia').map((c) => c.text).join('；'), ds).not.toContain('已降一等');
    }
  });
  it('F-31：「怎么比出来的」按 1.27.0：归忌、往亡已直接降一等，不在排后里', () => {
    const t = RANK_RULE.join('');
    expect(t).not.toContain('搬家逢忌回家的日子（归忌），交节当天');
    // 合并杂项组 L-11 后术语先说白话：意思不变，往亡、归忌前面先有白话
    expect(t).toMatch(/出行、搬家碰上[^；]*（往亡、气往亡）[^；]*（归忌），嫁娶碰上往亡、气往亡的，已直接降一等/);
  });
  it('F-22：安葬日冲的原话按 1.27.0 第 6 点；葬事时辰叫过世的人', () => {
    const d = days('2026-12', 'anzang').find((x) => x.date === '2026-12-12')!;
    const c = d.cautions.find((x) => x.startsWith('日冲属'))!;
    expect(c).toContain('过世的人属虎的降一等，属虎的孝子只提醒');
    expect(plainCaution(c)).toContain('属虎的孝子当天留意即可');
    const notes = shichenOf('2026-12-12', 'anzang', { wang: '戊寅', gz: '戊寅' }).hours.flatMap((h) => h.notes ?? []).join();
    expect(notes).not.toContain('属虎的家人');
  });
  it('F-29、F-83：出日课 0 天说明同一个开头只说一次；往后找到的日子在立春以后的不说「换年后再看」', () => {
    const t = noCandWhy(days('2026-12', 'anzang', { fen: '子' }), '2026-12-01', { type: 'zaozang', grave: true, shan: '子', later: '2028-03-12' });
    expect(t.match(/坟坐子山，/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(t).not.toContain('换年后再看');
  });
  it('新发现 9：一个人的分享不说「家里人」', () => {
    const d = days('2026-12', 'titou', { gz: '庚午' }).find((x) => x.date === '2026-12-17')!;
    expect(heedItems(d, [], { single: true, fam: '我' }).map((x) => x.text).join()).not.toContain('家里人');
  });
});
