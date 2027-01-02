// @vitest-environment jsdom
/** 第二十九批二组，逐行照原样打开那一页看（资料全是虚构的）：每条写的是那位试用者那天看到的。 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Jia } from '../src/services/jia';
import { duoDays, duoNotes, duoWeekends } from '../src/domain/duo';
import { forMe } from '../src/domain/forMe';
import { renderHook } from '@testing-library/react';
import { onDay } from '../src/domain/digest';
import { myDigest } from '../src/services/digest';
import { useLine } from '../src/services/homeLine';
import { talkOf } from '../src/domain/talk';
import { myTalks } from '../src/services/talk';
import { add, see, setup, tap, type Page } from './one-voice/kit';
process.env.TZ = 'Asia/Shanghai';
beforeAll(setup);

const ME = (birth: string, x: Partial<Jia> = {}) => ({ name: '我', single: true, birth, ...x }) as never;
const TA = (name: string, birth: string) => ({ 'huangli.ta.v1': { name, birth } });
const P = (picked: Record<string, string[]>, info = {}) => ({ 'huangli.picked.v1': picked, 'huangli.picked.info.v1': info });
interface Scene { at: string; jia?: never; ls?: Record<string, unknown>; hash?: string; act?: (c: HTMLElement) => Promise<void> | void; member?: boolean }
let k = 0;
const open = (s: Scene) => { vi.setSystemTime(new Date(s.at)); return see(s.hash ?? '#/today', { member: true, tag: `r32b${k++}`, ...s }); };
const lead = (p: Page) => p.el.querySelector('.leaf-sum')?.textContent ?? '';
const why = '&why=1';

const N11: Scene = { at: '2027-01-09T10:00', jia: ME('2005-11-08'), ls: TA('小桃', '2005-03-12') };
const N17: Scene = { at: '2027-01-04T09:00', jia: ME('2001-08-14', { sex: '男' } as Partial<Jia>), ls: TA('小雅', '2002-11-05') };
const QY = P({ qiyue: ['2027-01-22'] }, { 'qiyue|2027-01-22': { a: '2027-01-11' } });
const N25: Scene = { at: '2027-01-17T10:00', jia: { name: '我家', self: '女', engaged: true, birth: '1998-06-12', nvBirth: '2000-09-18' } as never, ls: { ...TA('新郎', '1998-06-12'), ...P({ dinghun: ['2027-01-23'] }) } };
const N23: Scene = { at: '2027-01-06T10:09', jia: ME('1997-08-12'), ls: { ...TA('老公', '1995-03-21'), 'huangli.last.v1': { e: 'qiusi', d: '2027-01-04', m: '2027-02' } } };
const N12: Scene = { at: '2026-12-23T06:26', jia: ME('1997-08-14'), ls: { ...P({ chuxing: ['2026-12-25'] }), 'huangli.last.v1': { e: 'chuxing', d: '2026-12-23' } } };

describe('大事别排以前先看他今天的宜', () => {
  it('签约能办的说能办；签过的不劝；钟点过了不说（N11g-1、L06g-4、16-I、N34g-3）', async () => {
    // 1.43.0 换例：1 月 9 日签约成了凶，换 21 日（和下面晚上那条同一天）
    expect(lead(await open({ ...N11, at: '2027-01-21T10:00' }))).toMatch(/签约[^。；，]*可以，别的大事另挑/);
    const l06 = { at: '2027-01-21T14:00', jia: ME('1993-08-20') };
    expect(lead(await open(l06))).toMatch(/签约[^。；，]*可以，别的大事另挑/);
    const done = lead(await open({ ...l06, ls: { ...P({ qiyue: ['2027-01-21'] }), 'huangli.after.v1': { '签约|2027-01-21': 'done' } } }));
    expect(done).not.toMatch(/签约/);
    expect(lead(await open({ at: '2027-01-21T21:10', jia: ME('2003-06-20') }))).not.toMatch(/签约|还能办/); // 晚了不劝今天签，也不说成一件都不行
  }, 60_000);
});

describe('敏感的、已经定了的，不说今天凶', () => {
  it('在看求子的，首页一个字不写（N23g-1）；周岁定了的不再说这天凶（N19g-3）', async () => {
    for (const at of ['2027-01-04T10:00', '2027-01-05T10:00', '2027-01-06T21:10']) {
      const p = await open({ ...N23, at, hash: `#/today?x=1${why}` });
      expect(p.lines.filter((l) => !/真有病照常看医生|^其中/.test(l) /* 讲每个吉神管什么的那段，天天都有 */).join('\n'), at).not.toMatch(/求子|求嗣|备孕|怀孕/);
      expect(p.txt, at).not.toMatch(/你在看的[^。]*凶/);
    }
    const p = await open({ at: '2026-12-26T10:00', jia: ME('1996-08-12', { kids: [{ name: '小宝', birth: '2025-12-30' }] } as Partial<Jia>), ls: { ...P({ yanke: ['2027-01-02'] }, { 'yanke|2027-01-02': { n: '周岁' } }), 'huangli.last.v1': { e: 'yanke', d: '2026-12-26' } }, act: tap(/^为什么|日子怎样/) });
    expect(lead(p)).not.toMatch(/你在看的/);
  }, 60_000);
  it('定了求子、手术、辞职的，前后十几天首页整页都不写名字', async () => {
    const D = '2027-01-18', bad: string[] = [];
    for (const [e, n, re] of [['qiusi', '求子', /求子|求嗣|怀孕|备孕/], ['qiuyi', '近视手术', /手术|近视|医生|病历/], ['shangren', '辞职', /辞职|离职|领导/]] as const) for (const x of [-10, -1, 0, 1, 10]) {
      const day = add(D, x), p = await open({ at: `${day}T10:10`, jia: ME('1996-08-12'), ls: { ...P({ [e]: [D] }, { [`${e}|${D}`]: { n, a: '2026-12-23' } }), 'huangli.last.v1': { e, d: day } } });
      bad.push(...p.lines.filter((l) => re.test(l) && !/真有病照常看医生|就医请按医生|见长辈、见领导|领导谈|^其中|^彭祖百忌.*当民俗看就好，吃药听医生的$/.test(l) /* 讲每个吉神管什么的那段，天天都有 */).map((l) => `${n} ${day}｜${l}`));
    }
    expect(bad).toEqual([]);
  }, 120_000);
  it('理发的理由只说一遍（N03-23）', async () => {
    const p = await open({ at: '2027-01-20T10:00', jia: ME('1996-08-17'), ls: { 'huangli.last.v1': { e: 'titou', d: '2027-01-13' } }, act: tap(/^为什么|日子怎样/) });
    expect(lead(p)).toMatch(/理发今天几部书合起来看是吉的/);
    expect(lead(p)).not.toMatch(/你在看的理发/);
  }, 30_000);
});

describe('和对象、自己定的大事', () => {
  it('对象那天缓的，四格不说见谁都顺（N17g-6、N11g-5）；点开讲得出为什么（N17-11）', async () => {
    const p = await open(N17);
    expect(p.txt).not.toMatch(/见谁都顺/);
    expect(p.txt).toMatch(/先不约小雅|和小雅各自清静一天，改天/); // 几种说法轮着来
    expect((await open({ ...N17, at: '2027-01-07T09:00', act: async (c) => { await tap(/^今天.*小雅/)(c); /* 平常只占一行，点开才有「为什么」（第三十三批第 1 组） */ for (const b of [...c.querySelectorAll('button')]) if (/^为什么/.test(b.textContent ?? '') && b.closest('.ta-line, .card')) b.click(); } })).txt).toMatch(/木曜/);
  }, 60_000);
  it('日历里约人那条，页上写「可以」的它也写「可以」，两人都顺的才写合适（N06g-4）', () => {
    let n = 0;
    for (const [a, b] of [['2003-11-20', '2002-04-09'], ['2001-08-14', '2002-11-05'], ['2005-11-08', '2005-03-12']]) {
      const days = Array.from({ length: 60 }, (_, i) => add('2026-12-21', i)), me = days.map((d) => forMe(a, d, {})!), ta = days.map((d) => forMe(b, d, {})!), ok = new Map(duoDays(me, ta).map((x) => [x.d, x.best]));
      for (const x of duoWeekends(me, ta, '小林')) if (ok.has(x.date)) { n++; expect(x.title, x.date).toMatch(ok.get(x.date) ? /合适$/ : /可以$/); }
    }
    expect(n).toBeGreaterThan(8);
  });
  it('看病、手术那天，傍晚以后说辛苦了，不再叫他放宽心（N23g-6）；一个字不写是什么事', async () => {
    const ls = P({ qiuyi: ['2027-01-18'] }, { 'qiuyi|2027-01-18': { n: '近视手术', a: '2026-12-23' } });
    const am = lead(await open({ at: '2027-01-18T10:00', jia: ME('1996-08-12'), ls })), pm = lead(await open({ at: '2027-01-18T18:40', jia: ME('1996-08-12'), ls }));
    expect(am).toMatch(/放宽心/); expect(am).not.toMatch(/辛苦了/);
    expect(pm).toMatch(/辛苦了/);
    expect(`${am}${pm}`).not.toMatch(/手术|近视/);
  }, 60_000);
  it('签约、订婚那天不劝约会，也不推别的（N17g-2、N25f-4、N25f-7）', async () => {
    const p = await open({ ...N17, at: '2027-01-22T09:00', ls: { ...N17.ls, ...QY } });
    expect(p.txt).toMatch(/先忙签约，忙完再约/);
    const day = await open(N25), eve = await open({ ...N25, at: '2027-01-22T10:00', act: tap(/^今天.*新郎/) });
    expect(day.lines.find((l) => /往后几天约/.test(l)) ?? '').not.toMatch(/下周六|1月23日/);
    expect(eve.txt).toMatch(/明天订婚，到时好好过/);
  }, 60_000);
  it('中间有一天自己签约，后面更好的那天照样算得出：「今天和 TA」「往后几天」同一个答案', async () => {
    const p = await open({ ...N17, at: '2027-01-18T20:00', ls: { ...N17.ls, ...QY }, act: tap(/^今天.*小雅/) });
    expect(p.txt).toMatch(/往后几天约，周日最好，明天也行/); // 先说最好的（第三十三批第 1 组）
    expect(p.lines.find((l) => /^往后几天.*约小雅/.test(l)) ?? p.txt).toMatch(/约小雅最近19日，更好的24日/);
  }, 30_000);
  it('出门缓的那天在家过（N23g-2）；花钱缓的那天出门那格不叫去买（N12g-2）', async () => {
    const a = await open(N23);
    expect(a.lines.find((l) => /今天和老公/.test(l) && l.length > 8)).toMatch(/在家|做|看|聊|菜/);
    expect(a.lines.filter((l) => /老公/.test(l) && !/往后几天/.test(l)).join()).not.toMatch(/老公[^，。]*(出门|逛|走走|去)/);
    const b = await open(N12);
    expect(b.txt).toMatch(/只看不买/);
    expect(b.txt).not.toMatch(/去买|买齐/);
  }, 60_000);
});

describe('时辰和往后几天', () => {
  it('出车那天写「平常办事」（N12g-3）；没有要避的写照常走（r03g-4）', async () => {
    const drive = { 'huangli.drive.v1': { on: true, far: true, wd: '25', t: '06:00' } };
    const a = await open({ ...N12, at: '2027-01-12T05:35', ls: { ...N12.ls, ...drive } });
    expect(a.txt).toMatch(/平常办事挑午时/);
    expect(a.txt).not.toMatch(/非办不可/);
    const b = await open({ at: '2027-01-05T08:00', jia: ME('1992-08-12'), ls: { 'huangli.drive.v1': { far: true } } });
    expect(b.txt).toMatch(/跑长途没有特别要避的钟点/); // 天天跑车的，盘下这句和首句、提醒同一处算（r03h-1，原「照常走，钟点不用挑」）
    expect(b.txt).not.toMatch(/不急的另挑/);
  }, 60_000);
  it('「看哪天」和「往后几天」同一天，写清哪几样（L02g-2）；夜里那几格有好的说一句（N10-3）；23 点半这一周从明天排（N10f-2）', async () => {
    const a = await open({ at: '2027-01-08T23:15', jia: ME('1998-04-22') });
    expect(a.txt).toMatch(/看下周一（1月11日），[^。]*顺/);
    expect((await open({ at: '2026-12-29T23:05', jia: ME('1991-06-20') })).txt).toMatch(/这会儿子时大吉/);
    const w = await open({ at: '2027-01-21T23:35', jia: ME('1991-06-20'), hash: '#/zhou' });
    expect(w.lines.find((l) => /^周[一二三四五六日]|1月\d+日/.test(l) && !/这一周/.test(l))).not.toMatch(/周四|1月21日/);
  }, 60_000);
  it('交节以前的钟点说清是按上个月排的（03-E）', async () => {
    expect((await open({ at: '2027-01-05T10:00', jia: ME('1996-08-12') })).txt).toMatch(/点开看按上个月怎么排/);
  }, 30_000);
});

describe('看别的日子、别人用不上的话', () => {
  it('看明天的不写「今天」（L02g-3、N10g-1、N03g-2）；小事顺就不说小事别挑（N10g-2）', async () => {
    for (const [t, d] of [['2027-01-11', '2027-01-12'], ['2027-01-25', '2027-01-26'], ['2027-01-20', '2027-01-21']]) {
      const p = await open({ at: `${t}T21:00`, jia: ME('1991-06-20'), hash: `#/today?d=${d}`, act: tap(/^为什么|日子怎样/) });
      expect(lead(p), d).not.toMatch(/今天/);
      expect(lead(p), d).not.toMatch(/小事(也|都)别/);
      expect(lead(p).length, d).toBeGreaterThan(60);
    }
  }, 60_000);
  it('没有店、不拜神的，尾牙、开市不放头一句（N23g-7、N01g-5）', async () => {
    for (const at of ['2027-01-23T09:00', '2027-02-10T09:00', '2027-02-11T09:00', '2027-02-13T09:00']) expect(lead(await open({ at, jia: ME('1997-08-12') })), at).not.toMatch(/尾牙|开门做生意|开市|老板|员工/);
  }, 60_000);
  it('没怀孕的，胎神那几句收在里面；不写「看星宿合适，看星期缓一天」（N23-7）', async () => {
    const p = await open({ at: '2027-01-23T10:00', jia: ME('1997-08-12') });
    expect(p.txt).not.toMatch(/看星宿合适|看星期缓/);
    const ask = [...p.el.querySelectorAll('button')].find((x) => /有孕妇/.test(x.textContent ?? ''));
    expect(!ask || ask.closest('details')?.open === false).toBe(true); // 第三十三批第 1 组：胎神自己一行，问的那颗收在它里头
  }, 30_000);
  it('做七的 49 天里哪儿都不推理发（N26-2）', async () => {
    for (const at of ['2027-01-05T10:00', '2027-01-20T21:10', '2027-02-02T10:00']) {
      const p = await open({ at, ls: { 'huangli.family.v1': [{ kind: 'ji', name: '外婆', m: 11, d: 23, from: '2027-01-01', id: 'c' }] } });
      expect(lead(p), at).not.toMatch(/理发/);
      expect(p.lines.filter((l) => /理发/.test(l) && /\d+日|可以|吉|挑/.test(l) && !/除神|这个盘/.test(l) /* 讲神煞、讲时辰盘的那两段不是推 */), at).toEqual([]);
    }
  }, 60_000);
  it('四格的第三格是他自己的事（r14-8）；没定签约的照旧', async () => {
    const cells = (p: Page) => [...p.el.querySelectorAll('.often li, .often-row li, .often button')].map((x) => x.textContent).join(' ');
    const p = await open({ at: '2027-01-10T10:00', jia: { name: '我家', birth: '1994-07-01', nvBirth: '1996-03-03' } as never, ls: P({ jiaqu: ['2027-02-14'] }, { 'jiaqu|2027-02-14': { n: '领证' } }) });
    expect(`${cells(p)} ${p.txt}`).toMatch(/领证/);
  }, 30_000);
});

describe('晚上 9 点后，最上面「明天」那行', () => {
  // 1月11日 理发只有清早能用：那行写过「宜理发」，桌面和第二天早上都没有（N17g-10）；12月24日、1月5日 各是一位报的那晚
  it.each([['有对象的，十个晚上', N17, Array.from({ length: 10 }, (_, i) => add('2026-12-24', i * 3 - (i > 5 ? 1 : 0)))], ['备孕的', N23, ['2027-01-05', '2027-01-10']], ['只填生日', { jia: ME('1991-08-16') }, ['2026-12-24', '2027-01-10']], ['没填生日', {}, ['2026-12-24', '2027-01-10']]] as [string, Partial<Scene>, string[]][])('%s：和桌面明天那行同一句（N17g-10、N37g-5、N23g-4）', async (_, s, days) => {
    const bad: string[] = [];
    for (const day of days) {
      const p = await open({ ...s, at: `${day}T21:05` }), row = p.lines.find((l) => /^明天周.[：，]/.test(l)) ?? '';
      const t = (await myTalks(await myDigest(true))).find((x) => x.d === add(day, 1))!, want = onDay(t.own ? t.say.replace(/^今天是?|。$/g, '') : t.t, '明天');
      if (!row.replace(/\s*›$/, '').endsWith(want)) bad.push(`${day}｜${row}｜桌面 ${want}`);
    }
    expect(bad).toEqual([]);
  }, 180_000);
});

it('四格全缓又有一件能办的：后一句接得上，不写「别的日子照过」「别的平平常常过一天」', () => {
  const f = ['ren', 'shi', 'qian', 'men'].map((c) => ({ k: c, name: c, word: '缓一缓', say: '不急' })) as never;
  for (let i = 0; i < 21; i++) {
    const d = add('2027-01-06', i), say = talkOf({ d, yi: ['理发'], ji: [], j: false, p: { t: '适合拍张照', s: '拍一张留着' }, t: '宜理发' } as never, f).say;
    expect(say, d).toMatch(/理发[^。]*。./); expect(say, d).not.toMatch(/别的(事)?(手|日子|平平|先把|先顾|少|能|步子)/);
  }
});

it('半年的首句念一遍：同一件事不说两回，「也适合」接得上，不写「今天正好理发」（听着像碰巧）', async () => {
  localStorage.clear();
  const bad: string[] = [], seen = new Set<string>();
  for (let i = 0; i < 7; i++) {
    vi.setSystemTime(new Date(`${add('2026-12-23', i * 27)}T08:00`));
    for (const t of await myTalks(await myDigest(true))) {
      if (seen.has(t.d)) continue;
      seen.add(t.d);
      if (/今天正好[^。；]{2}|是人的生日。也/.test(t.say) || ['理发', '头发', '收账', '出远门', '请客'].some((w) => t.say.split(w).length > 2)) bad.push(`${t.d} ${t.say}`);
    }
  }
  expect(bad).toEqual([]); expect(seen.size).toBeGreaterThan(180);
}, 90_000);

it('约小雅更好的那天：周日晚上响的写「下周五」，和首页同一个叫法（N17g-10）', async () => {
  const p = await open({ ...N17, at: '2027-01-10T21:05', act: tap(/^明天.*小雅/) }), days = async (b: string) => (await import('../src/services/forMe')).forMeDays(b, '2027-01-10', 10, {});
  const n = duoNotes(await days('2001-08-14'), await days('2002-11-05'), '小雅').find((x) => x.d === '2027-01-10')!;
  expect(p.txt).toContain('不急的，下周五更好'); expect(`${n.title}。${n.body}`).toMatch(/^下周约小雅：.*。.*周五.*更好/); // 周日晚上那条整条说的都是下周
}, 60_000);

describe('手机存满了', () => {
  it('家里的日子存不下，只算一回，不一遍遍重算', async () => {
    vi.setSystemTime(new Date('2027-01-08T10:00'));
    localStorage.setItem('huangli.family.v1', JSON.stringify([{ kind: 'ji', name: '外婆', m: 12, d: 6, from: '2027-01-01', id: 'c' }]));
    const put = Storage.prototype.setItem; let n = 0;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === 'huangli.soon.v1') { n++; throw new DOMException('full', 'QuotaExceededError'); } put.call(this, k, v); });
    const h = renderHook(() => useLine('2027-01-08'));
    await vi.waitFor(() => expect(n).toBeGreaterThan(0), { timeout: 20_000 });
    await new Promise((r) => setTimeout(r, 800));
    h.unmount(); spy.mockRestore(); localStorage.clear();
    expect(n).toBe(1);
  }, 30_000);
});

describe('顺不顺', () => {
  const D = '2027-01-08';
  const shun = (n: number, v = 1) => ({ 'huangli.shun.v1': Object.fromEntries(Array.from({ length: n }, (_, i) => [add(D, -1 - i), { v, j: false, c: '子', f: '2110' }])) });
  it('记满 3 天就说准了几天（L02g-1、N34g-4）；没填生日的给填的地方（N03g-1）', async () => {
    const at = `${D}T21:10`;
    const a = await open({ at, jia: ME('1998-04-22'), hash: '#/shun', ls: shun(3) });
    expect(a.txt).toMatch(/黄历说见面顺的有 3 天，你都过得顺/);
    expect(a.txt).not.toMatch(/没特别说|没取到|没加载出来/);
    const b = await open({ at, hash: '#/shun', ls: shun(3) });
    expect(b.txt).toMatch(/填上生日/);
    expect(b.txt).toMatch(/填生日/);
  }, 60_000);
  it('昨晚答过的，早上不再问（N34-9）', async () => {
    const ask = (p: Page) => p.lines.filter((l) => /昨天.*顺不顺|昨天过得/.test(l));
    const no = await open({ at: `${D}T08:10`, jia: ME('2003-05-18'), ls: { 'huangli.shun.v1': { [add(D, -1)]: { v: 1 }, [add(D, -2)]: { v: 1 } } } });
    expect(ask(no)).toEqual([]);
  }, 30_000);
});
