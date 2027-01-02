/** 30 天验收第四轮丙组（编号见 liu30/gai4.md 丙 1～17）。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent } from '@testing-library/react';
import { answerTeaser, basisOf } from '../server/almanac';
import { asks, askSay, finWord } from '../src/domain/after';
import { goAnyway } from '../src/domain/calendarShare';
import { calAm, calTimes } from '../src/domain/calTimes';
import { amLocal, hourUse } from '../src/domain/decisive';
import { searchEvents } from '../src/domain/eventSearch';
import { CHONG, dayGz } from '../src/domain/ganzhi';
import { hourWindow } from '../src/domain/hourLabels';
import { bestHours } from '../src/domain/hourSay';
import { icsCalendar } from '../src/domain/ics';
import { stepsOf } from '../src/domain/nextThing';
import { cardRows, rowSay } from '../src/domain/pickCard';
import { shortLines } from '../src/domain/shareImage';
import { coldOnly } from '../src/domain/plain';
import { isBlank, newCommission } from '../src/domain/pro';
import { tierWord } from '../src/domain/almanacShared';
import { skipDays } from '../src/services/ahead';
import { nextCut } from '../src/services/goodDays';
import { fixDay, justCut, setAnswer } from '../src/services/homeLine';
import { cutNote, moreNotices } from '../src/services/homePlan';
import { readRemind } from '../src/services/remind';
import { calSays, hushDay, thenOf } from '../src/services/nextAsk';
import { addPicked, comingDates } from '../src/services/picked';
import { pickChanges, sawChange } from '../src/services/pickedCheck';
import type { Teaser } from '../src/services/api';
import { zhuFor } from '../src/services/jia';
import { anyOpen, kaigongRows, quitRows } from '../src/ui/OwnDays';
import { pickedChoices } from '../src/ui/ProView';
import { fill, see, settle, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
const at = (d: string, h = 10) => vi.setSystemTime(new Date(`${d}T${String(h).padStart(2, '0')}:00:00+08:00`));
const D0 = '2026-12-23';
beforeEach(() => { localStorage.clear(); at(D0); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');
const hit = (t: string, re: RegExp) => t.split('\n').filter((x) => re.test(x));
const type = (q: string) => async (c: HTMLElement) => {
  for (let i = 0; i < 300 && !c.querySelector('input[type=search]'); i++) await new Promise((r) => setTimeout(r, 10));
  fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } });
  await settle(c);
};
const jiaLs = (jia: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));

describe('丙 1、2：过了的事、日历里跟着的那条', () => {
  it('理发「过四周」：提醒的那天就是 nextCut 那天，是吉的', async () => {
    for (const birth of ['1996-08-17', '1998-04-12']) {
      localStorage.clear(); jiaLs({ single: true, birth });
      addPicked('titou', D0);
      const [n] = await cutNote('2026-12-22'), x = (await nextCut(D0))!;
      expect(/&d=([\d-]+)/.exec(n.hash)?.[1]).toBe(x.date);
      expect(x.tier).toMatch(/吉/);
    }
  });
  it('考试、面试、入职：放进去之前写明第二天还会提醒记什么；第二天那条当天上午响', () => {
    const says = calSays([{ name: '面试', date: '2026-12-24', event: 'kaoshi' }]);
    expect(says).toBe('定了12月24日，12月25日（周五）还会提醒你记下面试结果哪天出。');
    expect(calSays([{ name: '入职', date: '2027-01-04', event: 'shangren' }])).toContain('1月5日（周二）还会提醒你记下试用期到期、发工资的日子');
    expect(calSays([{ name: '请客', date: '2026-12-26', event: 'yanke' }])).toBe('');
    const t = icsCalendar([{ title: '面试', date: '2026-12-24' }, thenOf({ name: '面试', date: '2026-12-24', event: 'kaoshi' })!]);
    expect(t.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(t).toMatch(/SUMMARY:面试结果哪天出？记一下[\s\S]*TRIGGER:PT10H/);
  });
  it('看病、辞职的日历标题不写真名，备注里有，编号不变', () => {
    const d = { title: '辞职', date: '2026-12-24' }, h = hushDay(d);
    expect([h.title, h.note]).toEqual(['你记下的事', '辞职']);
    const uid = (x: string) => /UID:(.+)/.exec(x)![1];
    expect(uid(icsCalendar([h]))).toBe(uid(icsCalendar([d])));
    expect(hushDay({ title: '搬家（上吉）', date: '2026-12-24' }).title).toBe('搬家（上吉）');
  });
  it('过了的事点回来，不推日子，只问下一样', async () => {
    const t = await face('#/pick?e=kaoshi', { ls: { 'huangli.picked.v1': { kaoshi: '2026-12-22' }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-22': { n: '面试', a: '2026-12-20' } } } });
    expect(t).toMatch(/面试，12月22日（周二）。/); // 第三十三批：换了说法，紧接着就问结果
    expect(t).toMatch(/结果哪天出？记一下/);
    expect(hit(t, /就定这天|换到|最近的好日子/)).toEqual([]);
  });
});

describe('打疫苗：过了那天首页接着问', () => {
  const ls = { 'huangli.picked.v1': { qiuyi: '2026-12-22' }, 'huangli.picked.info.v1': { 'qiuyi|2026-12-22': { n: '打疫苗', a: '2026-12-20' } } };
  it('问「打了吗？」，按钮「打了」「改天打」；点了说打完了，问下一针，再给往后几天', async () => {
    const t = await face('#/today', { ls, act: async (c) => { /* 有问话的一打开就摊着，不用点（34h-6） */ await vi.waitFor(() => expect(c.textContent).toMatch(/改天打/), 8000); }, tag: '点开问话' });
    expect(t).toMatch(/昨天打疫苗，打了吗？/);
    expect(t).toMatch(/打了\n改天打/);
    expect(hit(t, /顺利|小插曲/)).toEqual([]);
    const done = await face('#/today', { ls, act: async (c) => { await tap(/^打了$/)(c); /* 问话一打开就摊着，再点标题是收起 */ }, tag: '点打了' });
    expect(done).toMatch(/打完了。/);
    expect(done).toMatch(/下一针哪天？/);
    expect(hit(done.replace(/彭祖百忌[^\n]*/g, ''), /养着|听医生/)).toEqual([]);
  });
  it('提醒照写打疫苗，不藏名；看病照旧藏名、照旧不问', () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify(ls['huangli.picked.v1']));
    localStorage.setItem('huangli.picked.info.v1', JSON.stringify(ls['huangli.picked.info.v1']));
    const xs = moreNotices({ ...readRemind(), picked: true }, '2026-12-22', []).filter((x) => x.at.startsWith(D0));
    expect(xs.map((x) => [x.title, x.body])).toContainEqual(['昨天打疫苗，打了吗？', '点开说一声，下一针哪天也记上。']);
    expect([asks('打疫苗'), asks('看病'), asks('手术'), askSay('装修', '昨天')]).toEqual([true, false, false, '昨天装修开工，顺利吗？']);
  });
});

describe('丙 4、17：搜得到', () => {
  it('做生意的、家里常说的 60 个说法，都不空', () => {
    const qs = '接客人 待客 迎客 民宿 接机 接人 开门 开门营业 进货 发货 盘点 盘店 转让店面 续租 收租 退租 谈生意 谈合作 见客户 催款 要账 收款 付定金 摆摊 夜市 直播 开直播 上架 拍照 招人 面试 辞职 离职 提离职 入职 跳槽 换工作 发工资 开年开工 复工 老厂开工 老店开门 装灶 换灶 砌灶 搬进去 住进去 装门 换锁 装空调 修车 提车 体检 打疫苗 剪头发 染头发 约饭 请客 周岁 回娘家 领证'.split(' ');
    expect(qs.length).toBeGreaterThanOrEqual(60);
    expect(qs.filter((q) => { const r = searchEvents(q, new Date('2026-12-23T02:00:00Z')); return !r.hits.length && (!r.none || /还没有单独的一条/.test(r.none)); })).toEqual([]);
    for (const q of ['装灶', '换灶', '砌灶']) expect(searchEvents(q).hits[0].id, q).toBe('anzao');
    for (const q of ['搬进去', '住进去']) expect(searchEvents(q).hits[0].id, q).toBe('banjia');
  });
});

describe('丙 5：合婚标题和下面不打架', () => {
  it('只有个人提示的：标题说没有不合，下面写「老说法，看看就好」', async () => {
    const t = (await see('#/tuisuan/hehun', { act: async (c) => { await tap(/^恋爱中/)(c); await fill(['1998-03-05', '1999-12-26'], /^看结果/)(c); await settle(c); c.querySelectorAll('details').forEach((d) => { d.open = true; }); } })).txt;
    expect(t).toMatch(/孤辰寡宿：个人提示/);
    expect(hit(t, /平常偏好|个人提示，要留意|婚姻较难|家人不睦/)).toEqual([]);
  });
});

describe('丙 6、7：图例、叫法、小处', () => {
  it('调休上班的周日不写「也是周末」；标着几天说几天', async () => {
    const t = await face('#/pick?e=qiusi&m=2027-02');
    expect(t).toMatch(/2月14日（周日）[\s\S]{0,60}这天调休上班/);
    expect(hit(t, /调休上班.*周末|周末.*调休上班/)).toEqual([]);
    expect(t).toMatch(/好日子都标着|本月先标 \d+ 天/);
  });
  it('面试当天只叫面试', async () => {
    expect(goAnyway('kaoshi', '', '面试')).toBe('面试的日子是定的，照常去');
    const t = await face('#/pick?e=kaoshi&m=2026-12&d=2026-12-24', { ls: { 'huangli.picked.v1': { kaoshi: '2026-12-24' }, 'huangli.picked.info.v1': { 'kaoshi|2026-12-24': { n: '面试', a: D0 } } } });
    expect(hit(t, /考试、面试的日子|放进去.*考试/)).toEqual([]);
  });
  it('婚礼没有上午吉时的，图上、卡上同一句；接过亲以外的事没有', () => {
    expect(amLocal('jiaqu', '婚礼', '未时（13–15 点）')).toMatch(/上午接亲/);
    expect([amLocal('jiaqu', '婚礼', '巳时（9–11 点）'), amLocal('jiaqu', '领证', '未时（13–15 点）'), amLocal('banjia', '搬家', '未时（13–15 点）')]).toEqual(['', '', '']);
  });
  it('日历里婚礼不记成下午三点，备注带上午接亲那句；分享短图紧跟着好时辰', () => {
    const d = { title: '婚礼', date: '2027-05-22', hours: '申时（15–17 点，下午）', at: [15, 17] as [number, number] };
    expect(calAm(d, 'jiaqu', '婚礼')).toMatchObject({ at: undefined, note: '上午接亲的，照当地习惯定时间' });
    expect(calAm(d, 'jiaqu', '领证')).toBe(d);
    expect(icsCalendar([calAm(d, 'jiaqu', '婚礼')])).toContain('DTSTART;VALUE=DATE:20270522');
    expect(shortLines(['新郎属兔', '古书里 3 部说宜', '好时辰：申时（15–17 点，下午）', '上午接亲的，照当地习惯定时间']).slice(0, 2)).toEqual(['好时辰：申时（15–17 点，下午）', '上午接亲的，照当地习惯定时间']);
  });
  it('入职这类要上班日办的，不拿「也是周末」当好处', () => {
    const t = answerTeaser((k) => ({ m: '2027-03', e: 'shangren', from: '2027-03-01', scope: 'now', wo: 'cn' } as Record<string, string>)[k] ?? null, new Date()).body as Teaser;
    const o = { month: '2027-03', today: D0, weekend: (d: string) => new Date(d).getUTCDay() % 6 === 0, office: (d: string) => new Date(d).getUTCDay() % 6 !== 0 };
    expect(cardRows(t, o).map((r) => rowSay(r, o)).join()).not.toMatch(/也是周末/);
  });
  it('看病填了生日等级变了，说为什么（10-B）', async () => {
    // 1.43.0 换例：1 月 2 日成了凶；换二月、属鸡的，推 26 日
    const jia = { single: true, birth: '1993-07-19' };
    expect(await face('#/pick?e=qiuyi&m=2027-02', { jia })).toMatch(/2月26日（周五） 次吉\n[^\n]*按你的出生年算，和你很合/);
    expect(await face('#/pick?e=qiuyi&m=2027-02&d=2027-02-26', { jia })).toMatch(/按你的出生年算，这天从「平」变成「次吉」/);
  });
  it('宜栏里没有常办的，先说一声；有的不说', () => {
    expect(coldOnly(['扫墓祭墓', '买房置产', '修厨房', '认亲结拜'])).toBe(true);
    expect(coldOnly(['买房置产', '宴客开席（会亲友）'.slice(0, 4)])).toBe(false);
    expect(coldOnly([])).toBe(false);
  });
});

describe('丙 8：辞职不是上任', () => {
  it('两周里的上班日，冲他的去掉；不评等级', async () => {
    const rows = quitRows(D0, (d) => CHONG(dayGz(d)[1]) === '子').map((r) => r.d);
    expect(rows.length).toBeGreaterThan(3);
    for (const r of rows) { expect(CHONG(dayGz(r)[1])).not.toBe('子'); expect(new Date(r).getUTCDay() % 6).not.toBe(0); }
    const t = await face('#/pick?e=shangren&n=%E8%BE%9E%E8%81%8C', { act: settle, tag: 'quit' });
    expect(t).toMatch(/书上没有辞职这一条，哪天提都行/);
    expect(hit(t, /上任|报到|大凶|次吉|上吉|没有.*好日子/)).toEqual([]);
  });
  it('搜「辞职」：按钮叫辞职；点进去、定好、办完全是辞职的话，接着问哪天入职', async () => {
    const quit = await face('#/pick', { act: async (c) => { await type('辞职')(c); await tap(/^看辞职/)(c); await settle(c); await tap(/看这天$/)(c); await settle(c); await tap(/^就定这天/)(c); await settle(c); }, tag: '定辞职' });
    expect(quit).toMatch(/辞职已定 12月24日（周四）/);
    expect(quit).toMatch(/辞职信写好/);
    expect(quit).toMatch(/社保、公积金接上/);
    expect(hit(quit, /新同事|头一天|上任|报到/)).toEqual([]);
    at('2026-12-24');
    const ls = { 'huangli.keep.dates': null, 'huangli.picked.v1': { shangren: '2026-12-24' }, 'huangli.picked.info.v1': { 'shangren|2026-12-24': { n: '辞职', a: D0 } }, 'huangli.after.v1': { '辞职|2026-12-24': 'ok' } };
    const done = await face('#/pick?e=shangren&n=%E8%BE%9E%E8%81%8C', { ls });
    expect(done).toMatch(/新工作哪天入职？记一下/);
  });
  it('以前记在「上任入职」下面的辞职，点了回到辞职自己那张单子', () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ shangren: '2026-12-24' }));
    localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'shangren|2026-12-24': { n: '辞职', a: D0 } }));
    expect(comingDates(D0)[0]).toMatchObject({ name: '辞职', event: undefined, hash: `#/pick?e=shangren&n=${encodeURIComponent('辞职')}` });
  });
  it('存着的叫法只用一次：接着点「上任入职」照常挑', async () => {
    const t = await face('#/pick?e=shangren', { ls: { 'huangli.said': { e: 'shangren', w: '入职' } } });
    expect(t).not.toMatch(/辞职这一条/);
  });
});

describe('丙 9：老店老厂年后开工，给先后', () => {
  it('冲主事人的去掉；等级好的在前，同级初六、初八在前', () => {
    const spring = '2027-02-06', days = Array.from({ length: 5 }, (_, i) => ({ date: `2027-02-${String(9 + i).padStart(2, '0')}`, tier: '平' }));
    expect(kaigongRows(days, spring, () => false).slice(0, 2).map((r) => r.d)).toEqual(['2027-02-11', '2027-02-13']);
    expect(kaigongRows(days, spring, (d) => d === '2027-02-11').map((r) => r.d)).not.toContain('2027-02-11');
    expect(kaigongRows(days.map((d) => (d.date === '2027-02-12' ? { ...d, tier: '上吉' } : d)), spring, () => false)[0].d).toBe('2027-02-12');
    // 几天开市都是凶、大凶（2027 年就是）：照老习俗，初六、初八在前，不拿凶和大凶比高低（N35-2）
    const bad = days.map((d) => ({ ...d, tier: d.date === '2027-02-12' ? '凶' : '大凶' }));
    expect(anyOpen(bad)).toBe(false);
    expect(kaigongRows(bad, spring, () => false).slice(0, 2).map((r) => r.d)).toEqual(['2027-02-11', '2027-02-13']);
  });
  it('页面上没有「大凶」「新店头一次开张：这天」', async () => {
    const t = await face('#/pick?e=kaiye&n=%E5%B9%B4%E5%90%8E%E5%BC%80%E5%B7%A5', { act: async (c) => { await tap(/看这天$/, 3)(c); }, tag: '开工' });
    expect(t).toMatch(/老厂复工|老店|书上说的是新开张/);
    expect(hit(t, /大凶|：凶|不宜/)).toEqual([]);
  });
});

describe('丙 10、17：换日子、推荐、看看原因', () => {
  const jia = { birth: '1995-05-20', nvBirth: '1994-05-02' };
  it('点的是周日、那天不好，先推同一个周末的周六', async () => {
    for (const member of [false, true]) expect(await face('#/pick?e=yanke&m=2026-12&d=2026-12-27', { jia, member }), String(member)).toMatch(/换到12月26日（周六），次吉/);
  });
  it('推荐的那天冲家里谁，卡上写明', async () => {
    const t = (await see('#/pick?e=yanke&m=2027-01', { jia })).txt;
    expect(t).toMatch(/1月1日（周五）\s*次吉[\s\S]{0,40}冲\S+（属狗）/);
  });
  it('装修不推放假那几天，也不推冲家里人的', () => {
    const off = (d: string) => d >= '2027-01-01' && d <= '2027-01-03';
    const s = skipDays('zhuangxiu', D0, jia, D0, off)!;
    expect(s).toContain('2027-01-01');
    for (let i = 0; i < 60; i++) { const d = new Date(Date.parse(D0) + i * 864e5).toISOString().slice(0, 10); if ('戌亥'.includes(CHONG(dayGz(d)[1]))) expect(s).toContain(d); }
    const t = answerTeaser((k) => ({ m: '2027-01', e: 'zhuangxiu', from: '2027-01-01', skip: s.join() } as Record<string, string>)[k] ?? null, new Date()).body as Teaser;
    expect(s).not.toContain(t.lead?.date);
  });
  it('「看看原因」的链接直接打开那一段', async () => {
    addPicked('yanke', '2027-01-23'); await pickChanges(); jiaLs(jia);
    const [x] = await pickChanges();
    expect(x.hash).toMatch(/&d=2027-01-23&why=1$/);
    const ls = { 'huangli.picked.v1': { yanke: '2027-01-23' } };
    // 1.43.0：「天宁」算一票，这天从次吉升到上吉（原来从平升到次吉）
    expect(await face(x.hash, { jia, ls })).toMatch(/从「次吉」变成「上吉」/);
    expect(await face(x.hash.replace('&why=1', ''), { jia, ls })).not.toMatch(/从「\S+」变成「\S+」/);
  });
});

describe('丙 11：变好的只说一天', () => {
  it('看过的那天还在，第二天收起；变差的一直提到点「知道了」', async () => {
    addPicked('yanke', '2027-01-23'); await pickChanges(); jiaLs({ birth: '1995-05-20', nvBirth: '1994-05-02' });
    const [x] = await pickChanges();
    expect([x.from, x.to, x.worse]).toEqual(['次吉', '上吉', false]); // 1.43.0：原来平→次吉
    sawChange(x);
    expect(await pickChanges()).toHaveLength(1);
    at('2026-12-24');
    expect(await pickChanges()).toEqual([]);
    expect(await pickChanges()).toEqual([]);
  });
  it('依据里、整页都不出「受死」（免费、会员，几件事）', async () => {
    for (const d of ['2026-12-31', '2027-01-06']) for (const e of ['shangren', 'banjia', 'qiusi', 'yanke']) for (const member of [false, true]) expect(hit((await see(`#/pick?e=${e}&m=${d.slice(0, 7)}&d=${d}`, { member })).txt, /受死/), `${e} ${d}`).toEqual([]);
  });
});

describe('丙 12：理发页打得开', () => {
  for (const member of [false, true]) for (const n of ['', '打疫苗', '手术', '理发']) it(`${n || '没剪过'}｜${member ? '会员' : '免费'}`, async () => {
    const ev = n === '理发' ? 'titou' : 'qiuyi';
    const ls = n ? { 'huangli.picked.v1': { [ev]: '2026-12-22' }, 'huangli.picked.info.v1': { [`${ev}|2026-12-22`]: { n, a: '2026-12-20' } }, 'huangli.after.v1': { [`${n}|2026-12-22`]: 'ok' } } : {};
    for (const e of ['titou', 'muyu', 'yanke', 'banjia']) expect(await face(`#/pick?e=${e}`, { ls, member }), e).not.toMatch(/没打开|出错/);
  });
  it('做过手术、没剪过头发的，不当刚剪过', () => {
    fixDay('qiuyi', '2026-12-22', '手术'); setAnswer({ name: '手术', date: '2026-12-22' }, 'ok');
    expect(justCut(D0)).toBe('');
    fixDay('titou', '2026-12-22'); setAnswer({ name: '理发', date: '2026-12-22' }, 'ok');
    expect(['', '2026-12-22']).toContain(justCut(D0));
  });
});

describe('丙 13：装修是开工，不是办完', () => {
  it('按钮、下一步', () => {
    expect([finWord('装修'), finWord('搬家')]).toEqual(['开工了', '办完了']);
    // 第二十九批起，装修的下一步是整条线（services/reno.ts，测试在 round32-4）；安床跟着搬家走
    expect(stepsOf('reno', '2026-12-25', '2026-12-25', {})).toEqual([]);
  });
});

describe('丙 14：钟点先说白天的', () => {
  it('N24 那家（妻子属狗，辰时冲她）：搬家 4/2 说 13–15 点，装修 12/25 说 9–11 点', () => {
    for (const [ev, d, at] of [['banjia', '2027-04-02', '13–15 点'], ['zhuangxiu', '2026-12-25', '9–11 点']] as const) {
      const x = basisOf(d, ev, undefined, zhuFor({ birth: '1992-05-20', nvBirth: '1994-09-03', single: false, shan: '子', kids: [] } as never, ev));
      expect(hourUse(ev, x.judged, x.hours!).t, ev).toContain(at);
    }
  });
  const H = (zhi: string, verdict: string) => ({ zhi, verdict, range: { 巳: '9–11 点', 未: '13–15 点', 酉: '17–19 点', 戌: '19–21 点' }[zhi]! }) as never;
  it('白天有次吉，就不推傍晚、夜里的大吉；白天没有的，照常白天去', () => {
    for (const ev of ['banjia', 'zhuangxiu', 'qiusi', 'qifu', 'jisi'] as const) {
      const win = hourWindow(ev);
      expect(bestHours([H('未', '次吉'), H('酉', '大吉')], new Set(), win).hours.map((h: { zhi: string }) => h.zhi), ev).toEqual(['未']);
      expect(hourUse(ev, null, [H('未', '次吉'), H('酉', '大吉')]).t, ev).toMatch(/13–15 点/);
      const u = hourUse(ev, null, [H('未', '凶'), H('酉', '大吉')]);
      expect([u.t, /照常白天/.test(u.say)], ev).toEqual(['', true]);
      expect(calTimes('2026-12-30', [H('未', '凶'), H('酉', '大吉')], new Set(), win).at, ev).toBeUndefined();
    }
    expect(bestHours([H('未', '次吉'), H('酉', '大吉')], new Set(), hourWindow('jiaqu')).hours[0]).toMatchObject({ zhi: '酉' });
  });
});

describe('丙 15：求子、回娘家不吓人', () => {
  it('求子：说这天去庙里不算好，换到哪天', async () => {
    expect([tierWord('凶', 'qiusi'), tierWord('次吉', 'qiusi'), tierWord('凶', 'banjia')]).toEqual(['不算好', '次吉', '凶']);
    for (const member of [false, true]) for (const d of [D0, '2027-01-03']) {
      const t = await face(`#/pick?e=qiusi&m=${d.slice(0, 7)}&d=${d}`, { member });
      expect(t).toMatch(/这天去庙里不算好/);
      expect(t).toMatch(/换到\d+月/);
      expect(hit(t, /求子[^。]*凶|很不宜|另挑日子。多数|^(大)?凶\s*(不宜|要避开)$/), `${member} ${d}`).toEqual([]);
    }
  });
  it('回娘家：初二、初三说老习俗就是这天；初四照旧', async () => {
    const ls = { 'huangli.said': { e: 'chuxing', w: '回娘家' } };
    for (const member of [false, true]) {
      for (const d of ['2027-02-07', '2027-02-08']) {
        const t = await face(`#/pick?e=chuxing&m=2027-02&d=${d}`, { ls, member });
        expect(t).toMatch(/老习俗就是这天回娘家，照常回/);
        expect(hit(t, /这天(大)?凶|不算好/), `${member} ${d}`).toEqual([]);
      }
      expect(await face('#/pick?e=chuxing&m=2027-02&d=2027-02-09', { ls, member })).not.toMatch(/老习俗就是这天/);
    }
  });
});

describe('丙 16：日课单带上选日子里定过的', () => {
  it('订婚、过大礼同一个事项，各带各的（r11-B10）', () => {
    fixDay('dinghun', '2027-01-09', '订婚'); fixDay('dinghun', '2027-03-08', '过大礼'); fixDay('jiaqu', '2027-09-20', '婚礼');
    expect(pickedChoices('marriage', D0)).toEqual({ dinghun: '2027-01-09', nacai: '2027-03-08', jiaqu: '2027-09-20' });
  });
  it('定了的、近两个月办过的带进来；改期的、领证不带；没改过的单子仍算空', () => {
    fixDay('zhuangxiu', '2026-12-25'); fixDay('jiaqu', '2026-12-28', '领证');
    expect(pickedChoices('zhuangxiu', D0)).toEqual({ dongtu: '2026-12-25' });
    expect(pickedChoices('marriage', D0)).toEqual({});
    expect(pickedChoices('sangshi', D0)).toEqual({});
    expect(pickedChoices('zhuangxiu', '2027-01-21')).toEqual({ dongtu: '2026-12-25' });
    expect(pickedChoices('zhuangxiu', '2027-04-01')).toEqual({});
    const c = { ...newCommission('zhuangxiu', '2026-12'), fromPick: { dongtu: '2026-12-25' }, choices: { dongtu: { date: '2026-12-25' } } };
    expect(isBlank(c)).toBe(true);
    expect(isBlank({ ...c, choices: { dongtu: { date: '2026-12-26' } } })).toBe(false);
    setAnswer({ name: '装修', date: '2026-12-25' }, 'moved');
    expect(pickedChoices('zhuangxiu', '2026-12-28')).toEqual({});
  });
});
