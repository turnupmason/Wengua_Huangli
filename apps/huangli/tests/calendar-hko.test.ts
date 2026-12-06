// @vitest-environment node
/**
 * 香港天文台 1901–2100 公历农历对照表 ↔ lunar-javascript 1.7.7 逐日比对。
 *
 * 数据：tests/fixtures/hko/hko-1901-2100.json（由 HKO 年度文本 T{year}c.txt 解析而来，来源、日期、版权见同目录 README.md）。
 * 比对项：农历月、闰月、农历日（HKO）；节气落在哪一天（HKO）；年干支（HKO 表头）。
 * HKO 表不含日干支：日干支另用儒略日算术（JDN + 49）mod 60 独立核对，不冒称 HKO 数据。
 * 已解释的差异必须逐条列在 EXPLAINED 中（原因写在 docs/calendar/HKO_COMPARISON.md）；任何未列出的差异都会让测试失败。
 */
import { describe, expect, it } from 'vitest';
import { Solar } from 'lunar-javascript';
import { dayFacts } from '../server/yuxiaji';
import hko from './fixtures/hko/hko-1901-2100.json';

interface HkoYear {
  y: number;
  gz: string;
  shu: string;
  first: [string, number];
  m: [number, string][];
  jq: number[];
}
const HKO = hko as unknown as { years: HkoYear[] };

const MONTHS = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
/** HKO 用繁体节气名，lunar-javascript 用简体。顺序为公历年内顺序（小寒起）。 */
const JQ = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';

const parseMonth = (label: string) => ({ leap: label.startsWith('閏'), month: MONTHS.indexOf(label.replace('閏', '')) + 1 });
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export interface HkoDay {
  date: string;
  month: number;
  leap: boolean;
  day: number;
  jieqi: string;
}

/** 由紧凑数据还原每一天。 */
export function hkoDays(): HkoDay[] {
  const out: HkoDay[] = [];
  for (const yr of HKO.years) {
    let { month, leap } = parseMonth(yr.first[0]);
    let day = yr.first[1] - 1;
    const starts = new Map(yr.m.map(([i, lab]) => [i, lab]));
    const jq = new Map(yr.jq.map((i, k) => [i, JQ[k]]));
    const n = (Date.UTC(yr.y + 1, 0, 1) - Date.UTC(yr.y, 0, 1)) / 86400000;
    for (let i = 0; i < n; i++) {
      const lab = starts.get(i);
      if (lab) {
        ({ month, leap } = parseMonth(lab));
        day = 1;
      } else day += 1;
      out.push({ date: iso(new Date(Date.UTC(yr.y, 0, 1 + i))), month, leap, day, jieqi: jq.get(i) ?? '' });
    }
  }
  return out;
}

export interface Diff {
  date: string;
  field: 'lunar' | 'jieqi';
  hko: string;
  lib: string;
}

const fmtLunar = (month: number, leap: boolean, day: number) => `${leap ? '闰' : ''}${month}月${day}日`;

export function compare(days: HkoDay[]): Diff[] {
  const diffs: Diff[] = [];
  for (const h of days) {
    const [y, m, d] = h.date.split('-').map(Number);
    const l = Solar.fromYmd(y, m, d).getLunar();
    const lm = l.getMonth();
    const lib = fmtLunar(Math.abs(lm), lm < 0, l.getDay());
    const hko = fmtLunar(h.month, h.leap, h.day);
    if (lib !== hko) diffs.push({ date: h.date, field: 'lunar', hko, lib });
    const lq = l.getJieQi();
    if (lq !== h.jieqi) diffs.push({ date: h.date, field: 'jieqi', hko: h.jieqi || '—', lib: lq || '—' });
  }
  return diffs;
}

/** 已解释的差异（原因见 docs/calendar/HKO_COMPARISON.md）。格式：日期|字段|HKO 值|lunar-javascript 值 */
const EXPLAINED = new Set<string>([
  // A. 2057 年九月初一：朔在北京时间 2057-09-29 00:00:40 前后（距午夜约 40 秒），HKO 定 09-28，lunar-javascript 定 09-29；整月 30 天农历日差一天。
  '2057-09-28|lunar|9月1日|8月30日',
  '2057-09-29|lunar|9月2日|9月1日',
  '2057-09-30|lunar|9月3日|9月2日',
  '2057-10-01|lunar|9月4日|9月3日',
  '2057-10-02|lunar|9月5日|9月4日',
  '2057-10-03|lunar|9月6日|9月5日',
  '2057-10-04|lunar|9月7日|9月6日',
  '2057-10-05|lunar|9月8日|9月7日',
  '2057-10-06|lunar|9月9日|9月8日',
  '2057-10-07|lunar|9月10日|9月9日',
  '2057-10-08|lunar|9月11日|9月10日',
  '2057-10-09|lunar|9月12日|9月11日',
  '2057-10-10|lunar|9月13日|9月12日',
  '2057-10-11|lunar|9月14日|9月13日',
  '2057-10-12|lunar|9月15日|9月14日',
  '2057-10-13|lunar|9月16日|9月15日',
  '2057-10-14|lunar|9月17日|9月16日',
  '2057-10-15|lunar|9月18日|9月17日',
  '2057-10-16|lunar|9月19日|9月18日',
  '2057-10-17|lunar|9月20日|9月19日',
  '2057-10-18|lunar|9月21日|9月20日',
  '2057-10-19|lunar|9月22日|9月21日',
  '2057-10-20|lunar|9月23日|9月22日',
  '2057-10-21|lunar|9月24日|9月23日',
  '2057-10-22|lunar|9月25日|9月24日',
  '2057-10-23|lunar|9月26日|9月25日',
  '2057-10-24|lunar|9月27日|9月26日',
  '2057-10-25|lunar|9月28日|9月27日',
  '2057-10-26|lunar|9月29日|9月28日',
  '2057-10-27|lunar|9月30日|9月29日',
  // B. 1912、1913：HKO 节气日比 lunar-javascript（北京时间 23:48、23:52 交节）晚一天，疑为当年官方历书沿用旧法推算（待核）。
  '1912-11-22|jieqi|—|小雪',
  '1912-11-23|jieqi|小雪|—',
  '1913-09-23|jieqi|—|秋分',
  '1913-09-24|jieqi|秋分|—',
  // C. 1917、1927、1928：lunar-javascript 交节在北京时间 00:01–00:06，HKO 早一天——与 1929 年前用北京地方平时（UTC+7:45:40）一致。
  '1917-12-07|jieqi|大雪|—',
  '1917-12-08|jieqi|—|大雪',
  '1927-09-08|jieqi|白露|—',
  '1927-09-09|jieqi|—|白露',
  '1928-06-21|jieqi|夏至|—',
  '1928-06-22|jieqi|—|夏至',
  // D. 1979 大寒：北京时间 1979-01-20 23:59:52–56（距午夜不足 10 秒），HKO 定 01-21。
  '1979-01-20|jieqi|—|大寒',
  '1979-01-21|jieqi|大寒|—',
]);

const days = hkoDays();
const diffs = compare(days);
const key = (x: Diff) => `${x.date}|${x.field}|${x.hko}|${x.lib}`;
const inServerRange = (x: { date: string }) => Number(x.date.slice(0, 4)) <= 2099;

describe('香港天文台对照表 ↔ lunar-javascript', () => {
  it('fixture covers 1901-01-01 … 2100-12-31 without gaps', () => {
    expect(days.length).toBe(73049);
    expect(days[0].date).toBe('1901-01-01');
    expect(days.at(-1)!.date).toBe('2100-12-31');
  });

  it('1901–2099（服务器支持区间）：每一处差异都已解释', () => {
    const unexplained = diffs.filter(inServerRange).filter((x) => !EXPLAINED.has(key(x)));
    expect(unexplained).toEqual([]);
  });

  it('2100（服务器不支持，单独报告）：每一处差异都已解释', () => {
    const unexplained = diffs.filter((x) => !inServerRange(x)).filter((x) => !EXPLAINED.has(key(x)));
    expect(unexplained).toEqual([]);
  });

  it('白名单没有多余条目（库或数据变化时提醒更新文档）', () => {
    const actual = new Set(diffs.map(key));
    expect([...EXPLAINED].filter((k) => !actual.has(k))).toEqual([]);
  });

  it('年干支（HKO 表头）与 lunar-javascript 农历年干支一致', () => {
    for (const yr of HKO.years) {
      // 取年中一天（必在该农历年内）
      expect(Solar.fromYmd(yr.y, 7, 1).getLunar().getYearInGanZhi(), String(yr.y)).toBe(yr.gz);
    }
  });

  it('日干支：lunar-javascript 与儒略日算术独立推算逐日一致（HKO 表不含日干支）', () => {
    let bad = 0;
    for (const h of days) {
      const [y, m, d] = h.date.split('-').map(Number);
      const jdn = Math.round(Date.UTC(y, m - 1, d) / 86400000) + 2440588; // 1970-01-01 = JDN 2440588
      const i = (jdn + 49) % 60;
      const expected = GAN[i % 10] + ZHI[i % 12];
      if (Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi() !== expected) bad += 1;
    }
    expect(bad).toBe(0);
  });

  it('server/yuxiaji.ts dayFacts 与 lunar-javascript 用的是同一套农历月日（抽查每年 1 月 1 日）', () => {
    for (const yr of HKO.years.filter((x) => x.y <= 2099)) {
      const f = dayFacts(`${yr.y}-01-01`);
      const l = Solar.fromYmd(yr.y, 1, 1).getLunar();
      expect([f.lunarMonth, f.lunarDay]).toEqual([l.getMonth(), l.getDay()]);
    }
  });
});

/** HKO 某日（取自 fixture）。 */
const hkoOn = (date: string) => days.find((x) => x.date === date)!;
const libOn = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  const l = Solar.fromYmd(y, m, d).getLunar();
  return { month: l.getMonth(), day: l.getDay(), jieqi: l.getJieQi() };
};

describe('边界样例（取自 HKO 比对数据；临界时刻用 astronomy-engine 2.1.19 另算，见 docs/calendar/HKO_COMPARISON.md）', () => {
  it('闰月：2025 闰六月、2023 闰二月、2033 闰十一月（「2033 年问题」）起讫日 HKO 与库一致', () => {
    for (const [before, first, m] of [
      ['2025-07-24', '2025-07-25', 6],
      ['2023-03-21', '2023-03-22', 2],
      ['2033-12-21', '2033-12-22', 11],
    ] as const) {
      expect(hkoOn(first)).toMatchObject({ month: m, leap: true, day: 1 });
      expect(libOn(first)).toMatchObject({ month: -m, day: 1 });
      expect(hkoOn(before)).toMatchObject({ month: m, leap: false });
      expect(libOn(before).month).toBe(m);
    }
    expect(dayFacts('2025-07-25').lunarMonth).toBe(-6);
    expect(dayFacts('2033-12-22').lunarMonth).toBe(-11);
  });

  // 已知缺陷（本次比对发现，未修）：server/yuxiaji.ts 的 lunarLabel／lunarDayLabel 自己加「闰」，
  // 而 lunar-javascript 的 getMonthInChinese() 对闰月已带「闰」，结果显示「闰闰六月初一」。
  // 修复属于 server/yuxiaji.ts 的显示改动（不改判定），留给后续单独提交；修好后本条会转为失败，届时改成普通 it。
  it('闰月显示标签不重复「闰」字（2026-12-06 已修，原为「闰闰六月初一」）', () => {
    expect(dayFacts('2025-07-25').lunarLabel).toBe('闰六月初一');
    expect(dayFacts('2033-12-22').lunarDayLabel).toBe('闰冬月'); // 十一月本项目一贯称「冬月」
  });

  it('跨午夜的朔：2027-02-06 朔 23:56:47 → 当天正月初一（两边一致）', () => {
    expect(hkoOn('2027-02-06')).toMatchObject({ month: 1, leap: false, day: 1 });
    expect(libOn('2027-02-06')).toMatchObject({ month: 1, day: 1 });
    expect(libOn('2027-02-05').day).toBeGreaterThanOrEqual(29);
  });

  it('跨午夜的朔：2097-08-07 七月初一——HKO 与库一致（另算朔在 08-08 00:00:15，库与 HKO 同取前一日）', () => {
    expect(hkoOn('2097-08-07')).toMatchObject({ month: 7, day: 1 });
    expect(libOn('2097-08-07')).toMatchObject({ month: 7, day: 1 });
  });

  it('跨午夜的朔：2057 九月初一有争议（已列白名单 A）——HKO 09-28，库 09-29', () => {
    expect(hkoOn('2057-09-28')).toMatchObject({ month: 9, day: 1 });
    expect(libOn('2057-09-28')).toMatchObject({ month: 8, day: 30 });
    expect(libOn('2057-09-29')).toMatchObject({ month: 9, day: 1 });
    expect(hkoOn('2057-10-28')).toMatchObject({ month: 10, day: 1 });
    expect(libOn('2057-10-28')).toMatchObject({ month: 10, day: 1 });
  });

  it('跨午夜的节气：2014-03-06 惊蛰 00:01:56 → 当天交节；交节当天按新月建（D-0006，1.1.0），当天即卯月', () => {
    expect(hkoOn('2014-03-06').jieqi).toBe('惊蛰');
    expect(libOn('2014-03-06').jieqi).toBe('惊蛰');
    expect(dayFacts('2014-03-05').monthZhi).toBe('寅');
    expect(dayFacts('2014-03-06').monthZhi).toBe('卯');
    expect(dayFacts('2014-03-07').monthZhi).toBe('卯');
  });

  it('冬至前后：2021 冬至 12-21 23:59:14（距午夜 46 秒）两边都记在 21 日；前一日为四离日', () => {
    expect(hkoOn('2021-12-21').jieqi).toBe('冬至');
    expect(libOn('2021-12-21').jieqi).toBe('冬至');
    expect(libOn('2021-12-22').jieqi).toBe('');
    expect(dayFacts('2021-12-20').siLiJue).toBe('四离日（明日冬至）');
    expect(dayFacts('2021-12-21').siLiJue).toBeNull();
  });

  it('冬至前后：2026-12-22 冬至；12-21 四离日；冬至是中气，不换月建（12-21 至 12-23 都是子月）', () => {
    expect(hkoOn('2026-12-22').jieqi).toBe('冬至');
    expect(dayFacts('2026-12-22').jieqi).toBe('冬至');
    expect(dayFacts('2026-12-21').siLiJue).toBe('四离日（明日冬至）');
    for (const d of ['2026-12-21', '2026-12-22', '2026-12-23']) expect(dayFacts(d).monthZhi).toBe('子');
  });

  it('冬至前后：2033 冬至 12-21 落在十一月，次日起闰十一月', () => {
    expect(hkoOn('2033-12-21')).toMatchObject({ month: 11, leap: false, jieqi: '冬至' });
    expect(libOn('2033-12-21')).toMatchObject({ month: 11, jieqi: '冬至' });
    expect(libOn('2033-12-22').month).toBe(-11);
  });
});
