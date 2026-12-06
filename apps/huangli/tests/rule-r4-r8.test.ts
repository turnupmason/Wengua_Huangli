/**
 * yuxiaji-compat@1.2.0 的两条规则改动（docs/rules/ZHENGLI.md R4、R8）：
 * R-YXJ-CHANGDUAN-001 正月短星取二十一；R-YXJ-DONGTU-002 动土加忌土符、天贼、土王用事后。
 */
import { dayFacts, isTuWang, judge } from '../server/yuxiaji';

describe('R4 正月短星：二十一（不再是二十七）', () => {
  it('正例：农历正月二十一签约、收账为长短星所忌', () => {
    expect(dayFacts('2027-02-26').lunarDay).toBe(21);
    expect(judge('qiyue', '2027-02-26').ji).toContain('长短星日：忌裁衣、纳财');
    expect(judge('shoucai', '2026-03-09').ji).toContain('长短星日：忌纳财');
  });
  it('反例：农历正月二十七不再算短星', () => {
    expect(dayFacts('2027-03-04').lunarDay).toBe(27);
    expect(judge('qiyue', '2027-03-04').ji.some((x) => x.includes('长短星'))).toBe(false);
    expect(judge('qiyue', '2027-03-04').level).not.toBe('忌');
  });
  it('边界例：正月初七长星不变', () => {
    expect(dayFacts('2027-02-12').lunarDay).toBe(7);
    expect(judge('caiyi', '2027-02-12').ji).toContain('长短星日：忌裁衣');
  });
});

describe('R8 动土加忌：土符、天贼、土王用事后', () => {
  it('土符（正月在丑）：2026-02-08 癸丑，寅月；1.7.0 起天贼按通书正月在辰，此日不是天贼', () => {
    const f = dayFacts('2026-02-08');
    expect(f.monthZhi + f.ganzhi).toBe('寅癸丑');
    const ji = judge('dongtu', '2026-02-08').ji;
    expect(ji.some((x) => x.startsWith('土符日'))).toBe(true);
    expect(ji.some((x) => x.startsWith('天贼日'))).toBe(false);
  });
  it('天贼（1.7.0 通书排法，十二月在亥）：2027-01-20 己亥，丑月', () => {
    expect(dayFacts('2027-01-20').monthZhi + dayFacts('2027-01-20').zhi).toBe('丑亥');
    expect(judge('dongtu', '2027-01-20').ji).toContain('天贼日：《动土开基吉日》所忌（排法据通书）');
    // 旧排法（协纪，巳月在戌）的 2025-05-17 丙戌不再是天贼
    expect(judge('dongtu', '2025-05-17').ji.some((x) => x.startsWith('天贼日'))).toBe(false);
  });
  it('土王用事：起于四立前太阳黄经少 18° 那天，止于四立前一日', () => {
    // 2026 春：土王用事 2026-01-17 11:03（北京时间），立春 2026-02-04
    expect(isTuWang('2026-01-16')).toBe(false);
    expect(isTuWang('2026-01-17')).toBe(true);
    expect(isTuWang('2026-02-03')).toBe(true);
    expect(isTuWang('2026-02-04')).toBe(false);
    // 2026 夏：土王用事 2026-04-17，立夏 2026-05-05
    expect(isTuWang('2026-04-16')).toBe(false);
    expect(isTuWang('2026-05-04')).toBe(true);
    expect(isTuWang('2026-05-05')).toBe(false);
    expect(judge('dongtu', '2026-05-04').ji.some((x) => x.startsWith('土王用事后'))).toBe(true);
  });
  it('其他用事不受土符、天贼、土王用事影响', () => {
    expect(judge('banjia', '2026-05-04').ji.some((x) => /土符|天贼|土王/.test(x))).toBe(false);
  });
});
