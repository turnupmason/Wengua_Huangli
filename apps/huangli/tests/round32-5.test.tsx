// @vitest-environment jsdom
/** 29 批第 5 组：选日子、日课单、出车。每条先照走查的人原来的日子、生日走一遍，原文对得上才算好。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';
import { EVENT_LIST, HIDDEN_EVENTS, type EventId } from '../src/domain/almanacShared';
import { fewCompare, versus } from '../src/domain/fewDays';
import { rowSay, warnSay } from '../src/domain/pickCard';
import type { Jia } from '../src/services/jia';
import { see, setup, tap } from './one-voice/kit';

process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const me = (birth: string) => ({ single: true, birth }) as Jia;
const two = { birth: '1994-06-15', nvBirth: '1996-03-03' } as Jia;
/** 一句话拆成半句，去掉「但」「，」；同一句里不许有两个一样的，写钟点的只许有一处。 */
const twice = (s: string) => { const xs = s.split(/[，。；]/).map((x) => x.replace(/^但/, '').trim()).filter((x) => x.length > 3); return xs.filter((x, i) => xs.indexOf(x) !== i); };
const clocks = (s: string) => s.split(/[，。；]/).filter((x) => /\d–\d+ 点/.test(x));

describe('答案卡那句：同一个钟点不说两遍（N02g-3、N04g-2、14g-E、16g-F、N19g-2、N24g-5、N37g-3、N13g-5）', () => {
  it('每一件事 × 60 天：没有重复的半句，写钟点的只有一处', () => {
    at('2026-12-24T10:05');
    const ids = EVENT_LIST.map((e) => e.id).filter((e) => !HIDDEN_EVENTS.includes(e)), bad: string[] = [];
    let n = 0;
    for (const e of ids) {
      const couple = e === 'jiaqu' || e === 'dinghun' ? { bride: '子', groom: '戌' } : undefined;
      for (const { date, tiers: [t] } of oftenOf('2026-12-24', 60, [{ e: e as EventId, couple: couple as never }]).days) {
        // 服务器给卡上那天的 late 和单查那天的 only 是同一句；两样都有、只有一样、领证三种都拼一遍
        for (const x of [{ late: t.only, only: t.only }, { only: t.only }, { late: t.only, only: t.only, cert: true }]) {
          const day = { date, tier: t.tier, late: x.late, ...(!t.only && { hour: '9–11 点' }) };
          const s = rowSay({ day, tags: ['最近的好日子'] }, { month: '2026-12', today: '2026-12-24', weekend: () => false }, warnSay(day, { ev: e, only: x.only, cert: x.cert }));
          n++;
          if (twice(s).length || clocks(s).length > 1 || (x.cert && /接亲/.test(s))) bad.push(`${e} ${date}：${s}`);
        }
      }
    }
    expect(n).toBeGreaterThan(15000);
    expect(bad).toEqual([]);
  });
  it('屏上：理发 1/14、出远门 2 月、装修 1 月、安床 5 月、婚嫁 2 月，那几行都只写一遍', async () => {
    at('2027-01-14T12:20');
    for (const [hash, jia] of [['#/pick?e=titou', me('1993-08-16')], ['#/pick?e=chuxing&m=2027-02', me('1996-06-15')], ['#/pick?e=zhuangxiu&m=2027-01', undefined], ['#/pick?e=anchuang&m=2027-05', two], ['#/pick?e=jiaqu&m=2027-02&b=子&g=戌', two]] as const) {
      const r = await see(hash, { member: false, jia, tag: hash });
      const rows = r.lines.filter((l) => /还有.{0,3}\d+ 天|就是(今|明)天/.test(l));
      expect(rows.length, hash).toBeGreaterThan(0);
      for (const l of rows) { expect(twice(l), `${hash}：${l}`).toEqual([]); expect(clocks(l).length, `${hash}：${l}`).toBeLessThan(2); }
    }
  }, 60000);
});

const tapDay = (d: string) => async (c: HTMLElement) => { c.querySelector<HTMLElement>(`[data-date="${d}"]`)!.click(); };
/** 答案卡里那几行（日期、等级、一句话）。 */
const rowsOf = (l: string[]) => l.filter((x) => /还有.{0,3}\d+ 天|就是(今|明)天/.test(x));
describe('领证（14g-B、14g-D、14g-F）', () => {
  const xk = { birth: '2000-06-18', nvBirth: '2001-09-09', engaged: true } as Jia;
  it('点 14 日：不拿放假的 13 日来比，不提接亲；「夫妻分离」只在书里那一段', async () => {
    at('2026-12-23T20:46');
    for (const member of [false, true]) {
      const f = (await see('#/pick?e=jiaqu&m=2027-02&lz=1', { member, jia: xk, tag: `lz${member}`, act: tapDay('2027-02-14') })).face.join('\n');
      expect(f).not.toMatch(/夫妻分离|接亲|披麻|三娘煞|这个周末两天/);
      expect(f).toMatch(/2月14日（周日），领证：/);
    }
    // 点放假的 13 日自己：说「老讲究亥日不嫁娶」，不念「夫妻分离」
    const g = (await see('#/pick?e=jiaqu&m=2027-02&lz=1', { member: false, jia: xk, tag: 'lz13', act: tapDay('2027-02-13') })).face.join('\n');
    expect(g).not.toMatch(/夫妻分离/);
    expect(g).toMatch(/老讲究亥日不嫁娶/);
  }, 60000);
  it('婚嫁 5 月：那几行不写「逢三娘煞」，点开「为什么」才说是闽南、台湾的讲究', async () => {
    at('2027-01-21T21:16');
    const r = await see('#/pick?e=jiaqu&m=2027-05', { member: false, jia: xk, tag: 'x5' });
    expect(rowsOf(r.lines)[0]).toMatch(/^5月最好的一天，挑 9–11 点/);
    expect(rowsOf(r.lines).join()).not.toMatch(/三娘煞|披麻|闽台/);
    expect(r.txt).toMatch(/闽南、台湾一带婚嫁讲究避「三娘煞」，只是民间讲究/);
  }, 60000);
});
describe('请客、看病、国庆', () => {
  it('请客暖房 1/5：头两行里就有最近能办的周末（16g-C）', async () => {
    at('2027-01-05T21:47');
    const r = await see('#/pick?e=yanke&m=2027-01', { member: false, jia: me('1997-05-20'), tag: 'nk' });
    expect(r.txt).toMatch(/1月23日（周六）\s*平\n最近能办的周末，还有 18 天/);
    expect(r.txt.indexOf('1月23日（周六）')).toBeLessThan(r.txt.indexOf('3月21日（周日）'));
  }, 60000);
  it('看病 1 月（近视手术，还没填生日）：说「有几天可考虑」，下面就不问「为什么没有好日子」（10g-F）', async () => {
    at('2026-12-23T20:41');
    const r = await see('#/pick?e=qiuyi&m=2027-01', { member: false, tag: 'kb' });
    expect(r.txt).toMatch(/看病有 9 天可考虑/);
    expect(r.txt).toMatch(/为什么都是「平」/);
    expect(r.txt).not.toMatch(/为什么没有好日子/);
  }, 60000);
  const jj = { birth: '1998-06-12', nvBirth: '2000-09-18', engaged: true } as Jia;
  it('婚礼想放国庆、10 月没有好日子：答案卡底下就能把国庆 7 天挨个比（N25f-1、N25 要什么）', async () => {
    at('2026-12-24T21:07');
    for (const member of [false, true]) {
      const r = await see('#/pick?e=jiaqu&m=2027-10', { member, jia: jj, tag: `gq${member}`, act: tap(/国庆这 7 天都不算好，挨个比/) });
      const i = r.lines.indexOf('国庆这 7 天'), seg = r.lines.slice(i, i + 40);
      expect(i, String(member)).toBeGreaterThan(0);
      expect(seg.join('\n')).toMatch(/国庆这 7 天都在白露到寒露这一段.*都不算好，非办不可的，10月\d日（周.）相对轻一点（凶）：/);
      expect(new Set(seg.join().match(/10月[1-7]日(?=,?周.)/g)).size, seg.join('｜')).toBe(7); // 七天都在
      expect(seg.join()).not.toMatch(/我只有这几天|全部清掉|去掉/); // 不动他自己圈的那几天
    }
    expect(localStorage.getItem('huangli.restDays')).toBeNull();
  }, 90000);
  it('点 10/1 自己：说清七天都在同一段，5 日轻在哪；5 日那行不再漏掉那一段（N25f-1）', async () => {
    at('2026-12-24T21:07');
    const r = await see('#/pick?e=jiaqu&m=2027-10&d=2027-10-01', { member: false, jia: jj, tag: 'g1' });
    const f = r.face.join('\n');
    expect(f).toMatch(/白露到寒露这一段对.{2,4}不利/);
    expect(f).toMatch(/国庆这 7 天都在这一段，都不算好，非办不可的，10月5日（周二）相对轻一点（凶）：5 部书说可以，这天只有 3 部。/);
  }, 60000);
  it('只按生肖推过一天，存了两人的生日换成别的天：说一句那天怎么了，说过就收（N25f-2）', async () => {
    at('2026-12-24T21:07');
    const ls = { 'huangli.nextask.v1': { 粗看: '2027-10|2028-01-18|次吉' } };
    const r = await see('#/pick?e=jiaqu&m=2027-10', { member: false, jia: jj, ls, tag: 'cu' });
    expect(r.txt).toMatch(/2028年1月18日（周二）按两人的出生年算，这天从「次吉」变成「平」：白天没有能用的时辰。/);
  }, 60000);
});
describe('同一天比几天：每天的说法只写它和别天不一样的（fewDays）', () => {
  const j = (date: string, yes: number, no: number, o: { tier?: string } = {}) => ({ date, zonghe: { tier: o.tier ?? '凶', yes: Array(yes).fill('书'), no: Array(no).fill('书'), veto: [], downs: [], why: [] }, cautions: [] }) as never;
  it('versus：好几部书说可以的，写出多几部；没有不宜的写没有', () => {
    expect(versus(j('2027-10-05', 5, 1), j('2027-10-01', 3, 2))).toBe('5 部书说可以，10月1日只有 3 部');
    expect(versus(j('2027-10-05', 3, 0), j('2027-10-01', 3, 2))).toBe('没有一部书说不宜，10月1日有 2 部');
    expect(versus(j('2027-10-05', 2, 2), j('2027-10-01', 2, 2))).toBe('');
  });
  it('点的正是最轻的那天：不拿自己比自己；都是大凶的只说都不合适', () => {
    expect(fewCompare('国庆这 7 天', [j('2027-10-05', 5, 1), j('2027-10-01', 3, 2)], '2027-10-01', '2027-10-05', '')).toMatch(/10月5日（周二）相对轻一点（凶）：5 部书说可以，10月1日只有 3 部。$/);
    expect(fewCompare('这个周末两天', [j('2027-10-02', 0, 5, { tier: '大凶' }), j('2027-10-03', 0, 5, { tier: '大凶' })], '2027-10-02', '2027-10-02', '')).toBe('这个周末两天都不合适。');
  });
});
