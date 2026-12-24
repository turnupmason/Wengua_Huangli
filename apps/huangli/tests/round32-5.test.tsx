// @vitest-environment jsdom
/** 29 批第 5 组：选日子、日课单、出车。每条先照走查的人原来的日子、生日走一遍，原文对得上才算好。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';
import { EVENT_LIST, HIDDEN_EVENTS, type EventId } from '../src/domain/almanacShared';
import { fewCompare, versus } from '../src/domain/fewDays';
import { dayGz } from '../src/domain/ganzhi';
import { kzShort } from '../src/domain/plain';
import { recentSheets } from '../src/domain/pro';
import { wedHit } from '../src/domain/proHours';
import { notices } from '../src/domain/remind';
import { pickedPlan } from '../src/services/homePlan';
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

/** 选日子、首页：冲他生肖的日子不推，两处「最近」是同一天。 */
const N24 = { birth: '1992-05-20', self: '男', nvBirth: '1994-09-03', lead: '丈夫', shan: '子', where: 'local', name: '我家' } as Jia;
const mdOf = (s: string) => /(\d+)月(\d+)日/.exec(s)?.slice(1).map((x) => x.padStart(2, '0')).join('-') ?? '';
describe('冲他的日子不推签约、出远门；两处「最近」同一个', () => {
  it('属猴的人（1992）：签约、出远门、入职摆出来的那几行没有寅日，免费会员一样（N24f-2）', async () => {
    for (const [t, months] of [['2026-12-29T12:10', ['12', '01', '02']], ['2027-01-09T21:00', ['01', '02']]] as const) for (const e of ['qiyue', 'chuxing', 'shangren']) for (const member of [false, true]) {
      at(t);
      const { el } = await see(`#/pick?e=${e}`, { member, jia: N24, tag: `yin${t}${e}${member}`, act: async (c) => { for (let i = 0; i < 1500 && !c.querySelector('.pick-now-row'); i++) await new Promise((ok) => setTimeout(ok, 10)); } });
      // 答案卡、会员页顶那行、月历下面「就定这天」那条：叫人去的都算（全月的明细照列）
      const rows = [...el.querySelectorAll('.pick-sum, .pick-brief, .pick-now-row')].map((x) => x.textContent!.replace(/[\u200b\u2060]/g, '').split('会放进去')[0] /* 日历里第二天那条「记一下」不是推荐 */);
      expect(rows.length, `${t} ${e} ${member}`).toBeGreaterThan(1);
      for (const l of rows) for (const [w] of l.matchAll(/\d+月\d+日（周.）/g)) { const d = `${mdOf(w) >= '12' ? '2026' : '2027'}-${mdOf(w)}`; if (months.includes(d.slice(5, 7) as never)) expect(dayGz(d)[1], `${e}：${l}`).not.toBe('寅'); if (e === 'qiyue') expect(new Date(d).getUTCDay(), `${e}：${l}`).not.toBe(0); }
    }
  }, 120000);
  it('首页说的最近和点进去的最近是同一天；元旦也是好日子的，写明放假先问师傅（N24g-4）', async () => {
    at('2026-12-26T13:20');
    const ls = { 'huangli.last.v1': { e: 'zhuangxiu', d: '2026-12-26' } };
    const home = (await see('#/today', { member: false, jia: N24, ls, tag: 'zxhome' })).txt, page = (await see('#/pick?e=zhuangxiu&m=2027-01', { member: false, jia: N24, tag: 'zxpage' })).txt;
    const near = [...home.matchAll(/装修[^。\n]{0,6}最近 ?(\d+月\d+日)/g)].map((x) => x[1]);
    expect(near.length).toBeGreaterThan(0);
    expect(new Set(near).size).toBe(1);
    expect(home).not.toMatch(/装修 ?1月1日/);
    expect(page).toMatch(/最近 1月14日（周四）/);
    expect(page).toMatch(/更早的 1月1日（周五）也是次吉，元旦放假，先问师傅/);
  }, 60000);
  it('装修完才搬：免费会员都停在头一个好日子那个月（N24f-5）', async () => {
    for (const member of [false, true]) {
      at('2026-12-29T12:10');
      const t = (await see('#/pick?e=banjia', { member, jia: N24, ls: { 'huangli.picked.v1': { zhuangxiu: ['2026-12-25'] } }, tag: `mv${member}` })).txt;
      if (!member) expect(t).toMatch(/2027年4月有 1 天好日子/);
      expect(t).toMatch(/4月2日（周五）[：\s]*次吉/);
    }
  }, 60000);
});

/** 替客人出的婚嫁日课（虚构）。 */
const wed = (id: string, groom: number, bride: number, from: string, choices: object = {}) => { const g = (y: number) => '甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(y - 4) % 12]; return { id, type: 'marriage', createdAt: '2026-12-23T02:10:06.570Z', office: '某某堂', master: '某师傅', client: `客人${id.slice(-1)}`, couple: { bride: g(bride)[1], groom: g(groom)[1], groomGz: g(groom), brideGz: g(bride) }, shan: null, print: { client: true, couple: true }, from, months: 6, items: ['nacai', 'anchuang', 'jiaqu'], choices, finals: [], addr: '某某路 8 号', phone: '000-0000' }; };
const sheet = async (c: { id: string }, tag: string, act?: (x: HTMLElement) => Promise<void> | void) => { const r = await see(`#/pro?c=${c.id}`, { member: true, ls: { 'huangli.pro.v1': [c] }, tag, act }); const of = (id: string) => r.el.querySelector(`#pro-item-${id}`)!; return { r, card: (id: string) => of(id).querySelector('.alm-rank-row.is-best')!.textContent!.replace(/\u200b/g, ''), text: (id: string) => of(id).textContent!.replace(/[\u200b\u2060]/g, '') }; };
describe('日课单：推荐的那张', () => {
  it('定了别的日子，推荐那张不改口，另起一行说我定的比它低几等（N39g-1）；好时辰不干净的排在干净的后面（N39g-2）', async () => {
    at('2026-12-23T10:20');
    const a = await sheet(wed('20261223-0001', 1996, 1998, '2027-09'), 'w1'), before = a.card('jiaqu');
    expect(before).toMatch(/1月18日/);
    const b = await sheet(wed('20261223-0001', 1996, 1998, '2027-09', { jiaqu: { date: '2027-10-04', rec: { date: '2028-01-18', tier: '次吉' } } }), 'w2');
    expect(b.card('jiaqu')).toBe(before);
    expect(b.text('jiaqu')).toMatch(/你定的是2027年10月4日（周一）「平」，比推荐的低一等。/);
    expect(b.text('jiaqu')).not.toMatch(/急着办选/);
    expect(b.card('nacai')).toMatch(/9月10日/); // 9/6 同是上吉，7–21 点全和新人不合
    expect(b.card('nacai')).not.toMatch(/9月6日/);
  }, 60000);
  it('新床冲嫁日的那天不上推荐卡；自己定了那天，说清等级高却不推的原因（N39g-6）', async () => {
    at('2026-12-27T11:00');
    const c = (x: object = {}) => wed('20261227-0002', 1997, 1999, '2027-02', { jiaqu: { date: '2027-03-04' }, ...x });
    const a = await sheet(c(), 'd1');
    expect(a.card('anchuang')).toMatch(/2月17日/);
    expect(a.text('anchuang')).toMatch(/2月26日距婚期更近，但和婚期相冲（新床最忌冲嫁日）/);
    const b = await sheet(c({ anchuang: { date: '2027-02-26' } }), 'd2');
    expect(b.card('anchuang')).toMatch(/2月17日/);
    expect(b.text('anchuang')).toMatch(/你定的是2027年2月26日（周五）「上吉」，比推荐的高一等，只是和婚期相冲（新床最忌冲嫁日）。/);
  }, 60000);
  it('没定婚期时，安床按哪天往前挑，就是嫁娶那张卡上的那天', async () => {
    at('2026-12-24T10:20');
    for (const [g, b, from] of [[1996, 1998, '2027-02'], [1997, 1999, '2027-02'], [1993, 1994, '2027-09']] as const) {
      const a = await sheet({ ...wed('20261224-0003', g, b, from), items: ['anchuang', 'jiaqu'] } as never, `g${g}${from}`);
      const guess = /眼下排第一的好日子（(?:\d+年)?(\d+月\d+日)/.exec(a.text('anchuang'))?.[1];
      expect(guess).toBeTruthy();
      expect(a.card('jiaqu')).toContain(guess!);
    }
  }, 90000);
  it('和新人哪样不合，一样样写清；定稿前核对也写（N39g-4）', async () => {
    expect(wedHit({ bad: ['巳时与新娘（属虎）生肖相害，不推荐', '巳时与新娘（属虎）生肖相刑，不推荐'], notes: [] } as never)).toMatch(/新娘相(害、相刑|刑、相害)/);
    at('2026-12-23T10:20');
    const a = await sheet({ ...wed('20261223-0001', 1996, 1998, '2027-09', { jiaqu: { date: '2027-10-04', hour: '酉时（17–19 点，傍晚）' } }), items: ['jiaqu'] } as never, 'h1');
    expect(a.text('jiaqu')).toMatch(/好时辰都和新人相刑、相破、相害/);
    expect(a.r.txt.replace(/[\u200b\u2060]/g, '')).toMatch(/嫁娶（迎亲）填的酉时，和新郎相破，退一步才用/);
  }, 60000);
});

describe('日课单：带进来、排先后、替客人的只列一行', () => {
  const own = (x: object = {}) => ({ id: '20261224-0009', type: 'zhuangxiu', createdAt: '2026-12-24T04:36:00.000Z', office: '', master: '', client: '', couple: null, print: { client: true, couple: true }, from: '2026-12', months: 2, items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'], choices: {}, finals: [], home: true, gongqi: 60, ...x });
  it('新建装修入伙日课也自动带「我家」（N24g-3：工期是自动填的，不算动过）', async () => {
    at('2026-12-24T12:36');
    const t = (await see('#/pro?mode=family', { member: true, jia: N24, tag: 'newzx', act: tap(/新建：装修入伙日课/) })).txt;
    expect(t).toMatch(/已按「我家」里「我家」这一套带入：宅主生日 1992年5月20日/);
    expect(t).not.toMatch(/没填宅主生日/);
  }, 60000);
  it('单子先建、日子后定的，打开时补进来；带过又去掉的不再塞回来（N24-4）', async () => {
    at('2026-12-24T12:36');
    const picked = { 'huangli.picked.v1': { zhuangxiu: ['2026-12-25'], banjia: ['2027-04-02'] } };
    const a = (await see('#/pro?c=20261224-0009', { member: true, jia: N24, ls: { ...picked, 'huangli.pro.v1': [own()] }, tag: 'late' })).txt;
    expect(a).toMatch(/从「选日子」带来的：装修开工 2026年12月25日（周五）、入宅（入伙） 2027年4月2日（周五）/);
    const b = (await see('#/pro?c=20261224-0009', { member: true, jia: N24, ls: { ...picked, 'huangli.pro.v1': [own({ fromPick: { dongtu: '2026-12-25', banjia: '2027-04-02' }, choices: { dongtu: { date: '2026-12-25' } } })] }, tag: 'late2' })).txt;
    expect(b).toMatch(/从「选日子」带来的：装修开工 2026年12月25日（周五）。/);
  }, 60000);
  it('最近要办的排前，写明是哪件；超过三张给「全部」（N39g-3）', () => {
    at('2027-01-21T10:00');
    const kf = (id: string, date?: string) => ({ ...wed(id, 1996, 1998, '2027-02', date ? { jiaqu: { date } } : {}) });
    const list = [kf('20270112-0001', '2027-04-17'), kf('20270112-0002'), kf('20270112-0003', '2027-10-04'), wed('20270112-0004', 1997, 1999, '2027-02', { nacai: { date: '2027-01-23' }, jiaqu: { date: '2027-03-04' } })];
    localStorage.setItem('huangli.pro.v1', JSON.stringify(list));
    const { all, rows } = recentSheets();
    expect(all).toBe(4);
    expect(rows.map((x) => x.id.slice(-1))).toEqual(['4', '1', '3']);
    expect(rows[0].small).toMatch(/^最近 1月23日纳采，/);
    expect(rows[1].small).not.toMatch(/最近/);
    localStorage.clear();
  });
  it('替客人定的：首页一件一行，不列要备什么；提醒里带单子上的时辰（N39g-5）', async () => {
    at('2027-01-21T10:00');
    const kept = { 'pro:20261227-4037': [{ name: '客人甲：纳采', date: '2027-01-23', hash: '#/pro?c=x', hour: '巳时（9–11 点，上午）' }, { name: '客人甲：安床', date: '2027-02-17', hash: '#/pro?c=x' }] };
    const r = await see('#/today', { member: true, ls: { 'huangli.kept.v1': kept }, tag: 'guest', act: tap(/客人甲：纳采还有 2 天/) });
    expect(r.txt).toMatch(/客人甲：纳采还有 2 天/);
    expect(r.txt).toMatch(/客人甲：安床还有 27 天/);
    expect(r.txt).not.toMatch(/聘礼照两家|量一下床|提前几天备好/);
    localStorage.setItem('huangli.kept.v1', JSON.stringify(kept));
    const xs = notices({ picked: true }, '2027-01-21T10:00', { days: [], picked: await pickedPlan('2027-01-21') });
    expect(xs.find((x) => x.title === '明天客人甲：纳采')!.body).toBe('时辰定在巳时（9–11 点，上午）。单子再看一眼。');
    expect(xs.map((x) => x.body).join()).not.toMatch(/聘礼|红包|床和门/);
    localStorage.clear();
  }, 60000);
  it('周堂的凶位说清是什么（N24-8），开市的一样', () => {
    for (const x of ['安门周堂值「债木」', '开市周堂值凶']) expect(kzShort(`《剋择讲义》：这天逢${x}，降一等`)).toMatch(/^老通书说这天逢「(安门|开市)周堂的凶位」（按农历日子八天轮一回，这天轮到不好的一格），稍有不利/);
  });
});
