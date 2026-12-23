// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { appPage } from '../server/sharePage';
import { cardAt } from '../server/shareCard';
import { signShare, verifyShare } from '../server/shareSign';
import { basisOf, eventMonth, leafAnswer } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import type { AlmanacJudgedData, EventId } from '../src/domain/almanacShared';
import { heedFromCodes } from '../src/domain/calendarShare';
import { dayShareLines, shareText, type DayShareOpts } from '../src/domain/share';
import { calmDay, sealOf, shareImageContent, shortLines, todayImageContent } from '../src/domain/shareImage';
import { todayShare } from '../src/domain/todayShare';

const day = (ev: EventId, date: string, couple?: { bride?: string; groom?: string }) => {
  const judged = (eventMonth(date.slice(0, 7), ev, couple).days as AlmanacJudgedData[]).find((d) => d.date === date)!;
  return { date, eventLabel: ev, judged, ev, couple, hours: basisOf(date, ev, couple).hours } as DayShareOpts & { eventLabel: string; judged: AlmanacJudgedData };
};
describe('第十一轮：分享的链接兑现分享的话', () => {
  it('落地页「要留意」和分享文字同几条（r12-6）', () => {
    let more = 0, same = 0;
    for (const [ev, c] of [['jiaqu', { bride: '辰', groom: '卯' }], ['banjia', undefined], ['titou', undefined]] as const) {
      for (const j of eventMonth('2027-05', ev, c).days as AlmanacJudgedData[]) {
        const o = day(ev, j.date, c), s = dayShareLines(o), n = Number(/另有 (\d+) 条/.exec(s.heed)?.[1] ?? 0), land = heedFromCodes(s.heedCodes, c);
        const m = Number(/另有 (\d+) 条/.exec(land.at(-1) ?? '')?.[1] ?? 0);
        expect(m).toBeGreaterThanOrEqual(n); // 少见的几句没有短码，落地页算进条数
        if (m === n) same++;
        for (const x of land.filter((x) => /周堂|黄鞋|小利月|鼓乐|剃头/.test(x))) expect(s.heed, `${ev} ${j.date}`).toContain(x);
        if (n) more++;
        if (/老讲究说新人宜缓/.test(s.heed)) expect(land.join()).toMatch(/这一年有老讲究说新人宜缓/);
        expect(land.join()).not.toMatch(/闽台通书/); // 文字里收进「另有 N 条」的，落地页也不单列
      }
    }
    expect(more).toBeGreaterThan(5);
    expect(same).toBeGreaterThan(75); // 93 天里绝大多数条数一样
  });
  it('时辰只有次吉的也签得进、改不了；旧链接照样核对得上（r27-5）', async () => {
    const q = new URLSearchParams('e=banjia&d=2027-01-23&v=上吉&hs=午&hf=1');
    q.set('s', await signShare('k', q));
    expect(await verifyShare('k', q)).toBe(true);
    q.delete('hf');
    expect(await verifyShare('k', q)).toBe(false);
    expect(await signShare('k', new URLSearchParams('e=banjia&d=2027-01-23&v=上吉'))).toBe(await signShare('k', new URLSearchParams('e=banjia&d=2027-01-23&v=上吉&m=2027-01')));
  });
  it('卡片说明不许诺会员才看得到的理由（r38-1）', () => {
    for (const p of ['/s/banjia/2027-01-23', '/s/banjia/2027-01-23?v=上吉', '/s/titou/2026-12-27']) expect(appPage(new URL(`https://x${p}`))!.html).not.toMatch(/点开看为什么|理由/);
    expect(appPage(new URL('https://x/s/banjia/2027-01-23?v=上吉'))!.html).toContain('点开看几点合适');
  });
  it('卡片配图写那天的日期和等级，是一张完整的 PNG（r38-7）', async () => {
    const a = (await cardAt('/s/card/2027-01-23-0.png'))!, b = (await cardAt('/s/card/2027-01-24-0.png'))!, c = (await cardAt('/s/card/2027-01-23-x.png'))!;
    expect(Buffer.from(a.slice(1, 4)).toString()).toBe('PNG');
    const at = Buffer.from(a).indexOf('IDAT');
    expect(inflateSync(a.slice(at + 4, at + 4 + new DataView(a.buffer).getUint32(at - 4))).length).toBe(1201 * 630);
    expect(Buffer.from(a).equals(Buffer.from(b)) || Buffer.from(a).equals(Buffer.from(c))).toBe(false);
    for (const bad of ['/s/card/2027-02-30-0.png', '/s/card/2027-01-23-9.png', '/s/banjia/2027-01-23']) expect(cardAt(bad)).toBeNull();
  });
});
describe('第十一轮：分享图', () => {
  it('等级先说白话；煞贡那一条不上图（r38-6）', () => {
    expect(sealOf('次吉').sub).toBe('可以办（次吉）');
    for (const j of eventMonth('2026-12', 'titou').days as AlmanacJudgedData[]) expect([...shareImageContent(day('titou', j.date)).lines, shareText(day('titou', j.date))].join()).not.toContain('是吉星，能化解不吉');
  });
  it('短版先写几点办、几部书怎么说、要留意（r38-3）', () => {
    expect(shortLines(['新郎属龙', '要留意：某部书说……', '说到的 3 部古书都说可以', '挑个好时辰', '好时辰：午时（11–13 点）'])).toEqual(['好时辰：午时（11–13 点）', '说到的 3 部古书都说可以', '要留意：某部书说……', '新郎属龙', '挑个好时辰']);
  });
  it('没有宜办大事的日子，图上写平常能照做的（r38-4）；好日子照旧', () => {
    const img = (d: string) => todayImageContent(leafAnswer(d), todayZiliao(d).hours);
    for (const d of ['2026-12-22', '2026-12-25', '2026-12-28', '2027-09-15']) expect(calmDay(img(d))).toEqual(['上班、上学', '平常出门']);
    expect(calmDay(img('2027-01-23'))).toBeNull();
  });
  it('今日分享的好时辰：白天发写还没过的，都过了就不印（N13-3：晚上六点半的图还写上午 9 点）', () => {
    const at = (h: number) => todayShare(leafAnswer('2026-12-24'), todayZiliao('2026-12-24').hours, undefined, false, undefined, { clock: { day: '2026-12-24', h } }).hours;
    expect(at(6)).toMatch(/^好时辰：辰时/);
    expect(at(12)).not.toContain('辰时');
    expect(at(23)).toBeUndefined();
  });
});
