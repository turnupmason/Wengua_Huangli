/**
 * 第六轮回归后杂项组（zw2）：马来西亚部分州假日的说法与短名（R-07）、图例术语白话（L-11）、合婚说明照实（P-04）、
 * 繁体「7 天后」（新发现）、竖排红单预览缩放下限（第五轮 L-21）。界面走查见 e2e/zw.cjs（r07、bar2、cal2、head2、quick、red2、focus2、words、leak）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { holidayLine, holidayOf, holidayShort, partialHoliday, type HolidayRegion } from '../src/domain/holidays';
import { toFan, toFanFor } from '../src/domain/fanti';
import { RANK_RULE } from '../src/domain/rank';

const days = (y: number) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));

describe('R-07：马来西亚只在部分州放的假日', () => {
  it('2/24、2/1 认得出是部分州，详情那一行写「部分州放假」', () => {
    const a = holidayOf('2027-02-24', 'my')!;
    const b = holidayOf('2027-02-01', 'my')!;
    expect(partialHoliday(a) && partialHoliday(b)).toBe(true);
    expect(holidayLine(a, 'my')).toBe('可兰经降世日，部分州放假');
    expect(holidayLine(b, 'my')).toBe('联邦直辖区日，部分州放假');
    expect(holidayLine(holidayOf('2027-02-06', 'my')!, 'my')).toBe('农历新年，放假'); // 全国的照旧
  });
  it('格子里的短名最多三个字（各地 2026、2027 全部假日）', () => {
    for (const r of ['hk', 'tw', 'sg', 'my', 'us'] as HolidayRegion[])
      for (const y of [2026, 2027])
        for (const d of days(y)) {
          const h = holidayOf(d, r);
          if (h && !h.work) expect([...holidayShort(h)].length, `${r} ${d} ${h.name}`).toBeLessThanOrEqual(3);
        }
    expect(holidayShort(holidayOf('2027-02-24', 'my')!)).toBe('可兰经');
    expect(holidayShort(holidayOf('2027-02-01', 'my')!)).toBe('直辖区');
  });
});

describe('新发现：繁体里「7 天后」的「后」照「後」转，女神「天后」不动', () => {
  it('App 的转换', () => {
    expect(toFan('7 天后开始扣费')).toContain('7 天後開始扣費');
    expect(toFanFor('hk')('三天后再说')).toContain('天後');
    expect(toFan('天后诞')).toContain('天后');
  });
  it('官网页尾脚本的转换与 App 一致', () => {
    const html = readFileSync(resolve('../../site/huangli/index.html'), 'utf8');
    const block = html.match(/\/\/ <fanti>([\s\S]*?)\/\/ <\/fanti>/)![1];
    const fan = new Function(`${block}; return toFan;`)() as (s: string) => string;
    const trial = /免费试用每个账号一次[^<]*/.exec(html)![0]; // 页尾那张表只收页上有的字
    expect(fan(trial)).toBe(toFan(trial));
    expect(fan('7 天后')).toContain('天後');
  });
});

describe('L-11：选日子图例那一句，术语先说白话', () => {
  const s = RANK_RULE.find((x) => x.startsWith('同一等级'))!;
  it('往亡、归忌都先有白话；不再说「搬家逢忌回家的日子」', () => {
    expect(s).not.toMatch(/搬家逢忌回家|出行逢往亡、归忌，搬家逢往亡/);
    expect(s).toContain('忌出远门、忌搬家的日子（往亡、气往亡）');
    expect(s).toContain('忌远行回家、搬家的日子（归忌）');
    for (const t of ['往亡', '归忌']) expect(s.indexOf(t)).toBeGreaterThan(s.indexOf('的日子（') - 1);
  });
});

describe('P-04：合婚说明照实写发了什么（那句话在 stays.ts onlyHere，测试在 f33-28-tuisuan）', () => {
  it('写明生肖，用了我家生日时另带出生年干支与房子朝向', () => {
    const src = readFileSync(resolve('src/ui/dianji/tools/HehunTool.tsx'), 'utf8');
    expect(src).not.toContain('只把两人的生肖发给服务器');
    expect(src).toContain('onlyHere('); // 复审 g4-35（创始人 2026-12-21）：缩成一句，只说生日不上传（仍照实）
  });
});

describe('第七轮 R1（原第五轮 L-21）：竖排红单手机预览按屏宽整张缩放，不设下限、不靠容器横滑', () => {
  it('app.css、pro.css 都没有 0.6 倍下限与 rtl 横滑；pro.css 按 --ps-zoom 整张缩放，不用 zoom（新 iPhone Safari 里 calc 字号不跟着缩）', () => {
    const css = readFileSync(resolve('src/app.css'), 'utf8');
    const pro = readFileSync(resolve('src/ui/pro.css'), 'utf8');
    for (const c of [css, pro]) {
      expect(c).not.toMatch(/zoom: max\(var\(--ps-zoom/);
      expect(c).not.toMatch(/:has\(\.ps-red\) \{ overflow-x: auto; direction: rtl/);
    }
    expect(pro).toMatch(/\.pro-print\.print-wrap \.print-sheet\.ps-red \{ width: 210mm; height: 297mm;[^}]*transform: scale\(var\(--ps-zoom, 1\)\)/);
    expect(pro).not.toMatch(/[ ;{]zoom:/);
  });
});

describe('K-02 跟进：App 自己起的套名照常转繁体', () => {
  it('「我们家」「第 2 套」不当用户填的名字留简体；用户自己起的「阿杰家」照留', async () => {
    const { ownNamesIn } = await import('../src/domain/fanti');
    const n = ownNamesIn(JSON.stringify({ cur: 0, sets: [{ name: '我们家' }, { name: '第2套' }, { name: '阿杰家' }] }), null);
    expect(n).not.toContain('我们家');
    expect(n).not.toContain('第2套');
    expect(n).toContain('阿杰家');
  });
});
