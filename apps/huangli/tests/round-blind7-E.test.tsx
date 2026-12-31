// @vitest-environment jsdom
/** 盲审第七轮（今日、我的）：没核过的不能说「不冲」。资料全是虚构的。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { asks } from '../src/domain/after';
import { leafTags } from '../src/domain/plain';
import { bigLine } from '../src/domain/todayLead';
import { AskBirth } from '../src/ui/ForMe';
import { cleanName, elderly } from '../src/services/family';
import { addFamily, familyLink, readFamily } from '../src/services/family';
import { familyAll } from '../src/services/homePlan';
import { useJia, type Jia } from '../src/services/jia';
import { bornSay } from '../src/domain/familyDays';
import { lineOf } from '../src/services/homeLine';
import { taisuiSay } from '../src/services/homeYear';
import { FamilyDays } from '../src/ui/FamilyDays';
import { homeNow } from '../src/services/digest';
import { AlmanacLeaf } from '../src/ui/AlmanacLeaf';
import { noChongWho } from '../src/ui/common';
import { OwnDays } from '../src/ui/OwnDays';
import { YueView } from '../src/ui/YueView';
import { setup } from './one-voice/kit';

const clean = (t: string) => t.replace(/[\u200b\u2060\u00a0]/g, '');
const save = (o: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [o] }));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.useRealTimers(); location.hash = ''; });

describe('y02f-1「不冲」只说核过的那几位', () => {
  const kid = { name: '小宝', birth: '2024-01-01' };
  it('只填孩子的，只说孩子', () => expect(noChongWho({ kids: [kid] })).toBe('小宝'));
  it('夫妻只填了一方、孩子或长辈没填生日的，点名，不说「家里人」', () => {
    expect(noChongWho({ birth: '1990-01-10', kids: [kid] })).toBe('丈夫、小宝');
    expect(noChongWho({ single: true, birth: '1990-01-10', kids: [kid, { name: '大宝', birth: '' }] })).toBe('你、小宝');
    expect(noChongWho({ single: true, birth: '1990-01-10', kids: [kid], elders: [{ name: '外婆', year: 0 }] })).toBe('你、小宝');
  });
  it('都填全了的照旧', () => {
    expect(noChongWho({ single: true, birth: '1990-01-10', kids: [kid] })).toBe('你和家里人');
    expect(noChongWho({ birth: '1990-01-10', nvBirth: '1992-02-20', kids: [kid] })).toBe('家里人');
  });
});

describe('没填的那位，屏上不替他下结论', () => {
  const at = async (o: object) => { await setup(); vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00')); save(o); };
  const leaf = async (event: 'chuxing' | 'qiyue', only?: string[]) => {
    const r = render(<AlmanacLeaf date="2026-12-30" event={event} free only={only} />); // 戊寅日，冲猴
    await waitFor(() => expect(clean(r.container.textContent!)).toContain('冲煞'), { timeout: 20000 });
    return clean([...r.container.querySelectorAll('.leaf-mine')].map((x) => x.textContent).join(''));
  };
  it('只填孩子：不说「不冲大人」；冲到孩子的照说', async () => {
    await at({ kids: [{ name: '宝宝', birth: '2026-12-08' }] });
    expect(await leaf('chuxing', ['大人'])).toBe('今天冲属猴的人；大人的生日没填，填上才知道冲不冲。'); cleanup();
    save({ kids: [{ name: '小宝', birth: '2016-05-08' }] });
    expect(await leaf('chuxing', ['大人'])).toBe('今天冲小宝（属猴）；大人的生日没填，填上才知道冲不冲。'); cleanup();
    expect(await leaf('qiyue')).toBe(''); cleanup(); // 签约不提孩子：冲到他也不能说「不冲小宝」
    expect(await leaf('chuxing', [])).toBe(''); // 替别的新人看，不夹「我家」
  }, 60000);
  it('只填了孩子：「冲你的日子」先问属什么，不拿孩子的属相当你的', async () => {
    await at({ kids: [{ name: '小宝', birth: '2016-05-08' }] });
    location.hash = '#/yue?m=2027-01';
    expect(clean(render(<YueView />).container.textContent!)).toContain('你属什么');
  });
  it('只填了孙子的不当坐月子；填了大人的照旧', async () => {
    const kids = [{ name: '宝宝', birth: '2026-12-08' }];
    await at({ kids }); expect(homeNow('2026-12-30').yue!('2026-12-30')).toBe(false);
    save({ birth: '1993-03-02', nvBirth: '1995-05-21', self: '女', kids }); expect(homeNow('2026-12-30').yue!('2026-12-30')).toBe(true);
  });
  it('年后开工：拿手机的是妻子，看的是她；没说是哪一位的，点名不说「你」', async () => {
    const two = { birth: '1985-05-05', nvBirth: '1987-05-05' }; // 牛、兔
    await at({ ...two, self: '女' });
    expect(clean(render(<OwnDays name="放假收工" today="2026-12-30" />).container.textContent!)).toContain('冲你的那天去掉了'); cleanup();
    save(two);
    expect(clean(render(<OwnDays name="放假收工" today="2026-12-30" />).container.textContent!)).toContain('冲丈夫的那天去掉了');
  });
});

it('y05f-1：打井、修墙、盖猪圈过了那天也问一句，理发、看病照旧不问', () => {
  expect(['chuanjing', 'zhuqiang', 'zhujuan', 'dongtu'].map((e) => asks('打水井', e))).toEqual([true, true, true, true]);
  expect([asks('理发', 'titou'), asks('看病', 'qiuyi')]).toEqual([false, false]);
});

it('y31m-25：称呼以「的」收尾的，后面不叠两个「的」', () => {
  expect(cleanName('二姨婆家的')).toBe('二姨婆家');
  expect(cleanName('妈妈')).toBe('妈妈');
});
it('y31m-2：宜里有买房这类大事，日子牌不再写「大事另挑」', () => {
  const tag = (yi: string[]) => leafTags({ huangHei: '黑道', jianchu: '闭', yi, ji: ['开业开张'] } as never, true).map((t) => t.text).join('');
  expect(tag(['养猫', '买房置产'])).toBe('黑道日、闭日');
  expect(tag(['养猫'])).toContain('大事另挑');
});

it('y38f-14：阿嬷和奶奶一样当长辈', () => { expect([elderly('阿嬷'), elderly('奶奶'), elderly('老婆')]).toEqual([true, true, false]); });
it('y43m-3：填生日空着点，说还差什么', () => {
  render(<AskBirth onDone={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: '看今天对你怎样' }));
  expect(screen.getByRole('alert').textContent).toBe('先填你的生日。');
});

it('y45f-1：冲你的那天说理发可以，写明是谁的', () => {
  const put = (who?: string) => { localStorage.clear(); localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ birth: '1968-03-15', nvBirth: '1970-08-02', self: '男' }] })); if (who) localStorage.setItem('huangli.who:我家:titou', JSON.stringify(who)); return homeNow('2026-12-30'); };
  expect(put('妻子').hairFor!('2026-12-30')).toBe('妻子'); // 选过替她看
  expect(put('丈夫').hairFor!('2026-12-30')).toBe(''); // 自己的不写
  expect(put().hairFor!('2026-12-30')).toBe('家里别人'); // 寅日冲属猴的你，没选过替谁看
  expect(put().hairFor!('2026-12-31')).toBe('');
  const f = { date: '2026-12-30', ji: [] };
  expect(bigLine(f, [], { titou: '次吉' } as never, '今天冲你，大事另挑日子，平常事照常', { night: [], home: put('妻子'), h: 10, cut: '可以，挑 13–15 点' })).toBe('妻子理发可以，挑 13–15 点。');
});

describe('y13m-1：收下别人发来的单子，「我家」里的人仍跟着「我家」走', () => {
  const T = '2026-12-30', kid = (birth: string): Jia => ({ birth: '1967-05-05', single: true, kids: [{ name: '小孙女', birth, bd: '公历' }] });
  const at = (n = '小孙女') => familyAll(T).filter((x) => x.kind === 'birth' && x.name === n).map((x) => `${x.m}-${x.d}`);
  const edit = (j: Jia) => { const { result, unmount } = renderHook(() => useJia()); act(() => result.current[1]({ ...result.current[0], ...j })); unmount(); };
  const take = () => { location.hash = familyLink(familyAll(T)).split('#')[1]; render(<FamilyDays />); fireEvent.click(screen.getByRole('button', { name: '存进我的「家里的日子」' })); };
  it('收单子前后各改一次生日，提醒的都是新日子，不另存一条', async () => {
    save(kid('2023-03-05')); addFamily([{ kind: 'birth', name: '二姨', m: 9, d: 9, solar: true }]);
    edit(kid('2023-03-08')); expect(at()).toEqual(['3-8']);
    take(); expect(readFamily().map((x) => x.name)).toEqual(['二姨']); expect(at()).toEqual(['3-8']);
    edit(kid('2023-03-12')); expect(at()).toEqual(['3-12']);
  });
  it('以前已经存成两条的：没改时跟「我家」，改了一起改；别人的不动', async () => {
    save(kid('2023-03-05')); addFamily([{ kind: 'birth', name: '小孙女', m: 3, d: 5, solar: true }, { kind: 'birth', name: '二姨', m: 3, d: 5, solar: true }]);
    expect(familyAll(T).find((x) => x.name === '小孙女')!.mine).toBe(true);
    edit(kid('2023-03-12'));
    await waitFor(() => expect(at()).toEqual(['3-12'])); expect(readFamily()).toHaveLength(2); expect(at('二姨')).toEqual(['3-5']);
  });
  it('早就对不上的：写明两边不一样，点一下照「我家」的', async () => {
    save(kid('2023-03-12')); addFamily([{ kind: 'birth', name: '小孙女', m: 3, d: 5, solar: true }]);
    render(<FamilyDays />);
    expect(clean(document.body.textContent!)).toContain('「我家」里小孙女的生日是3月12日，和这条不一样');
    fireEvent.click(screen.getByRole('button', { name: '照「我家」的' }));
    expect(at()).toEqual(['3-12']);
  });
  it('单子上同名、日子不同的：不存，说一声', () => {
    save(kid('2023-03-12')); location.hash = '#/wode?f=' + encodeURIComponent('s,3,5,小孙女;s,9,9,小美');
    render(<FamilyDays />); fireEvent.click(screen.getByRole('button', { name: '存进我的「家里的日子」' }));
    expect(readFamily().map((x) => x.name)).toEqual(['小美']); expect(at()).toEqual(['3-12']);
    expect(clean(document.body.textContent!)).toContain('小孙女的生日和「我家」里填的不是同一天，照「我家」的，没有存');
  });
});
it('y13m-2：另记了大姐的，不说「不冲家里人」', () => {
  const jia = { birth: '1967-05-05', nvBirth: '1969-01-10' };
  expect(noChongWho(jia)).toBe('家里人');
  addFamily([{ kind: 'birth', name: '大姐', m: 9, d: 9, from: '1962-10-07' }]);
  expect(noChongWho(jia)).toBe('「我家」里填的人');
});
it('y13m-4、5：没写谁的结婚纪念日，发出去前要写，写过的再开还在', () => {
  addFamily([{ kind: 'wed', name: '', m: 10, d: 2 }]);
  render(<FamilyDays />); fireEvent.click(screen.getByRole('button', { name: '发给家人' }));
  const box = () => screen.getByLabelText<HTMLInputElement>('结婚纪念日，家里人怎么叫');
  fireEvent.change(box(), { target: { value: '大嫂' } });
  fireEvent.click(screen.getByRole('button', { name: '收起' })); fireEvent.click(screen.getByRole('button', { name: '发给家人' }));
  expect(box().value).toBe('大嫂');
});
it('y13m-11：同一样的几位合着说', () => {
  expect(taisuiSay('2026-12-30', { birth: '1966-05-05', nvBirth: '1978-05-05' })[0]).toMatch(/今年是.+、.+的本命年$/);
});
it('y29f-4：那年腊月没有三十，说按廿九算', () => {
  expect(bornSay(1950, 12, 30)).toContain('公历是1951年2月5日（那年腊月没有三十，按廿九算）');
  expect(bornSay(1950, 12, 29)).not.toContain('没有三十');
});
it('y26f-2：同一天好几件，当天的和往后的分开数', () => {
  const x = (name: string, date = '2027-01-08') => ({ key: name, name, date, sang: false, hash: '' });
  const day = [x('入学'), x('宴客开席'), x('看牙'), x('老二生日'), x('搬家', '2027-02-01'), x('理发', '2027-02-02')] as never;
  expect(lineOf(day, '2027-01-08')).toMatchObject({ say: '今天入学、宴客开席、看牙', soon: '还有老二生日，往后 2 件', more: 1 });
  expect(lineOf([...(day as object[]).slice(0, 4), x('二宝家长会')] as never, '2027-01-07')!.soon).toBe('当天还有 2 件');
});
