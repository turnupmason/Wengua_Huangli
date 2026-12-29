/**
 * D-0021（第四轮裁决）推荐时辰各点：时冲月建优先（3）、交节前不推荐（6）、按事限定时段（16、19）、
 * 司命入夜按黑道（18）、开业签约按店铺朝向（20）。规则记录 docs/rules/R-YXJ-1O0-002.md。
 */
import { describe, expect, it } from 'vitest';
import { bestHours, hourLabel, hourWindow, jieTag, nightGood, windowText } from '../src/domain/hourSay';
import { hoursLine } from '../src/domain/share';
import { sortHours } from '../src/domain/pro';
import { defaultPlace, placeAsks, shopHour } from '../src/services/jia';
import { shichenOf } from '../server/shichen';
import type { ZiliaoHour } from '../src/domain/almanacShared';

const h = (zhi: string, verdict: ZiliaoHour['verdict'], notes: string[] = []) => ({ zhi, verdict, range: `${zhi}点`, notes, bad: [] as string[] });
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

describe('按事限定推荐时段（第 16、19 点）', () => {
  it('婚嫁 5–21 点，白天办的事 7–19 点，其余 7–21 点；搬厂按白天办', () => {
    expect(windowText(hourWindow('jiaqu'))).toBe('5–21 点');
    for (const e of ['kaiye', 'kaoshi', 'anmen', 'qifu']) expect(windowText(hourWindow(e))).toBe('7–19 点');
    expect(windowText(hourWindow('qiyue'))).toBe('9–19 点'); // 第七轮 C-13（x2）：签约按上班时间推荐
    expect(windowText(hourWindow('titou'))).toBe('9–21 点'); // D-0042（r02-5、L03-6）：只推店里开门的钟点；能不能用仍按 7–21 点看（usableWindow），等级不变
    // 1.26.0（D-0022 第 19 点）：出行 5–21 点，理发维持 7–19 点；第 12 点：出殡下葬、破土先挑上午 5–11 点
    expect(windowText(hourWindow('chuxing'))).toBe('5–21 点');
    expect(windowText(hourWindow('anzang'))).toBe('5–11 点');
    expect(windowText(hourWindow('banjia'))).toBe('7–21 点');
    expect(windowText(hourWindow('banjia', true))).toBe('7–19 点');
    expect(windowText(hourWindow())).toBe('7–21 点');
  });
  const hours = [h('丑', '大吉'), h('卯', '大吉'), h('巳', '次吉'), h('酉', '平'), h('戌', '吉'), h('亥', '大吉')];
  it('婚嫁：卯时清早可推，夜里吉时另列', () => {
    // 第六轮 C-21：时段内按等级排，不再把时段内的卯时排在戌时后面
    expect(bestHours(hours, undefined, hourWindow('jiaqu')).hours.map((x) => x.zhi).sort()).toEqual(['卯', '戌']);
    expect(nightGood(hours, undefined, hourWindow('jiaqu')).map((x) => x.zhi)).toEqual(['丑', '亥']);
  });
  it('开业：戌时不推，只剩次吉；分享一句写「7–19 点没有」', () => {
    expect(bestHours(hours, undefined, hourWindow('kaiye'))).toEqual({ hours: [hours[2]], fallback: true });
    expect(hoursLine(hours, undefined, hourWindow('kaiye'))).toMatch(/^7–19 点的时辰都一般，挑次吉的：巳时/); // 第八轮第二轮 z2：说法改成「…的时辰都一般，挑次吉的：」。原断言：/^7–19 点没有大吉、吉的时辰；也可以：巳时/
    // 出日课排最前的也是同一挑法
    expect(sortHours(hours, hourWindow('kaiye'))[0].zhi).toBe('巳');
  });
});

describe('交节前的时辰（第 6 点）', () => {
  it('标「交节前，按上月」，不进推荐', () => {
    const pre = h('辰', '大吉', ['交节注意：辰时在北京时间 10:53 交大雪之前，仍属上个月（亥月）']);
    const part = h('巳', '大吉', ['交节注意：巳时有一部分在北京时间 10:53 交大雪之前，仍属上个月（亥月）']);
    expect(hourLabel(pre)).toBe('辰时（辰点，早上，交节前，按上月）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(jieTag(part)).toBe('跨交节，前段按上月');
    expect(bestHours([pre, part, h('午', '吉')]).hours.map((x) => x.zhi)).toEqual(['午']);
  });
  it('真实交节日：交节前的时辰都不在推荐里', () => {
    for (const d of ['2026-12-07', '2027-01-05', '2027-04-05']) {
      const hs = shichenOf(d, 'banjia').hours;
      expect(bestHours(hs).hours.some((x) => jieTag(x))).toBe(false);
    }
  });
});

describe('时冲月建优先（第 3 点）、司命入夜按黑道（第 18 点）', () => {
  it('贵人登天门又冲月建：算凶，注语一致', () => {
    let n = 0;
    for (let i = 0; i < 120; i++)
      for (const x of shichenOf(addDays('2026-12-01', i), 'banjia').hours)
        if (x.good.some((g) => g.startsWith('贵人登天门')) && x.bad.some((b) => b.startsWith('时冲月建'))) {
          n++;
          expect(['凶', '大凶']).toContain(x.verdict);
          expect(x.notes.join()).not.toMatch(/降为次吉|仍定大吉/);
        }
    expect(n).toBeGreaterThan(0);
  });
  it('司命在酉到丑时不算黄道，寅到申时照算', () => {
    let night = 0;
    for (let i = 0; i < 60; i++)
      for (const x of shichenOf(addDays('2026-12-01', i)).hours)
        if (x.dao.startsWith('司命')) {
          const ye = '酉戌亥子丑'.includes(x.zhi);
          expect(x.huang).toBe(!ye);
          if (ye) {
            night++;
            expect(x.dao).toBe('司命黄道（入夜按黑道）');
            expect(x.yiBy).not.toContain('《协纪》'); // 协纪按黑道：只有吉神无凶神时不表态
          }
        }
    expect(night).toBeGreaterThan(0);
  });
});

describe('开业、签约按店铺朝向（第 20 点）', () => {
  const home = { shan: '子', places: [{ name: '新房', shan: '午' }] };
  const shop = { shan: '子', places: [{ name: '新房', shan: '午' }, { name: '某某店（虚构）', shan: '卯', shop: true }] };
  it('没有店铺：不问按哪一处，也不默认住家', () => {
    expect(shopHour('kaiye') && shopHour('qiyue') && !shopHour('banjia')).toBe(true);
    expect(placeAsks(home, 'kaiye')).toBe(false);
    expect(defaultPlace(home, 'kaiye')).toBe('');
    expect(placeAsks(home, 'dongtu')).toBe(true);
  });
  it('有店铺：默认按第一家店铺', () => {
    expect(placeAsks(shop, 'qiyue')).toBe(true);
    expect(defaultPlace(shop, 'kaiye')).toBe('某某店（虚构）');
  });
});
