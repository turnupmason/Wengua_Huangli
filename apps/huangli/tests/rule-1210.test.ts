/** 1.21.0（D-0019 规则类第 1–7 条，R-YXJ-1K0-001）：正反边界例，日期均为实算。 */
import { Solar } from 'lunar-javascript';
import PEIHUN from '../../../docs/sources/data/B080-peihun.json';
import { eventMonth, leafOf, monthCells } from '../server/almanac';
import { shichenOf, wubuyu } from '../server/shichen';
import { xiangzhuOf } from '../server/xiangzhu';
import { coupleChecks, dayFacts, dayHuangHei, judge, marriageYear, yxjHuangHei, type DayFacts } from '../server/yuxiaji';
import { hunXiongYears } from '../src/domain/calendarShare';
import { zongheOf } from '../server/zonghe';
import { hourSay } from '../src/domain/hourSay';
import { plainXz, plainZonghe } from '../src/domain/plain';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const z = (d: string, e: Parameters<typeof judge>[0], zhu?: object) => zongheOf(d, e, judge(e, d).level, dayFacts(d), undefined, zhu as never);
const dayOf = (gz: string, from = '2026-12-01') => {
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.parse(`${from}T00:00:00Z`) + i * 86400_000).toISOString().slice(0, 10);
    if (dayFacts(d).ganzhi === gz) return d;
  }
  throw new Error(gz);
};

describe('第 1 条 黄黑道：撕页与排序用青龙起例，《玉匣记》专项仍按建除口诀', () => {
  it('2026-12-07 乙卯（子月）：玉堂黄道；建除口诀「平」日为黑道，只留在《玉匣记》判语里', () => {
    const f = dayFacts('2026-12-07');
    expect(dayHuangHei(f)).toEqual({ label: '黄道', shen: '玉堂' });
    expect(yxjHuangHei(f.jianchu).label).toBe('黑道');
    expect(leafOf('2026-12-07').huangHei).toBe('黄道');
    expect(monthCells('2026-12').find((c) => c.date === '2026-12-07')!.huangdao).toBe(true);
    expect(judge('banjia', '2026-12-07').cautions).toContain('黑道日'); // 专项不动
    expect(z('2026-12-07', 'chuxing').why.some((w) => w.startsWith('黄道'))).toBe(true);
  });
  it('反例：2026-12-08 丙辰是建除「定」日（口诀黄道），青龙起例为天牢黑道', () => {
    const f = dayFacts('2026-12-08');
    expect(yxjHuangHei(f.jianchu).label).toBe('黄道');
    expect(dayHuangHei(f)).toEqual({ label: '黑道', shen: '天牢' });
    expect(leafOf('2026-12-08').huangHei).toBe('黑道');
  });
  it('与 lunar-javascript 日黄黑道逐日一致（2026–2027，含交节日）', () => {
    for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2027, 11, 31); t += 86400_000) {
      const d = new Date(t).toISOString().slice(0, 10);
      const l = Solar.fromYmd(+d.slice(0, 4), +d.slice(5, 7), +d.slice(8)).getLunar();
      expect(dayHuangHei(dayFacts(d)).shen, d).toBe(l.getDayTianShen().replace('玄武', '元武'));
    }
  });
});

describe('第 2 条 杨公忌日降一等', () => {
  // 1.43.0 换例：原例 2026-12-01（十月廿三）是「天和」，《臞仙》不再算票，成了次吉→平
  it('2027-01-26（腊月十九，杨公忌）祈福：上吉降为次吉，白话写明并注《协纪》辨伪', () => {
    const r = z('2027-01-26', 'qifu');
    expect(r.base).toBe('上吉');
    expect(r.tier).toBe('次吉');
    expect(r.why).toContain('杨公忌日，降一等（《协纪辨方书》卷三十六说这是假托的，《诹吉便览》也说没有根据）');
    expect(plainZonghe(r).bad).toContain('这天逢杨公忌（老说法里一年十三天的凶日；《玉匣记》说诸事不宜，《协纪辨方书》《诹吉便览》认为不可靠），按老规矩降一等'); // 第五轮 F-09：一句说完
  });
  it('平降为凶，凶不再往下降；非杨公忌日不加这一句', () => {
    expect(z('2026-12-29', 'qiyue').tier).toBe('凶');
    expect(z('2026-12-02', 'qifu').why.join()).not.toContain('杨公忌');
    const days = eventMonth('2026-12', 'chuxing').days.filter((d) => d.date === '2026-12-01' || d.date === '2026-12-29');
    for (const d of days) expect(['凶', '大凶']).toContain(d.zonghe!.tier);
  });
});

describe('第 3 条 命重类夫妻都看', () => {
  const zhu = { gz: '庚午', nv: '庚申' };
  // 1.27.0（D-0023 第 5 点）：不主事的那一位被冲（天克地冲也一样）只提醒，不降等
  it('2027-04-17 丙寅：与妻子庚申天克地冲，只提醒（u1 的例子）', () => {
    const r = xiangzhuOf('2027-04-17', 'banjia', dayFacts('2027-04-17'), zhu);
    expect(r.veto.join()).not.toContain('女主人');
    expect(r.notes).toContain('只提醒：日支寅冲女主人本命申（庚申命与日柱丙寅天克地冲）');
    expect(plainXz(r.notes.find((x) => x.startsWith('只提醒：日支'))!)).toBe('这天和妻子的出生年正面相冲，当天留意即可') /* 第八轮 R5：不说「X不主事」（原断言「：妻子不主事，留意即可」） */;
  });
  it('只冲妻子生肖（戊寅日，戊不克庚）：只提醒，写明冲妻子', () => {
    const d = dayOf('戊寅');
    const r = xiangzhuOf(d, 'banjia', dayFacts(d), zhu);
    expect(r.veto).toEqual([]);
    expect(r.minor.join()).not.toContain('女主人');
    expect(plainXz('只提醒：日支寅冲女主人本命申')).toBe('这天冲妻子（属猴），当天留意即可'); // 第八轮 R5：不说「X不主事」（原断言「：妻子不主事，留意即可」）
  });
  it('单身只看本人；安床以女主人为主，丈夫被冲只提醒', () => {
    const d = dayOf('戊寅');
    expect(xiangzhuOf(d, 'banjia', dayFacts(d), { gz: '庚午' }).minor.join()).not.toContain('女主人');
    const jz = dayOf('甲子');
    const r = xiangzhuOf(jz, 'anchuang', dayFacts(jz), zhu);
    expect(r.veto.join()).not.toContain('事主');
    expect(r.notes.some((x) => x.startsWith('只提醒：日支子冲事主本命午'))).toBe(true);
  });
});

describe('第 4 条 时辰：时破最多算凶，五不遇降一等，时刑只提醒', () => {
  it('2026-12 每天：时破的时辰都不好过「凶」，一句话里说出「和这天相冲」', () => {
    for (let k = 1; k <= 31; k++) {
      const d = `2026-12-${String(k).padStart(2, '0')}`;
      const f = dayFacts(d);
      for (const [i, h] of shichenOf(d).hours.entries()) {
        if (ZHI[(i + 6) % 12] === f.zhi) {
          expect(['凶', '大凶'], `${d} ${h.zhi}`).toContain(h.verdict);
          expect(hourSay(h), `${d} ${h.zhi}`).toContain('和这天相冲');
        }
        if (wubuyu(f.gan, i)) expect(h.verdict, `${d} ${h.zhi}`).not.toBe('大吉');
        if (h.bad.some((x) => x.startsWith('时刑'))) expect(h.notes.some((x) => x.startsWith('时刑注意'))).toBe(true);
      }
    }
  });
});

describe('第 5 条 婚嫁：太岁冲本命、六害（1.21.0 各降一等；1.40.0 起只提醒）', () => {
  it('2026（午年）太岁冲属鼠新娘；2026-12-07 卯日与属龙新郎相害', () => {
    const r = coupleChecks(dayFacts('2026-12-07'), { bride: '子', groom: '辰' });
    // 1.40.0（D-0035 F01 组合 A）：太岁冲新人、六害改只提醒（tips），不再降等
    expect(r.tips).toContain('今年（午年）太岁冲新娘的生肖（属鼠，《选择求真》也这么说），只提醒（等级不变）');
    expect(r.tips).toContain('这天与新郎的生肖相害（卯辰六害，属龙），只提醒（等级不变）');
    expect(r.minor.join()).not.toMatch(/太岁冲|相害/);
  });
  it('反例：卯日对属狗是六合，不算害；2027（未年）不冲属鼠', () => {
    expect(coupleChecks(dayFacts('2026-12-07'), { bride: '丑', groom: '戌' }).tips.join()).not.toMatch(/相害|太岁冲/);
    expect(coupleChecks(dayFacts('2027-03-10'), { bride: '子', groom: '戌' }).tips.join()).not.toContain('太岁冲');
  });
});

describe('第 6 条 婚凶年、忌月与推算「八字合婚」同一套', () => {
  it('婚凶年与 B080 表一、《剋择讲义》逐支一致', () => {
    for (const s of ZHI) {
      const ys = hunXiongYears({ bride: s, groom: s });
      expect(ys[0].zhi, s).toBe(PEIHUN.hun_xiong_nian.female[s as '子']);
      expect(ys[1].zhi, s).toBe(PEIHUN.hun_xiong_nian.male[s as '子']);
      expect(ys[2].zhi, s).toBe(ZHI[(ZHI.indexOf(s) + 7) % 12]); // hehun.ts mx2
    }
  });
  it('忌月与合婚「适合出嫁的月份」同表（翁姑、父母、夫主、女身）', () => {
    for (const s of ZHI)
      for (let m = 1; m <= 12; m++) {
        const grp = Object.entries(PEIHUN.jiaqu_yue.groups).find(([k]) => k.includes(s))![1] as Record<string, number[]>;
        const bad = ['翁姑', '父母', '夫主', '女身'].some((k) => grp[k].includes(m));
        const f = { zhi: '?', yearZhi: '?', monthNo: m } as unknown as DayFacts;
        expect(coupleChecks(f, { bride: s, groom: '?' }).minor.some((x) => x.startsWith('这个月')), `${s} ${m}`).toBe(bad);
      }
  });
  it('n3：属龙男方禁婚年，选日子提醒与合婚都说酉年（2029），亥年（2031）注《剋择讲义》', () => {
    const c = { bride: '子', groom: '辰' };
    expect(marriageYear('酉', c)).toEqual(['男命禁婚年：酉年忌属龙的男方娶亲']);
    expect(marriageYear('亥', c)).toEqual(['男命禁婚年：亥年忌属龙的男方娶亲（《剋择讲义》）']);
    // 1.40.0 起婚凶年在 tips（只提醒）
    expect(coupleChecks(dayFacts('2029-05-01'), c).tips.join()).toContain('属龙的新郎不宜娶亲');
    expect(coupleChecks(dayFacts('2031-05-01'), c).tips.join()).toContain('《剋择讲义》');
    expect(coupleChecks(dayFacts('2030-05-01'), c).tips.join()).not.toContain('不宜娶亲');
  });
});

describe('第 7 条 造葬坐山：月家三煞不选；年克山家新安葬不选、竖造降一等', () => {
  it('2027-01-05（丑月，三煞在寅卯辰）：卯山安葬、竖造都否决；乙山（夹煞）月家不论；动土不看月三煞', () => {
    const f = dayFacts('2027-01-05');
    expect(f.monthZhi).toBe('丑');
    expect(xiangzhuOf('2027-01-05', 'anzang', f, { fen: '卯' }).veto.join()).toContain('本月逢月三煞（丑月三煞在寅卯辰）');
    expect(xiangzhuOf('2027-01-05', 'xiuzao', f, { shan: '卯' }).veto.join()).toContain('本月逢月三煞');
    expect(xiangzhuOf('2027-01-05', 'xiuzao', f, { shan: '乙' }).veto.join()).not.toContain('月三煞');
    expect(xiangzhuOf('2027-01-05', 'dongtu', f, { shan: '卯' }).veto.join()).not.toContain('月三煞');
    expect(plainXz('房子坐向（卯山）本月逢月三煞（丑月三煞在寅卯辰）', false, true)).toBe('坟背靠的方向（坐山）这个月犯三煞（月家三煞），这个月不宜');
  });
  it('2027（丁未）子山年克山家：安葬否决，竖造只降一等', () => {
    const f = dayFacts('2027-03-10');
    expect(xiangzhuOf('2027-03-10', 'anzang', f, { fen: '子' }).veto.join()).toContain('年克山家');
    const x = xiangzhuOf('2027-03-10', 'xiuzao', f, { shan: '子' });
    expect(x.veto.join()).not.toContain('年克山家');
    expect(x.minor.join()).toContain('年克山家');
  });
});
