/** 30 天验收第二轮「选日子」（D-0042 第八节，编号见 liu30/gai2.md P 组）。整页照用户原样打开，只看屏上露出来的字。 */
process.env.TZ = 'Asia/Shanghai';
import { answerTeaser, oftenOf } from '../server/almanac';
import { doneSay } from '../src/domain/after';
import { goAnyway } from '../src/domain/calendarShare';
import { calUrl } from '../src/domain/calTimes';
import { goneToday, hourUse, noInlaw, onlyNow, softMonth } from '../src/domain/decisive';
import { searchEvents } from '../src/domain/eventSearch';
import { icsCalendar } from '../src/domain/ics';
import { goodDays } from '../src/services/goodDays';
import { dayKey, dropHold, heldDates, holdDay, lineItems } from '../src/services/homeLine';
import { moreNotices } from '../src/services/homePlan';
import { pickedIcs } from '../src/services/pickedIcs';
import { weekOfDays } from '../src/services/week';
import { see, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, h = 10) => vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:00:00+08:00`));
beforeEach(() => { localStorage.clear(); at('2026-12-22'); });
const ME = (birth: string) => ({ single: true as const, birth, name: '我' });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const got = () => JSON.parse(localStorage.getItem('huangli.picked.v1') ?? '{}');

describe('定日子', () => {
  it('办过一次的事，再点一下就定上新的那天（16-A、L03-A）；领过证不挡着定婚礼', async () => {
    at('2027-01-05', 15);
    let kept: unknown;
    const t = await face('#/pick?e=titou&m=2027-01&d=2027-01-21', { ls: { 'huangli.picked.v1': { titou: '2026-12-27' }, 'huangli.after.v1': { '理发|2026-12-27': 'seen' } }, act: async (c) => { await tap(/^就定这天$/)(c); kept = got(); } });
    expect(kept).toEqual({ titou: ['2026-12-27', '2027-01-21'] });
    expect(t).toMatch(/理发已定 1月21日/);
  });
  it('定好那张卡：同样的话只写一遍（N14-2、r02-D、03-G、16-F、L03-I、L06-D、N03-8）', async () => {
    const t = await face('#/pick?e=titou&m=2026-12&d=2026-12-30', { ls: { 'huangli.picked.v1': { titou: '2026-12-30' } } });
    const card = t.slice(t.indexOf('理发已定 12月30日'), t.indexOf('取消定日') + 4);
    for (const re of [/钟点挑/g, /还有 8 天/g, /换一天/g, /已经剪完了/g]) expect(card.match(re), `${re}\n${card}`).toHaveLength(1);
    expect(card).not.toMatch(/已定这天/);
  });
  it('点「已经办完了」接着问顺不顺利，不退回「这个月还有几天好日子」（16-B）', async () => {
    at('2027-01-05', 21);
    const t = await face('#/pick?e=banjia&m=2027-01&d=2027-01-23', { ls: { 'huangli.picked.v1': { banjia: '2027-01-23' } }, act: async (c) => { await tap(/：已经办完了$/)(c); await tap(/^记下$/)(c); } });
    expect(t).toMatch(/搬家，顺利吗？/);
    expect(t).not.toMatch(/天好日子|已定的那天圈着/);
    // 刚点「就定这天」又点「已经办完了」：灰条不留着「今日页会倒数」
    const now = await face('#/pick?e=banjia&m=2027-01&d=2027-01-23', { act: async (c) => { await tap(/^就定这天$/)(c); await tap(/：已经办完了$/)(c); await tap(/^记下$/)(c); } });
    expect(now).toMatch(/顺利吗？/); expect(now).not.toMatch(/会倒数/);
  });
  it('定过了又从头进来，先说定的是哪天（03-D）；卡上叫自己的叫法（10-E）', async () => {
    const ls = { 'huangli.picked.v1': { chuxing: '2027-02-05' }, 'huangli.picked.info.v1': { 'chuxing|2027-02-05': { n: '回老家' } } };
    expect(await face('#/pick?e=chuxing&m=2027-01', { ls })).toMatch(/回老家已定 2月5日（周五）。/);
    expect(await face('#/pick?e=chuxing&m=2027-02&d=2027-02-05', { ls })).toMatch(/2月5日（周五），回老家：已定这天/);
  });
  // 领证是手续，提前十天、再提前三天各问一声；婚礼、搬家这类放两周问一回、往后每月一回（14g-A，测试在 round32-4）
  it('看过没定的能先放着，提前几天在今日页问一声；定了、不去了就不再问（r14-C）', () => {
    holdDay('jiaqu', '2027-02-14', '领证', '2026-12-29');
    expect(heldDates('2026-12-29')).toMatchObject([{ at: '2027-02-04', hash: '#/pick?e=jiaqu&m=2027-02&d=2027-02-14&lz=1' }]);
    expect(lineItems('2027-02-03').some((x) => x.ask === 'hold')).toBe(false);
    expect(lineItems('2027-02-04').find((x) => x.ask === 'hold')?.name).toBe('你看过2月14日领证，定不定？');
    expect(moreNotices({ picked: true }, '2026-12-29', []).filter((x) => /定不定/.test(x.title))).toMatchObject([{ at: '2027-02-04T10:00' }, { at: '2027-02-11T10:00' }]);
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiaqu: ['2027-02-26'] })); // 定的是婚礼，领证照问
    expect(heldDates('2026-12-29')).toHaveLength(1);
    localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'jiaqu|2027-02-26': { n: '领证' } }));
    expect(heldDates('2026-12-29')).toHaveLength(0);
    localStorage.clear();
    holdDay('titou', '2026-12-30', '理发', '2026-12-26');
    expect(heldDates('2026-12-26')[0].at).toBe('2026-12-28');
    dropHold({ event: 'titou', date: '2026-12-30' });
    expect(heldDates('2026-12-26')).toHaveLength(0);
  });
  it('立碑定好，顺带说一声忌日也能记（19-A）；记过的不说', async () => {
    const ls = { 'huangli.picked.v1': { libei: '2027-03-29' } };
    expect(await face('#/pick?e=libei&m=2027-03&d=2027-03-29', { ls })).toMatch(/老人的忌日也能记/);
    expect(await face('#/pick?e=libei&m=2027-03&d=2027-03-29', { ls: { ...ls, 'huangli.family.v1': [{ id: 'a', kind: 'ji', name: '爷爷', m: 3, d: 2 }] } })).not.toMatch(/老人的忌日也能记/);
  });
});

describe('今天的好钟点过了（D-0042 第八节 2）', () => {
  it('判得对：过了最后一个好时辰就算过；考试、看病不挑钟点', () => {
    expect([goneToday('titou', { till: 19 }, 18), goneToday('titou', { till: 19 }, 19), goneToday('kaoshi', { till: 11 }, 23)]).toEqual([false, true, false]);
    at('2027-01-21', 23);
    expect(onlyNow('titou', { date: '2027-01-21', till: 19 }, '只有 15–19 点能用')).toBe('今天的好钟点过了');
    expect(onlyNow('titou', { date: '2027-01-23', till: 13 }, '')).toBe('');
  });
  it('预告从明天算起，好钟点还在的照旧（N03-1、L03-J）', () => {
    const now = new Date('2027-01-21T13:40:00Z');
    const top = (h: string) => (answerTeaser((k) => ({ m: '2027-01', e: 'titou', from: '2027-01-21', h } as Record<string, string>)[k] ?? null, now).body as { top: number }).top;
    expect([top('10'), top('21')]).toEqual([4, 3]); // 21、23、26、29
    expect(answerTeaser((k) => ({ m: '2027-01', e: 'titou', h: 'x' } as Record<string, string>)[k] ?? null, now).status).toBe(400);
  });
  it('选日子那天写明过了、换到最近一天；晚上不再说「就定这天，钟点…」（N03-1、N03-2）', async () => {
    at('2027-01-21', 22);
    expect(await face('#/pick?e=titou&m=2027-01&d=2027-01-21', { jia: ME('1996-08-17') })).toMatch(/理发：上吉，但今天的好钟点过了\n?.*换到1月23日/s);
    at('2026-12-23', 21);
    expect(await face('#/pick?e=titou&m=2026-12&d=2026-12-23')).not.toMatch(/日子改不了的，就定这天/);
  });
  it('这一周、过年安排也不列今天（L02-C），会员的结论卡也一样', async () => {
    at('2027-01-21', 23);
    for (const p of ['#/zhou', '#/guonian']) expect(await face(p), p).not.toMatch(/理发\n?(周四 )?1月21日/);
    expect(await face('#/pick?e=titou&m=2027-01', { member: true, jia: ME('1996-08-17') })).not.toMatch(/最近的好日子是\s*1月21日|就是今天/);
  });
});

describe('考试、面试、入职', () => {
  it('只说照常去，等级收进一颗按钮；面试和考试分开叫（N01-2、L01-A、N01-3）', async () => {
    const t = await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-25');
    expect(t).toMatch(/考试能自己挑哪天的，点这里/);
    expect(t).not.toMatch(/这天凶|：凶|大凶/);
    expect(t).toMatch(/12月25日（周五）：还有 3 天，照常去考/);
    expect(await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-25', { act: tap(/^面试$/) })).toMatch(/哪天面试？[\s\S]*还有 3 天，照常去[；。]/);
    expect(await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-25', { act: async (c) => { await tap(/^面试$/)(c); await tap(/^就定这天$/)(c); } })).toMatch(/面试已定 12月25日[\s\S]*还有别的面试，翻到那天，点「再加一天」[\s\S]*衣服、简历备好/);
    expect(doneSay('面试', false, 'kaoshi')).toMatch(/^面完就好/);
  });
  it('入职照常去报到，不给夜里的钟点（N01-4）', () => {
    expect(goAnyway('shangren')).toMatch(/照常去报到/);
    const hs = [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi) => ({ zhi, tier: '', verdict: zhi === '亥' ? '吉' : '凶', range: '' }));
    expect(hourUse('shangren', null, hs as never).say).not.toMatch(/亥|夜/);
  });
});

describe('理发', () => {
  it('刚剪过：先说哪天剪的，好日子从三周后列起（r02-B）；「头上生疮」不进首句（L03-F）', async () => {
    at('2026-12-29', 14);
    const ls = { 'huangli.picked.v1': { titou: '2026-12-27' }, 'huangli.after.v1': { [dayKey({ name: '理发', date: '2026-12-27' })]: 'ok' } }; // 答过「剪了」的才算剪过
    const t = await face('#/pick?e=titou&m=2026-12', { ls });
    expect(t).toMatch(/上次 ?12月27日剪的，隔三周再挑：下面是 ?1月17日以后的好日子/);
    expect(t).toMatch(/1月17日起，这个月有 \d+ 天好日子/); // 翻到一月
    expect(t).not.toMatch(/12月30日（周三）/);
    const d = await face('#/pick?e=titou&m=2026-12&d=2026-12-29', { ls });
    expect(d).toMatch(/老讲究丁日不剃头/);
    expect(d).not.toMatch(/生疮/);
  });
  it('上面列出来的日子月历也盖章（r02-E）；说有几天就写明先给几天（L03-G）；不用顿号串一行（N03-11）', async () => {
    at('2027-01-20');
    const p = await see('#/pick?e=titou&m=2027-01', { tag: '盖章' });
    const lead = [...p.el.querySelectorAll('.pick-sang button')].map((b) => /^1月(\d+)日/.exec(b.textContent ?? '')?.[1]).filter(Boolean);
    expect(lead.length).toBeGreaterThan(2);
    for (const d of lead) expect(p.el.querySelector(`.alm-cell[data-date="2027-01-${d}"]`)?.textContent, d).toMatch(/吉/);
    expect(p.face.join('\n')).toMatch(/月历上都标着|\d+ 月先标 \d+ 天/);
  });
  it('哪天理发：这一周、过年安排、选日子同一份，标出最近的和更好的（N09-2、L02-D）', async () => {
    at('2027-01-21', 9);
    const jia = ME('1995-03-03');
    const x = (await goodDays('2027-01-21', 14, [{ e: 'titou' }])).titou!;
    expect(x.map((d) => d.date)).toEqual([...oftenOf('2027-01-21', 8, [{ e: 'titou' }]).days, ...oftenOf('2027-01-29', 6, [{ e: 'titou' }]).days].filter((d) => /吉/.test(d.tiers[0].tier) && !d.tiers[0].none).map((d) => d.date));
    // 除夕写明，初一到初三不列（和今日页的「最近一天」同一条，N03-5）；理发也列除夕，写店多半早关：理发页写「今天上吉」，这里不能说年前没有（r02f-1）
    const eve = (await goodDays('2027-02-04', 5, [{ e: 'titou' }, { e: 'chuxing' }]));
    expect([eve.titou, eve.chuxing].map((v) => v!.map((d) => [d.date, /^除夕/.test(d.note)]))).toEqual([[['2027-02-05', true]], [['2027-02-05', true]]]);
    const wk = (await weekOfDays('2027-01-21', jia)).things.find((t) => t.event === 'titou')!.days.map((d) => d.date);
    const page = async (h: string) => (await face(h, { jia }));
    const pick = await page('#/pick?e=titou&m=2027-01'), gn = await page('#/guonian');
    for (const d of wk) for (const [n, t] of [['选日子', pick], ['过年安排', gn]]) expect(t, `${n} ${d}`).toContain(`1月${Number(d.slice(8))}日`);
  });
});

it('这一周：定好那天写那件事的钟点，不出两套（N03-3）；约人哪天都行（r02-F）', async () => {
  at('2026-12-24');
  localStorage.setItem('huangli.picked.v1', JSON.stringify({ titou: '2026-12-27' }));
  const r = (await weekOfDays('2026-12-24', {})).rows.find((x) => x.date === '2026-12-27')!;
  expect([r.own[0].name, r.own[0].say]).toEqual(['理发', expect.stringMatching(/^钟点挑未时/)]); // 3b3bfd9a：钟点另放一处，跟在名字后面
  expect([r.hour, r.say]).toEqual([undefined, '']);
  at('2027-01-21', 23);
  expect(await face('#/zhou', { tag: '约人' })).toMatch(/约人吃饭\n?哪天都行/);
});

describe('说法', () => {
  it('没选事的大日历，首句和今日页同一句（03-A）', async () => {
    at('2026-12-23', 7);
    const jia = ME('1985-04-12');
    const say = (await face('#/today', { jia })).split('\n').find((x) => /今天冲你|今天适合/.test(x))!.split('。')[0];
    expect(await face('#/pick', { jia })).toContain(say);
  });
  it('出行「填了哪天」和月历下同一句；平的不写「照常走」了事（03-F、N09-6）', async () => {
    const t = await face('#/pick?e=chuxing&m=2027-02&d=2027-02-03');
    expect(t.match(/这天不算好，行程定了的，照常走/g)!.length).toBeGreaterThan(1);
    expect(goAnyway('chuxing', '平')).toBe('没有大好，也没有大忌，行程定了的，照常走');
  });
  it('领证不说公婆（r14-B）；凶星的名字不进首句（16-E）', async () => {
    expect(noInlaw('说不宜的书更多；差在这个月对公婆不利。')).toBe('说不宜的书更多');
    expect(noInlaw('差在这个月对公婆不利')).toBe('');
    expect(softMonth('当天值日的九星「妖星」是凶星，古书说办大事碰上它不吉')).toBe('值日的九星不吉');
    const t = await face('#/pick?e=jiaqu&m=2027-02&d=2027-02-26', { ls: { 'huangli.lingzheng': 'true', 'huangli.couple': { bride: '巳', groom: '辰' } } });
    expect(t).toMatch(/对「领证」来说/);
    expect(t).not.toMatch(/公婆/);
    // 会员页也一样；r14h-1 起只看领证的折叠里也不说大利月、公婆（主线裁决）
    let all = '';
    const m = await see('#/pick?e=jiaqu&m=2027-02&d=2027-02-26', { member: true, act: (c) => { all = c.querySelector('.alm-verdict')!.textContent!; }, ls: { 'huangli.lingzheng': 'true', 'huangli.couple': { bride: '巳', groom: '辰' } } });
    expect(m.face.join('\n')).not.toMatch(/公婆/);
    expect(all).not.toMatch(/公婆|大利月/);
  });
  it('看病：写几部书怎么说，不说「每天都有」（10-B）；只有「平」的理由收起来（10-G）', async () => {
    at('2026-12-23', 20);
    const a = await face('#/pick?e=qiuyi&m=2027-01', { jia: ME('1993-07-19') });
    expect(a).toMatch(/看病的好日子有 1 天[^\n]*\n1月2日（周六） 次吉\n[^\n]*按你的出生年算，和你很合/ /* 第三十三批：结论挪到上面那张卡，几部书怎么说收在下面一行 */);
    expect(a).not.toMatch(/每天都有书说忌/);
    const b = await face('#/pick?e=qiuyi&m=2027-01');
    expect(b).toMatch(/不好不坏的有 \d+ 天[^\n]*\n[\s\S]*为什么，几部书怎么说/ /* 10g-F；第三十三批：结论挪到上面那张卡 */);
    expect(b).not.toMatch(/诸事不宜|没有上吉或次吉/);
  });
  it('搜「全飞秒」当近视手术（10-H）；买手机不用挑（N14-6）', () => {
    for (const w of ['全飞秒', '半飞秒', 'ICL', '近视']) expect(searchEvents(w).hits[0], w).toMatchObject({ id: 'qiuyi', said: '近视手术' });
    expect(searchEvents('买手机').hits[0]).toMatchObject({ id: 'qiyue', note: expect.stringMatching(/不用挑日子.*花钱/) });
  });
});

describe('日历文件', () => {
  it('免费的也写钟点；要早备的提前 45 天、7 天各响一次，过了的不排（L06-A）', async () => {
    const [far] = await pickedIcs([{ name: '开业', date: '2027-04-05', event: 'kaiye', hash: '' }], {});
    expect(far.ahead).toEqual([45, 7]);
    expect(far.at).toBeTruthy();
    const f = icsCalendar([far]);
    expect(f.match(/BEGIN:VALARM/g)).toHaveLength(3);
    expect(f).toContain(`TRIGGER:-PT${45 * 24 - 10 + far.at![0]}H`);
    expect(f).toMatch(/还有 45 天：开业/);
    const [near, exam] = await pickedIcs([{ name: '婚礼', date: '2027-01-10', event: 'jiaqu', hash: '' }, { name: '考试', date: '2026-12-25', event: 'kaoshi', hash: '' }], {});
    expect(near.ahead).toEqual([7]);
    expect([exam.ahead, exam.at]).toEqual([undefined, undefined]);
  });
  it('从日历点回来、这台没存着的：照定好的样子说，能再定一次（L01-B、N01-1）', async () => {
    at('2026-12-23', 20);
    const h = calUrl('kaoshi', '2026-12-24', '面试').replace(/^[^#]*/, '');
    expect(h).toBe(`#/pick?e=kaoshi&m=2026-12&d=2026-12-24&from=cal&n=${encodeURIComponent('面试')}`);
    expect(calUrl('titou', '2026-12-24', '理发')).toMatch(/from=cal$/);
    const t = await face(h);
    expect(t).toMatch(/明天面试\n照常去。这个网页里没存着这一天。加过主屏幕的，从图标打开，都在那边；没加过的，可能清掉了/);
    expect(t).toMatch(/前一晚\n衣服、简历备好/);
    expect(await face(h, { act: tap(/^再定一次$/) })).toMatch(/面试已定 12月24日/);
    // 已经记着的照旧
    expect(await face(h, { ls: { 'huangli.picked.v1': { kaoshi: '2026-12-24' } } })).not.toMatch(/没存着这一天/);
  });
});

// 定好以后 350 毫秒那一下「滚到定好那张卡」跑完再收场，不然环境没了才响
afterAll(() => new Promise((ok) => setTimeout(ok, 500)));
