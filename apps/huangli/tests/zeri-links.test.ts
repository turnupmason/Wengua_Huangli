// 第十四轮盲审：页面里的站内链接都要点得开；过了好钟点换下一张；结婚页周末两处说法一致
import { describe, expect, it } from 'vitest';
import { topicEvents, zeriPage } from '../server/zeri';
import { MONTH_TOPICS, monthWindow, overHour } from '../server/zeriMonth';

const at = (d: string) => new Date(`${d}T04:00:00Z`), TODAY = '2026-12-30';
const ok = new Set(['', ...MONTH_TOPICS.map((t) => t.slug) /* 自己转到有好日子的那个月 */, ...topicEvents, 'jiaqu', 'kaigong', 'chunjie-chuxing', ...MONTH_TOPICS.flatMap((t) => monthWindow(TODAY).map((m) => `${t.slug}/${m}`))]);
const dead = (html: string) => [...html.matchAll(/href="\/huangli\/zeri\/([^"?#]*)/g)].map((m) => m[1]).filter((p) => !ok.has(p));

describe('站内链接', () => {
  it('按月页点得到的都有那一页', { timeout: 120_000 }, () => {
    for (const p of [...ok].filter((x) => x.includes('/'))) expect(dead(zeriPage(`/zeri/${p}`, false, at(TODAY)).html), p).toEqual([]);
  });
  it('按事页、目录页也是', { timeout: 120_000 }, () => {
    for (const p of [...ok].filter((x) => !x.includes('/'))) expect(dead(zeriPage(`/zeri/${p}`, false, at(TODAY)).html), p).toEqual([]);
  });
});

describe('页头的小脚本', () => {
  it('每一段都能跑（少转义一条斜杠，整段就不动了）', () => {
    for (const p of ['', 'qiyue', 'banjia/2027-05', 'chunjie-chuxing']) for (const [, s] of zeriPage(`/zeri/${p}`, false, at(TODAY)).html.matchAll(/<script(?: async)?>([^]*?)<\/script>/g)) expect(() => new Function(s), p).not.toThrow();
  });
  it('好钟点过了：头一张藏起，后面跟着下一天', () => {
    const h = overHour('rulian', '2027-01-01')!, html = zeriPage('/zeri/rulian', false, at('2027-01-01')).html;
    expect(h).toBeGreaterThan(12);
    expect(html).toContain(`data-h="${h}" data-d="2027-01-01"`);
    expect(html).toMatch(/data-alt hidden[^]{0,900}1月9日/);
  });
});

it('结婚按月页：说「周末没有」的，不再给介意的人一个周末', { timeout: 60_000 }, () => {
  for (const m of monthWindow(TODAY)) { const html = zeriPage(`/zeri/jiaqu/${m}`, false, at(TODAY)).html; if (html.includes('这个月的周末没有上吉、次吉')) expect(html, m).not.toMatch(/介意的用[^<]{0,12}（周[六日]）/); }
});
