/** 第十一轮 W 组：按月看吉日、应季两页、分享落地页、更新记录。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eventMonth, plainSkip, teaserOf } from '../server/almanac';
import { GENGXIN, gengxinPage } from '../server/gengxin';
import { appPage } from '../server/sharePage';
import { zeriPage, zeriSitemap } from '../server/zeri';
import { MONTH_TOPICS, monthWindow, pickMonth, springOf } from '../server/zeriMonth';
import { dayFacts } from '../server/yuxiaji';
import { RULESET, isGood, tierOf } from '../src/domain/almanacShared';
import { fxRegion } from '../src/domain/products';
import { gradeOf, shu81, strokesOf, wuge, ziLib } from '../src/domain/qiming';
import { shareHref } from '../src/domain/shareLink';

const NOW = new Date('2026-12-22T04:00:00Z');
const text = (html: string) => html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const INNER = /yuxiaji|规则集|版本号|底本|审定|裁决|分支|D-\d{4}|\.tsx?\b|\d\.\d+\.\d/;
const open = (path: string) => appPage(new URL(`https://x${path}`));

describe('按月看吉日', () => {
  const win = monthWindow('2026-12-22');
  it('本月起 13 个月，跨年', () => { expect(win).toHaveLength(13); expect(win[0]).toBe('2026-12'); expect(win[12]).toBe('2027-12'); });

  it('最好的一天就是免费预告那一天；列为好日子的没有一部书说忌', () => {
    for (const t of MONTH_TOPICS.filter((x) => x.ev !== 'jiaqu')) for (const m of ['2027-01', '2027-02', '2027-06']) {
      const p = pickMonth(t, m, null);
      const f = teaserOf(m, t.ev, undefined, null, undefined, undefined, false, undefined, undefined, 'full', undefined, undefined, plainSkip(t.ev, m)); // 没填资料的 App 让开同样几天
      if (f.top || t.ev !== 'chuxing') /* 出远门整月只有「平」的给最早能走的，site-app-head 逐月对 */ expect(p.best?.date, `${t.slug} ${m}`).toBe(f.best?.date);
      if (p.best) for (const d of eventMonth(m, t.ev).days) if (isGood(d) && /吉/.test(tierOf(d))) expect(d.zonghe!.no, `${t.slug} ${d.date}`).toHaveLength(0);
    }
  });

  it.each(MONTH_TOPICS.map((t) => t.slug))('%s：打开就有日期、星期、冲谁、为什么日子少；没有好日子写最近哪天', (slug) => {
    const { status, html } = zeriPage(`/zeri/${slug}/2027-01`, false, NOW);
    const t = text(html);
    expect(status).toBe(200);
    expect(t).toMatch(/\d+月\d+日（周[一二三四五六日]）/);
    expect(t).toMatch(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]|往后最近/);
    expect(t).toContain('说忌的不比说宜的少，标「凶」') /* 原写「不算好日子」：《剋择讲义》只说稍有不利的那天仍可能是次吉（第三十三批，5 月 24 日开业），说准 */;
    expect(t).not.toMatch(INNER);
    expect(t).not.toContain('最准');
    expect(html).toContain(`<link rel="canonical" href="https://wengualabs.com/huangli/zeri/${slug}/2027-01">`);
    for (const m of ['2026-12', '2027-02']) expect(html).toContain(`href="/huangli/zeri/${slug}/${m}"`);
  });

  it('本月没有好日子的，同一页写往后最近的好日子', () => {
    const t = text(zeriPage('/zeri/kaiye/2026-12', false, NOW).html);
    expect(t).toContain('没有合适的日子');
    expect(t).toMatch(/往后最近的好日子： ?还有 \d+ 天 2027年4月5日（周一）/);
  });

  it('标题、描述各不相同；都进站点地图', () => {
    const heads = MONTH_TOPICS.flatMap((t) => ['2027-01', '2027-02'].map((m) => zeriPage(`/zeri/${t.slug}/${m}`, false, NOW).html));
    for (const re of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/]) expect(new Set(heads.map((h) => re.exec(h)![1])).size).toBe(14); // r15-11：加了「领证」
    const xml = zeriSitemap(NOW);
    for (const p of ['jiaqu/2027-05', 'tiche/2027-12', 'kaigong', 'chunjie-chuxing']) expect(xml).toContain(`/huangli/zeri/${p}</loc>`);
    expect(xml).toContain('/huangli/app/gengxin</loc>');
  });

  it('过去的月份转到事项页，太远的、乱写的 404', () => {
    expect(zeriPage('/zeri/kaiye/2026-11', false, NOW)).toMatchObject({ status: 301, to: '/huangli/zeri/kaiye' });
    expect(zeriPage('/zeri/tiche', false, NOW)).toMatchObject({ status: 302, to: '/huangli/zeri/tiche/2026-12' });
    for (const p of ['kaiye/2028-01', 'kaiye/2027-13', 'kaiye/x', 'banjia/2027-01/x', 'constructor', 'dongtu/2027-01']) expect(zeriPage(`/zeri/${p}`, false, NOW).status, p).toBe(404);
  });

  it('应季两页：年份取下一个春节；初四到初八逐天写，照习俗开门、写钟点', () => {
    expect(springOf('2026-12-22')).toMatchObject({ from: '2027-02-06', year: 2027 });
    expect(springOf('2027-03-07').year).toBe(2027); // 正月廿九还算这一年
    expect(springOf('2027-03-08').year).toBe(2028);
    const k = text(zeriPage('/zeri/kaigong', false, NOW).html);
    for (const d of ['2月9日', '2月10日', '2月11日', '2月12日', '2月13日']) expect(k).toContain(d);
    expect(k).toContain('日子是习俗定的，不用另挑'); // r18-5、D-0039：原来写「大凶……照常开门」
    expect(text(zeriPage('/zeri/kaigong', false, new Date('2027-02-20T04:00:00Z')).html)).not.toContain('初四');
    expect(text(zeriPage('/zeri/chunjie-chuxing', false, NOW).html)).toMatch(/年前回家[\s\S]*年后出门、返程[\s\S]*照常走，不用改签/);
  });
});

describe('分享链接', () => {
  it('网址：标题要用的放问号后，其余留在井号后不发给服务器', () => {
    const q = new URLSearchParams('e=banjia&m=2027-01&d=2027-01-23&v=上吉&off=-480&w=妈妈&s=abc');
    expect(decodeURIComponent(shareHref('https://wengualabs.com/huangli/app/', 'banjia', '2027-01-23', q))).toBe('https://wengualabs.com/huangli/app/s/banjia/2027-01-23?v=1&off=-480#w=妈妈&s=abc'); // 等级写短代号（round30）
    expect(shareHref('http://127.0.0.1:6061/index.html#/today', 'today', '2026-12-24')).toBe('http://127.0.0.1:6061/s/today/2026-12-24');
  });
  it('标题写日期、星期、事、等级，和页面同一等级', () => {
    const h = open('/s/banjia/2027-01-23')!.html;
    expect(h).toContain('og:title" content="2027年1月23日（周六）搬家：上吉');
    expect(open('/s/chuxing/2027-02-20')!.html).not.toContain('黑道'); // 这天出行上吉、日子是黑道日
    expect(h).toContain('og:image" content="https://wengualabs.com/huangli/app/s/card/2027-01-23-0.png"'); // 第十一轮 r38-7：配图写那天日期和等级（原来都是同一张 og.png）
    expect(open('/s/kaiye/2026-12-25')!.html).toMatch(/og:description" content="[^"]*这天不宜开业，往后最近的好日子是2027年4月5日（周一，逢清明）/); // 原拿正月初四当例子，那天照习俗开工，不再说「不宜」（round40-7b）
    expect(open('/s/today/2026-12-24')!.html).toContain('og:title" content="2026年12月24日（周四）黄历：宜');
  });
  it('分享人按自己家算的等级不同：标题不写等级，也不照抄网址', () => {
    const h = open('/s/banjia/2027-01-23?v=%E5%87%B6')!.html;
    expect(h).toContain('og:title" content="2027年1月23日（周六）搬家 ·');
    expect(open('/s/banjia/2027-01-23?v=%3Cscript%3Ealert(1)%3C/script%3E')!.html).not.toContain('alert(1)');
  });
  it('不对的日期、不认识的事回首页', () => {
    for (const p of ['/s', '/s/', '/s/nope/2027-01-23', '/s/jiaoniu/2027-01-23', '/s/banjia/2027-02-30', '/s/banjia/%3Cb%3E', '/s/constructor/2027-01-23', '/s/banjia/2027-01-23/x', '/s/banjia/9999-01-01']) expect(open(p), p).toMatchObject({ status: 302, to: '/huangli/app/' });
    expect(open('/')).toBeNull();
    expect(open('/something')).toBeNull();
  });
  it('点开进 App 那一天，问号、井号后的参数都带上', () => {
    const run = (html: string, loc: { pathname: string; search: string; hash: string }) => {
      let to = '';
      new Function('location', 'navigator', /<script>([\s\S]*?)<\/script>/.exec(html)![1])({ ...loc, replace: (u: string) => { to = u; } }, { serviceWorker: { controller: {} } }); // 装过外壳的马上走；头一回的等 App 下齐，见 round40-8-first
      return to;
    };
    const { html } = open('/s/banjia/2027-01-23')!;
    expect(run(html, { pathname: '/huangli/app/s/banjia/2027-01-23', search: '?v=x&off=-480&lang=zh-Hant', hash: '#s=abc' })).toBe('/huangli/app/#/pick?e=banjia&m=2027-01&d=2027-01-23&v=x&off=-480&s=abc');
    expect(run(open('/s/today/2026-12-24')!.html, { pathname: '/s/today/2026-12-24', search: '', hash: '' })).toBe('/#/today?d=2026-12-24');
  });
});

describe('更新记录', () => {
  it('按日期倒序、每条一句、不露内部词；有媒体素材和联系邮箱', () => {
    const ds = GENGXIN.map((g) => g.date);
    expect(ds).toEqual([...new Set(ds)].sort().reverse());
    for (const x of GENGXIN.flatMap((g) => g.items)) { expect(x).not.toMatch(INNER); expect(x.length, x).toBeLessThan(50); expect(x.match(/。/g), x).toHaveLength(1); }
    const h = gengxinPage(false);
    expect(h).not.toContain(RULESET.version);
    expect(text(h)).toContain('support@wengualabs.com');
    expect(h.match(/\.webp" download/g)).toHaveLength(3);
    expect(open('/gengxin')!.status).toBe(200);
  });
});

describe('介绍页', () => {
  const page = readFileSync(resolve('../../site/huangli/index.html'), 'utf8').replace(/\r/g, '');
  it('参考币种：时区优先、再看语言，和 App 同一结果；认不出留美元', () => {
    const src = /function placeOf\(\) \{[\s\S]*?\n\}/.exec(page)![0] + /\/\/ 默认币种照访客所在地[\s\S]*?\n(\(function \(\) \{[\s\S]*?\n\}\)\(\);)/.exec(page)![1];
    const values = [...page.matchAll(/<option value="([A-Z]{2})">/g)].map((m) => m[1]);
    const run = (tz: string, languages: string[]) => {
      const currency = { value: '', querySelector: (s: string) => (values.includes(/"(.*)"/.exec(s)![1]) ? {} : null) };
      const DTF = { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: tz }) }), Locale: Intl.Locale };
      new Function('currency', 'navigator', 'Intl', src)(currency, { languages, language: languages[0] }, DTF);
      return currency.value;
    };
    for (const [tz, l] of [['Asia/Shanghai', ['en-US']], ['Asia/Hong_Kong', ['zh-CN']], ['Asia/Singapore', ['en']], ['America/Vancouver', ['zh-CN']], ['Australia/Sydney', ['zh-CN']], ['Europe/London', ['zh-TW']], ['America/Los_Angeles', ['en-US']], ['America/Los_Angeles', ['zh-TW']], ['America/Los_Angeles', ['zh-CN']], ['America/New_York', ['zh-CN']], ['Europe/Paris', ['fr-FR', 'en-GB']], ['', ['bad_tag', 'zh-Hant']]] as [string, string[]][]) expect(run(tz, l), `${tz} ${l}`).toBe(fxRegion(l, tz) ?? '');
    expect(values).toHaveLength(9);
  });
  it('起名例子：字都带木、人格、地格、总格都吉', () => {
    const D = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
    const lib = ziLib(D('qiming-zi.json'));
    const t81 = shu81(D('qiming-wuge.json'));
    const wx = new Map((D('qiming-peizi.json').zi as { z: string; wx: string }[]).map((x) => [x.z, x.wx]));
    const n = (z: string) => strokesOf(lib.get(z)!, lib.get(z)!.fan);
    const names = [...page.matchAll(/<dt>沈(..)<\/dt>/g)].map((m) => m[1]);
    expect(names).toHaveLength(3);
    for (const m of names) {
      expect([...m].some((z) => wx.get(z) === '木'), m).toBe(true);
      const w = wuge([n('沈')], [...m].map(n))!;
      for (const g of [w.ren, w.di, w.zong]) expect(gradeOf(g, t81), m).toBe('吉');
    }
    // 2026-12-01（大雪前）：丙午年、己亥月、己酉日，火土水金，没有木
    expect(dayFacts('2026-12-01').ganzhi).toBe('己酉');
  });
  it('首屏一张画面；坏日子的示例给出路，写的日子和现行结论一致', () => {
    // 第十轮 p02-N1、p31-N2：首屏只留一张手机画面（浮层小卡删了），日期、等级、时辰见 site-examples.test.ts
    expect(page.match(/class="(?:phone|peek)"/g)).toEqual(['class="phone"']);
    expect(tierOf(eventMonth('2027-01', 'banjia').days[22])).toBe('上吉');
    expect(tierOf(eventMonth('2027-04', 'kaiye').days[4])).toBe('上吉');
    expect(tierOf(eventMonth('2027-04', 'titou').days[14])).toBe('上吉');
    expect(page).toContain('这个月 5&nbsp;日是上吉');
    expect(page).toContain('这个月 15&nbsp;日是上吉');
    for (const s of ['没有广告，不用登录', '为什么，用白话告诉你', '每部书怎么说']) expect(page.slice(0, page.indexOf('id="example"'))).toContain(s);
  });
  it('链接都落得到：按月页、更新记录', () => {
    for (const [, id] of page.matchAll(/href="\/huangli\/zeri\/([\w-]+)"/g)) expect([200, 302], id).toContain(zeriPage(`/zeri/${id}`, false, NOW).status);
    // 顶栏外多了两处：常见问题「iPhone 版什么时候上架」和价格下面那句（第十一轮 r33-6）
    expect(page.match(/href="\/huangli\/app\/gengxin/g)).toHaveLength(3);
  });
});
