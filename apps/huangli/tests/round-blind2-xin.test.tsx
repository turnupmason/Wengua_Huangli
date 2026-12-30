/** 盲审第二轮 辛：版式、说法统一、存图折行。资料全是虚构的。 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { newCommission, stageSay } from '../src/domain/proBase';
import { drawRedSheet, type RedBlock } from '../src/domain/redSheetImage';
import { wrapRows } from '../src/domain/shareImage';
import { PickSum } from '../src/ui/PickSum';
import { nearSay } from '../src/domain/pro';

afterEach(cleanup);
const flat = (s: string | null | undefined) => (s ?? '').replace(/[\u2060\u200b]/g, '').replace(/\u00a0/g, ' ');

describe('结论卡折起来那一行', () => {
  const day = (d: string) => ({ date: `2027-01-${d}`, day: `1月${Number(d)}日（周五）`, tier: '平', say: '可考虑' });
  const card = (p: object) => render(<PickSum title="1月" good={false} rows={[]} more={[]} say="" go={() => {}} foot="" {...p}>{null}</PickSum>).container;
  it('收着的日子点名写出来', () => {
    expect(flat(card({ rows: [day('01')], more: [day('08'), day('15'), day('22')] }).querySelector('summary')?.textContent)).toContain('1月8日、1月15日等 3 天也行，为什么');
  });
  it('上面已说过的那句，里头不再说；一天都没有的直接摊开，看病的照旧收着', () => {
    const c = card({ say: '每天都不宜', none: '每天都不宜' });
    expect(flat(c.textContent).match(/每天都不宜/g)).toHaveLength(1);
    expect(card({ say: '', none: '每天都不宜' }).querySelector('details')?.open).toBe(true);
    expect(card({ say: '', none: '每天都不宜', shut: true }).querySelector('details')?.open).toBe(false);
  });
});

it('分享图折行：「5月15日（周六，次吉）」「开席按习惯」整块不拆', () => {
  for (let w = 13; w < 24; w++) {
    const rows = wrapRows((s) => s.length, '2027年2月26日（周五，次吉）、5月15日（周六，次吉）、6月16日（周三，上吉）', w).join('|');
    if (w > 14) expect(rows).toContain('5月15日（周六，次吉）');
  }
  expect(wrapRows((s) => s.length, '巳时（9–11 点，上午）；说的是接亲，开席按习惯', 21).join('|')).toMatch(/\|开席按习惯$/);
});

it('日课单列表：一天都没定的写哪天建的，不把「没定」说两遍', () => {
  expect(stageSay(newCommission('ruzhai', '2027-01', new Date('2026-12-30T10:00:00')))).toBe('12月30日建的');
});

it('竖排红单存图：五件事字放大、接着往下写，末栏不只剩两个字，落款前有一道线', () => {
  const fonts: number[] = [], cols = new Map<number, string>(); let lines = 0;
  const ctx = new Proxy({ font: '' } as Record<string, unknown>, {
    get: (t, k) => (k === 'font' ? t.font : k === 'measureText' ? (s: string) => ({ width: s.length * 8 }) : k === 'stroke' ? () => { lines++; }
      : k === 'fillText' ? (s: string, x: number) => { fonts.push(Number(/([\d.]+)px/.exec(String(t.font))![1])); cols.set(x, (cols.get(x) ?? '') + s); } : () => {}),
    set: (t, k, v) => { t[k as string] = v; return true; },
  });
  const item = (n: string): RedBlock[] => [{ text: n, kind: 'head' }, { text: '二〇二七年二月二十日　未时（十三至十五点，下午）', kind: 'day' },
    { text: '农历正月十五　四柱：丁未年　壬寅月　庚午日　癸未时　值日的胃宿古书说吉利', kind: 'body', flow: true }, { text: '这天有店主出生年的「贵人」（主有人相助）', kind: 'body', flow: true }, { text: '冲鼠（甲子、丙子正冲），煞北，属鼠三十二、四十四岁者当天宜谨慎', kind: 'small', flow: true }];
  drawRedSheet({ getContext: () => ctx } as unknown as HTMLCanvasElement, [{ text: '开业开店日课', kind: 'title' }, ...['签约交易', '装修开工', '安门', '拜神入伙', '开业开张'].flatMap(item), { text: '二〇二六年十二月三十日择', kind: 'small', line: true }, { text: `${'依据几部古书综合，冲煞后的岁数是虚岁，按办事那年算。'.repeat(4)}择日为传统民俗参考。`, kind: 'small' }]);
  expect(Math.max(...fonts) / 2).toBeGreaterThan(24); // 标题是正文的两倍
  expect(lines).toBe(5); // 五件之间四道，落款前一道
  const last = [...cols].sort((a, b) => a[0] - b[0])[0][1];
  expect(last.length).toBeGreaterThanOrEqual(6);
});

describe('nearSay：近的在前，没照日子排的说清谁往后放', () => {
  const d = (date: string, tier: string) => ({ date, level: tier, zonghe: { tier } }) as never;
  it('照日子的、有不便的、「平」的', () => {
    expect(nearSay([d('2027-03-01', '次吉'), d('2027-03-04', '上吉')])).toBe('，近的在前');
    expect(nearSay([d('2027-03-04', '次吉'), d('2027-03-01', '次吉')])).toBe('，近的在前，有不便的往后放');
    expect(nearSay([d('2027-03-04', '次吉'), d('2027-03-01', '平')])).toBe('，近的在前，「平」的往后放');
    expect(nearSay([d('2027-03-04', '次吉'), d('2027-03-02', '次吉'), d('2027-03-01', '平')])).toBe('，近的在前，有不便的和「平」的往后放');
    expect(nearSay([d('2027-03-04', '平'), d('2027-03-01', '次吉')], true)).toBe('，近的在前，有不便的往后放');
  });
});
