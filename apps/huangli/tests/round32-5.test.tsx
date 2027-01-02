// @vitest-environment jsdom
/** 29 批第 5 组：选日子、日课单、出车。每条先照走查的人原来的日子、生日走一遍，原文对得上才算好。资料全是虚构的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { oftenOf } from '../server/almanac';
import { digestOf } from '../server/digest';
import { EVENT_LIST, HIDDEN_EVENTS, type EventId } from '../src/domain/almanacShared';
import { avoidLeft, avoidSay, leftOf, tripLine } from '../src/domain/drive';
import { fewCompare, versus } from '../src/domain/fewDays';
import { dayGz } from '../src/domain/ganzhi';
import { kzShort } from '../src/domain/plain';
import { recentSheets } from '../src/domain/pro';
import { wedHit } from '../src/domain/proHours';
import { notices } from '../src/domain/remind';
import { pickedPlan } from '../src/services/homePlan';
import { laterDay, offGhost, rowSay, swapDay, warnSay } from '../src/domain/pickCard';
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
      for (const l of rows) { expect(twice(l), `${hash}：${l}`).toEqual([]); expect(clocks(l.replace(/，\d+–\d+ 点最好/, "")).length, `${hash}：${l}`).toBeLessThan(2); /* 第三十一批乙：整段后面跟着的「X 点最好」是同一句的后半，不算第二遍（N09f-5） */ }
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
  it('婚嫁 3 月：那几行不写「逢三娘煞」，点开「为什么」才说是闽南、台湾的讲究', async () => {
    at('2027-01-21T21:16');
    // 1.43.0 换例：这对新人 5月最好的那天换成了 5月24日（不逢三娘煞）；改看另一对的 3月4日（正月廿七，正逢三娘煞）
    const r = await see('#/pick?e=jiaqu&m=2027-03', { member: false, jia: { birth: '1997-06-15', nvBirth: '1999-03-03', engaged: true } as Jia, tag: 'x5' });
    expect(rowsOf(r.lines)[0]).toMatch(/^3月最好的一天，还有.\d+ 天，但接亲只有 5–7 点、9–11 点能用/);
    expect(rowsOf(r.lines).join()).not.toMatch(/三娘煞|披麻|闽台/);
    expect(r.txt).toMatch(/闽南、台湾一带婚嫁讲究避「三娘煞」，只是民间讲究/);
  }, 60000);
});
describe('请客、看病、国庆', () => {
  it('请客暖房 1/5：头两行里就有最近能办的周末（16g-C）', async () => {
    at('2027-01-05T21:47');
    const r = await see('#/pick?e=yanke&m=2027-01', { member: false, jia: me('1997-05-20'), tag: 'nk' });
    expect(r.txt).toMatch(/1月23日（周六）\s*次吉\n最近的周末好日子，还有 18 天/); // 1.43.0：1月23日从平升成次吉
    expect(r.txt.indexOf('1月23日（周六）')).toBeLessThan(r.txt.indexOf('1月8日（周五）')); // 折在「为什么」里的那行在后头
  }, 60000);
  it('看病 1 月（近视手术，还没填生日）：说「有几天可考虑」，下面就不问「为什么没有好日子」（10g-F）', async () => {
    at('2026-12-23T20:41');
    const r = await see('#/pick?e=qiuyi&m=2027-01', { member: false, tag: 'kb' });
    expect(r.txt).toMatch(/能去看病的有 7 天/); // 1.43.0：原来 9 天
    expect(r.txt).toMatch(/为什么，几部书怎么说/);
    expect(r.txt).not.toMatch(/为什么没有好日子/);
  }, 60000);
  const jj = { birth: '1998-06-12', nvBirth: '2000-09-18', engaged: true } as Jia;
  it('婚礼想放国庆、10 月没有好日子：答案卡底下就能把国庆 7 天挨个比（N25f-1、N25 要什么）', async () => {
    at('2026-12-24T21:07');
    for (const member of [false, true]) {
      const r = await see('#/pick?e=jiaqu&m=2027-10', { member, jia: jj, tag: `gq${member}`, act: tap(/国庆这 7 天都不算好，比一比哪天强些/) });
      const i = r.lines.indexOf('国庆这 7 天'), seg = r.lines.slice(i, i + 40);
      expect(i, String(member)).toBeGreaterThan(0);
      expect(seg.join('\n')).toMatch(/国庆这 7 天都不在新娘的大利月里.*都不算好，非办不可的，10月\d日（周.）相对轻一点（凶）：/);
      expect(new Set(seg.join().match(/10月[1-7]日(?=,?周.)/g)).size, seg.join('｜')).toBe(7); // 七天都在
      expect(seg.join()).not.toMatch(/我只有这几天|全部去掉|去掉/); // 不动他自己圈的那几天
    }
    expect(localStorage.getItem('huangli.restDays')).toBeNull();
  }, 90000);
  it('点 10/1 自己：说清七天都在同一段，5 日轻在哪；5 日那行不再漏掉那一段（N25f-1）', async () => {
    at('2026-12-24T21:07');
    const r = await see('#/pick?e=jiaqu&m=2027-10&d=2027-10-01', { member: false, jia: jj, tag: 'g1' });
    const f = r.face.join('\n');
    expect(f).toMatch(/不是新娘的大利月/); // r14h-1：外面不写对谁不利
    expect(f).toMatch(/这个月不是新娘的大利月[^\n]*\n国庆这 7 天都不算好，非办不可的，10月5日（周二）相对轻一点（凶）：4 部书说可以，这天只有 2 部。/); // 1.43.0：这两天《臞仙》都不再算一票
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
      const rows = [...el.querySelectorAll('.pick-sum, .pick-brief, .pick-now-row')].map((x) => x.textContent!.replace(/[\u200b\u2060]/g, '').replace(/会放进去.*$|\d+月\d+日（周.）还会提醒.*$/, '') /* 日历里第二天那条「记一下」不是推荐 */);
      expect(rows.length, `${t} ${e} ${member}`).toBeGreaterThan(1);
      for (const l of rows) for (const [w] of l.matchAll(/\d+月\d+日（周.）/g)) { const d = `${mdOf(w) >= '12' ? '2026' : '2027'}-${mdOf(w)}`; if (months.includes(d.slice(5, 7) as never)) expect(dayGz(d)[1], `${e}：${l}`).not.toBe('寅'); if (e === 'qiyue') expect(new Date(d).getUTCDay(), `${e}：${l}`).not.toBe(0); }
    }
  }, 120000);
  it('首页说的最近和点进去的最近是同一天；元旦也是好日子的，写明放假先问师傅（N24g-4）', async () => {
    at('2026-12-26T13:20');
    const ls = { 'huangli.last.v1': { e: 'zhuangxiu', d: '2026-12-26' } };
    const home = (await see('#/today', { member: false, jia: N24, ls, tag: 'zxhome' })).txt, page = (await see('#/pick?e=zhuangxiu&m=2027-01', { member: false, jia: N24, tag: 'zxpage' })).txt;
    const near = [...home.matchAll(/装修[^。\n]{0,6}?(?:最近 ?)?(\d+月\d+日)/g)].map((x) => x[1]); // 1.43.0：1月17日也升成次吉、还更好，1月14日前面不写「最近」
    expect(near.length).toBeGreaterThan(0);
    expect([...new Set(near)]).toEqual(['1月14日']);
    expect(home).not.toMatch(/装修 ?1月1日/);
    expect(page).toMatch(/1月14日（周四） \S+\n1月最早的好日子/);
    expect(page).toMatch(/更早的1月1日（周五）也是次吉，元旦放假，先问师傅/);
  }, 60000);
  it('装修完才搬：免费会员都停在头一个好日子那个月（N24f-5）', async () => {
    for (const member of [false, true]) {
      at('2026-12-29T12:10');
      const t = (await see('#/pick?e=banjia', { member, jia: N24, ls: { 'huangli.picked.v1': { zhuangxiu: ['2026-12-25'] } }, tag: `mv${member}` })).txt;
      if (!member) expect(t).toMatch(/2027年4月有 2 天好日子/); // 1.43.0：原来 1 天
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
    const b = await sheet(wed('20261223-0001', 1996, 1998, '2027-09', { jiaqu: { date: '2027-10-04', rec: { date: '2028-01-18', tier: '次吉' } } }), 'w2', tap(/^换一天$/)); // 第三十三批：定了的只留那一天，推荐的那张点「换一天」才再出来
    expect(b.card('jiaqu')).toBe(before);
    expect(b.text('jiaqu')).toMatch(/你定的是2027年10月4日（周一）「凶」，比推荐的低两等。/); // 1.43.0：10月4日从平降成凶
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
    const b = await sheet(c({ anchuang: { date: '2027-02-26' } }), 'd2', tap(/^换一天$/, 1)); // 第 0 个是嫁娶的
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
    const a = await sheet({ ...wed('20261223-0001', 1996, 1998, '2027-09', { jiaqu: { date: '2027-10-04', hour: '酉时（17–19 点，傍晚）', custom: true, note: '两家只有这天' /* 1.43.0：10月4日成了凶，自定的要写明意见才到定稿前核对 */ } }), items: ['jiaqu'] } as never, 'h1');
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
    expect(rows[0].small).toMatch(/^最近1月23日纳采，/);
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

/** 周二、周五出车，6 点出家门（N12）。 */
const CAR = { on: true, wd: '25', t: '06:00' }, N12 = { single: true, birth: '1997-08-14', where: 'local', name: '我' } as Jia;
const N19 = { birth: '1993-08-16', self: '男', nvBirth: '1994-05-20', lead: '丈夫', kids: [{ name: '宝宝', birth: '2026-01-02', sex: '男' }], where: 'local', name: '我家' } as Jia;
const strip = (r: { lines: string[] }) => r.lines.join('\n').match(/换到(?:\d+年)?(\d+月\d+日)[^\n›]*/) /* 隔年的写年份 */?.[1] ?? '—';
const waitFor = (sel: string) => async (c: HTMLElement) => { for (let i = 0; i < 1500 && !c.querySelector(sel); i++) await new Promise((ok) => setTimeout(ok, 10)); };
describe('出车：每天只写跑长途避开几点（r03g-1、r03 要什么、N12g-1、N12g-4、N12g-5、N12f-8）', () => {
  it('过了的钟点不写，过到一半的从眼下写起；23–1 点是这天清早的，不当成晚上', () => {
    expect(leftOf('23–1、3–7、15–19 点', 6)).toBe('5–7、15–19 点');
    expect(leftOf('5–7 点', 8)).toBe('');
    expect(avoidSay('23–1、9–11 点')).toBe('今天跑长途避开 9–11 点');
    expect(avoidSay('23–1 点')).toBe('今天跑长途没有特别要避的钟点');
    expect(avoidSay('9–11 点', '今天出远门合适')).toBe('今天出远门合适，跑长途避开 9–11 点');
    expect(avoidLeft('今天跑长途避开 9–11、15–19 点。适合列个计划。', 16)).toBe('今天跑长途避开 15–19 点。适合列个计划。');
    expect(avoidLeft('今天跑长途避开 9–11 点。', 12)).toBe('今天跑长途没有特别要避的钟点了。');
    // 填了平常几点走的，后面接一句；走过了就不说（r03h-2）
    expect(avoidSay('9–11、19–21 点', '', '06:40')).toBe('今天跑长途避开 9–11、19–21 点。你 6 点 40 分走，9–11 点找地方歇一歇');
    expect(avoidSay('5–7 点', '', '06:00')).toBe('今天跑长途避开 5–7 点。你 6 点走，正赶上 5–7 点，头一段慢一点');
    expect(avoidLeft('今天跑长途避开 9–11、19–21 点。你 6 点 40 分走，9–11 点找地方歇一歇。适合列个计划。', 12)).toBe('今天跑长途避开 19–21 点。适合列个计划。');
  });
  it('一趟一行：几点走、好不好走、赶上哪段、几点歇；没填几点走的只写避开几点', () => {
    expect(tripLine('06:00', '5–7、15–19 点', { s: '今天不算好走，照常走', road: 'bad' })).toBe('6 点走，不算好走，赶上 5–7 点，慢一点，15–19 点歇');
    expect(tripLine('06:00', '9–11 点', { s: '今天出远门合适，路上慢一点' })).toBe('6 点走，好走，9–11 点歇');
    expect(tripLine('06:00', '23–1 点')).toBe('6 点走'); // 那是走之前的半夜
    expect(tripLine(undefined, '9–11 点')).toBe('避开 9–11 点');
  });
  it('出车那天的提醒：响的时候已经过了的钟点不写（往后 30 天，8 点响、6 点走的 5 点响）', () => {
    const days = digestOf('2026-12-28', 31), now = '2026-12-28T12:00';
    let n = 0, cut = 0;
    for (const { d, v } of days.slice(1)) for (const [go, h] of [[undefined, 8], ['06:00', 5]] as const) {
      const x = notices({ picked: true }, now, { days, picked: [{ key: `drive|${d}`, name: '出车', date: d, hash: '#/', drive: avoidSay(v ?? ''), go }] as never }).find((y) => y.title === '今天出车')!;
      expect(x.at).toBe(`${d}T0${h}:00`);
      const ends = (t = '') => [...t.matchAll(/(\d+)–(\d+)/g)].map((m) => Number(m[2]));
      expect(ends(x.body), `${d} ${v}：${x.body}`).toEqual(ends(v).filter((b) => b > h));
      n += ends(x.body).length; cut += ends(v).length - ends(x.body).length;
    }
    expect(n).toBeGreaterThan(50);
    expect(cut).toBeGreaterThan(10);
  });
  it('四格「出门」那一小格放得下：半夜那段不写，最多两段（N12f-1：1/19 大字号切掉 21–23 点）', () => {
    const cells = [...digestOf('2026-12-24', 60), ...digestOf('2027-04-23', 60)].map((x) => leftOf(x.v ?? '', 5));
    expect(leftOf(digestOf('2027-01-19', 1)[0].v!, 5)).toBe('9–11、21–23 点');
    for (const v of cells) { expect((v.match(/–/g) ?? []).length, v).toBeLessThan(3); expect(v.length, v).toBeLessThan(15); }
  });
  it('首页点开「今天出车」：往后八趟一趟一行；说不跑了，收走，留一句话', async () => {
    at('2026-12-29T05:40');
    let list = '';
    const r = await see('#/today', { member: false, jia: N12, ls: { 'huangli.drive.v1': CAR }, tag: 'trips', act: async (c) => {
      await waitFor('.today-picked')(c);
      const open = [...c.querySelectorAll('button')].find((x) => /^今天出车/.test(x.textContent!.replace(/[\u200b\u2060]/g, '')))!;
      open.click(); await waitFor('.is-trips li')(c);
      list = c.querySelector('.is-trips')!.textContent!.replace(/[\u200b\u2060]/g, '');
      await tap(/^不跑车了/)(c); await tap(/^对，不跑了/)(c);
    } });
    expect(list).toMatch(/^往后 8 趟，都是 6 点走/);
    expect(list.match(/（周[二五]）/g)).toHaveLength(8);
    expect(list).toMatch(/\d+–\d+ 点歇/);
    expect(r.txt).toMatch(/好，不再提醒出车。/);
    expect(r.txt).not.toMatch(/今天出车|往后 8 趟/);
  }, 60000);
  it('这一周：出车那天写几点走、几点歇，不再另推哪天出远门', async () => {
    at('2026-12-24T09:20');
    const r = await see('#/zhou', { member: false, jia: N12, ls: { 'huangli.drive.v1': CAR }, tag: 'zhoucar' });
    expect(r.txt).toMatch(/出车[\s　]*6 点走/);
    expect(r.lines.filter((l) => /^出远门$|^出行$/.test(l))).toEqual([]);
  }, 60000);
  it('搜「出车」：选每周几在答案卡上面（大字号下排在卡后头就出了第一屏），整页只有一处（N12f-8）', async () => {
    at('2026-12-24T09:20');
    const order: string[] = [];
    await see('#/pick?e=chuxing', { member: false, ls: { 'huangli.said': { e: 'chuxing', w: '出车' } }, tag: 'saychuche', act: async (c) => {
      await waitFor('.next-thing .next-link')(c);
      for (const x of c.querySelectorAll('.pick-sum, .next-thing .next-link, .alm-calhead')) order.push(x.className.includes('next-link') ? x.textContent!.replace(/[\u200b\u2060]/g, '') : x.className.includes('pick-sum') ? '卡' : '月历');
    } });
    expect(order.slice(0, 3)).toEqual(['常跑车的，选每周哪几天出车 ›', '卡', '月历']);
    expect(order.filter((x) => /常跑车的/.test(x))).toHaveLength(1);
  }, 60000);
  it('App：选完周几给「每趟早上叫我」；说过不用、自己关掉的，不再问（r03g-3）', async () => {
    const { cleanup, render } = await import('@testing-library/react'), { createElement: h } = await import('react'), { DriveAsk } = await import('../src/ui/DriveAsk');
    at('2026-12-24T09:20');
    const text = (ls: Record<string, unknown>) => { localStorage.clear(); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, JSON.stringify(v)); const t = render(h(DriveAsk, { date: '2027-02-05' })).container.textContent!; cleanup(); return t; };
    const app = (globalThis as { Capacitor?: unknown }).Capacitor;
    expect(text({ 'huangli.drive.v1': CAR })).not.toMatch(/每趟早上叫我/); // 网页响不了
    (globalThis as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true };
    try {
      expect(text({ 'huangli.drive.v1': CAR })).toMatch(/每趟早上叫我/);
      expect(text({ 'huangli.drive.v1': CAR, 'huangli.remind.v1': { picked: true } })).not.toMatch(/每趟早上叫我/);
      expect(text({ 'huangli.remind.v1': { daily: '08:00' } })).toMatch(/顺带说跑长途避开几点，要不要？/);
      expect(text({ 'huangli.remind.v1': { daily: '08:00' }, 'huangli.nextask.v1': { far: 'x' } })).not.toMatch(/顺带说跑长途/);
    } finally { (globalThis as { Capacitor?: unknown }).Capacitor = app; localStorage.clear(); }
  }, 60000);
  it('1/5 不叫人半夜上路（N12-5）', async () => {
    at('2027-01-05T09:20');
    const l = (await see('#/today', { member: false, jia: N12, tag: 'yejian' })).lines;
    expect(l.length).toBeGreaterThan(20);
    expect(l.filter((x) => /亥时|21–23 点能用|22:\d\d 以后/.test(x) && /出远门|非走不可|能用/.test(x))).toEqual([]);
  }, 60000);
});

describe('点开的那天：停在原因那儿，换到同一天（N19-3、N19-9、r03g-2）', () => {
  const moved = { 'huangli.picked.v1': { yanke: '2026-12-26' }, 'huangli.picked.info.v1': { 'yanke|2026-12-26': { n: '周岁', a: '2026-12-24', t: '上吉', s: '[null,null,null,null,null,null]' } } };
  it('「看看原因」：落在说等级和原因那一段，写的是「周岁」；红框里另给「换日历那条」', async () => {
    const orig = Element.prototype.scrollIntoView;
    try {
      for (const [member, cls] of [[false, 'leaf-sum'], [true, 'alm-basis']] as const) {
        at('2026-12-24T09:20');
        const went: string[] = [];
        Element.prototype.scrollIntoView = function (this: Element) { went.push(this.className); };
        const t = (await see('#/pick?e=yanke&m=2026-12&d=2026-12-26&why=1', { member, jia: N19, ls: moved, tag: `why${member}`, act: waitFor(`.${cls}`) })).txt;
        expect(went.filter((x) => /leaf-sum|alm-basis|pick-fixed/.test(x)).pop(), `${member}`).toMatch(cls);
        expect(t).toMatch(member ? /这一天对「周岁」：次吉/ : /对「周岁」来说：次吉/);
        expect(t).toMatch(/空亡/);
      }
    } finally { Element.prototype.scrollIntoView = orig; }
    // 日历里存过钟点、钟点变了的：红框里另有一处去换
    at('2026-12-24T09:20');
    const cal = { ...moved, 'huangli.picked.info.v1': { 'yanke|2026-12-26': { ...moved['huangli.picked.info.v1']['yanke|2026-12-26'], h: '9–11 点' } } };
    expect((await see('#/today', { member: false, jia: N19, ls: cal, tag: 'red' })).txt).toMatch(/从上吉变成次吉[\s\S]*看看原因[\s\S]*换日历那条/);
  }, 90000);
  it('正好满周岁的那天，写在点开的那句里（N19-9）', async () => {
    for (const member of [false, true]) {
      at('2026-12-24T09:20');
      const r = await see('#/pick?e=yanke&m=2027-01&d=2027-01-02', { member, jia: N19, tag: `zhou${member}`, act: async (c) => { for (let i = 0; i < 1500 && !/宝宝周岁/.test(c.querySelector('.pick-this')?.textContent ?? ''); i++) await new Promise((ok) => setTimeout(ok, 10)); } });
      // 第三十一批乙：同一屏原来两个说法（月历下「正好满周岁」、定日那块「正是宝宝周岁」），收成定日那块一句，和首页叫法一样
      expect(r.txt.match(/周岁/g), `${member}`).toHaveLength(1);
      expect(r.txt, `${member}`).toMatch(/这天正是宝宝周岁。/);
      expect((await see('#/pick?e=yanke&m=2027-01&d=2027-01-14', { member, jia: N19, tag: `zhou14${member}`, act: waitFor('.pick-now-row') })).txt).not.toMatch(/周岁/);
    }
  }, 90000);
  it('归忌那天：免费的也写一句，先说为什么，再劝换一天（r03g-2）', async () => {
    for (const member of [false, true]) for (const [d, has] of [['2027-02-15', true], ['2027-02-05', false]] as const) {
      at('2026-12-24T09:20');
      const t = (await see(`#/pick?e=chuxing&m=2027-02&d=${d}`, { member, jia: { single: true, birth: '1992-08-12', where: 'local', name: '我' } as Jia, tag: `gui${member}${d}`, act: waitFor('.pick-now-row') })).txt.replace(/\n/g, '');
      if (!has) { expect(t, `${member} ${d}`).not.toMatch(/这天是归忌/); continue; }
      const why = t.indexOf('这天是归忌，老说法不宜回家'), go = t.indexOf('还能挑日子的，另挑一天更好');
      expect(why, `${member}`).toBeGreaterThan(0);
      if (go > 0) expect(why).toBeLessThan(go);
    }
  }, 120000);
  it('「换到」：等不了的事给后面最近能办的，签约先给上班的日子；平常的事还是头一张卡', () => {
    const t = { days: ['2026-12-30', '2027-01-01', '2027-01-04', '2027-01-09'].map((date) => ({ date, tier: '平' })) } as never, first = { date: '2026-12-30', tier: '平' } as never;
    const o = { soon: true, office: (d: string) => d !== '2027-01-01' && ![0, 6].includes(new Date(d).getUTCDay()) } as never;
    expect(swapDay(t, o, first, '2026-12-31')?.date).toBe('2027-01-04');
    expect(swapDay(t, o, first, '2026-12-27')).toBe(first); // 头一张就在后面
    expect(swapDay(t, o, first, '2027-02-20')).toBe(first); // 后面两周没有
    expect(swapDay(t, {} as never, first, '2026-12-31')).toBe(first);
    expect(swapDay(t, o, undefined, '2026-12-31')).toBeUndefined();
    // 点的那个月里就有好日子的，给那天，不拿周六的「平」来换（签约 4/10：4月27日上吉，不是4月17日平）
    const apr = { ...(o as object), month: '2027-04' } as never, best = { date: '2027-04-27', tier: '上吉' } as never;
    expect(swapDay({ days: [{ date: '2027-04-17', tier: '平' }] } as never, apr, best, '2027-04-10')).toBe(best);
    expect(swapDay({ days: [{ date: '2027-04-17', tier: '平' }] } as never, apr, { date: '2027-05-27', tier: '上吉' } as never, '2027-04-10')?.date).toBe('2027-04-17');
  });
  it('点同一天，免费和会员「换到」同一天，也不叫人换到今天', async () => {
    const got: string[] = [];
    for (const [e, d, jia] of [['qiyue', '2026-12-29', N24], ['qiyue', '2027-01-03', N19], ['yanke', '2026-12-29', N24], ['yanke', '2027-01-07', N24], ['titou', '2027-01-07', N19], ['qiyue', '2027-02-10', N19], ['titou', '2027-02-24', N19], ['qiyue', '2027-04-10', N19], ['yanke', '2027-04-10', N19], ['banjia', '2027-08-12', N19], ['yanke', '2027-08-12', N19]] as const) {
      const xs: string[] = [];
      for (const member of [false, true]) { at('2026-12-24T09:20'); xs.push(strip(await see(`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`, { member, jia, tag: `swap${e}${d}${member}`, act: waitFor('.pick-now-row') }))); }
      got.push(`${e} ${d}：${xs.join('｜')}`);
      expect(xs[0], got.join('\n')).toBe(xs[1]);
      expect(xs[0]).not.toBe('12月24日');
    }
    expect(got.join('\n')).toMatch(/qiyue 2027-01-03：1月11日｜1月11日/); // 1.43.0：1月4日从平降成凶
    // 二月只有除夕（2/5）是上吉：点它后面的日子，两种人都给后面一样好的上班日，不叫人往回签
    expect(got.join('\n')).toMatch(/qiyue 2027-02-10：3月29日｜3月29日/);
    // 一样好的先给周末；鬼月里搬家不叫人换到鬼月的另一天
    expect(got.join('\n')).toMatch(/yanke 2027-04-10：4月17日｜4月17日/);
    expect(got.join('\n')).toMatch(/banjia 2027-08-12：9月11日｜9月11日/);
    expect(got.join('\n')).toMatch(/yanke 2027-08-12：9月4日｜9月4日/);
  }, 300000);
  it('点的这天后面还有一样好的给哪天：「最好的一天」先，再先周末（要对方上班的先上班日）；都在前面给最好的；最好的就是今天，差一点的也行', () => {
    const row = (date: string, tier: string, ...tags: string[]) => ({ day: { date, tier }, tags });
    const wk = (d: string) => [0, 6].includes(new Date(d).getUTCDay()), o = { today: '2026-12-24', weekend: wk } as never, off = { today: '2026-12-24', weekend: wk, office: (d: string) => !wk(d) } as never;
    const rows = [row('2027-02-05', '上吉', '2月最好的一天'), row('2027-02-02', '平'), row('2027-03-29', '上吉'), row('2027-03-06', '上吉', '最近的周末好日子')], top = rows[0].day;
    expect(laterDay(rows, top, '2027-02-10', o)?.day.date).toBe('2027-03-06');
    expect(laterDay(rows, top, '2027-02-10', off)?.day.date).toBe('2027-03-29');
    expect(laterDay(rows, top, '2027-02-03', o)?.day.date).toBe('2027-02-05');
    expect(laterDay(rows.slice(1, 2), top, '2027-02-10', o)).toBeUndefined();
    expect(laterDay(rows.slice(2), rows[2].day, '2027-02-10', o)?.day.date).toBe('2027-03-29'); // 头一行就在后面：还是头一行，不跳到周末那行
    expect(laterDay(rows.slice(2), rows[2].day, '2027-02-10', { today: '2026-12-24', weekend: wk, guest: true } as never)?.day.date).toBe('2027-03-06'); // 请客的先周末
    expect(laterDay([rows[0], row('2027-02-14', '次吉')], top, '2027-02-20', { today: '2027-02-05', weekend: wk } as never)?.day.date).toBe('2027-02-14'); // 最好的就是今天
    expect(laterDay([row('2027-02-02', '上吉', '2月最早的好日子'), row('2027-02-14', '上吉', '2月最好的一天')], { date: '2027-02-02', tier: '上吉' }, '2027-02-24', o)?.day.date).toBe('2027-02-14'); // 都在前面：给这个月最好的
    const ghost = { day: { date: '2027-08-06', tier: '上吉', sj: '农历七月（鬼月）' }, tags: ['8月最好的一天'] };
    expect(offGhost([ghost, row('2027-08-14', '平'), row('2027-09-11', '上吉'), row('2027-09-10', '次吉')] as never, '2027-08-12')?.date).toBe('2027-09-10'); // 最近的先
    expect(offGhost([ghost, row('2027-08-14', '平')] as never, '2027-08-12')).toBeUndefined(); // 没有别的好日子的照旧
  });
  it('下面那颗「换到」就在这几天里、一样好：不再另指一天（元旦三天）', async () => {
    for (const member of [false, true]) {
      at('2026-12-24T09:20');
      const t = (await see('#/pick?e=yanke&m=2027-01&d=2027-01-03', { member, jia: N19, tag: `yd${member}`, act: waitFor('.pick-now-row') })).txt;
      const to = t.match(/换到(\d+月\d+日)/)?.[1], few = t.match(/相对好的是 ?(\d+月\d+日)/)?.[1];
      expect(to).toBeTruthy();
      if (few) expect(few).toBe(to);
    }
  }, 60000);
});

describe('看得见、点得着（N19-3、N11g-11、N17-9、N13-7）', () => {
  it('整行能点的：按下去不缩，点右边的「›」也算数', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    // 按下去缩一点（scale）会把铺满整行的那层收回到字那么大，手指底下就空了
    const css = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.css')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
    const wide = [...css.matchAll(/([^{}\n]*)::(?:before|after) \{ content: ''; position: absolute; inset: 0; \}/g)].map((m) => m[1].trim().split(/[ >]+/).pop()!);
    expect(wide.length).toBeGreaterThan(2);
    for (const w of wide) expect(css, w).toMatch(new RegExp(`${w.replace('.', '\\.')}:active \\{ scale: none !important; \\}`));
  });
  it('停下来的地方都给页头让出刘海那一截；折叠里那排按钮不往上缩', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const css = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.css')).map((f) => [f.replace(/\\/g, '/'), readFileSync(`src/${f}`, 'utf8')] as const);
    // 写死像素的只剩被 app.css 那条盖过的两处
    const bare = css.flatMap(([f, s]) => [...s.matchAll(/([^{}]*)\{[^{}]*scroll-margin-(?:top|block|block-start): ?(\d+)px/g)].filter((m) => Number(m[2]) > 40).map((m) => `${f} ${m[1].trim().split('\n').pop()!.trim()}`));
    expect(bare).toEqual(['almanac.css .alm-jia', 'app.css .alm-list']);
    expect(css.find(([f]) => f.endsWith('toolResults.css'))![1]).toMatch(/details > \.dj-chips \{ margin-top: 8px; \}/);
    expect(css.find(([f]) => f.endsWith('ui/next.css'))![1]).toMatch(/is-trips li > span \{ display: block;[^}]*\}/); // 往后几趟：一句话横着写，不一个半句占一行
  });
  it('存图、复制的话：手机不说右键，电脑不说长按', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const code = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')).join('\n');
    expect(code).not.toMatch(/长按或右键|右键或长按/);
  });
  it('合婚：每一项一读就懂，不写「平常偏好」', async () => {
    const { readFileSync } = await import('node:fs'), { hehun } = await import('../src/domain/hehun');
    const j = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}`, 'utf8'));
    const tables = { hehun: j('B080-hehun.json'), peihun: j('B080-peihun.json'), nv60: j('B050-60nv.json') };
    let n = 0; const seen = new Set<string>();
    for (let i = 0; i < 60; i++) for (const f of [{ y: 2002, m: 11, d: 5 }, { y: 1994, m: 5, d: 20 }, { y: 1998, m: 3, d: 25 }]) for (const x of hehun({ y: 1988 + (i % 15), m: 1 + (i * 5) % 12, d: 1 + (i * 7) % 28 }, f, tables, 2026, '2026-12-24').items) { n++; seen.add(JSON.stringify(x)); }
    expect(n).toBeGreaterThan(1000);
    expect([...seen].join()).not.toMatch(/平常偏好/);
    expect([...seen].join()).toMatch(/小的相合，比平常好一点/);
  });
});
