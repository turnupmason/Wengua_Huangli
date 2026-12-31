/**
 * 按事看吉日专题页（server/zeri.ts，官网 /huangli/zeri/…）：内容与 App 免费预告同一个函数，不多给会员内容；
 * 繁体页、hreflang、站点地图；页面不出现规则集名称、版本号等内部字样。
 */
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { EVENT_LIST, HIDDEN_EVENTS, PICK_COUNT, RULESET } from '../src/domain/almanacShared';
import { plainSkip, teaserOf } from '../server/almanac';
import { beijingToday, zeriPage, zeriSitemap } from '../server/zeri';

const NOW = new Date('2026-12-14T20:00:00Z'); // 北京时间 12 月 15 日凌晨
const text = (html: string) => html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('按事看吉日专题页', () => {
  it('按北京时间算今天', () => expect(beijingToday(NOW)).toBe('2026-12-15'));

  // 第三十三批 7.05：头一张卡先给最近那天（点进 App 就是那天），今天、往后各月收成一行一个，点月份去按月页
  it('搬家：头一张卡是往后最近的好日子，点进 App 就是那天；三个月各给最好的一天，与免费预告同一天', () => {
    const { status, html } = zeriPage('/zeri/banjia', false, NOW);
    expect(status).toBe(200);
    const t = text(html);
    for (const [m, from] of [['2026-12', '2026-12-15'], ['2027-01', null], ['2027-02', null]] as const) {
      const best = teaserOf(m, 'banjia', undefined, from, undefined, undefined, false, undefined, undefined, 'full', undefined, undefined, plainSkip('banjia', m) /* App 没填资料时也让开过年那几天 */).best;
      // 1.34.0（D-0031）：2026-12 搬家 15 日以后的平日（17、24）逢两条旧书讲究降成凶，这个月没有能用的了，页面照说「没有」
      if (!best) expect(t).toContain('这个月没有合适的了');
      else expect(t).toContain(`${Number(best.date.slice(5, 7))}月${Number(best.date.slice(8))}日`);
      expect(html).toContain(`href="/huangli/zeri/banjia/${m}"`);
    }
    expect(t).toMatch(/最近的好日子 ，还有 39 天 1月23日（周六） 上吉 .*八部书怎么说这一天/);
    expect(html).toContain('class="btn" href="/huangli/app/#/pick?e=banjia&m=2027-01&d=2027-01-23&amp;bk=1"');
    expect(t).toMatch(/今天 12月15日（周二）/);
    expect(html).toContain('<link rel="canonical" href="https://wengualabs.com/huangli/zeri/banjia">');
    expect(html).toContain('hreflang="zh-Hant" href="https://wengualabs.com/huangli/zeri/banjia?lang=zh-Hant"');
    expect(html).toMatch(/<title>搬家入宅吉日：2027年每月哪天好/);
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
    // 十二月剩下的日子没有合适的，头一张直接给一月 23 日；第二张接着给二月，不重复同一天（第三十三批 7.05）
    expect(t).toMatch(/2026年12月剩下的日子 ?没有上吉、次吉的日子 ?。往后最近的好日子：.*2027年 ?1月23日（周六）.*上吉的新娘： ?属.*要避开的新娘： ?属.*要避开的新郎： ?属/);
    expect(t).toContain('2027年2月先看这天');
    expect(t.match(/1月23日（周六）/g)).toHaveLength(1);
    expect(t).toContain('选上两人的生肖，看得更准');
    expect(t).toMatch(/只知道一方也 ?能先看/);
  });

  it('丧事按最近能用排，写明更早的为什么排后', () => {
    const t = text(zeriPage('/zeri/anzang', false, NOW).html);
    expect(t).toMatch(/可以考虑\s*，/);
    expect(t).toMatch(/也能用：[ \d]+月/); // 同一行前面已写那天，这里只列别的（原来「能用的日子」把那天又列一遍）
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
    expect((html.match(/<li data-k="[^"]*"><a href="\/huangli\/zeri\/(?!kaigong)[a-z]+"/g) ?? []).length).toBe(PICK_COUNT); // 最上面常看的几件另列，不带搜索词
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
      // 头一张卡只有一个答案；八部书的题签一部不少（祭灶、考试这类先说习俗的也一样）；除虫、入殓、出殡《玉匣记》没有，另加看一部，画九个
      expect(html.match(/<section class="card( list)? ans">/g)).toHaveLength(1);
      expect(html.match(/<b class="shu">/g) ?? []).toHaveLength(['chuchong', 'rulian', 'chubin'].includes(id) ? 9 : 8);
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
