/**
 * fix16 A 组（第七轮修复后回归：今日页与常看、首屏）：每条一个自动测试。
 * 组件测试真的渲染今日页，fetch 接到服务器同一个处理函数，读页面上的字。资料全是虚构的。
 */
import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { jiesuOf } from '../server/today-extra';
import { leafTags, yiNone } from '../src/domain/plain';
import { EVENT_LIST, HIDDEN_EVENTS } from '../src/domain/almanacShared';
import { chongLine, todayShare, todayShareText, yiBody } from '../src/domain/share';
import { zhengOf } from '../src/domain/leafExplain';
import type { Jia } from '../src/services/jia';
import { chongSay, noChongWho } from '../src/ui/common';
import { TodayView } from '../src/ui/TodayView';

let member = true;
let down = false;
function server() {
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    if (down) throw new TypeError('Failed to fetch');
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest(
      { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
      { supabaseUrl: '', supabaseAnonKey: '', member: async () => member },
    );
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
}
const put = (jia: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
async function page(d: string, opts: { jia?: Jia; often?: string[]; hour?: number } = {}) {
  if (opts.jia) put(opts.jia);
  if (opts.often) localStorage.setItem('huangli.often', JSON.stringify(opts.often));
  const [y, m, dd] = d.split('-').map(Number);
  vi.setSystemTime(new Date(y, m - 1, dd, opts.hour ?? 10, 0));
  const r = render(<TodayView date={d} onDate={() => {}} onPick={() => {}} member free={false} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-sum')).not.toBeNull(), { timeout: 5000 });
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 5000 });
  return r;
}
const txt = (r: { container: HTMLElement }, sel: string) => [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | ');
const count = (t: string, s: string) => t.split(s).length - 1;

beforeEach(() => {
  localStorage.clear();
  down = false;
  member = true;
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-11T10:00:00+08:00'));
  server();
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

// 虚构的「我家」（照回归组复现用的几套）
const KIDS: Jia = { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] };
const LI: Jia = { birth: '1992-05-20', nanName: '李建国', nvName: '王丽', nvBirth: '1994-03-08', lead: '丈夫', shan: '子', places: [{ name: '新房', shan: '酉', newHome: true }], kids: [{ name: '李小宝', birth: '2026-11-12', sex: '男', time: '08:30' }], elders: [{ name: '爷爷', year: 1964 }, { name: '奶奶', year: 1966 }], name: '我们家' };
const W5: Jia = { name: '我們家', birth: '1994-09-02', nvBirth: '1996-04-18', lead: '妻子', shan: '子', kids: [{ name: '小希', birth: '2026-11-29', sex: '女' }], elders: [{ name: '奶奶', year: 1964 }] };
const CAI: Jia = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15', elders: [{ name: '妈妈', year: 1960 }], kids: [{ name: '二宝（未出生）', birth: '2027-03-01' }], pregnant: true };
const LIANG: Jia = { name: '我们俩', engaged: true, nanName: '阿杰', nvName: 'Amy', birth: '1995-03-12', nvBirth: '1997-06-18', lead: '妻子', elders: [{ name: '妈妈', year: 1968 }], noHouse: true };
const FIVE = ['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi'];

describe('A01a、A04、B1-01：冲家里人一人一种说法、不重复', () => {
  it('不主事的正冲只作提醒；属相相冲当天留意即可；不叠「要去的可以另挑」', () => {
    expect(chongSay([{ name: '奶奶', zheng: false }], '鼠', '这天', ['奶奶'])).toBe('这天冲奶奶（属鼠）：不是正冲，当天留意即可');
    expect(chongSay([{ name: '王丽', zheng: true, gz: '甲戌' }], '狗', '这天', ['王丽'])).toBe('这天正冲王丽（甲戌年生，属狗）：当天留意即可'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
    // 今日页主事的人正冲说清避开什么
    expect(chongSay([{ name: '妻子', zheng: true, gz: '丙子' }], '鼠', '这天', [], true)).toBe('这天正冲妻子（丙子年生，属鼠）：妻子主事的大事另挑日子'); // 第八轮三 A3：今日页和属相相冲（F21）同一种说法
    const two = chongSay([{ name: '婆婆', zheng: true, gz: '庚戌' }, { name: '姐夫', zheng: false }], '狗', '今天', ['婆婆']);
    expect(two).toBe('今天正冲婆婆（庚戌年生，属狗）：当天留意即可；也冲姐夫（属狗）：姐夫主事的事这天不太合适'); // 第八轮 F21；第八轮 R5：不说「X不主事」：主事的人属相相冲照样降等
    for (const s of [two, chongLine('甲申', { names: ['奶奶'], zheng: ['奶奶'] }), chongLine('甲子', { names: ['婆婆'] }), chongLine('甲子', { names: ['婆婆'], zheng: [] })]) {
      expect(s).not.toMatch(/可以另挑/);
      expect(s).not.toMatch(/最要避开[^；]*只作提醒/);
    }
  });
  it('首屏：带孩子长辈 12/22 冲奶奶一句不再折三行（不说两遍「只作提醒」「留意」）', async () => {
    const r = await page('2026-12-22', { jia: KIDS });
    const t = txt(r, '.leaf-chong-top');
    expect(t).toMatch(/今天冲奶奶（属鼠，碰上午日，子午相冲）：不是正冲，当天留意即可。/); // 第十一轮 r09-4、r39-3：为什么冲免费也说；太岁整年一样，收进按钮
    expect(t).not.toMatch(/不主事|另挑/);
    // 第十轮回归：冲到人时太岁、胎神收成一行，点开才列（首屏四样优先）；A24 的说法点开后照旧
    expect(t).toMatch(/今年太岁 ›/);
    fireEvent.click(r.container.querySelector('.leaf-chong-more')!);
    expect(txt(r, '.leaf-chong-top')).toMatch(/今年是你的本命年，奶奶冲太岁/); // A24
  });
  it('A04 k18：李建国一家 12/20 正冲王丽（以丈夫为主）——今日页和选日子同一轻重', async () => {
    const r = await page('2026-12-20', { jia: LI });
    const t = txt(r, '.leaf-chong-top');
    expect(t).toMatch(/正冲王丽（属狗，甲戌年生的，跟戊辰日正好顶着）：王丽自己去办的大事另挑，家里以李建国为主的事照常/); // 第八轮 D6（k1）：夫妻另一位不说「不主事」；第九轮 D2（x5-T2）：先说冲的这位自己的大事另挑
    expect(t).not.toMatch(/王丽[^；]*古书说最要避开/);
  });
  it('A04 w5：以妻子为主，12/20 正冲丈夫只提醒；12/22 正冲妻子说清避开什么', async () => {
    let r = await page('2026-12-20', { jia: W5 });
    expect(txt(r, '.leaf-chong-top')).toMatch(/正冲丈夫（属狗，甲戌年生的，跟戊辰日正好顶着）：丈夫自己去办的大事另挑，家里以妻子为主的事照常/); // 第八轮 D6；第九轮 D2（x5-T2）
    r.unmount();
    r = await page('2026-12-22', { jia: W5 });
    expect(txt(r, '.leaf-chong-top')).toMatch(/冲妻子（属鼠），平常过日子没影响。/); // 十七轮 r08-N3：先写看得懂的，为什么冲点一下就有
    fireEvent.click(r.container.querySelector('.leaf-chong-more')!);
    expect(txt(r, '.leaf-chong-top')).toMatch(/属鼠，丙子年生的，跟庚午日正好顶着，叫正冲/);
    await waitFor(() => expect(txt(r, '.leaf-sum')).toMatch(/宝宝/), { timeout: 8000 }); // D-0042 第二节第 3 条：孩子没满月，头一句按月子说；冲谁在下面那行说
  });
});

describe('A01、A02、A03、A25：常看一排', () => {
  it('满月前写哪天满月（第十轮复测 p15-N1），满月后 30 天内标等级，过了不再自动挂', async () => {
    let r = await page('2026-12-12', { jia: KIDS });
    const first = () => r.container.querySelector('.today-hero .today-quick > div > button');
    expect(first()?.textContent).toBe('满月19日起');
    expect(first()?.getAttribute('aria-description')).toMatch(/还没满月（满月是12月19日）/);
    r.unmount();
    r = await page('2026-12-22', { jia: KIDS });
    expect(first()?.getAttribute('aria-description')).toMatch(/^满月酒：今天按这件事合看是(上吉|次吉|平|凶|大凶)/); // 第十轮 p28-1：几件都不宜的日子格子写最近能挑的日子
    r.unmount();
    r = await page('2027-02-06', { jia: KIDS });
    expect(txt(r, '.today-hero button.is-often')).not.toMatch(/满月/);
  });
  it('常看已满 5 件不再多挂一颗；自动挂的「满月」能在「换」里去掉，加选里不再有「+ 满月」', async () => {
    let r = await page('2026-12-22', { jia: KIDS, often: FIVE });
    expect(r.container.querySelectorAll('.today-hero :is(button.is-often, .today-often-tip > button)')).toHaveLength(5); // 第十一轮 r01-12：日子定了的单独一行
    r.unmount();
    localStorage.removeItem('huangli.often');
    r = await page('2026-12-22', { jia: KIDS });
    fireEvent.click(r.container.querySelector('.today-often-edit')!);
    expect(txt(r, '.today-often-pick')).not.toMatch(/\+ 满月/);
    fireEvent.click([...r.container.querySelectorAll('.today-often-pick button')].find((b) => b.textContent === '满月 ×')!);
    await waitFor(() => expect(txt(r, '.today-hero button.is-often')).not.toMatch(/满月/));
  });
  it('A25：常看的出行写「出远门」，签约交易写「签约」', async () => {
    const r = await page('2026-12-11');
    expect(txt(r, '.today-hero button.is-often')).toMatch(/出远门.*签约/);
  });
  it('A01b：冲到夫妻一位的提醒一行说完', async () => {
    const SIS: Jia = { name: '姐姐家', nanName: '姐夫', nvName: '姐姐', birth: '1994-08-08', nvBirth: '1996-03-03', lead: '妻子', kids: [{ name: '宝宝', birth: '2026-11-20' }], elders: [{ name: '婆婆', year: 1970 }], pregnant: true };
    const r = await page('2026-12-22', { jia: SIS });
    await waitFor(() => expect(txt(r, '.today-often-tip')).toMatch(/上面按一般人算；姐姐去办的，点进去选姐姐。/) /* 第九轮 RF5：出行、签约也选为谁办 */ /* 第八轮 D1；第九轮 D2（k1-T1、z7-T4）：冲谁总评下已说，这里只说点哪件、选谁 */);
    expect(txt(r, '.today-often-tip')).not.toMatch(/现在(标的)?是通用等级/);
  });
});

describe('A26：断网一句', () => {
  it('黄历本身没取到时，常看下不再另说「网络断了」', async () => {
    down = true;
    vi.setSystemTime(new Date(2026, 11, 20, 10, 0));
    const r = render(<TodayView date="2026-12-20" onDate={() => {}} onPick={() => {}} member free={false} />);
    await waitFor(() => expect(r.container.textContent).toMatch(/网络断了/), { timeout: 5000 });
    await new Promise((ok) => setTimeout(ok, 300));
    expect(count(r.container.textContent ?? '', '网络断了')).toBe(1);
  });
});

describe('A05：宜栏下一件事只说一遍、件数一致', () => {
  it('k14「我们俩」12/11：合成一句后不再另说「对谁不太合适」，按我家另算不再列、不再数宜栏那几项', async () => {
    const r = await page('2026-12-11', { jia: LIANG });
    await waitFor(() => expect(txt(r, '.leaf-mine')).toMatch(/对我们俩来说/) /* 第九轮 D5：套名不带引号 */, { timeout: 5000 });
    // 宜栏件数等「按我家另算」之后才出来（负载高时偶尔晚一拍），先等它
    // 2026-12-16 创始人「两处都改」「没动的都必须处理好」：宜栏按我家只列吉的；通用宜里拿掉的在「按我家另算」一句点名，不另起一句
    await waitFor(() => expect(txt(r, '.leaf-mine')).toMatch(/不太适合：[^。]*等 \d+ 项/), { timeout: 5000 });
    expect(txt(r, '.leaf-yiji .is-yi')).not.toMatch(/合看：/);
    expect(txt(r, '.leaf-yiji')).not.toMatch(/通用的宜里还有|老黄历这天还写着/);
    expect(txt(r, '.leaf-mine')).not.toMatch(/上面的宜里，/);
    expect(txt(r, '.leaf-mine').match(/不太适合/g)).toHaveLength(1);
  });
});

describe('A06、A28、A10：标签与宜栏空时的说法', () => {
  it('A06：黑道日又逢危日合成一块，不再「不碍事」「凡事小心」并排', () => {
    const t = leafTags({ huangHei: '黑道', jianchu: '危', yi: ['祭祀拜神'], ji: [] });
    expect(t).toEqual([{ text: '黑道日、危日：大事另挑', good: null }]); // 第三十三批 r26h：原来 18 个字，月历按钮被挤得只剩图标；宜哪几件下面就列着
    expect(leafTags({ huangHei: '黑道', jianchu: '闭', yi: ['签约交易'], ji: [] })[0].text).toBe('黑道日、闭日'); // 首句说签约可以，牌子不叫他另挑（r31j-2）
    expect(leafTags({ huangHei: '黑道', jianchu: '定', yi: ['祭祀拜神'], ji: [] })[0].text).toBe('黑道日、定日：宜的几件照办'); // 第八轮 D9（x16）：两枚合成一枚
  });
  it('A28：宜 5 项、忌 33 项的黄道日也是「宜少忌多」，不挂「吉利」', () => {
    const labels = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id)).map((e) => e.label);
    const tags = leafTags({ huangHei: '黄道', jianchu: '定', yi: labels.slice(0, 5), ji: labels.slice(5, 38) });
    expect(tags[0].text).not.toMatch(/吉利/);
  });
  it('A10：月忌、诸事不宜的日子宜栏空同一句开头', () => {
    for (const ji of [['月忌日'], ['诸事不宜'], []]) for (const tiers of [undefined, { titou: '凶' } as Record<string, string>]) expect(yiNone(ji, tiers)).toMatch(/^没有特别宜办的大事/);
  });
});

describe('A13、A14、A15、A18、A23：分享和页面同一句', () => {
  const base = { date: '2027-02-06', lunarLabel: '正月初一', ganzhi: '己未', huangHei: '黄道', chong: '牛', chongGanzhi: '癸丑', sha: '西' };
  it('A18：冲煞写天克地冲的那几个生年（和页面冲煞栏一样）', () => {
    expect(zhengOf('己未')).toEqual(['乙丑', '癸丑']);
    expect(todayShare({ ...base, yi: [], ji: [] }).chongsha).toBe('冲牛（乙丑、癸丑正冲），煞西');
  });
  it('A13、A14：节日页面第一句（春节出远门改天、冬至做冬）进分享', () => {
    expect(todayShareText({ ...base, festival: '春节', yi: ['祭祀拜神'], ji: ['诸事不宜'] })).toMatch(/\n大年初一：拜年、派红包/); // 1b27881e：除夕到初三和今日页首句同一句（原断言是节俗那句「春节：……出远门最好改天」，页面已换）
    expect(todayShare({ ...base, date: '2026-12-22', lunarLabel: '冬月十四', jieqi: '冬至', yi: ['祭祀拜神'], ji: [] }).summary).toMatch(/^冬至：做冬、拜祖先/);
  });
  it('A15：宜栏那几件按各件事合看都不算吉，分享照列并注明，不写成「没有特别宜办的大事」', () => {
    // 2026-12-16「没动的都必须处理好」：宜里只列吉的，「平」的也不列
    expect(yiBody(todayShare({ ...base, yi: ['祈福还愿'], ji: [], tiers: { qifu: '平' } }))).toBe('上班、上学、平常出门'); // 第 33 批第 11 组：没有宜的事，写平常能做的
    // 2026-12-16：合看是凶的不算进宜
    expect(yiBody(todayShare({ ...base, yi: ['祈福还愿'], ji: [], tiers: { qifu: '凶' } }))).toBe('上班、上学、平常出门');
  });
  it('A23：不看房子的，分享不说「房子朝向调过」', () => {
    expect(todayShare({ ...base, yi: [], ji: [] }, undefined, undefined, true, undefined, { noHouse: true }).mine).toBe('这里的宜忌按我家的出生年调过，和别人手机上看到的可能不一样');
  });
});

describe('A08、A16、A17', () => {
  it('A08：一个人的套带了家里人，写「蔡小姐和家里人」，不写「蔡小姐的人」', () => {
    expect(noChongWho(CAI)).toBe('蔡小姐和家里人');
  });
  it('A16：腊月廿三北方小年、圣诞节都有节俗一句', () => {
    expect(jiesuOf('2027-01-30').map(([n]) => n)).toContain('北方小年');
    expect(jiesuOf('2026-12-25').map(([n]) => n)).toContain('圣诞节');
  });
  it('A17：正月初三赤狗日只在第一件喜事后提醒一次', async () => {
    const r = await page('2027-02-08');
    expect(count(txt(r, '.leaf-yiji .is-yi'), '赤狗日闽台俗忌办喜事')).toBe(1);
  });
});

describe('A07：半夜', () => {
  it('刚打开也说得通，并说「明天」是哪天', async () => {
    const r = await page('2026-12-12', { hour: 0 });
    expect(txt(r, '.today-night')).toBe('已过半夜：今天是12月12日，明天是12月13日。');
  });
});
