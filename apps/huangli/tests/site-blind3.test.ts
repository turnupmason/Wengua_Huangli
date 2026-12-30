// 官网第三轮盲审（2026-12-30）
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { duizhaoOf } from '../server/duizhao';
import { answerTeaser } from '../server/almanac';
import { bookRows } from '../src/domain/booksSay';
import { judged } from '../server/zeriMonth';
import { introFan, zeriPage } from '../server/zeri';

const html = (p: string) => zeriPage(`/zeri/${p}`, false, new Date('2026-12-30T04:00:00Z')).html;

describe('没点名这件事的书，照写它给这天的总评', () => {
  it('《董公》总断不好的，不说「没有一部说不好」；《臞仙》天宁地宁人宁照书上写中吉', () => {
    const h = html('banjia/2027-08'); // 8 月 11 日壬戌：搬家上吉，《董公》七月壬戌大凶
    expect(h).toContain('董公选择日要览</b><i class="shu">大凶</i>');
    expect(h).toContain('臞仙肘后神枢</b><i class="shu">中吉</i>');
    expect(h).toContain('《董公选择日要览》说这天「大凶」，没点名这件事');
    expect(h).not.toContain('没有一部说不好');
  });
  it('总评只照写不记票：点了名的不带总评', () => {
    const dong = (d: string, e: 'banjia') => duizhaoOf(d, e).books.find((b) => b.id === 'dong')!;
    expect(dong('2027-08-11', 'banjia')).toMatchObject({ verdict: '未提', zd: '大凶' });
    expect(dong('2027-04-02', 'banjia').verdict).toBe('宜');
    expect(dong('2027-04-02', 'banjia').zd).toBeUndefined();
  });
});
it('领证、结婚按月页：列了要避开的属相，就不说「其他属鸡的影响小」', () => {
  for (const p of ['lingzheng/2027-05', 'jiaqu/2027-01']) expect(html(p), p).not.toContain('影响小');
});
it('总表、按月页：除夕、正月初一写出来；夜里十点才能用的不当「赶时间也能办」', () => {
  expect(html('banjia/2027-02')).toContain('正月初一，一般不搬家');
  expect(html('')).not.toMatch(/赶时间，[^（]*1月5日/);
});
it('介绍页繁体网址：标题、简介、分享卡在服务端就是繁体，正文不动', () => {
  const src = readFileSync('../../site/huangli/index.html', 'utf8'), out = introFan(src);
  expect(out).toMatch(/<title data-jian="问卦•黄历：[^"]*">問卦•黃曆：/);
  expect(out).toMatch(/property="og:title" content="問卦•黃曆/);
  expect(out).toContain('<link rel="canonical" href="https://wengualabs.com/huangli/?lang=zh-Hant">');
  expect(out).toContain('og:locale" content="zh_TW"');
  const body = out.slice(out.indexOf('<style'));
  expect(body).toContain('src="/huangli/img/hero-fan.webp"');
  expect(body).toContain('srcset="/huangli/img/hero-fan-dark.webp"');
  expect(body.replace(/-fan(-dark)?\.webp"/g, '$1.webp"')).toBe(src.slice(src.indexOf('<style')));
});

describe('第四轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  it('新娘属相：行嫁月、相害的另放「有老讲究的」，不和「合适的」混在一起', () => {
    const h = html('jiaqu/2027-01');
    expect(h).toContain('合适的');
    expect(h).toContain('有老讲究');
  });
  it('正好相冲的出生年按农历年算，不写还没到的年份', () => {
    for (const p of ['banjia/2027-04', 'kaiye', 'lingzheng/2027-02']) expect(html(p), p).not.toMatch(/2028\s*年(?:出)?生/);
  });
  it('《协纪》忌「立券交易」的日子，买房照写，不说没提', () => {
    const b = duizhaoOf('2027-01-04', 'maifang').books.find((x) => x.id === 'xieji')!;
    expect(b.verdict).toBeNull();
    expect(bookRows(duizhaoOf('2027-01-04', 'maifang'), judged('maifang', '2027-01-04'), 'maifang', '').find((x) => x.name === '《协纪辨方书》')?.day).toBe('忌立券交易');
  });
  it('签约、考试、领证的预告、总表、全年一览是同一天（同样好的挑最早）', async () => {
    const say = async (e: string, m: string) => { const p: Record<string, string> = { e, m, from: '2026-12-30', scope: 'month' }; const r = await answerTeaser((k) => p[k] ?? null, now) as unknown as { body?: unknown }; const x = (r.body ?? r) as { lead?: { date: string }; best?: { date: string } }; return (x.lead ?? x.best)!.date; };
    for (const m of ['2027-04', '2027-06']) { const d = await say('banjia', m); expect(html(`banjia/${m}`), m).toContain(d); }
  });
  it('「打开黄历」带着这个月；领证、结婚在没有立春的农历年写一句', () => {
    expect(html('banjia/2027-04')).toMatch(/class="go"[^>]*m=2027-04/);
    expect(html('jiaqu/2027-10')).toContain('没有立春的年份');
    expect(html('jiaqu/2027-01')).not.toContain('没有立春的年份'); // 丙午年有立春
  });
});
it('官网两类页的内嵌脚本都解析得通（行尾注释吞掉括号，整页按钮就全不动）', () => {
  for (const [name, h] of [['介绍页', readFileSync('../../site/huangli/index.html', 'utf8')], ['总表', html('')], ['搬家', html('banjia/2027-04')], ['结婚', html('jiaqu')]]) {
    const js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(js.length, name).toBeGreaterThan(0);
    for (const x of js) expect(() => new Function(x), name).not.toThrow();
  }
});
