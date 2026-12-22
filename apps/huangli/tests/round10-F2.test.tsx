/** 第十轮 F2：选日子、日详情、搜索（条目见 scratchpad/round10/kit/FIX.md 的 F2）。 */
import { Lunar, Solar } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { caiFang, searchEvents } from '../src/domain/eventSearch';
import { taishenDayHit } from '../src/domain/taishen';
import { dayGz } from '../src/domain/ganzhi';
import { taishenRoom } from '../src/ui/TaishenDays';
import { taishenPlace } from '../server/today-extra';
import TAISHEN from '../server/data/B050-taishen.json';

const NOW = new Date(2026, 11, 21, 10);
const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

describe('搜索接得住日常说法', () => {
  it.each([
    ['路考', 'kaoshi'], ['科目二', 'kaoshi'], ['驾考', 'kaoshi'], ['提车', 'qiyue'], ['爷爷过世', 'chubin'], ['奶奶去世了', 'chubin'],
    ['还神', 'qifu'], ['初一十五', 'qifu'], ['打桩', 'dongtu'], ['基坑', 'dongtu'], ['动土', 'dongtu'], ['拆除', 'chaiwu'], ['钢梁', 'shangliang'], ['竣工', 'xietu'], ['安神位', 'chuhuo'], ['安香', 'chuhuo'],
  ])('%s 第一项是 %s', (q, id) => {
    const r = searchEvents(q, NOW);
    expect(r.hits[0]?.id).toBe(id);
    expect(r.none).toBeUndefined();
    expect(r.hits.map((h) => h.note).join('')).not.toMatch(/古书里没有/);
  });
  it('过世另给做七；安神位按钮就叫安神位', () => {
    expect(searchEvents('爷爷过世', NOW).link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('安神位', NOW).hits[0].label).toMatch(/^安神位/);
  });
  it('财位、手气直接写出今天财神在哪边，并给小六壬', () => {
    for (const q of ['财位', '财神', '打麻将', '买彩票', '手气']) {
      const r = searchEvents(q, NOW);
      expect(r.none).toContain(`今天财神在${caiFang('2026-12-21')}`);
      expect(r.more?.[0].href).toBe('#/tuisuan/xiaoliuren');
    }
    for (const d of days(60)) expect(caiFang(d)).toBe(Solar.fromYmd(+d.slice(0, 4), +d.slice(5, 7), +d.slice(8)).getLunar().getDayPositionCaiDesc());
  });
  it('表白给合婚入口；没对上的不说「不硬猜」，给两个去处', () => {
    expect(searchEvents('表白', NOW).more?.[0].href).toBe('#/tuisuan/hehun');
    for (const q of ['种植园', '纹身']) {
      const r = searchEvents(q, NOW);
      expect(r.none).not.toMatch(/不硬/);
      expect([r.link, ...(r.more ?? [])]).toHaveLength(2);
    }
  });
  it('钻孔同打孔，列往后 14 天胎神', () => {
    for (const q of ['打孔', '钻孔', '装挂钩']) expect(searchEvents(q, NOW).taishen).toBe(true);
  });
});

describe('胎神 14 天表', () => {
  it('占床与选日子同一口径，地点写法同今日页', () => {
    for (const d of days(60)) {
      const gz = dayGz(d);
      expect(gz).toBe((Lunar.fromDate(new Date(`${d}T12:00:00`)) as Lunar).getDayInGanZhi());
      expect(taishenRoom(d).bed).toBe(taishenDayHit(gz, '安床'));
      const has = (p: string) => (/石/.test(p) ? '石' : p.slice(0, 2));
      const server = taishenPlace((TAISHEN.day as Record<string, { zhan: string }>)[gz].zhan).split('、').map(has);
      expect(taishenRoom(d).place.split('、').map(has).every((p) => server.includes(p))).toBe(true);
    }
  });
});
