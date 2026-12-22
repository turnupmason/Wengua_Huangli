/** 第十一轮 W 组：按月看吉日、应季两页、分享落地页、更新记录。 */
import { describe, expect, it } from 'vitest';
import { eventMonth, teaserOf } from '../server/almanac';
import { GENGXIN, gengxinPage } from '../server/gengxin';
import { appPage } from '../server/sharePage';
import { zeriPage, zeriSitemap } from '../server/zeri';
import { MONTH_TOPICS, monthWindow, pickMonth, springOf } from '../server/zeriMonth';
import { RULESET, isGood, tierOf } from '../src/domain/almanacShared';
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
      if (!t.also) expect(p.best?.date, `${t.slug} ${m}`).toBe(teaserOf(m, t.ev, undefined, null).best?.date);
      if (p.best) for (const d of eventMonth(m, t.ev).days) if (isGood(d) && /吉/.test(tierOf(d))) expect(d.zonghe!.no, `${t.slug} ${d.date}`).toHaveLength(0);
    }
  });

  it.each(MONTH_TOPICS.map((t) => t.slug))('%s：打开就有日期、星期、冲谁、为什么日子少；没有好日子写最近哪天', (slug) => {
    const { status, html } = zeriPage(`/zeri/${slug}/2027-01`, false, NOW);
    const t = text(html);
    expect(status).toBe(200);
    expect(t).toMatch(/\d+月\d+日（周[一二三四五六日]）/);
    expect(t).toMatch(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]|往后最近/);
    expect(t).toContain('有书说忌的不算好日子');
    expect(t).not.toMatch(INNER);
    expect(t).not.toContain('最准');
    expect(html).toContain(`<link rel="canonical" href="https://wengualabs.com/huangli/zeri/${slug}/2027-01">`);
    for (const m of ['2026-12', '2027-02']) expect(html).toContain(`href="/huangli/zeri/${slug}/${m}"`);
  });

  it('本月没有好日子的，同一页写往后最近的好日子', () => {
    const t = text(zeriPage('/zeri/kaiye/2026-12', false, NOW).html);
    expect(t).toContain('没有合适的日子');
    expect(t).toMatch(/往后最近的好日子：2027年4月5日（周一）/);
  });

  it('标题、描述各不相同；都进站点地图', () => {
    const heads = MONTH_TOPICS.flatMap((t) => ['2027-01', '2027-02'].map((m) => zeriPage(`/zeri/${t.slug}/${m}`, false, NOW).html));
    for (const re of [/<title>(.*?)<\/title>/, /name="description" content="(.*?)"/]) expect(new Set(heads.map((h) => re.exec(h)![1])).size).toBe(12);
    const xml = zeriSitemap(NOW);
    for (const p of ['jiaqu/2027-05', 'tiche/2027-12', 'kaigong', 'chunjie-chuxing']) expect(xml).toContain(`/huangli/zeri/${p}</loc>`);
    expect(xml).toContain('/huangli/app/gengxin</loc>');
  });

  it('过去的月份转到事项页，太远的、乱写的 404', () => {
    expect(zeriPage('/zeri/kaiye/2026-11', false, NOW)).toMatchObject({ status: 301, to: '/huangli/zeri/kaiye' });
    expect(zeriPage('/zeri/tiche', false, NOW)).toMatchObject({ status: 302, to: '/huangli/zeri/tiche/2026-12' });
    for (const p of ['kaiye/2028-01', 'kaiye/2027-13', 'kaiye/x', 'banjia/2027-01/x', 'constructor', 'dongtu/2027-01']) expect(zeriPage(`/zeri/${p}`, false, NOW).status, p).toBe(404);
  });

  it('应季两页：年份取下一个春节；初四到初八逐天写，坏日子说照常开门', () => {
    expect(springOf('2026-12-22')).toMatchObject({ from: '2027-02-06', year: 2027 });
    expect(springOf('2027-03-07').year).toBe(2027); // 正月廿九还算这一年
    expect(springOf('2027-03-08').year).toBe(2028);
    const k = text(zeriPage('/zeri/kaigong', false, NOW).html);
    for (const d of ['2月9日', '2月10日', '2月11日', '2月12日', '2月13日']) expect(k).toContain(d);
    expect(k).toContain('照常开门');
    expect(text(zeriPage('/zeri/kaigong', false, new Date('2027-02-20T04:00:00Z')).html)).not.toContain('初四');
    expect(text(zeriPage('/zeri/chunjie-chuxing', false, NOW).html)).toMatch(/年前回家[\s\S]*年后出门、返程[\s\S]*照常走，不用改签/);
  });
});

describe('分享链接', () => {
  it('网址：标题要用的放问号后，其余留在井号后不发给服务器', () => {
    const q = new URLSearchParams('e=banjia&m=2027-01&d=2027-01-23&v=上吉&off=-480&w=妈妈&s=abc');
    expect(decodeURIComponent(shareHref('https://wengualabs.com/huangli/app/', 'banjia', '2027-01-23', q))).toBe('https://wengualabs.com/huangli/app/s/banjia/2027-01-23?v=上吉&off=-480#w=妈妈&s=abc');
    expect(shareHref('http://127.0.0.1:6061/index.html#/today', 'today', '2026-12-24')).toBe('http://127.0.0.1:6061/s/today/2026-12-24');
  });
  it('标题写日期、星期、事、等级，和页面同一等级', () => {
    const h = open('/s/banjia/2027-01-23')!.html;
    expect(h).toContain('og:title" content="2027年1月23日（周六）搬家：上吉');
    expect(h).toContain('og:image" content="https://wengualabs.com/huangli/img/og.png"');
    expect(open('/s/kaiye/2027-02-09')!.html).toMatch(/og:description" content="[^"]*这天不宜开业，往后最近的好日子是4月5日（周一）/);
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
      new Function('location', /<script>([\s\S]*?)<\/script>/.exec(html)![1])({ ...loc, replace: (u: string) => { to = u; } });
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
