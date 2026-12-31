// @vitest-environment jsdom
/** 盲审第七轮（定日流程）：定好、先放着以后改了「我家」，各处跟着重算。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, renderHook, act } from '@testing-library/react';
import { fixDay, isSmall, markDone, renameDay, setAnswer, undoDone, heldDates, holdDay, holdTier, swapBack, undoSwap } from '../src/services/homeLine';
import { placeFrom, readPlace, useJiaStore, usePlace, type Jia } from '../src/services/jia';
import { factKey, pickDefaults } from '../src/services/pickArgs';
import { INFO, addPicked, comingDates, inCal, keepDates, keepWho, markCal, openDates, placeAt, readPicked, sheetOld } from '../src/services/picked';
import { isLockWord, isSecretWord } from '../src/domain/secret';
import { farBed, wineEarly } from '../src/services/order';
import { chongSay, homeOn } from '../src/services/homePlan';
import type { EventId } from '../src/domain/almanacShared';
import { nameWith } from '../src/domain/countdown';
import { NextSteps } from '../src/ui/NextThing';
import { PickThis } from '../src/ui/PickedDays';
import { MineView } from '../src/ui/MineView';
import { dropWith } from '../src/services/jiaDrop';
import { DoneAsk } from '../src/ui/NextThing';
import { idOf, okItem } from '../src/domain/keepList';
import { prepOf } from '../src/domain/nextThing';
import { addedWhat, clashSay, exportAll, readKeepFile, readLocalItems, sinceSaved, markSaved, takeBack, writeLocalItems } from '../src/services/keep';
import { answerOf, rawTicks, setTicked } from '../src/services/homeLine';
import { dropPicked, infos, whoAt } from '../src/services/picked';
import { Dropped } from '../src/ui/Dropped';

const TODAY = '2026-12-30', DAY = '2027-01-23';
const room = { name: '新房', shan: '子', newHome: true as const };
const jia: Jia = { name: '我', single: true, birth: '2002-05-18', places: [room] };
const save = (j: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [j] }));
const info = (at: string) => localStorage.setItem(INFO, JSON.stringify({ [`banjia|${DAY}`]: { at, t: '上吉' } }));
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ now: new Date(`${TODAY}T10:05:00+08:00`), toFake: ['Date'] }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('y01f-1 定日以后才填的朝向，定日卡跟着算', () => {
  it('没填朝向时定的，跟着眼下点的那一处', () => {
    save(jia); info('');
    expect(placeAt('banjia', DAY, jia)).toBeUndefined();
    localStorage.setItem('huangli.place', JSON.stringify({ '我|banjia': '' }));
    const was = factKey('banjia', jia);
    expect(pickDefaults('banjia', jia, TODAY, DAY).zhu?.shan).toBeUndefined();
    localStorage.setItem('huangli.place', JSON.stringify({ '我|banjia': '新房' }));
    expect(pickDefaults('banjia', jia, TODAY, DAY).zhu?.shan).toBe('子');
    expect(factKey('banjia', jia)).not.toBe(was); // 换了哪一处，卡上的钟点要重取
  });
  it('家里填了朝向、当时就按家定的，照旧按家；签约「不按朝向」也照旧', () => {
    info('');
    expect(placeAt('banjia', DAY, { ...jia, shan: '午' })).toBe('');
    localStorage.setItem(INFO, JSON.stringify({ [`qiyue|${DAY}`]: { at: '' } }));
    expect(placeAt('qiyue', DAY, { ...jia, places: [{ name: '旺角店', shan: '子', shop: true }] })).toBe('');
  });
  it('换一处，定日卡、提醒那边听得见', () => {
    save(jia);
    const heard = vi.fn();
    window.addEventListener('huangli:jia', heard);
    const { result } = renderHook(() => usePlace(jia, 'banjia'));
    act(() => result.current[1]('新房')); // 本来默认就是它：不惊动
    expect(heard).not.toHaveBeenCalled();
    act(() => result.current[1](''));
    expect(heard).toHaveBeenCalledTimes(1);
    window.removeEventListener('huangli:jia', heard);
  });
});

describe('y01f-2 点过「不看房子」、后来填了新房朝向', () => {
  const later = (j: Jia) => { const { result } = renderHook(() => useJiaStore()); act(() => result.current[1]((s) => ({ ...s, sets: [j] }))); };
  const old = { '我|banjia': '', '我|qiyue': '', '我|': '' };
  it('直接按新房算；签约选过的「不按朝向」留着', () => {
    save({ ...jia, places: undefined });
    localStorage.setItem('huangli.place', JSON.stringify(old));
    later(jia);
    expect(readPlace()).toEqual({ '我|qiyue': '' });
    expect(placeFrom(readPlace(), jia, 'banjia')).toBe('新房');
  });
  it('朝向没动过的、家里自己有朝向的，点过的照旧', () => {
    save(jia); localStorage.setItem('huangli.place', JSON.stringify(old));
    later({ ...jia, birth: '2001-01-01' });
    expect(readPlace()).toEqual(old);
    save({ ...jia, places: undefined, shan: '午' });
    later({ ...jia, shan: '午' });
    expect(readPlace()).toEqual(old);
  });
});

describe('先放着的那天', () => {
  it('y01f-3 记得住放着时是哪一等', () => {
    holdDay('banjia', DAY, '搬家', TODAY);
    holdTier({ event: 'banjia', date: DAY }, '上吉');
    expect(heldDates(TODAY)).toMatchObject([{ date: DAY, t: '上吉' }]);
  });
  it('y01f-4 定了它，就不再另放着；领证和婚礼同一天的分开', () => {
    holdDay('banjia', DAY, '搬家', TODAY);
    expect(fixDay('banjia', DAY)).toBe(true);
    expect(localStorage.getItem('huangli.hold.v1')).toBe('{}');
    holdDay('jiaqu', DAY, '婚礼', TODAY);
    fixDay('jiaqu', DAY, '领证');
    expect(localStorage.getItem('huangli.hold.v1')).toContain('婚礼');
  });
  it('y01f-4 点了「不办了」，这件事别的放着的日子也收走，别的事不动', () => {
    for (const d of [DAY, '2027-04-02']) holdDay('banjia', d, '搬家', TODAY);
    holdDay('kaiye', '2027-04-02', '开业', TODAY);
    const { getByText } = render(<Dropped x={{ name: '搬家', date: DAY, event: 'banjia', sang: false, cal: false }} today={TODAY} again={() => {}} />);
    fireEvent.click(getByText('不办了'));
    expect(heldDates(TODAY).map((x) => x.event)).toEqual(['kaiye']);
  });
});

describe('y04m 请客和搬家', () => {
  const nuan = () => { const { container } = render(<NextSteps name="搬家" date="2027-03-06" today={TODAY} event="banjia" />); const t = [...container.querySelectorAll('li')].find((x) => x.textContent!.includes('暖房'))!.textContent!; cleanup(); return t; };
  it('y04m-1 搬家以前请的客、自己起了名字的饭局，不当成暖房', () => {
    addPicked('banjia', '2027-03-06');
    addPicked('yanke', '2027-01-24');
    expect(nuan()).toContain('去挑');
    addPicked('yanke', '2027-03-20', '奶奶寿宴');
    expect(nuan()).toContain('去挑');
    addPicked('yanke', '2027-03-21');
    expect(nuan()).toContain('3月21日');
  });
  it('y04m-5 请客改名「两家人吃饭」，提前那次提醒还在；约人吃饭照旧是小事', () => {
    const small = (name: string) => isSmall({ name, event: 'yanke' });
    expect(['请客', '两家人吃饭', '双方父母吃饭', '奶奶寿宴'].map(small)).toEqual([false, false, false, false]);
    expect(['约饭', '和同学聚聚'].map(small)).toEqual([true, true]);
  });
});
describe('y06m 面签', () => {
  it('y06m-8 不写成「美签面谈面试」', () => {
    expect(nameWith('kaoshi', '面试', '美签面谈')).toBe('美签面试');
    expect(nameWith('kaoshi', '面试', '某某公司')).toBe('某某公司面试');
  });
  it('y06m-7 自己去考试、面试，不提长辈冲不冲；搬家照提', () => {
    save({ name: '我', single: true, birth: '1990-05-18', elders: [{ name: '妈妈', year: 1970 }] });
    expect(chongSay('2027-08-05', TODAY, false, false, 'banjia')).toContain('妈妈');
    expect(chongSay('2027-08-05', TODAY, false, false, 'kaoshi')).toBe('');
  });
});
describe('y03m-1 几件事两两组合：换一天、换到同一天、取消、再定，一件都不能丢', () => {
  type T = [EventId, string | undefined, string];
  const THINGS: T[] = [['jiaqu', undefined, '婚礼'], ['jiaqu', '领证', '领证'], ['dinghun', undefined, '订婚'], ['dinghun', '过大礼', '过大礼'], ['anchuang', undefined, '安床'], ['banjia', undefined, '搬家'], ['qiyue', undefined, '签约'], ['kaiye', '旺角店开业', '旺角店开业'], ['kaiye', '中环店开业', '中环店开业']];
  const A = '2027-02-26', B = '2027-05-15', C = '2027-05-24';
  const now = () => comingDates(TODAY).map((x) => `${x.name} ${x.date}`).sort();
  const pairs = THINGS.flatMap((x, i) => THINGS.slice(i + 1).map((y) => [x, y] as const));
  it.each(pairs.map(([x, y]) => [x[2], y[2], x, y] as const))('%s 和 %s', (_a, _b, x, y) => {
    for (const [p, q] of [[x, y], [y, x]] as const) {
      localStorage.clear();
      const want = (d1: string, d2: string) => expect(now()).toEqual([`${p[2]} ${d1}`, `${q[2]} ${d2}`].sort());
      const move = (t: T, from: string, to: string) => expect(fixDay(t[0], to, undefined, [from], t[2])).toBe(true);
      expect(fixDay(p[0], A, p[1]) && fixDay(q[0], B, q[1])).toBe(true);
      want(A, B);
      move(q, B, C); want(A, C); // 换一天
      move(q, C, A); want(A, A); // 换到同一天
      move(q, A, B); want(A, B); // 换回来，另一件不跟着走
      move(q, B, A); move(p, A, C); want(C, A); // 换走的是先定的那件
      move(p, C, A);
      comingDates(TODAY).find((z) => z.name === p[2])!.drop();
      expect(now()).toEqual([`${q[2]} ${A}`]); // 取消一件
      expect(fixDay(p[0], A, p[1])).toBe(true); want(A, A); // 又定回同一天
      const it0 = comingDates(TODAY).find((z) => z.name === q[2])!;
      markDone(it0, B); want(A, B); // 办完了，写成别的一天；点错了退回来
      undoDone(it0, B); want(A, A);
    }
  });
  it('同一天两件：各有各的链接和答复，改名字只改自己那件', () => {
    fixDay('jiaqu', A, '领证'); fixDay('jiaqu', A);
    const [w, l] = ['婚礼', '领证'].map((n) => comingDates(TODAY).find((x) => x.name === n)!);
    expect([w.key === l.key, w.hash.endsWith('lz=0'), l.hash.endsWith('lz=1')]).toEqual([false, true, true]);
    setAnswer(l, 'ok');
    expect(openDates(TODAY).map((x) => x.name)).toEqual(['婚礼']);
    renameDay({ event: 'jiaqu', name: '婚礼', date: A }, '小明婚礼');
    expect(comingDates(TODAY).map((x) => x.name).sort()).toEqual(['小明婚礼', '领证'].sort());
  });
  it('那天已经定了领证，婚礼也定这天：先说一声，点了两件都在', () => {
    fixDay('jiaqu', A, '领证');
    const { container } = render(<PickThis event="jiaqu" date={A} label="婚嫁" />);
    expect(container.textContent).toContain('两件各记一条');
    fireEvent.click([...container.querySelectorAll('button')].find((x) => x.textContent === '就定这天')!);
    expect(now()).toEqual([`婚礼 ${A}`, `领证 ${A}`].sort());
  });
  it('本来就是一件的，再定一次不多出一条', () => {
    fixDay('titou', A, '剪头发'); fixDay('titou', A); fixDay('jiaqu', B); fixDay('jiaqu', B);
    expect(comingDates(TODAY)).toHaveLength(2);
  });
});
describe('y03m-4、7 改了婚期，日课单、安床跟着说一声', () => {
  it('单子上还是旧日子的认得出；领证不算', () => {
    keepDates('pro:a', [{ name: '嫁娶', date: '2027-05-15', hash: '#/pro?c=a' }]);
    fixDay('jiaqu', '2027-05-15');
    expect(sheetOld('jiaqu', '婚礼', TODAY)).toBeUndefined();
    fixDay('jiaqu', '2027-05-24', undefined, ['2027-05-15'], '婚礼');
    expect(sheetOld('jiaqu', '婚礼', TODAY)?.date).toBe('2027-05-15');
    expect(sheetOld('jiaqu', '领证', TODAY)).toBeUndefined();
  });
  it('安床离婚礼一个月以上才说', () => {
    fixDay('anchuang', '2027-04-27'); fixDay('jiaqu', '2027-05-15');
    expect(farBed({ name: '婚礼', event: 'jiaqu', date: '2027-05-15' }, TODAY)).toBeUndefined();
    fixDay('jiaqu', '2027-11-11', undefined, ['2027-05-15'], '婚礼');
    expect(farBed({ name: '婚礼', event: 'jiaqu', date: '2027-11-11' }, TODAY)?.date).toBe('2027-04-27');
    expect(farBed({ name: '安床', event: 'anchuang', date: '2027-04-27' }, TODAY)?.date).toBe('2027-04-27');
  });
  it('为搬家安的床，不拿去和婚期比；搬家卡也不认婚嫁单里四个月后的安床（y43m-2）', () => {
    fixDay('jiaqu', '2027-05-24'); fixDay('banjia', '2027-01-23'); fixDay('anchuang', '2027-01-22');
    expect(farBed({ name: '婚礼', event: 'jiaqu', date: '2027-05-24' }, TODAY)).toBeUndefined();
    const bed = () => { const { container } = render(<NextSteps name="搬家" date="2027-01-23" today={TODAY} event="banjia" />), t = [...container.querySelectorAll('li')].find((x) => x.textContent!.startsWith('安床'))!.textContent!; cleanup(); return t; };
    expect(bed()).toContain('已定');
    comingDates(TODAY).find((x) => x.event === 'anchuang')!.drop();
    keepDates('pro:a', [{ name: '安床', date: '2027-05-21', hash: '#/pro?c=a' }]);
    expect(bed()).toContain('去挑');
  });
  it('旧婚期不再排回门', async () => {
    keepDates('pro:a', [{ name: '嫁娶', date: '2027-05-15', hash: '#/pro?c=a' }]); fixDay('jiaqu', '2027-05-24');
    const { followRows } = await import('../src/services/homePlan');
    expect(followRows(TODAY).filter((x) => x.name === '回门').map((x) => x.date)).toEqual(['2027-05-26']);
  });
});

it('y12f-3 生日才填、改了，满月酒排到满月前头去了：说早几天；正好的不说', () => {
  const x = (date: string) => ({ event: 'manyue' as const, date });
  expect(wineEarly(x('2027-07-22'), ['2027-06-26'])).toMatch(/才满月，酒早了 \d 天/);
  expect(wineEarly(x('2027-07-22'), ['2027-06-04'])).toBe('');
  expect(wineEarly(x('2027-07-22'), ['2020-06-04'])).toBe('');
});
it('y14f-1 约会和告白一样，锁屏不写名字；首页照写', () => { expect([isLockWord('约会'), isLockWord('约饭'), isSecretWord('约会')]).toEqual([true, false, false]); });
describe('y26f 三个孩子各定各的', () => {
  const kids = [{ name: '老大', birth: '2016-05-02' }, { name: '老二', birth: '2019-01-08' }, { name: '老三', birth: '2021-01-08' }];
  const jia = { single: true, birth: '1988-03-15', kids };
  const home = () => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
  it('改一个「为谁办」，别的几天照原来那位；换一天跟着走', () => {
    home(); addPicked('ruxue', '2027-01-08'); addPicked('ruxue', '2027-01-17');
    const who = (d: string) => pickDefaults('ruxue', jia as never, '2026-12-30', d).kid?.name;
    const [a, b] = ['申', '戌'];
    keepWho('ruxue', '2027-01-17', b, a);
    expect([who('2027-01-08'), who('2027-01-17')]).toEqual(['老二', '老大']);
    fixDay('ruxue', '2027-01-20', undefined, ['2027-01-17']);
    expect([who('2027-01-08'), who('2027-01-20')]).toEqual(['老二', '老大']);
  });
  it('换成别的日子能撤回：日子、名字、加没加日历都回来', () => {
    home(); fixDay('ruxue', '2027-01-08', '老二入学'); markCal('ruxue', '2027-01-08', '9–11 点');
    fixDay('ruxue', '2027-01-17', undefined, ['2027-01-08']);
    expect(swapBack('ruxue', '2027-01-17')?.from).toBe('2027-01-08');
    expect(undoSwap()).toBe(true);
    expect(readPicked().ruxue).toEqual(['2027-01-08']);
    expect(comingDates('').find((x) => x.event === 'ruxue')?.name).toBe('老二入学');
    expect(inCal('ruxue', '2027-01-08')).toBe(true);
    expect(swapBack('ruxue', '2027-01-08')).toBeUndefined();
  });
  it('同一天还有哪几件，定之前就说；两个孩子同一天生日都写', async () => {
    home(); addPicked('ruxue', '2027-01-08', '老二入学');
    render(<PickThis event="yanke" date="2027-01-08" label="宴客开席" />);
    expect(document.body.textContent).toContain('这天还有：老二入学。');
    expect(homeOn('yanke', '2027-01-08', '请客', false)).toMatch(/老二.*、.*老三/);
  });
  it('「老大开学」不写成「老大开学入学」', () => { expect([nameWith('ruxue', '入学', '老大开学'), nameWith('ruxue', '入学', '老大'), nameWith('ruxue', '入学', '开学')]).toEqual(['老大入学', '老大入学', '开学']); });
});

it('y58m-6 换过日子没删旧的、又取消：旧那天照样叫他删', () => {
  const gone = { name: '搬家', date: '2027-01-15', sang: false, event: 'banjia' as const, cal: false };
  const { container, rerender } = render(<Dropped x={{ ...gone, old: '2027-01-23' }} today={TODAY} again={() => {}} />);
  expect(container.textContent).toContain('手机日历里1月23日那条还会响，记得删掉。');
  rerender(<Dropped x={{ ...gone, cal: true, old: '2027-01-23' }} today={TODAY} again={() => {}} />);
  expect(container.textContent).toContain('手机日历里1月23日、1月15日这两条还会响');
  rerender(<Dropped x={gone} today={TODAY} again={() => {}} />);
  expect(container.textContent).not.toContain('手机日历');
});

describe('第二批：为谁办、同一天两件，跟着「存一份资料」和账号走', () => {
  const A = '2027-02-21', B = '2027-01-08';
  const all = () => ({ days: comingDates('').map((x) => [x.name, x.date, answerOf(x) ?? '', rawTicks(x)]).sort((a, b) => `${a[0]}`.localeCompare(`${b[0]}`)) /* 同一天不同的事谁先谁后不算 */, who: ['ruxue', 'qiuyi'].map((e) => whoAt(e as EventId, B)), n: Object.fromEntries(Object.entries(infos()).map(([k, x]) => [k, x.n ?? ''])) });
  const fill = () => {
    fixDay('jiaqu', A, '领证'); fixDay('jiaqu', A); fixDay('ruxue', B, '老二入学'); fixDay('qiuyi', B, '牙医');
    keepWho('ruxue', B, undefined, '亥'); keepWho('qiuyi', B, undefined, '午2');
    const at = (n: string) => comingDates('').find((x) => x.name === n)!;
    setAnswer(at('领证'), 'ok'); setTicked(at('领证'), ['户口本']); setTicked(at('婚礼'), ['订酒店', '婚纱']);
  };
  it('两件同天：存、删、找回，逐项一样', () => {
    fill();
    const was = all(), text = exportAll();
    expect(was.days).toHaveLength(4);
    for (const x of comingDates('')) x.drop();
    expect(comingDates('')).toEqual([]);
    localStorage.clear();
    const r = takeBack(readKeepFile(text)!);
    expect(r.ok).toBe(true); expect(r.notes.join()).not.toContain('没放进来');
    expect(all()).toEqual(was);
    expect(takeBack(readKeepFile(text)!).notes).toEqual(['这些这台设备上都有了，没有重复加']);
    expect(clashSay(readKeepFile(text)!)).toEqual([]);
  });
  it('走账号那条路（只有一条一条的，没有整袋的答复），也逐项一样；再读一遍不变样', () => {
    fill();
    const was = all(), items = readLocalItems('home');
    for (const [id, v] of items) expect(okItem(id, v, 'home'), id).toBe(true);
    localStorage.clear();
    expect(writeLocalItems(new Map([...items].reverse() /* 先后不一定 */))).toEqual([]);
    expect(all()).toEqual(was);
    expect(new Map([...readLocalItems('home')].sort())).toEqual(new Map([...items].sort()));
    dropPicked('ruxue', B); expect([...readLocalItems()].some(([id]) => id === idOf('pickwho', 'ruxue', B))).toBe(false); // 那天去掉了，不留孤零零的一条
  });
  it('旧文件、旧资料里没有这两样：照读，这台记过的不丢，也不说两边不一样', () => {
    fixDay('ruxue', B, '老二入学');
    const j = JSON.parse(exportAll()); expect(Object.keys(j.items).join()).not.toContain('pickwho');
    keepWho('ruxue', B, undefined, '亥');
    const f = readKeepFile(JSON.stringify(j))!;
    expect(clashSay(f)).toEqual([]); expect(takeBack(f, 'file').ok).toBe(true); expect(whoAt('ruxue', B)).toBe('亥');
    localStorage.clear(); expect(takeBack(f).ok).toBe(true); expect(comingDates('').map((x) => x.name)).toEqual(['老二入学']); expect(whoAt('ruxue', B)).toBeUndefined();
  });
  it('两边给谁办的不一样：说得出是哪件；选这台的不动，选文件里的换', () => {
    fixDay('ruxue', B, '入学'); keepWho('ruxue', B, undefined, '亥');
    const f = readKeepFile(exportAll())!;
    keepWho('ruxue', B, '亥', '戌');
    expect(clashSay(f)).toEqual(['入学（1月8日）给谁办的']);
    takeBack(f, 'mine'); expect(whoAt('ruxue', B)).toBe('戌');
    takeBack(f, 'file'); expect(whoAt('ruxue', B)).toBe('亥');
  });
  it('换了一天、留这台的：文件里那天的「给谁办」不单独冒出来，也不说没放进来', () => {
    fixDay('ruxue', B, '入学'); keepWho('ruxue', B, undefined, '亥');
    const f = readKeepFile(exportAll())!;
    fixDay('ruxue', '2027-01-20', '入学', [B]);
    expect(takeBack(f, 'mine').notes.join()).not.toContain('没放进来'); expect(readPicked().ruxue).toEqual(['2027-01-20']);
  });
  it('存过以后只多一件，不数成两样；改坏的文件不收', () => {
    markSaved(); fixDay('ruxue', B, '入学'); keepWho('ruxue', B, undefined, '亥');
    markSaved(); fixDay('qiuyi', B, '牙医'); keepWho('qiuyi', B, undefined, '亥');
    expect(sinceSaved()?.n).toBe(1);
    markSaved(); keepWho('qiuyi', B, '亥', '戌'); expect([sinceSaved()?.n, addedWhat()]).toEqual([1, '定好的日子']); // 只改了给谁办的，也算改过
    const id = idOf('pickwho', 'ruxue', B);
    expect([okItem(id, { by: '亥' }, 'home'), okItem(id, { by: 1e999 }, 'home'), okItem(id, { x: '亥' }, 'home'), okItem(id, { q: { 领证: { p: [1] } } }, 'home'), okItem(idOf('pickwho', 'constructor', B), { by: '亥' }, 'home')]).toEqual([true, false, false, false, false]);
  });
});
describe('删掉一套「我家」，照它定的那几天不再留着给谁办的', () => {
  const B = '2027-01-08', C = '2027-01-20', kid = (birth: string) => [{ name: '老大', birth }];
  const two = { cur: 0, sets: [{ name: '我家', kids: kid('2019-03-08') }, { name: '爸妈家', kids: kid('2018-05-02') }] };
  const put = () => { localStorage.setItem(INFO, JSON.stringify({ [`ruxue|${B}`]: { by: '亥', j: '我家', n: '老大入学' }, [`xueyi|${C}`]: { by: '长1', j: '爸妈家' } })); localStorage.setItem('huangli.picked.v1', JSON.stringify({ ruxue: B, xueyi: C })); };
  it('只动那一套的；日子和名字留着；只剩一套也删了的，全去掉', () => {
    put(); dropWith(two, 0).run();
    expect([whoAt('ruxue', B), whoAt('xueyi', C), infos()[`ruxue|${B}`].n, readPicked()]).toEqual([undefined, '长1', '老大入学', { ruxue: [B], xueyi: [C] }]);
    expect(exportAll()).not.toContain('亥');
    put(); dropWith({ cur: 0, sets: [two.sets[0]] }, 0).run();
    expect([whoAt('ruxue', B), whoAt('xueyi', C)]).toEqual([undefined, undefined]);
  });
});
describe('按哪处房子算的，换了手机也照那处', () => {
  const D = '2027-01-23', E2 = '2027-02-06', house = (...ps: string[]) => save({ name: '我', shan: '午', places: ps.map((name) => ({ name, shan: '子' })) });
  const put = () => { localStorage.setItem('huangli.picked.v1', JSON.stringify({ anchuang: D, banjia: E2 })); localStorage.setItem(INFO, JSON.stringify({ [`anchuang|${D}`]: { at: '滨江那套', n: '安床', j: '我' }, [`banjia|${E2}`]: { at: '', j: '我' } })); };
  const ats = () => [infos()[`anchuang|${D}`]?.at, infos()[`banjia|${E2}`]?.at];
  const change = (j: Jia) => { const { result } = renderHook(() => useJiaStore()); act(() => result.current[1]((s) => ({ ...s, sets: [j] }))); };
  it('备份、账号两条路都带得走，带走后还是按那处算', () => {
    house('滨江那套', '老房子'); put();
    const j = JSON.parse(localStorage.getItem('huangli.jia.v2')!).sets[0] as Jia, was = placeAt('anchuang', D, j), text = exportAll(), items = readLocalItems('home');
    expect(was).toBe('滨江那套');
    localStorage.clear(); expect(takeBack(readKeepFile(text)!).ok).toBe(true); expect(ats()).toEqual(['滨江那套', '']); expect(placeAt('anchuang', D, j)).toBe(was);
    localStorage.clear(); writeLocalItems(items); expect(ats()).toEqual(['滨江那套', '']);
    for (const [id, v] of items) expect(okItem(id, v, 'home'), id).toBe(true);
  });
  it('删掉那处：不再记着它；只改名字的跟着新名字；自己家的不动', () => {
    const p = (...ps: string[]): Jia => ({ name: '我', shan: '午', places: ps.map((name) => ({ name, shan: '子' })) });
    house('滨江那套', '老房子'); put(); change(p('老房子', '滨江新家')); expect(ats()).toEqual([undefined, '']); // 挪了位置的不猜
    house('滨江那套', '老房子'); put(); change(p('滨江', '老房子')); expect(ats()).toEqual(['滨江', '']);
    house('滨江那套', '老房子'); put(); change(p('老房子')); expect(ats()).toEqual([undefined, '']); expect(readPicked().anchuang).toEqual([D]);
    put(); dropWith({ cur: 0, sets: [p('滨江那套')] }, 0).run(); expect(ats()).toEqual([undefined, undefined]);
  });
});
describe('y19f 过了好久没答办没办的', () => {
  const OLD = '2026-08-23', put = () => localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: OLD }));
  const btn = (c: HTMLElement, t: string) => [...c.querySelectorAll('button')].find((x) => x.textContent === t)!;
  it('选日子那张卡也有「没办」，点了不催着再挑，撤得回', () => {
    put();
    const { container: c } = render(<DoneAsk item={comingDates('')[0]} today={TODAY} />);
    expect(c.textContent).toContain('办了吗');
    fireEvent.click(btn(c, '没办')); expect(c.textContent).toContain('好，记下没办'); expect(c.textContent).not.toContain('再挑');
    expect(answerOf(comingDates('')[0])).toBe('moved');
    fireEvent.click(btn(c, '撤回')); expect(answerOf(comingDates('')[0])).toBeUndefined(); expect(btn(c, '没办')).toBeTruthy();
  });
  it('「我的」不只写「还没有」；点「没办」不催，点「改期了」才给去挑', () => {
    put();
    const { container: c } = render(<MineView user={null} state="free" />), t = () => c.textContent!.replace(/[\u200b\u2060]/g, '');
    expect(t()).toContain('搬家原定8月23日'); expect(t()).not.toContain('还没有。挑到');
    fireEvent.click(btn(c, '没办')); expect(t()).toContain('好，记下搬家没办'); expect(t()).not.toContain('改到哪天');
    fireEvent.click(btn(c, '撤回')); fireEvent.click(btn(c, '改期了')); expect(t()).toContain('搬家改期了。改到哪天，去挑');
  });
});
it('y55m-3 签租约不列退租的单子；退租、签约照旧', () => {
  const t = (n: string) => JSON.stringify(prepOf(n, 'qiyue'));
  expect(t('签租约')).toContain('押几付几'); expect(t('签租约')).not.toContain('怎么退'); expect(t('退租')).toContain('押金怎么退');
  for (const n of ['签约', '签合同', '贷款']) expect(t(n)).toContain('从头看一遍');
});
