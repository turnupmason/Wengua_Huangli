/** 第三十三批第 2 组（选日子）：试用里报的、逐屏看出来的，照原步骤复现后改掉的。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent, render } from '@testing-library/react';
import { examName, examWhat } from '../src/domain/countdown';
import { nextUp, putAsk, readAsk, renameDay, setTicked, ticked } from '../src/services/homeLine';
import { thenOf } from '../src/services/nextAsk';
import { calledAs, comingDates, inCal, keepDates, markCal, readKept, readPicked } from '../src/services/picked';
import { pickedIcs } from '../src/services/pickedIcs';
import { teaserOf } from '../server/almanac';
import { zeriPage } from '../server/zeri';
import { NEEDS_WORK, workSay } from '../src/domain/altDay';
import { cardBase, cardRows } from '../src/domain/pickCard';
import { WORK_FIRST } from '../src/services/pickArgs';
import { tidyWords } from '../src/ui/tidy';
import { copyOf, linesOf, see, setup, tap, tick, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-24T10:05'); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const type = (sel: string, value: string) => async (c: HTMLElement) => {
  for (let i = 0; i < 300 && !c.querySelector(sel); i++) await tick(10);
  fireEvent.change(c.querySelector(sel)!, { target: { value } });
  await tick(20);
};
/** 等到看得见这一样再往下点：机器忙的时候，换一天要等一会儿。 */
const until = (ok: (c: HTMLElement) => unknown) => async (c: HTMLElement) => { for (let i = 0; i < 400 && !ok(c); i++) await tick(10); };
const run = (...fs: ((c: HTMLElement) => unknown)[]) => async (c: HTMLElement) => { for (const f of fs) { await f(c); await tick(60); } };
const PINS = (m: Record<string, string>) => ({ 'huangli.picked.v1': { kaoshi: Object.keys(m) }, 'huangli.picked.info.v1': Object.fromEntries(Object.entries(m).map(([d, n]) => [`kaoshi|${d}`, { n, a: '2026-12-24' }])) });
const THREE = PINS({ '2027-01-06': '高数考试', '2027-01-08': '英语考试', '2027-01-11': '概率考试' });

describe('考试写得上是哪一门（L01h-1）', () => {
  it('写什么叫什么：不重复「考试」，面试写哪家', () => {
    const said: [string, string, boolean?][] = [['高数', '高数考试'], ['期末考', '期末考试'], ['高数考试', '高数考试'], ['初试', '初试'], ['', ''], ['  ', ''], ['某某公司', '某某公司面试', true], ['二轮面试', '二轮面试', true]];
    for (const [w, n, mian] of said) expect(examName(w, mian), w).toBe(n);
    expect(examWhat('高数考试')).toBe('高数'); expect(examWhat('某某公司面试')).toBe('某某公司'); expect(examWhat('考试')).toBe('');
  });
  it('定的时候写，再加一天各写各的；不写照旧叫考试', async () => {
    let got: unknown, plain: unknown;
    const t = await face('#/pick?e=kaoshi', { act: run(type('.pick-exam input[type=date]', '2027-01-06'), type('.pick-name input', '高数'), tap(/^就定这天$/),
      (c) => { fireEvent.click(c.querySelector('[data-date="2027-01-08"]')!); }, type('.pick-name input', '英语'), tap(/^再加一天$/), () => { got = comingDates('').map((x) => [x.date, x.name]); }) });
    expect(got).toEqual([['2027-01-06', '高数考试'], ['2027-01-08', '英语考试']]);
    expect(t).toMatch(/英语考试已定 1月8日/); expect(t).toMatch(/还定了\n高数考试 1月6日（周三） ›/); expect(t).toMatch(/2 天都加到日历/);
    await face('#/pick?e=kaoshi', { tag: '不写', act: run(type('.pick-exam input[type=date]', '2027-01-06'), tap(/^就定这天$/), () => { plain = comingDates('').map((x) => x.name); }) });
    expect(plain).toEqual(['考试']);
  });
  it('首页、我的、日历文件、分享都叫同一个名字', async () => {
    expect(await face('#/today', { ls: THREE })).toMatch(/高数考试还有 13 天[\s\S]*英语考试还有 15 天/);
    expect(await face('#/wode', { ls: THREE })).toMatch(/高数考试\n1月6日[\s\S]*英语考试\n1月8日[\s\S]*概率考试\n1月11日/);
    expect(await copyOf('#/pick?e=kaoshi&m=2027-01&d=2027-01-08', { ls: THREE, act: tap(/^这天(书上怎么说|的黄历)/) /* 免费的写「这天的黄历」（盲审三 t14f） */ })).toMatch(/英语考试/);
    for (const [k, v] of Object.entries(THREE)) localStorage.setItem(k, JSON.stringify(v));
    const days = await pickedIcs(comingDates(''), undefined as never);
    expect(days.map((d) => d.title)).toEqual(['高数考试', '英语考试', '概率考试']);
    for (const [i, w] of ['高数', '英语', '概率'].entries()) expect(decodeURIComponent(days[i].url!)).toContain(`n=${w}考试`);
  });
  it('一星期里连着考的，考完最后一门才问成绩；隔得远的各问各的', () => {
    for (const [k, v] of Object.entries(PINS({ '2027-01-06': '高数考试', '2027-01-08': '英语考试', '2027-01-25': '驾照考试' }))) localStorage.setItem(k, JSON.stringify(v));
    const day = (name: string, date: string) => ({ name, date, event: 'kaoshi' as const });
    expect(thenOf(day('高数考试', '2027-01-06'))).toBeUndefined();
    expect(thenOf(day('英语考试', '2027-01-08'))!.title).toBe('考试成绩哪天出？记一下'); // 前头还有高数，不单挂英语
    expect(thenOf(day('驾照考试', '2027-01-25'))!.title).toBe('驾照考试成绩哪天出？记一下');
    at('2027-01-08T20:00');
    expect(comingDates('').filter((x) => x.date <= '2027-01-08').map((x) => [x.name, nextUp(x)])).toEqual([['高数考试', false], ['英语考试', true]]);
  });
  it('补写、改名：打过的勾、问到哪了、记下的出成绩那天一起搬；日历里还是同一条，算没放过', async () => {
    for (const [k, v] of Object.entries(PINS({ '2027-01-06': '考试' }))) localStorage.setItem(k, JSON.stringify(v));
    const x = { event: 'kaoshi' as const, name: '考试', date: '2027-01-06' }, y = { ...x, name: '高数考试' };
    const uid = async () => (await pickedIcs(comingDates(''), undefined as never)).map((d) => [d.title, d.uid, d.then?.uid]);
    markCal('kaoshi', x.date); expect(inCal('kaoshi', x.date)).toBe(true);
    setTicked(x, ['准考证、身份证找出来，看清考场在哪']); putAsk('考试|2027-01-06', 'pin|2026-12-24');
    const [was] = await uid();
    expect(renameDay(x, '高数考试')).toBe(true);
    expect(await uid()).toEqual([['高数考试', ...was.slice(1)]]); expect(inCal('kaoshi', x.date)).toBe(false);
    expect(ticked(y)).toEqual(['准考证、身份证找出来，看清考场在哪']); expect(readAsk()).toEqual({ '高数考试|2027-01-06': 'pin|2026-12-24' });
    keepDates('next', [{ name: '高数考试出成绩', date: '2027-01-20' }]);
    expect(renameDay(y, '高等数学考试')).toBe(true);
    expect(comingDates('').map((z) => z.name)).toEqual(['高等数学考试', '高等数学考试出成绩']);
    expect(readKept().next?.[0].name).toBe('高等数学考试出成绩');
  });
  it('定了几门，换一天只换那一门；没说换哪门的只给「再加一天」', async () => {
    let got: unknown;
    const t = await face('#/pick?e=kaoshi&m=2027-01&d=2027-01-08', { ls: THREE, act: run(tap(/^换一天$/), (c) => { fireEvent.click(c.querySelector('[data-date="2027-01-14"]')!); }, (c) => expect((c.querySelector('.pick-name input') as HTMLInputElement).value).toBe('英语'), tap(/^换成\d/), () => { got = [readPicked().kaoshi, comingDates('').map((x) => x.name)]; }) });
    expect(got).toEqual([['2027-01-06', '2027-01-11', '2027-01-14'], ['高数考试', '概率考试', '英语考试']]);
    expect(t).toMatch(/英语考试已定 1月14日/);
    const u = await face('#/pick?e=kaoshi&m=2027-01&d=2027-01-20', { ls: THREE });
    expect(u).toMatch(/再加一天/); expect(u).not.toMatch(/换成\d/);
  });
});

describe('婚嫁头一眼不写对谁不利（r14h-1、r12h-3）', () => {
  const Z = [...'子丑寅卯辰巳午未申酉戌亥'], WHO = /公婆|公公|父母|对新[郎娘]|对(?:女方|男方|丈夫|婆婆)|新娘本人|妨|克[夫妻]|求子|夫妻和睦|三杀/;
  const couple = (i: number) => ({ bride: Z[i], groom: Z[(i + 5) % 12] });
  it('十二个生肖的新娘、一整年：答案、列表、那天、分享都只说「不是新娘的大利月」', async () => {
    const { eventMonth } = await import('../server/almanac'), { dayReason, leadReason, monthWho, rowWhy } = await import('../src/domain/decisive'), { dayShareLines } = await import('../src/domain/share');
    let off = 0, who = 0;
    for (let i = 0; i < 12; i++) for (let m = 1 + (i % 2); m <= 12; m += 2) for (const j of eventMonth(`2027-${String(m).padStart(2, '0')}`, 'jiaqu', couple(i)).days) {
      const wed = [leadReason(j), rowWhy(j), dayReason(j), ...dayShareLines({ ev: 'jiaqu', date: j.date, judged: j, couple: couple(i) } as never).why].join('\n');
      expect(wed, `${j.date} 新娘${Z[i]}`).not.toMatch(WHO);
      if (wed.includes('这个月不是新娘的大利月')) { off++; if (/的行嫁月表说\S+到\S+这一段对/.test(monthWho(j))) who++; }
      const cert = [leadReason(j, { cert: true }), rowWhy(j, { cert: true }), dayReason(j, { cert: true }), ...dayShareLines({ ev: 'jiaqu', date: j.date, judged: j, couple: couple(i), cert: true } as never).why].join('\n');
      expect(cert, `领证 ${j.date} 新娘${Z[i]}`).not.toMatch(/大利月|公婆|父母/);
    }
    expect(off).toBeGreaterThan(100); expect(who).toBe(off); // 外面写了的，那一格里都照实说是哪一方
  }, 60_000);
  it('那天的页面：外面不写哪一方，「每部书怎么说」里写；只看领证的整块不出大利月、公婆', async () => {
    const ls = { 'huangli.couple': { bride: '巳', groom: '辰' } }, hash = '#/pick?e=jiaqu&m=2027-02&d=2027-02-26';
    const look = async (tag: string, extra: object = {}) => { let face0 = '', all = ''; await see(hash, { member: true, ls: { ...ls, ...extra }, tag, act: async (c) => { for (let i = 0; i < 300 && !c.querySelector('.alm-verdict'); i++) await tick(10); const v = c.querySelector('.alm-basis')!; face0 = linesOf(v, true).join('\n'); all = linesOf(v).join('\n'); } }); return { face0, all }; };
    const wed = await look('婚礼'), cert = await look('领证', { 'huangli.lingzheng': true });
    expect(wed.face0).toContain('这个月不是新娘的大利月'); expect(wed.face0).not.toMatch(WHO);
    expect(wed.all).toMatch(/它的行嫁月表说立春到惊蛰这一段对\S+?不利[。，]/);
    expect(cert.all).toContain('领证'); expect(cert.all).not.toMatch(/大利月|公婆|公公|父母/);
  });
  it('铺床、订婚：外面写「按出生年说另挑」，点开那部书才说只管想要孩子的', async () => {
    const { bookNos, bookRows, bookOnly } = await import('../src/domain/booksSay'), { basisOf } = await import('../server/almanac');
    let n = 0;
    for (const ev of ['dinghun', 'anchuang'] as const) for (let d = 1; d <= 60; d++) {
      const date = new Date(Date.UTC(2027, 0, d)).toISOString().slice(0, 10), b = basisOf(date, ev, { bride: '午', groom: '辰', brideGz: '庚午', groomGz: '戊辰' });
      const rows = bookRows(b.duizhao!, bookOnly(b.judged!), ev, '订婚'), kz = rows.find((r) => r.name === '《剋择讲义》')!;
      if (!/求子/.test(kz.what)) continue;
      n++;
      expect(kz.what).toMatch(/按出生年推的老说法，只管想要孩子的，订婚照用/);
      expect(bookNos(rows)).not.toMatch(/求子/);
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe('定日子能写名字（p34h-1、N23）', () => {
  it('写几个字，存下来是全称；求子照写的叫', async () => {
    const { nameWith, whatIn } = await import('../src/domain/countdown');
    const said: [string, string, string, string][] = [['kaiye', '开业', '旺角店', '旺角店开业'], ['kaiye', '开业', '二店开张', '二店开张'], ['kaoshi', '考试', '高数', '高数考试'], ['kaoshi', '面试', '某某公司', '某某公司面试'],
      ['qiusi', '求子', '去庙里', '去庙里'], ['chuxing', '出远门', '大理', '去大理'], ['chuxing', '出远门', '带妈妈去大理', '带妈妈去大理'], ['banjia', '搬家', '爸妈家', '爸妈家搬家'], ['kaiye', '开业', ' ', '']];
    for (const [e, b, w, n] of said) expect(nameWith(e as never, b, w), w).toBe(n);
    expect(whatIn('旺角店开业', '开业')).toBe('旺角店'); expect(whatIn('开业', '开业')).toBe(''); expect(whatIn('去庙里', '求子')).toBe('去庙里');
  });
  it('两家店各写各的店名，首页、我的、日历都分得出', async () => {
    let got: unknown;
    const shop = '.pick-this .pick-name input';
    await face('#/pick?e=kaiye&m=2027-01&d=2027-01-11', { act: run(type(shop, '旺角店'), tap(/^就定这天$/), (c) => { fireEvent.click(c.querySelector('[data-date="2027-01-29"]')!); }, until((c) => /1月29日（周五），开业/.test(c.querySelector('.pick-now-row')?.textContent ?? '') && c.querySelector<HTMLInputElement>(shop)?.value === ''), type(shop, '沙田店'), tap(/^再加一天$/), () => { got = comingDates('').map((x) => [x.date, x.name, calledAs(x.event!, x.date)]); }) });
    expect(got).toEqual([['2027-01-11', '旺角店开业', '旺角店开业'], ['2027-01-29', '沙田店开业', '沙田店开业']]);
    const ls = { 'huangli.picked.v1': { kaiye: ['2027-01-11', '2027-01-29'] }, 'huangli.picked.info.v1': { 'kaiye|2027-01-11': { n: '旺角店开业', a: '2026-12-24' }, 'kaiye|2027-01-29': { n: '沙田店开业', a: '2026-12-24' } } };
    expect(await face('#/wode', { ls })).toMatch(/旺角店\n签约[\s\S]*沙田店\n签约/); // 一家店一块（34i-1）
    expect(await face('#/today', { ls })).toMatch(/旺角店开业还有 18 天/);
  });
  it('别的事定好以后点「改名字」；领证、返程这类不给改', async () => {
    let name = '', none = true;
    await face('#/pick?e=qiusi&m=2027-01&d=2027-01-09', { ls: { 'huangli.picked.v1': { qiusi: '2027-01-09' } }, act: run(tap(/^改名字$/), type('.pick-name input', '去庙里'), tap(/^记下$/), () => { name = calledAs('qiusi', '2027-01-09'); }) });
    expect(name).toBe('去庙里');
    await face('#/pick?e=jiaqu&lz=1&m=2027-01&d=2027-01-11', { ls: { 'huangli.lingzheng': 'true', 'huangli.picked.v1': { jiaqu: '2027-01-11' }, 'huangli.picked.info.v1': { 'jiaqu|2027-01-11': { n: '领证' } } }, act: (c) => { none = ![...c.querySelectorAll('button')].some((b) => b.textContent === '改名字'); } });
    expect(none).toBe(true);
  });
});

describe('30 天重走里报的（r24h-1、r10h-1、N16h、L01h-4）', () => {
  it('辞职短单子里没有一天是首页说「大事都不宜」的', async () => {
    const t = await face(`#/pick?e=shangren&n=${encodeURIComponent('辞职')}`, { act: async (c) => { for (let i = 0; i < 300 && !c.querySelector('.home-rows li'); i++) await tick(10); } });
    expect(t).toMatch(/不太合适的去掉了/); expect(t).toMatch(/12月25日（周五）/); expect(t).not.toMatch(/12月28日/);
  });
  it('近视手术后第三天：理发、洗头都从养好那天列起，头一句先说养着', async () => {
    at('2027-01-21T10:40');
    const ls = { 'huangli.picked.v1': { qiuyi: '2027-01-18' }, 'huangli.picked.info.v1': { 'qiuyi|2027-01-18': { n: '近视手术', a: '2026-12-24' } } };
    for (const e of ['titou', 'muyu']) {
      const t = await face(`#/pick?e=${e}&m=2027-01`, { ls, tag: e });
      expect(t, e).toMatch(/近视手术刚过，先养着，哪天能洗头问医院。下面是2月2日以后的好日子/);
      expect(t, e).not.toMatch(/今天理发：|1月2\d日（.）[^\n]*吉/);
    }
  });
  it('往后半年的理发：每月都有一个，隔满三周；不是周末的写明下班后去，正月里的写明（N16h、N16i-1）', async () => {
    const { cutMonths, zhengSay } = await import('../src/services/goodDays'), { lunarMd, weekOf } = await import('../src/domain/familyDays');
    const xs = await cutMonths('2027-01-23', 5);
    expect(xs.map((x) => x.date.slice(0, 7))).toEqual(['2027-02', '2027-03', '2027-04', '2027-05', '2027-06']);
    xs.forEach((x, i) => {
      if (!x.why) { expect(weekOf(x.date)).toMatch(/[六日]/); expect(lunarMd(x.date).m).not.toBe(1); expect(x.say).toMatch(/^\d+月\d+日（周[六日]） \d+–\d+ 点$/); }
      else if (/下班/.test(x.why)) expect(x.say).toMatch(/^\d+月\d+日（周.） (17–19|19–21) 点$/);
      else expect(x.why).toMatch(/正月/);
      expect((Date.parse(x.date) - Date.parse(i ? xs[i - 1].date : '2027-01-23')) / 864e5).toBeGreaterThanOrEqual(21);
    });
    expect(await zhengSay('2027-02-14')).toMatch(/等出正月，可以改3月21日（周日）/);
  });
  it('剪过以后再点理发：前两行里有周末', async () => {
    const t = await face('#/pick?e=titou', { ls: { 'huangli.picked.v1': { titou: '2026-12-24' }, 'huangli.picked.info.v1': { 'titou|2026-12-24': { n: '理发' } }, 'huangli.after.v1': { '理发|2026-12-24': 'done' } } });
    expect(t.split('为什么')[0]).toMatch(/1月23日（周六）/);
  });
  it('上回染的，再搜「染发」照样从三周后列起；上回剪的、这回搜染发多半替家里人看，不接（r01h-2、r02f-5）', async () => {
    at('2027-01-13T10:07');
    const ls = (n: string) => ({ 'huangli.picked.v1': { titou: '2026-12-27' }, 'huangli.picked.info.v1': { 'titou|2026-12-27': { n } }, 'huangli.after.v1': { [`${n}|2026-12-27`]: 'done' }, 'huangli.said': { e: 'titou', w: '染发' } });
    const hash = '#/pick?e=titou&m=2027-01'; // 搜「染发」点进来的，叫法记在 huangli.said
    expect((await face(hash, { ls: ls('染发'), tag: '染' })).split('为什么')[0]).not.toMatch(/1月1[3-6]日/); // 上回 12月27日染的，满三周是1月17日
    expect((await face(hash, { ls: ls('理发'), tag: '剪' })).split('为什么')[0]).toMatch(/1月15日/);
  });
  it('返程那天问「我几点往回走」，去的那天问几点出家门（r25h-7）', async () => {
    const two = { 'huangli.picked.v1': { chuxing: ['2027-02-04', '2027-02-11'] }, 'huangli.picked.info.v1': { 'chuxing|2027-02-04': { n: '回老家' }, 'chuxing|2027-02-11': { n: '返程' } }, 'huangli.drive.v1': { far: true } };
    const wait = async (c: HTMLElement) => { for (let i = 0; i < 300 && !/几点(往回走|出家门)/.test(c.textContent ?? ''); i++) await tick(10); };
    expect(await face('#/pick?e=chuxing&m=2027-02&d=2027-02-11', { ls: two, act: wait })).toMatch(/我几点往回走/);
    expect(await face('#/pick?e=chuxing&m=2027-02&d=2027-02-04', { ls: two, act: wait })).toMatch(/我几点出家门/);
  });
  it('月历下面那颗「就定这天」也带上写好的店名', async () => {
    let got: unknown;
    await face('#/pick?e=kaiye&m=2027-01&d=2027-01-11', { tag: '月历下定', act: run(type('.pick-name input', '旺角店'), until((c) => c.querySelector('.pick-day-details.is-fix')), (c) => { fireEvent.click(c.querySelector('.pick-day-details.is-fix')!); }, () => { got = comingDates('').map((x) => x.name); }) });
    expect(got).toEqual(['旺角店开业']);
  });
});
describe('结论卡：一天一行，话只说一遍（第三十三批第 2 组逐件看图）', () => {
  it('整月没有能用日子的丧葬、寿材：也是一天一行，不是一大段字', async () => {
    for (const e of ['pochou', 'gaizang', 'shigu', 'shoumu', 'shengji']) {
      let n = 0, para = 0;
      const t = await face(`#/pick?e=${e}&m=2026-12`, { tag: `bare${e}`, act: async (c) => { for (let i = 0; i < 300 && !c.querySelector('.pick-sum-row'); i++) await tick(10); n = c.querySelectorAll('.pick-sum-row').length; para = c.querySelectorAll('p.alm-teaser:not(.is-waiting)').length; } });
      expect(n, e).toBeGreaterThan(0); expect(para, e).toBe(0);
      expect(t, e).toMatch(/这个月往后没有(能|宜)/);
    }
  }, 60000);
  it('一年里都没有好日子的，先给最近能办的「平」，不先摆凶日；旁边不摆隔四个月以上的周末', async () => {
    const { cardRows } = await import('../src/domain/pickCard');
    const o = { month: '2026-12', today: '2026-12-24', weekend: (d: string) => new Date(d).getUTCDay() % 6 === 0 } as unknown as Parameters<typeof cardRows>[1];
    const t = { top: 0, flat: 0, part: null, best: null, least: { date: '2026-12-27', tier: '凶' }, year: { top: 0, flat: 25, first: '2027-01', near: { date: '2027-01-11', tier: '平' } } } as unknown as Parameters<typeof cardRows>[0];
    expect(cardRows(t, o)[0].day.date).toBe('2027-01-11');
    const far = { ...t, least: undefined, year: { top: 9, flat: 0, first: '2027-04', near: { date: '2027-04-02', tier: '次吉' }, weekend: { date: '2027-10-30', tier: '次吉' } } } as unknown as Parameters<typeof cardRows>[0];
    expect(cardRows(far, o).map((r) => r.day.date)).toEqual(['2027-04-02']);
  });
  it('会员：这个月没有好日子，月历上不再把卡上的话说一遍', async () => {
    let note = '';
    await face('#/pick?e=kaiye&m=2026-12', { member: true, tag: 'once', act: async (c) => { for (let i = 0; i < 300 && !c.querySelector('.pick-sum-row'); i++) await tick(10); await tick(200); note = c.querySelector('.alm-calnote')?.textContent ?? ''; } });
    expect(note).not.toMatch(/没有宜|最近/);
  });
  it('忌日那天的周末不往上推；排到的那天正好是忌日，写一声（N37g-1，搬家这类大事也一样）', async () => {
    const { cardRows } = await import('../src/domain/pickCard');
    const o = { month: '2027-01', today: '2027-01-10', weekend: (d: string) => new Date(d).getUTCDay() % 6 === 0 } as unknown as Parameters<typeof cardRows>[1];
    const t = { top: 2, flat: 0, lead: { date: '2027-01-14', tier: '次吉' }, best: { date: '2027-01-14', tier: '次吉' }, weekend: { date: '2027-01-23', tier: '次吉' } } as unknown as Parameters<typeof cardRows>[0];
    const days = (x: typeof o) => cardRows(t, x).map((r) => r.day.date);
    expect(days(o)).toContain('2027-01-23');
    expect(days({ ...o, sang: (d) => d === '2027-01-23' })).toEqual(['2027-01-14']);
  });
  it('「平」的那天只有 7–9 点能用：卡上、撕页、列表都写（34d-1）', async () => {
    const t = await face('#/pick?e=kaiye&m=2027-01&d=2027-01-11', { member: true, tag: '34d', act: async (c) => { for (let i = 0; i < 300 && !/可考虑，但/.test(c.textContent ?? ''); i++) await tick(10); } });
    expect(t).toMatch(/对「开业开张」来说：平，可考虑，但白天只有 7–9 点能用/);
  });
  it('正月初四到初八点开业：先说照习俗开、几点开门，等级是给新店头一次开张看的；钟点和专页、定好以后那张卡是同一个', async () => {
    const { zeriPage } = await import('../server/zeri'), { hourSay } = await import('../src/services/homePlan');
    const web = zeriPage('/zeri/kaigong', false, new Date('2026-12-24T04:00:00Z'))!.html.replace(/<[^>]*>/g, '');
    for (const [d, n] of [['2027-02-09', '初四'], ['2027-02-10', '初五'], ['2027-02-11', '初六'], ['2027-02-12', '初七'], ['2027-02-13', '初八']] as const) {
      const t = await face(`#/pick?e=kaiye&m=2027-02&d=${d}`, { member: true, tag: `习俗${n}`, act: async (c) => { for (let i = 0; i < 400 && !(/照习俗开工就好，挑/.test(c.textContent ?? '') && c.querySelector('.alm-verdict-sum')); i++) await tick(10); } });
      const at = /老店年后开门，照习俗开工就好，挑([^。\n]+)/.exec(t)?.[1];
      expect(at, n).toBeTruthy();
      expect(t, n).toMatch(/新店头一次开张看这里：这天(大凶|凶|平)/);
      expect(web.replace(/\s+/g, ' '), n).toContain(`${n}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日（周${'日一二三四五六'[new Date(d).getUTCDay()]}）${at}`);
      expect(await hourSay({ name: '年后开工', date: d }), n).toBe(`开门挑${at}`);
    }
  }, 120_000);
  it('过了年再看年后开工，列的是下一年，写明年份', async () => {
    at('2027-02-16T10:05');
    expect(await face(`#/pick?e=kaiye&n=${encodeURIComponent('年后开工')}`, { tag: '隔年', act: async (c) => { for (let i = 0; i < 300 && !/初六/.test(c.textContent ?? ''); i++) await tick(10); } })).toMatch(/正月初六，2028年1月31日/);
  });
});

describe('原来读源码找字样的几条，改看页面', () => {
  it('出殡：早的日子不优先选，写明为什么；三天内的说不能等（round19-fix 7、round9-rf2）', async () => {
    expect((await see('#/pick?e=chubin&m=2027-01', { tag: 'cb1' })).txt).toMatch(/更早的日子不优先选，原因是1月1日（周五）逢辰日/);
    at('2026-12-19T10:05');
    expect((await see('#/pick?e=chubin&m=2026-12', { tag: 'cb2' })).txt).toMatch(/12月20日[^\n]*逢辰日[^\n]*入殓、出殡不能等，3 天内的照用/);
  }, 60_000);
  it('考试点到不宜的那天，先说照常去考，不出凶字（round9-rf2 Q7）', async () => {
    const t = await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-27');
    expect(t).toMatch(/12月27日（周日）：还有 3 天，照常去考/); expect(t).not.toMatch(/凶/);
  }, 60_000);
  it('最好那天就在周末的，那一行写「也是周末」；会员的候选里它盖「1月最好」（round16-b2、round8-pick X2-9）', async () => {
    expect(await face('#/pick?e=banjia&m=2026-12')).toMatch(/1月23日（周六）\s*上吉\n[^\n]*也是周末/);
    expect(await face('#/pick?e=banjia&m=2027-01', { member: true })).toMatch(/1月最好/);
  }, 60_000);
  it('婚嫁用「我家」这一对的，折叠标题带「改生肖」（round9-bz）', async () => {
    expect(await face('#/pick?e=jiaqu&m=2027-03', { member: true, jia: { birth: '1996-08-14', nvBirth: '1998-03-25', engaged: true } as never })).toMatch(/改生肖、怎么挑、/);
  }, 60_000);
});

describe('要对方上班的事不推放假那天', () => {
  it('要到窗口、单位办的都在名单里；说的是上班日', () => {
    for (const e of ['qiyue', 'maifang', 'shangren', 'shangshu', 'susong', 'yangzi', 'shoufeng'] as const) { expect(WORK_FIRST.has(e), e).toBe(true); expect(NEEDS_WORK.has(e), e).toBe(true); }
    expect(NEEDS_WORK.has('kaiye' as never)).toBe(false); // 开业逢假日照排（D-0024 第 24 条）
    expect(workSay({ date: '2026-12-30', level: '吉', cautions: [], zonghe: { tier: '次吉' } } as never, 'susong')).toBe('要上班日办的看12月30日（次吉）');
  });
  it('上书陈情：1月不荐元旦；自己点到元旦、周末，说窗口多半不办', async () => {
    const t = (await face('#/pick?e=shangshu&m=2027-01')).split('为什么')[0];
    expect(t).toMatch(/1月6日（周三）/); expect(t).not.toMatch(/1月1日（周五）/);
    expect(await face('#/pick?e=shangshu&m=2027-01&d=2027-01-01')).toMatch(/这天放假，窗口多半不收材料、不办登记/);
    expect(await face('#/pick?e=susong&m=2026-12&d=2026-12-26')).toMatch(/这天是周六，窗口多半不收材料/);
  }, 60_000);
});

describe('让开的那天比给的好，要说一声', () => {
  it('安葬：那天定了理发照样列，旁边写一声', async () => {
    const t = await face('#/pick?e=anzang', { ls: { 'huangli.picked.v1': { titou: '2027-01-11' } } });
    expect(t).toMatch(/1月\s*11日\s*周一/); expect(t).toMatch(/1月11日你还定了理发/);
  }, 60_000);
  it('安葬：1月11日是上吉，白天只有辰时，冲属狗的主祭人才没列——免费、会员都说清', async () => {
    const jia = { birth: '1994-06-15', nvBirth: '1996-03-03', head: '丈夫' } as never;
    for (const member of [false, true]) expect(await face('#/pick?e=anzang', { jia, member })).toMatch(/1月11日.{0,8}上吉，但白天只有 7–9 点能用，冲主祭（\S{1,4}，属狗），没列。换人主祭，那天照用/);
    expect(await face('#/pick?e=anzang')).not.toMatch(/换人主祭/); // 没填资料的，11日本来就列着
  }, 60_000);
  it('让开的那天排在后面、等级更高：拍照 3月6日上吉定了考试，给次吉时写明', () => {
    const skip = ['2027-03-06'], t = teaserOf('2027-03', 'xiezhen', undefined, '2027-03-01', undefined, undefined, false, '2027-03-01', undefined, 'now', undefined, undefined, new Set(skip));
    const rows = cardRows(t as never, { ...cardBase('xiezhen', '2027-03-01'), month: '2027-03', today: '2027-03-01', skip, skipWhy: () => '那天你定了考试', weekend: () => false });
    expect(rows[0].day.date).toBe('2027-03-04'); expect(rows[0].note).toBe('3月6日（周六）是上吉，那天你定了考试');
    // 这个月没有、往后才有的，前面让开的也说
    const y = teaserOf('2027-03', 'qiyue', undefined, '2027-03-01', undefined, undefined, false, '2027-03-01', undefined, 'year', undefined, undefined, new Set(['2027-03-29'])).year!;
    expect(y.passed).toEqual({ date: '2027-03-29', tier: '上吉' });
  }, 60_000);
  it('理发让开的那天，写的是定了什么', async () => {
    at('2027-02-25T10:05');
    expect(await face('#/pick?e=titou&m=2027-03', { ls: { 'huangli.picked.v1': { kaoshi: '2027-03-06' } } })).toMatch(/3月6日（周六）也?是上吉，那天你定了考试/);
  }, 60_000);
});
describe('官网按事页和 App 一样：单位、法院放假递不了的，头一张卡先给上班日', () => {
  const big = (id: string, day: string) => { const h = zeriPage(`/zeri/${id}`, false, new Date(`${day}T04:00:00Z`)).html; return h.slice(h.indexOf('class="card ans"')).replace(/<[^>]+>/g, '').replace(/\s+/g, '').slice(0, 60); };
  it('上书陈情不当头给元旦，诉讼不当头给周六；收养照旧（招女婿不看窗口）', () => {
    expect(big('shangshu', '2026-12-25')).toMatch(/工作日里最近.*3月4日（周四）上吉/);
    expect(big('susong', '2026-12-25')).toMatch(/工作日里最近.*12月30日（周三）次吉/);
    expect(big('yangzi', '2026-12-25')).toMatch(/1月1日（周五）上吉/);
  }, 60_000);
});

it('大门朝南、今年逢岁破三煞：动工、上梁这些页，那句不宜只说一遍（翻过立春的说「立春以前」，盲审四 v05m-1），叫法另外解释', async () => {
  for (const e of ['dongtu', 'shangliang']) {
    const t = await face(`#/pick?e=${e}`, { member: true, jia: { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' } });
    expect(t.split(/一整年都不宜|立春（约2月4日）以前，房子坐的那一方/).length, e).toBe(2);
    expect(t, e).toMatch(/「岁破」是当年太岁冲着/);
  }
}, 120_000);

it('手机横过来：选日子不出底部那条黑条，「看候选」在月历头上；「办丧事」不拆成两行', async () => {
  const css = (await import('node:fs')).readFileSync('src/app.css', 'utf8').replace(/\r/g, '');
  expect(css).toMatch(/@media \(max-width: 680px\), \(max-height: 480px\) \{[^{}]*\.app \.alm-bar \{ display: none; \}/);
  expect(css).toContain('@media (max-width: 680px), (max-height: 480px) { .alm-calnote-go { display: inline; } }');
  const { container } = render(<p>{tidyWords('打印或发给家人。办丧事的在最下面。')}</p>);
  expect([...container.querySelectorAll('.alm-nw')].some((x) => x.textContent === '办丧事')).toBe(true);
});
