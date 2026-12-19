/**
 * 推算「大门与水路方位」：表由 docs/sources/data/B091-xfs-*.json 生成（生成脚本自检过书页定例）；这里核书中正反例与几条不变式。
 */
import { describe, expect, it } from 'vitest';
import { menshui, jianOptions, guaOf, menMain } from '../src/domain/menshui';

describe('大门与水路方位', () => {
  it('辅星卦（向上起辅）：艮山坤向午壬寅戌水是贪狼，吉；浦江张宅甲山庚向戌乾水是禄存，凶', () => {
    const a = menshui('艮').fuxing.find((x) => x.fang.includes('午'))!;
    expect([a.star, a.good]).toEqual(['贪狼', true]);
    const b = menshui('甲').fuxing.find((x) => x.fang.includes('乾'))!;
    expect([b.star, b.good]).toEqual(['禄存', false]);
    // 每个向：八方覆盖二十四山各一次，合局四卦
    for (const s of '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥') {
      const m = menshui(s);
      expect(m.fuxing.map((x) => x.fang).join('').split('').sort().join('')).toBe([...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'].sort().join(''));
      expect(m.fuxing.filter((x) => x.good)).toHaveLength(4);
    }
  });
  it('黄泉：甲山庚向忌坤（四路黄泉）；坤山艮向四维反过来忌甲癸', () => {
    expect(menshui('甲').huangquan.silu).toBe('坤');
    expect(menshui('坤').huangquan.silu).toBe('甲癸');
    expect(menshui('子').huangquan.j8?.[2]).toContain('巽');
    // 白虎黄泉：坐庚（震卦）忌申方开门；向甲（乾卦）忌丁未方放水
    expect([menshui('庚').huangquan.baihu, menshui('庚').baihuXiang]).toEqual(['申', '丁未']);
  });
  it('八煞：《永吉》只论八个正卦山；子山三说都是辰（又戌）；乙山《永吉》不论', () => {
    expect(menshui('子').basha.yongji).toBe('辰（又戌）');
    expect(menshui('乙').basha.yongji).toBeNull();
    expect(menshui('乙').basha.najia).toBe('卯');
  });
  it('兼向：乙兼辰可兼，乙兼卯犯八煞', () => {
    expect(jianOptions('乙')).toEqual(['卯', '辰']);
    expect(menshui('乙', '辰').jian).toEqual({ with: '辰', ok: true, sha: false });
    expect(menshui('乙', '卯').jian).toEqual({ with: '卯', ok: false, sha: true });
    expect(menshui('乙', '子').jian).toBeUndefined();
  });
  it('五鬼运财：辛龙甲向坤门路（坐庚向甲）；巽龙乾向坤方门路；没选来龙时按向倒查', () => {
    const a = menshui('庚', undefined, '辛');
    expect(a.wugui.linmen).toBe(true);
    expect(a.wugui.men).toContain('坤');
    expect(guaOf('巽')).toBe('巽');
    expect(menshui('巽', undefined, '巽').wugui).toMatchObject({ linmen: true, men: '坤乙' });
    expect(menshui('庚', undefined, '子').wugui.linmen).toBe(false);
    const c = menshui('庚');
    expect(c.wugui.linmen).toBe(true);
    expect(c.wugui.needLong).toBe('巽辛');
  });
  it('页面主说：黄泉取点名最多的；八煞按纳甲；吉水去掉相冲的', () => {
    expect(menMain(menshui('子'))).toEqual({ hq: ['巽', '坤'], sha: ['辰', '戌'], good: [...'壬子癸寅甲乙午申乾'] });
    // 第八轮 D-0035 F35：按书计票，《永吉通书》两处只算一票；坐乾《罗经解定》《铅弹子》都说乙、丙（原断言辰、巳是《永吉》两处算两票）
    expect(menMain(menshui('乾')).hq).toEqual(['乙', '丙']);
    expect(menMain(menshui('辰')).hq).toEqual(['坤', '乾']); // 两说各一，并列
    expect(menMain(menshui('壬')).hq).toEqual(['巽']); // 卷八「黄泉宜巽」不算
    for (const s of '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥') {
      const m = menMain(menshui(s));
      expect(m.hq.length * m.sha.length * m.good.length).toBeGreaterThan(0);
      expect(m.good.some((c) => m.hq.includes(c) || m.sha.includes(c))).toBe(false);
    }
  });
  it('坐山不对就报错', () => expect(() => menshui('东')).toThrow());
});
