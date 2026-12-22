/** 第十一轮 W 组：官网按月、按事、应季页上列的每一天，等级和「只有几点能用」都和 App 同一个函数一致；最好的一天就是选日子免费预告那一天。 */
import { setImmediate as breathe } from 'node:timers/promises';
import { afterEach, describe, expect, it } from 'vitest';
import { answerTeaser, oftenOf, teaserOf, yearCount } from '../server/almanac';
import { zeriPage } from '../server/zeri';
import { MONTH_TOPICS, monthWindow } from '../server/zeriMonth';
import { ZODIAC, type EventId } from '../src/domain/almanacShared';
import { isOfficeDay, holidayOf } from '../src/domain/holidays';
import { fxRegion } from '../src/domain/products';
import { parseRoute } from '../src/ui/App';

const TODAY = '2026-12-22', NOW = new Date(`${TODAY}T04:00:00Z`);
const html = (p: string) => { const r = zeriPage(`/zeri/${p}`, false, NOW); expect(r.status, p).toBe(200); return r.html.replace(/<span class="nw">([^<]*)<\/span>/g, '$1'); };
const pad = (n: string) => n.padStart(2, '0');
type Said = { date: string; tier: string; only: string };
/** 页面上每个「某月某日（周几）＋等级章」。 */
function said(h: string, month: string): Said[] {
  const out: Said[] = [];
  for (const m of h.matchAll(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日（周(.)）(?:<small>([^<]*)<\/small>)?(?:<\/(?:a|b|span)>|\s)*<b class="seal \w+">(..?)<\/b>(?:<\/span>)?(?:<span class="only">([^<]*)<\/span>)?/g)) {
    const [, y, mo, d, w, small, tier, only] = m;
    // 没写年份的，按星期几认是哪一年；星期写错了就一年都对不上
    const [y0] = month.split('-').map(Number);
    const date = (y ? [y] : [y0, y0 + 1, y0 - 1]).map((k) => `${k}-${pad(mo)}-${pad(d)}`).find((k) => '日一二三四五六'[new Date(`${k}T00:00:00Z`).getUTCDay()] === w)!;
    expect(date, m[0]).toBeTruthy();
    out.push({ date, tier, only: only ?? (/(?:只有[^，]*能用)/.exec(small ?? '')?.[0] ?? '') });
  }
  return out;
}
const app = (e: EventId, date: string, bride?: string) => { const t = oftenOf(date, 1, [{ e, ...(bride ? { couple: { bride } } : {}) }]).days[0].tiers[0]; return { date, tier: t.tier, only: t.only ?? '' }; };
/** App 免费版选日子：不带生肖、不填我家。 */
const free = (e: string, m: string) => answerTeaser((k) => ({ m, e, from: TODAY } as Record<string, string>)[k] ?? null, NOW).body as ReturnType<typeof teaserOf>;
afterEach(async () => { await breathe(); });

describe('官网列的日子和 App 一致', () => {
  const win = monthWindow(TODAY);
  const plain = MONTH_TOPICS.filter((t) => t.ev !== 'jiaqu');
  for (const t of plain) it(`${t.slug} 十三个月：等级、几点能用、最好的一天、最近的好日子`, async () => {
    for (const m of win) {
      const h = html(`${t.slug}/${m}`), list = said(h, m), t0 = free(t.ev, m);
      for (const s of list) expect(s, `${t.slug} ${m}`).toEqual(app(t.ev, s.date));
      if (t0.best) expect(list[0].date, `${t.slug} ${m} 最好`).toBe(t0.best.date);
      if (!t0.top) {
        const near = /往后最近[^：]*：[\s\S]*?(\d{4})年(\d+)月(\d+)日/.exec(h);
        expect(near && `${near[1]}-${pad(near[2])}-${pad(near[3])}`, `${t.slug} ${m} 最近`).toBe(t0.year?.near && t0.year.top ? t0.year.near.date : yearCount(m, t.ev, undefined, TODAY).near?.date);
      }
      await breathe();
    }
  }, 120000);
  it('结婚、领证按新娘生肖列的，等级同 App；领证只列工作日', async () => {
    for (const slug of ['jiaqu', 'lingzheng']) for (const m of ['2027-01', '2027-04', '2027-08']) {
      const rows = [...html(`${slug}/${m}`).matchAll(/<b class="nm">(?:新娘|女方)属(.)<\/b><span class="desc">([\s\S]*?<\/b>)/g)];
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
    for (const [i, s] of year.entries()) expect(s.date, String(i)).toBe(free('kaiye', s.date.slice(0, 7)).best?.date);
    expect(h).toContain('#/pick?e=kaiye&m=2027-04&d=2027-04-05">看4月5日');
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
  it('开工页：右上角去开业；初四到初八先说照习俗、给钟点，等级放后', () => {
    const h = html('kaigong');
    expect(h).toMatch(/class="go" href="\/huangli\/app\/#\/pick\?e=kaiye"/);
    expect(h).not.toContain('#/today');
    const rows = [...h.matchAll(/<li><span><b>初(.)<\/b>[\s\S]*?class="at">([\s\S]*?)<small>另外择日看：(..?)<\/small>[\s\S]*?&d=([\d-]+)"/g)];
    expect(rows.map((r) => r[1]).join('')).toBe('四五六七八');
    for (const [, , at, tier, d] of rows) { expect(at).toMatch(/\d+–\d+ 点/); expect(tier).toBe(app('kaiye', d).tier); }
    expect(h.indexOf('照习俗来')).toBeLessThan(h.indexOf('class="seal'));
  });
  it('提车：和选日子「签约交易」同一套', () => {
    for (const m of ['2027-01', '2027-04']) expect(said(html(`tiche/${m}`), m)[0]).toEqual(said(html(`qiyue/${m}`), m)[0]);
    expect(html('tiche/2027-04')).toContain('签约交易');
  });
  it('都说八部；目录能按现代说法搜到', () => {
    for (const p of ['', 'banjia', 'jiaqu', 'banjia/2027-01', 'kaigong']) expect(html(p)).not.toMatch(/七部择日/);
    const h = html('');
    for (const [w, id] of [['提车', 'qiyue'], ['面试', 'kaoshi'], ['乔迁', 'banjia']]) expect(new RegExp(`data-k="[^"]*${w}[^"]*"><a href="/huangli/zeri/${id}"`).test(h) || h.includes(`/huangli/zeri/${id}"><b class="nm">${w}`), w).toBe(true);
  });
  it('在美国用中文手机，价格不折人民币（r32-7）', () => expect(fxRegion(['zh-CN'], 'America/Los_Angeles')).toBeNull());
});
