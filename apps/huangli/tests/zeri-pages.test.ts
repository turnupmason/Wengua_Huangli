/**
 * 按事看吉日专题页（server/zeri.ts，官网 /huangli/zeri/…）：内容与 App 免费预告同一个函数，不多给会员内容；
 * 繁体页、hreflang、站点地图；页面不出现规则集名称、版本号等内部字样。
 */
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS, PICK_COUNT, RULESET } from '../src/domain/almanacShared';
import { teaserOf } from '../server/almanac';
import { beijingToday, zeriPage, zeriSitemap } from '../server/zeri';

const NOW = new Date('2026-12-14T20:00:00Z'); // 北京时间 12 月 15 日凌晨
const text = (html: string) => html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('按事看吉日专题页', () => {
  it('按北京时间算今天', () => expect(beijingToday(NOW)).toBe('2026-12-15'));

  it('搬家：三个月各给最好（或可考虑）的一天，与免费预告同一天，链到 App 对应月份', () => {
    const { status, html } = zeriPage('/zeri/banjia', false, NOW);
    expect(status).toBe(200);
    const t = text(html);
    for (const [m, from] of [['2026-12', '2026-12-15'], ['2027-01', null], ['2027-02', null]] as const) {
      const best = teaserOf(m, 'banjia', undefined, from).best;
      // 1.34.0（D-0031）：2026-12 搬家 15 日以后的平日（17、24）逢两条旧书讲究降成凶，这个月没有能用的了，页面照说「没有」
      if (!best) expect(t).toContain('这个月没有宜搬家入宅的日子');
      else expect(t).toContain(`${Number(best.date.slice(5, 7))}月${Number(best.date.slice(8))}日`);
      expect(html).toContain(`/huangli/app/#/pick?e=banjia&amp;m=${m}`.replace('&amp;', '&'));
    }
    expect(t).toContain('今天（12月15日，周二）');
    expect(html).toContain('<link rel="canonical" href="https://wengualabs.com/huangli/zeri/banjia">');
    expect(html).toContain('hreflang="zh-Hant" href="https://wengualabs.com/huangli/zeri/banjia?lang=zh-Hant"');
    expect(html).toMatch(/<title>搬家入宅吉日：2026年12月到2027年2月哪天好/);
  });

  it('不给会员内容、不露内部字样', () => {
    for (const id of ['banjia', 'anzang', 'manyue', 'kaiye']) {
      const t = text(zeriPage(`/zeri/${id}`, false, NOW).html);
      expect(t).not.toContain(RULESET.version);
      expect(t).not.toMatch(/yuxiaji|规则集|底本待核|审定/);
      expect(t).not.toMatch(/推荐时辰：|宜时|吉时：/); // 时辰留给会员
    }
  });

  // 第十一轮 W-6（获客调研第 5 条）：打开先有日期，再让人选生肖；原来一个日期也没有
  it('婚嫁先给不分生肖的日子，再引到 App 选两人生肖', () => {
    const t = text(zeriPage('/zeri/jiaqu', false, NOW).html);
    for (const m of ['2026年12月', '2027年1月']) expect(t).toContain(`${m}先看这天`);
    expect(t).toMatch(/1月23日（周六）.*新娘是好日子： ?属.*新娘要避开： ?属.*新郎要避开： ?属/);
    expect(t).toContain('选上两人的生肖，看得更准');
    expect(t).toMatch(/只知道一方也 ?能先看/);
  });

  it('丧事按最近能用排，写明更早的为什么排后', () => {
    const t = text(zeriPage('/zeri/anzang', false, NOW).html);
    expect(t).toContain('可优先考虑');
    expect(t).toContain('这个月能用的日子');
  });

  it('繁体页：整页转繁，切换链接写「简体」，站内链接带 ?lang=zh-Hant', () => {
    const { html } = zeriPage('/zeri/banjia', true, NOW);
    expect(html).toContain('<html lang="zh-Hant">');
    expect(html).toContain('>简体</a>');
    expect(text(html)).toContain('搬進新家');
    expect(html).toContain('href="/huangli/zeri/?lang=zh-Hant"');
    expect(html).toContain('href="/huangli/?lang=zh-Hant#method"');
    expect(html).toContain('<link rel="canonical" href="https://wengualabs.com/huangli/zeri/banjia?lang=zh-Hant">');
  });

  it('目录页列出全部可选的事；隐藏的、不认识的回 404 且不收录', () => {
    const { status, html } = zeriPage('/zeri/', false, NOW);
    expect(status).toBe(200);
    expect((html.match(/href="\/huangli\/zeri\/[a-z]+"/g) ?? []).filter((x) => !x.includes('kaigong')).length).toBe(PICK_COUNT); // 开工吉日是应季页，不算一件事
    for (const bad of ['/zeri/jiaoniu', '/zeri/nope']) {
      const r = zeriPage(bad, false, NOW);
      expect(r.status).toBe(404);
      expect(r.html).toContain('noindex');
    }
  });

  // 一件事一条：整个 117 页放在一条里会长时间占住测试进程，机器忙时 vitest 报「Timeout calling onTaskUpdate」
  const shown = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
  it.each(shown.map((e) => e.id))('%s 能出页', (id) => {
    for (const hant of [false, true]) {
      const { status, html } = zeriPage(`/zeri/${id}`, hant, new Date('2026-12-19T15:27:53Z'));
      expect(status).toBe(200);
      expect(html).toContain(`#/pick?e=${id}`);
      if (id !== 'jiaqu') expect(html.match(/class="card month"/g)).toHaveLength(3);
    }
  });

  it('站点地图一页不少', () => {
    const xml = zeriSitemap();
    // 目录＋每件事＋六件事各 13 个月＋应季两页＋更新记录（第十一轮 W-6、W-2）
    expect((xml.match(/<loc>/g) ?? []).length).toBe(1 + shown.length + 7 * 13 + 2 + 1); // 第十一轮 r15-11：按月看加了「领证」
    expect(xml).not.toContain('jiaoniu');
  });
});

// 连续多个同步重算期间也要给 Vitest 回传进度的机会。
afterEach(async () => { await yieldToRunner(); });
