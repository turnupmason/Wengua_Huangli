/** 第三十三批第 7 组第二轮：日子是定的（照习俗的、考试看病这些），发出去的卡和专页先说照办、几点好，等级放后。 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { answerVerify, judgeAs } from '../server/almanac';
import { appPage } from '../server/sharePage';
import { DEV_SHARE_KEY, signShare } from '../server/shareSign';
import { zeriPage } from '../server/zeri';
import { RULESET, type EventId } from '../src/domain/almanacShared';
import { fixedDay, folkElse, folkGo } from '../src/domain/calendarShare';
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
    const c = card('kaiye/2027-02-09'), m = await more('kaiye', '2027-02-09', '凶');
    expect(c.title).toContain('照习俗开工就好');
    expect(c.title + c.body).not.toMatch(/凶|另挑/);
    expect(c.img).toMatch(/-x\.png$/);
    expect(m.fixed).toEqual({ day: '正月初四', open: '挑上午 9–11 点' });
    expect(c.body).toContain(m.fixed!.open);
    expect(m.why.join()).not.toContain('照常办'); // 第一句说过了，理由里不再说一遍
    const row = /正月初四([\s\S]*?)<\/li>/.exec(zeriPage('/zeri/kaigong', false, new Date('2026-12-25T04:00:00Z'))!.html)![1];
    expect(plain(row)).toMatch(/上午 9–11 点/);
    const h = plain(renderToStaticMarkup(<SnapMore more={m} fold={folkElse('kaiye', '凶')} />));
    expect(h.startsWith('新店头一次开张看这里：这天凶理由：')).toBe(true); // 1.43.0：正月初四从大凶升成凶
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
    expect(card('banjia/2027-01-13').title).toContain('搬家：大凶'); // 1.43.0 换例：1月12日从大凶升成凶
  });
});

describe('按事、按月专页不前后打架', () => {
  const NOW = new Date('2026-12-25T04:00:00Z'), page = (p: string) => zeriPage(`/zeri/${p}`, false, NOW)!.html;
  const cardOf = (h: string) => plain(/<section class="card ans"[\s\S]*?<\/section>/.exec(h)![0]);
  it('最好那天本身就是周末的，不另列一个更差的周末；同月两行说得清', () => {
    const h = page('maima'), week = /<b class="lab">周末<\/b>[\s\S]*?<\/li>/.exec(h)?.[0];
    expect(cardOf(h)).toMatch(/（周[六日]）\s*[上次]吉/);
    expect(week).toBeUndefined();
  });
  it('题签有几封就写几部，盖的「宜」和「几部书说可以」一样多', () => {
    for (const e of ['chuchong', 'banjia', 'rulian']) {
      const h = /<div class="qian">[\s\S]*?<\/div>/.exec(page(e))![0], n = (h.match(/<li class=/g) /* 下面「这些字怎么看」也是列表，不算 */ ?? []).length;
      expect(plain(h)).toContain(n > 8 ? '八部书和《' : '八部书怎么说这一天');
      const said = /(\d+) 部书说可以/.exec(plain(h));
      if (said) expect(Number(said[1])).toBe((h.match(/class="yes"/g) ?? []).length);
    }
  });
  it('后头说「差在」的，前头不写「没有说忌的」', () => {
    const hs = ['jiaqu/2027-06', 'jiaqu/2027-09', 'lingzheng/2027-06', 'chuxing/2027-04', 'zaizhong', 'fuzang'].map((p) => plain(page(p)));
    expect(hs.some((h) => h.includes('部书说可以') && /；(差在|只是这天冲当年太岁)/.test(h))).toBe(true);
    // 「差在」在页面上多半换成了「只是这天冲当年太岁」「这天是田痕日……忌下种」「古书说忌安葬」，一并管
    for (const h of hs) expect(h).not.toMatch(/没有说忌的[^。]*(差在|只是这天冲|都说忌|古书说忌)/);
  });
  it('有一天是照习俗定的，题头先说照办；说到的每一天，按事判断也都认', () => {
    const DAYS: [EventId, RegExp, string[]][] = [
      ['kaiye', /正月初四到初八/, ['2027-02-09', '2027-02-13']], ['saomu', /清明、中元、冬至/, ['2027-04-05', '2027-08-16', '2026-12-22']],
      ['jisi', /初一、十五/, ['2027-02-06', '2027-02-20']], ['qifu', /初一、十五/, ['2027-03-08', '2027-03-22']], ['libei', /清明/, ['2027-04-05']]];
    for (const [e, say, ds] of DAYS) {
      expect(plain(/<p class="lead">.*?<\/p>/.exec(page(e))![0])).toMatch(say);
      for (const d of ds) expect(fixedDay(judgeAs(e, d).cautions), `${e} ${d}`).not.toBe('');
    }
    expect(plain(page('kaiye/2027-02'))).toMatch(/照习俗正月初四到初八（2月9日到2月13日）开就好/);
    expect(plain(page('kaiye/2027-03'))).not.toContain('正月初四');
  });
  it('这个月还有「平」的，不说「没有合适的」；调休的周六写明上班', () => {
    expect(plain(page('jiaqu/2027-03'))).toContain('3月没有上吉、次吉，这天是「平」');
    expect(plain(page('qiyue/2027-10'))).toMatch(/10月9日（周六）\s*上吉[\s\S]*10月9日大陆调休上班。/); // 1.43.0：10月9日升成上吉，成了头一张卡，调休写在卡上
    expect(plain(page('qiyue/2027-07'))).toContain('7月的好日子都在周末');
  });
  it('丧事不把除夕到初三列成「也能用」；「加看」的书不是八部里已有的那部', () => {
    const h = plain(page('rulian'));
    expect(h).toContain('；除夕到初三没列');
    expect(h).not.toMatch(/也能用[^（]*2月[56]日/);
    expect(h).toContain('加看《永吉通书》');
    expect(plain(page('yanke'))).toContain('《玉匣记》没给这件事列吉日，等级看另外七部。');
  });
});
