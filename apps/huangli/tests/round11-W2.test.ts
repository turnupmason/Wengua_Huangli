/** 第十一轮 W 组：官网按月、按事、应季页上列的每一天，等级和「只有几点能用」都和 App 同一个函数一致；最好的一天就是选日子免费预告那一天。 */
import { fullFirst, rowCard, soonFirst } from '../src/domain/pickCard';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setImmediate as breathe } from 'node:timers/promises';
import { afterEach, describe, expect, it } from 'vitest';
import { answerTeaser, oftenOf, plainSkip, teaserOf, yearCount } from '../server/almanac';
import { gengxinPage } from '../server/gengxin';
import { zeriPage } from '../server/zeri';
import { MONTH_TOPICS, WORK_FIRST, monthWindow, officeFirst } from '../server/zeriMonth';
import { BOOKS_N, RATING_BOOKS, ZODIAC, type EventId } from '../src/domain/almanacShared';
import { bookRows } from '../src/domain/booksSay';
import { isOfficeDay, holidayOf } from '../src/domain/holidays';
import { fxRegion, HUANGLI_PRODUCTS, REFUND_NOTE } from '../src/domain/products';
import { chongPartners, partnerLabel, type Jia } from '../src/services/jia';
import { parseRoute } from '../src/ui/App';

const TODAY = '2026-12-22', NOW = new Date(`${TODAY}T04:00:00Z`);
const html = (p: string) => { const r = zeriPage(`/zeri/${p}`, false, NOW); expect(r.status, p).toBe(200); return r.html.replace(/<span class="(?:nw|yy)">([^<]*)<\/span>|<small>(\d{4}年)<\/small>/g, "$1$2"); };
const pad = (n: string) => n.padStart(2, '0');
type Said = { date: string; tier: string; only: string };
/** 页面上每个「某月某日（周几）＋等级章」：答案卡的大日期、一行一天的列表、十二生肖的格子（第三十三批 7.05 改版）。 */
function said(h: string, month: string): Said[] {
  const out: Said[] = [];
  for (const m of h.matchAll(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日(?:（周| 周)(.)）?((?:<small[^>]*>[^<]*<\/small>)*)(?:<\/(?:a|b|span)>|\s)*<b class="seal \w+">(..?)<\/b>(?:<span class="only">([^<]*)<\/span>)?/g)) {
    const [, y, mo, d, w, small, tier, only] = m;
    // 没写年份的，按星期几认是哪一年；星期写错了就一年都对不上
    const [y0] = month.split('-').map(Number);
    const date = (y ? [y] : [y0, y0 + 1, y0 - 1]).map((k) => `${k}-${pad(mo)}-${pad(d)}`).find((k) => '日一二三四五六'[new Date(`${k}T00:00:00Z`).getUTCDay()] === w)!;
    expect(date, m[0]).toBeTruthy();
    out.push({ date, tier, only: only ?? (/(?:只有[^，<]*能用)/.exec(small ?? '')?.[0] ?? '') });
  }
  return out;
}
const app = (e: EventId, date: string, bride?: string) => { const t = oftenOf(date, 1, [{ e, ...(bride ? { couple: { bride } } : {}) }]).days[0].tiers[0]; return { date, tier: t.tier, only: t.only ?? '' }; };
/** App 免费版选日子：不带生肖、不填我家。 */
const free = (e: string, m: string) => answerTeaser((k) => ({ m, e, from: TODAY, skip: 'plain' /* App 没填资料时让开的过年那几天、装修逢放假 */ } as Record<string, string>)[k] ?? null, NOW).body as ReturnType<typeof teaserOf>;
afterEach(async () => { await breathe(); });

describe('官网列的日子和 App 一致', () => {
  const win = monthWindow(TODAY);
  const plain = MONTH_TOPICS.filter((t) => t.ev !== 'jiaqu');
  for (const t of plain) it(`${t.slug} 十三个月：等级、几点能用、最好的一天、最近的好日子`, async () => {
    for (const m of win) {
      const h = html(`${t.slug}/${m}`), list = said(h, m), t0 = free(t.ev, m);
      for (const s of list) expect(s, `${t.slug} ${m}`).toEqual(app(t.ev, s.date));
      // 第十一轮结论卡（协调人定）：头一行是等级最高里最早的那天（这个月没有的，是往后最近的），上班日紧跟着；考试没有结论卡，照旧先给上班日
      const p1 = teaserOf(m, t.ev, undefined, m === TODAY.slice(0, 7) ? TODAY : null, undefined, undefined, false, TODAY, undefined, t0.top ? 'now' : 'year', undefined, undefined, plainSkip(t.ev, m)), lead = t0.top ? (m !== TODAY.slice(0, 7) && fullFirst(p1 as never) ? p1.best /* 最早那天只有一两个钟点的，先说最好那天，和 App 同一条 */ : p1.lead) : p1.year?.lead /* 出远门的除夕不排头（十七轮 N18-B，原 N12-H） */, first = lead ?? t0.best;
      const off = officeFirst(t.ev, m, m === TODAY.slice(0, 7) ? TODAY : null, (t0.top ? first : t0.best)?.date);
      if (off) expect(isOfficeDay(off.date, holidayOf(off.date, 'cn')), off.date).toBe(true);
      if (rowCard(t.ev)) { /* 好日子还远的，先给最近能办的那天（G2） */ const wait = m === TODAY.slice(0, 7) ? p1.year?.wait : undefined, top = wait && soonFirst(t.ev, TODAY, lead, wait) ? wait : first; if (top) expect(list[0].date, `${t.slug} ${m} 头一行`).toBe(top.date); if (off) expect(list[1].date, `${t.slug} ${m} 上班日`).toBe(off.date); } else if (off && t0.best) expect(list[0].date, `${t.slug} ${m} 上班日`).toBe(off.date);
      if (t0.best && (t0.top || t.ev !== 'chuxing') /* 出远门整月只有「平」的给最早能走的，site-app-head 逐月对 */) expect(list.map((x) => x.date), `${t.slug} ${m} 最好`).toContain(t0.best.date);
      if (!t0.top) {
        const near = /往后最近[\s\S]*?(\d{4})年(\d+)月(\d+)日/.exec(h);
        expect(near && `${near[1]}-${pad(near[2])}-${pad(near[3])}`, `${t.slug} ${m} 最近`).toBe(lead?.date ?? yearCount(m, t.ev, undefined, TODAY).near?.date); // 第十一轮结论卡：等级最高里最早的那天，和 App 第一行同一天
      }
      await breathe();
    }
  }, 120000);
  it('结婚、领证按新娘生肖列的，等级同 App；领证只列工作日', async () => {
    for (const slug of ['jiaqu', 'lingzheng']) for (const m of ['2027-01', '2027-04', '2027-08']) {
      const rows = html(`${slug}/${m}`).split('<li>').map((x) => /<b class="nm">(?:新娘|女方)属(.)<\/b>(.*class="seal.*)<\/a><\/li>/.exec(x)).filter((x) => !!x);
      expect(rows.length).toBeGreaterThan(0);
      for (const [, a, x] of rows) {
        const [s] = said(x, m), z = ZODIAC.find((k) => k.animal === a)!.zhi;
        expect(s.tier, `${slug} ${a} ${s.date}`).toBe(app('jiaqu', s.date, z).tier);
        if (slug === 'lingzheng') expect(isOfficeDay(s.date, holidayOf(s.date, 'cn')), s.date).toBe(true);
      }
      await breathe();
    }
    expect(parseRoute('#/pick?e=jiaqu&m=2027-01&lz=1')).toMatchObject({ page: 'pick', pick: { event: 'jiaqu', cert: true } });
  }, 120000);
  it('按事页：开业全年一览、三个月，每一天同 App；没有的月份直接给最近那天', () => {
    const h = html('kaiye');
    const year = said(h.slice(h.indexOf('id="year"')), '2027-01');
    expect(year.length).toBeGreaterThan(10);
    expect(h).toContain('2027年开业吉日，全年一览');
    for (const s of said(h, '2026-12')) expect(s).toEqual(app('kaiye', s.date));
    for (const [i, s] of year.entries()) { const f = answerTeaser((k) => ({ m: s.date.slice(0, 7), e: 'kaiye', from: TODAY, scope: 'month' } as Record<string, string>)[k] ?? null, NOW).body as ReturnType<typeof teaserOf>; expect(s.date, String(i)).toBe((f.lead ?? f.best)?.date); } // 同样好的写最早的，同 App 结论卡
    expect(h).toContain('#/pick?e=kaiye&m=2027-04&d=2027-04-05&amp;bk=1">看4月5日');
    expect(h).toContain('只有 13–15 点能用');
  });
  it('出行：没有好日子的月份给最近的一天，另写年前年后，和 App 二月同一天（r07-3）', () => {
    const sp = free('chuxing', '2027-02').spring!;
    for (const p of ['chuxing/2026-12', 'chuxing/2027-02', 'chunjie-chuxing']) {
      const ds = said(html(p), '2027-01').map((s) => s.date);
      expect(ds, p).toContain(sp.before!.date);
      expect(ds, p).toContain(sp.after!.date);
    }
  });
  it('开工页：右上角去开业；初四到初八先说照习俗、给钟点；择日书另看是凶的只在上面说一句，不逐行挂', () => {
    const h = html('kaigong');
    expect(h).toMatch(/class="go" href="\/huangli\/app\/#\/pick\?e=kaiye"/);
    expect(h).not.toContain('#/today');
    const rows = [...h.matchAll(/<li><a href="[^"]*&d=([\d-]+)"><b class="lab">初(.)<\/b><span class="yd">[^<]*<small class="hrs">([\s\S]*?)<\/small>/g)].map(([x, d, n, at]) => [x, n, at, d]);
    expect(rows.map((r) => r[1]).join('')).toBe('四五六七八');
    for (const [, , at] of rows) expect(at).toMatch(/\d+–\d+ 点/);
    expect(rows.every(([, , , d]) => /凶/.test(app('kaiye', d).tier))).toBe(true);
    expect(h).toContain('单按择日书看，这几天都算不上好日子；照习俗办的不用理会');
    expect(h).not.toContain('另外择日看');
    expect(h.indexOf('照习俗来')).toBeLessThan(h.indexOf('class="seal'));
  });
  it('提车：和选日子「签约交易」同一套', () => {
    for (const m of ['2027-01', '2027-04']) expect(said(html(`tiche/${m}`), m)[0]).toEqual(said(html(`qiyue/${m}`), m)[0]);
    expect(html('tiche/2027-04')).toContain('签约交易');
  });
  it('书数全站一个来源：名单＝评级真正列的那几部；静态页、日课单、选日子页写的都是这个数', () => {
    const rows = ((b) => bookRows(b.duizhao, b.judged, 'banjia', '搬家').map((r) => r.name.replace(/[《》]/g, '')))(free('banjia', '2027-01').best!.books!);
    expect(rows.map((r) => r.replace('钦定', '').replace('选择', '')).sort()).toEqual(RATING_BOOKS.map((b) => b.replace('选择', '')).sort());
    const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
    for (const p of ['../../site/huangli/index.html', 'index.html', 'src/domain/pro.ts', 'src/domain/rank.ts', 'src/ui/PickView.tsx', 'src/ui/PickMore.tsx', 'src/ui/SnapCard.tsx', 'server/zeri.ts', 'server/zeriMonth.ts']) for (const [x, n] of src(p).matchAll(/([一二三四五六七八九十]+部)(?:择日)?古书/g)) if (!/^几/.test(x)) expect(n, `${p} ${x}`).toBe(BOOKS_N);
  });
  it('先给上班日的几件和选日子同一张单', () => {
    const list = /WORK_FIRST = new Set<[^>]*>\(\[([^\]]*)\]/.exec(readFileSync(resolve(__dirname, '../src/services/pickArgs.ts'), 'utf8'))![1];
    expect([...list.matchAll(/'(\w+)'/g)].map((x) => x[1])).toEqual([...WORK_FIRST]);
  });
  it('都说八部；目录能按现代说法搜到', () => {
    for (const p of ['', 'banjia', 'jiaqu', 'banjia/2027-01', 'kaigong']) expect(html(p)).not.toMatch(/七部择日/);
    const h = html('');
    for (const [w, id] of [['提车', 'qiyue'], ['面试', 'kaoshi'], ['乔迁', 'banjia']]) expect(new RegExp(`data-k="[^"]*${w}[^"]*"><a href="/huangli/zeri/${id}"`).test(h) || h.includes(`/huangli/zeri/${id}"><b class="nm">${w}`), w).toBe(true);
  });
  it('在美国用中文手机，价格不折人民币（r32-7）', () => expect(fxRegion(['zh-CN'], 'America/Los_Angeles')).toBeNull());
});
describe('合伙人另存成一套资料（r20-2）', () => {
  // 虚构：我属蛇（1989），合伙人小林属猴（1992）
  const me: Jia = { name: '我', single: true, birth: '1989-05-05' }, lin: Jia = { name: '合伙人小林', single: true, birth: '1992-05-05' }, home: Jia = { name: '爸妈家', birth: '1992-05-05' };
  afterEach(() => localStorage.clear());
  const names = (j: Jia, sets: Jia[], chong: string) => { localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets })); return chongPartners(j, `?${chong}`).map((p) => partnerLabel(p.name)); };
  it('看自己这套，照合伙人提醒；切到合伙人那套，提醒的是「你」；别的套不提', () => {
    expect(names(me, [me, lin], '申')).toEqual(['合伙人小林']);
    expect(names(me, [me, lin], '巳')).toEqual([]);
    expect(names(lin, [me, lin], '巳')).toEqual(['你']);
    expect(names(me, [me, home], '申')).toEqual([]);
  });
});
describe('介绍页（第十一轮）', () => {
  const page = readFileSync(resolve('../../site/huangli/index.html'), 'utf8');
  it('深浅色能切回；领证、提车、年后开工各进各的页；对比表不拿没来源的说法说别家', () => {
    expect(page).toMatch(/<button[^>]*id="theme"/);
    expect(page).toContain("'wengua.web.theme'");
    for (const id of ['tiche', 'kaigong', 'jizao', 'lingzheng']) expect(page, id).toContain(`/huangli/zeri/${id}"`);
    expect(page).not.toMatch(/常见黄历软件|开屏/);
  });
  it('页面上链到的更新记录、媒体素材、分享落地、按事页，上线后都交给程序出页，不会落到今日页（r33-8）', () => {
    const first = readFileSync(resolve('wrangler.jsonc'), 'utf8').match(/"run_worker_first": \[([^\]]*)\]/)![1];
    for (const p of ['/gengxin', '/s/*', '/zeri', '/zeri/*']) expect(first, p).toContain(`"${p}"`);
    expect(page).toContain('/huangli/app/gengxin"');
    expect(gengxinPage(false)).toContain('id="media"');
  });
  it('两个套餐的按钮写「免费试 7 天」，紧上面写清包月还是包年、多少钱、自动续费、在哪取消，价格和 App 同一个数（r32-3、D-0039）', () => {
    for (const [plan, name, p] of [['month', '月度会员', HUANGLI_PRODUCTS[0]], ['year', '年度会员', HUANGLI_PRODUCTS[1]]] as const) {
      const [, say, label] = new RegExp(`<p class="per try">([^]*?)</p>\\s*<a class="btn[^>]*plan=${plan}">([^<]*)</a>`).exec(page)!.map((x) => x.replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, ''));
      expect(label).toBe(`免费试 ${p.trialDays} 天`);
      expect(page.slice(0, page.indexOf(`plan=${plan}"`)).split('<div class="opt">').pop()).toContain(`<h4>${name}`);
      expect(say).toContain('先填付款方式，当天不扣钱');
      expect(say).toContain(`每${plan === 'month' ? '月' : '年'} ${p.price.split(' /')[0]}，之后自动续费`);
      expect(say).toContain(`第 ${p.trialDays + 1} 天开始扣款`);
    }
    expect(page.replace(/&nbsp;/g, ' ')).toContain(REFUND_NOTE);
  });
  it('面试、签约只看工作日', () => expect(page).toMatch(/WORK = \{ kaoshi: 1, qiyue: 1/));
  it('产品名的「•」和 App 一样大：同一个小字体，网页、按事页都用（r31-6）', () => {
    const dot = /\/huangli\/app\/intro\/(dot-[a-f0-9]+\.woff2)/;
    const file = dot.exec(page)![1];
    expect(dot.exec(html('banjia'))![1]).toBe(file);
    expect(readFileSync(resolve('../../site/huangli', file)).length).toBeLessThan(2000);
  });
});
