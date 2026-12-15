// @vitest-environment node
/**
 * 每日要素独立核对（2026-12-15 全面检查）：建除十二神、月建、年／月干支、二十八宿、冲煞，
 * 不用 lunar-javascript 自己的结果证明自己——用香港天文台表的节气日期（tests/fixtures/hko）加算术另推，1901–2100 逐日比 dayFacts。
 * - 日干支：儒略日 (JDN + 49) mod 60。
 * - 月建：最近一个「节」（立春寅、惊蛰卯……小寒丑）当天起换（交节当天按新月建，1.1.0）。年干支：立春当天起换。
 * - 建除：(日支 − 月建) mod 12 起「建」。月干：五虎遁（甲己丙寅……）。
 * - 二十八宿：按七曜与星期对应（日：房虚昴星；月：心危毕张；火：尾室觜翼；水：箕壁参轸；木：角斗奎井；金：亢牛娄鬼；土：氐女胃柳），且逐日按角亢氐房……轸顺行。
 * - 冲：日支对冲之支的生肖；煞：申子辰煞南、寅午戌煞北、亥卯未煞西、巳酉丑煞东。
 * HKO 与 lunar-javascript 节气落日不同的极少数日子（见 calendar-hko.test.ts EXPLAINED、docs/calendar/HKO_COMPARISON.md），建除、月建会跟着差，单独列出并限定只出现在那些交节日。
 */
import { describe, expect, it } from 'vitest';
import { dayFacts } from '../server/yuxiaji';
import hko from './fixtures/hko/hko-1901-2100.json';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const ANIMAL = '鼠牛虎兔龙蛇马羊猴鸡狗猪';
const JIANCHU = '建除满平定执破危成收开闭';
const XIU = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸';
const QIYAO = ['房虚昴星', '心危毕张', '尾室觜翼', '箕壁参轸', '角斗奎井', '亢牛娄鬼', '氐女胃柳']; // 星期日起
const JQ = ['小寒', '大寒', '立春', '雨水', '惊蛰', '春分', '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'];
const JIE_ZHI: Record<string, string> = { 立春: '寅', 惊蛰: '卯', 清明: '辰', 立夏: '巳', 芒种: '午', 小暑: '未', 立秋: '申', 白露: '酉', 寒露: '戌', 立冬: '亥', 大雪: '子', 小寒: '丑' };
const SHA: Record<string, string> = { 申: '南', 子: '南', 辰: '南', 寅: '北', 午: '北', 戌: '北', 亥: '西', 卯: '西', 未: '西', 巳: '东', 酉: '东', 丑: '东' };
const pad = (n: number) => String(n).padStart(2, '0');

type Y = { y: number; jq: number[] };
const YEARS = (hko as unknown as { years: Y[] }).years;

describe('每日要素独立核对（1901–2100）', () => {
  it('建除、月建、年月日干支、二十八宿、冲煞', () => {
    // 先排出全部「节」的日期（HKO）
    const jie: { t: number; zhi: string; name: string }[] = [];
    for (const yr of YEARS) yr.jq.forEach((i, k) => { if (JIE_ZHI[JQ[k]]) jie.push({ t: Date.UTC(yr.y, 0, 1 + i), zhi: JIE_ZHI[JQ[k]], name: JQ[k] }); });
    const lichun = new Map(jie.filter((j) => j.name === '立春').map((j) => [new Date(j.t).getUTCFullYear(), j.t]));
    const off: string[] = [];
    const jieDays = new Set(jie.map((j) => j.t));
    let k = 0, n = 0, prevXiu = -1;
    for (let t = Date.UTC(1901, 1, 20); t < Date.UTC(2100, 11, 1); t += 86400000) {
      while (k + 1 < jie.length && jie[k + 1].t <= t) k += 1;
      const d = new Date(t);
      const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      const f = dayFacts(date);
      n += 1;
      const jdn = Math.floor(t / 86400000) + 2440588;
      const gz = GAN[(jdn + 49) % 10] + ZHI[(jdn + 49) % 12];
      const yy = t >= lichun.get(d.getUTCFullYear())! ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
      const ygz = GAN[(yy - 4 + 600) % 10] + ZHI[(yy - 4 + 600) % 12];
      const mz = jie[k].zhi;
      // 五虎遁：年干 甲己→丙寅，乙庚→戊寅，丙辛→庚寅，丁壬→壬寅，戊癸→甲寅
      const mg = GAN[([2, 4, 6, 8, 0][GAN.indexOf(ygz[0]) % 5] + (ZHI.indexOf(mz) - 2 + 12) % 12) % 10];
      const jc = JIANCHU[(ZHI.indexOf(gz[1]) - ZHI.indexOf(mz) + 12) % 12];
      const want: Record<string, string> = { ganzhi: gz, yearGanzhi: ygz, monthZhi: mz, monthGanzhi: mg + mz, jianchu: jc, chong: ANIMAL[(ZHI.indexOf(gz[1]) + 6) % 12], sha: SHA[gz[1]] };
      const got: Record<string, string> = { ganzhi: f.ganzhi, yearGanzhi: f.yearGanzhi, monthZhi: f.monthZhi, monthGanzhi: f.monthGanzhi, jianchu: f.jianchu, chong: f.chong, sha: f.sha };
      for (const key of Object.keys(want)) if (want[key] !== got[key]) off.push(`${date} ${key} 另推 ${want[key]} 程序 ${got[key]}`);
      const xi = XIU.indexOf(f.xiu);
      if (!QIYAO[d.getUTCDay()].includes(f.xiu)) off.push(`${date} 宿 ${f.xiu} 不合星期`);
      if (prevXiu >= 0 && xi !== (prevXiu + 1) % 28) off.push(`${date} 宿 ${f.xiu} 不接前一天`);
      prevXiu = xi;
    }
    expect(n).toBeGreaterThan(72000);
    // 只允许出现在 HKO 与程序节气落日不同的那一两天（交节日附近）
    const unexplained = off.filter((x) => { const t = Date.parse(x.slice(0, 10)); return ![-1, 0, 1].some((s) => jieDays.has(t + s * 86400000)) || !/monthZhi|monthGanzhi|jianchu|yearGanzhi/.test(x); });
    expect(unexplained).toEqual([]);
    expect(off.length, off.slice(0, 10).join('\n')).toBeLessThan(40);
  }, 600_000);
});
