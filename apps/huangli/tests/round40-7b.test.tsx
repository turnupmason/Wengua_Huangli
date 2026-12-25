/** 第三十三批第 7 组第二轮：日子是定的（照习俗的、考试看病这些），发出去的卡和专页先说照办、几点好，等级放后。 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { answerVerify } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { DEV_SHARE_KEY, signShare } from '../server/shareSign';
import { zeriPage } from '../server/zeri';
import { RULESET, type EventId } from '../src/domain/almanacShared';
import { folkElse, folkGo } from '../src/domain/calendarShare';
import { SnapMore } from '../src/ui/SnapMore';

const plain = (h: string) => h.replace(/<style>[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<[^>]*>/g, '');
const card = (p: string) => { const h = appPage(new URL(`https://a.b/s/${p}`))!.html; return { title: plain(/<title>(.*?)<\/title>/.exec(h)![1]), body: plain(/<main>([\s\S]*)<\/main>/.exec(h)![1]), img: /s\/card\/[^"]+/.exec(h)![0] }; };
const more = async (e: EventId, d: string, v: string) => {
  const q = new URLSearchParams({ e, m: d.slice(0, 7), d, off: '480', v, r: RULESET.version });
  q.set('s', await signShare(DEV_SHARE_KEY, new URLSearchParams(q)));
  return ((await answerVerify({ q: q.toString() }, DEV_SHARE_KEY)).body as { more: { why: string[]; rest: string[]; fixed?: { day: string; open: string } } }).more;
};

describe('照习俗定的日子不拿「大凶」当头一句', () => {
  it('正月初四开工：落地页、朋友那张卡、开工专页同一个钟点，先说照习俗', async () => {
    const c = card('kaiye/2027-02-09'), m = await more('kaiye', '2027-02-09', '大凶');
    expect(c.title).toContain('照习俗开工就好');
    expect(c.title + c.body).not.toMatch(/凶|另挑/);
    expect(c.img).toMatch(/-x\.png$/);
    expect(m.fixed).toEqual({ day: '正月初四', open: '挑上午 9–11 点' });
    expect(c.body).toContain(m.fixed!.open);
    expect(m.why.join()).not.toContain('照常办'); // 第一句说过了，理由里不再说一遍
    const row = /正月初四([\s\S]*?)<\/li>/.exec(zeriPage('/zeri/kaigong', false, new Date('2026-12-25T04:00:00Z'))!.html)![1];
    expect(plain(row)).toMatch(/上午 9–11 点.*另外择日看：大凶/);
    const h = plain(renderToStaticMarkup(<SnapMore more={m} fold={folkElse('kaiye', '大凶')} />));
    expect(h.startsWith('新店头一次开张看这里：这天大凶理由：')).toBe(true);
  });
  it.each([['jizao', '2027-01-30', '凶', '照习俗祭灶就好'], ['saomu', '2027-04-05', '凶', '照习俗扫墓就好'], ['jisi', '2027-01-23', '凶', '照习俗做牙就好'], ['libei', '2027-04-05', '凶', '照习俗立碑、修坟就好'], ['yanke', '2027-02-06', '平', '一家人聚餐，照常办就好']] as const)('%s %s', async (e, d, v, say) => {
    const m = await more(e, d, v);
    expect(folkGo(e, m.fixed!.day)).toBe(say);
    expect(m.fixed!.open).toMatch(/^挑\S+ \d+–\d+ 点/);
    expect(card(`${e}/${d}`).title).toContain(say);
  });
  it('考试、看病照常去；能挑日子的照旧写等级', () => {
    expect(card('kaoshi/2027-01-12').title).toContain('照常去考');
    expect(card('qiuyi/2027-01-12').title + card('qiuyi/2027-01-12').body).not.toMatch(/凶/);
    expect(card('banjia/2027-01-12').title).toContain('搬家：大凶');
  });
});
