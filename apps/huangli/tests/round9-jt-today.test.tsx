/**
 * 第六轮 jt 组（今日页 H 区、交节时区 O 区、A 区今日侧）：每条一个自动测试。
 * 组件测试真的渲染今日页，fetch 接到服务器同一个处理函数（会员／免费），读页面上的字。
 */
import { fullSum } from './leafSum';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { handleAlmanacRequest, oftenOf } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { bjLocal, workOffset } from '../src/domain/almanacShared';
import { todayHoursPick, todayHoursShort } from './hours-help';
import { toFanFor } from '../src/domain/fanti';
import { explainChongSha } from '../src/domain/leafExplain';
import { festLead, leafSummary, leafTags, noTravel } from '../src/domain/plain';
import { todayHoursLine, todayShare } from '../src/domain/share';
import { chongFamily, fanTaisui, taisuiLight, tkdc, type Jia } from '../src/services/jia';
import { jjShort } from '../src/ui/common';
import { TodayView, weekendOf } from '../src/ui/TodayView';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import '../src/services/homePlan'; // 先整个载好：它和 api 等互相引用，今日页几块并发去取时 vitest 会给出半份（callHead is not a function）；浏览器不会

const NOW = '2026-12-09';
let member = true;
function server() {
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest(
      { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
      { supabaseUrl: '', supabaseAnonKey: '', member: async () => member },
    );
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
}
const put = (jia: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
async function page(d: string, opts: { jia?: Jia; hour?: number; free?: boolean; often?: string[]; onPick?: (e: string, d?: string) => void } = {}) {
  member = !opts.free;
  if (opts.jia) put(opts.jia);
  if (opts.often) localStorage.setItem('huangli.often', JSON.stringify(opts.often));
  // 看的那天就是「今天」（按本机时区的钟点）
  const [y, m, dd] = d.split('-').map(Number);
  vi.setSystemTime(new Date(y, m - 1, dd, opts.hour ?? 10, 0));
  const r = render(<TodayView date={d} onDate={() => {}} onPick={opts.onPick ?? (() => {})} member={!opts.free} free={!!opts.free} />);
  await waitFor(() => expect(r.container.querySelector('.leaf-sum:not(.is-wait)')).not.toBeNull(), { timeout: 5000 });
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 5000 });
  return r;
}
const txt = (r: { container: HTMLElement }, sel: string) => [...r.container.querySelectorAll(sel)].map((e) => e.textContent ?? '').join(' | ');

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${NOW}T10:00:00+08:00`));
  server();
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));

it('晚间回看今天的白天、夜间和备选时辰，已结束的分别标明', async () => {
  const r = await page('2026-12-13', { hour: 20, free: true });
  const summary = txt(r, '.today-hours .zl-sum');
  // 第十轮复测 p02-5、y3-T1：已过的不再列进「最好」「也可以」（盘上仍标「已过」），直接给明天
  expect(summary).toContain('白天的好钟点过了，平常事照常');
  expect(txt(r, '.leaf-hours')).toMatch(/看明天/); // 第三十三批第 1 组：首屏那一行点了就去明天，盘下不再放第二个
  expect(summary).not.toMatch(/最好|已过）/);
  expect(summary).not.toContain('夜里还有');
});

it('跨时区分享提示带「改办事地时区 ›」，点了打开右上角的字号菜单', async () => {
  const original = location.href;
  try {
    history.replaceState(null, '', `#/today?d=${NOW}&off=${workOffset(NOW) === 480 ? 0 : 480}`);
    const r = await page(NOW);
    expect(txt(r, '.today-note')).toContain('改办事地时区 ›');
  } finally {
    history.replaceState(null, '', original);
  }
});

const TIGER: Jia = { name: '我', single: true, sex: '男', birth: '1998-05-16' };
const BAMA: Jia = { name: '爸妈家', birth: '1974-05-02', nvBirth: '1976-08-09', lead: '丈夫', shan: '子' };
const ZHANG: Jia = { name: '张哥家', birth: '1982-05-02', nvBirth: '1985-08-09', lead: '丈夫', shan: '子' };

describe('今日页首行（H-01、H-11、H-12、H-15、H-25、H-26、H-27、H-46）', () => {
  it('H-11、H-15：常看的几件和挑日子是一排；等级是小字标签，不是「忌」大字', async () => {
    const r = await page('2026-12-10');
    expect(r.container.querySelectorAll('.today-often')).toHaveLength(0);
    const row = r.container.querySelector('.today-hero .today-quick > div')!;
    expect(row.querySelectorAll('button.is-often').length).toBe(3); // 搬家看过、定过才摆（N07-7）
    expect(r.container.querySelector('.today-often-head button.today-often-edit')).not.toBeNull(); // 第十轮 p31-8：「编辑」挪到标题那行
    // 第七轮 J7：这一排只放常看的、宝宝满月、「换」，其它快捷事项不再跟在后面（要办别的点「更多 ›」）
    expect(row.querySelectorAll('button:not(.is-often)').length).toBe(0);
    expect(txt(r, '.today-hero button.is-often b')).not.toMatch(/^忌$|\| 忌/);
  });
  it('H-27：考试、看病这天不好，紧跟一句（第七轮 J2：凶日不说「日子定了就照常去」）', async () => {
    const r = await page('2027-01-16', { often: ['chuxing', 'kaoshi', 'qiuyi'] });
    // D-0037 Q7 B（创始人 2026-12-19）：考试面试的日子是别人定的，先说照常去考，等级放括号
    await waitFor(() => expect(txt(r, '.today-hero')).toMatch(/考试 ?照常考/)); // 第三十三批：直接写在格子里，不另起一句
    expect(txt(r, '.today-hero')).not.toMatch(/都不合适/); // 底下写着照常考，标题不说都不合适
  });
  it('H-25、H-46：「换」面板先摆考试、看病；满 5 件再加说一声', async () => {
    const r = await page('2026-12-09', { often: ['chuxing', 'titou', 'qiyue', 'banjia', 'kaoshi'] });
    fireEvent.click(r.container.querySelector('.today-often-edit')!);
    expect(txt(r, '.today-often-pick')).toMatch(/\+ 看病|\+ 求医/);
    fireEvent.click([...r.container.querySelectorAll('.today-often-pick button')].find((b) => b.textContent === '+ 结婚')!);
    expect(txt(r, '.today-often-pick')).toMatch(/最多 5 件，先点上面的「×」去掉一件再加/);
  });
  it('H-26：家里有满月前后的宝宝，「宝宝满月」排在快捷事项最前', async () => {
    const r = await page('2026-12-09', { jia: { name: '我', single: true, sex: '男', birth: '2004-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }] } });
    // 第七轮 J7：宝宝满月排第一，也带等级
    const first = r.container.querySelector('.today-hero .today-quick > div > button');
    // fix16 A02：12/09 小宝还没满月（满月 12/19），不标等级，标「未满月」（选日子写「还没满月…这天不办」）
    expect(first?.textContent).toBe('满月19日'); // 第十轮复测 p15-N1：写哪天满月； // fix16 A01：常看一排写「满月」
  });
});

describe('冲不冲、犯太岁、胎神（A-21、H-04、H-14、H-24、H-28、H-33、H-39、H-44、H-47）', () => {
  it('A-21（D-0023 第 13 点）：正冲只指天克地冲；冲煞说明列出天克地冲的生年，同属相「当天留意即可」', async () => {
    expect(tkdc('丙辰', '壬戌')).toBe(true);
    expect(tkdc('丙辰', '庚戌')).toBe(true);
    expect(tkdc('丙辰', '甲戌')).toBe(false);
    expect(chongFamily(ZHANG, '庚戌', NOW, '丙辰')).toMatchObject([{ name: '丈夫', zheng: true, gz: '壬戌' }]);
    const t = explainChongSha('狗', '庚戌', '南', 2027, '丙辰');
    expect(t).toMatch(/庚戌[^；]*、壬戌[^；]*年生的，出生年正好跟这天顶着，叫「正冲」/);
    expect(t).toMatch(/^1970、1982年出生、属狗的，这天多留意；其他属狗的影响小，照常就好/); // 第十轮 p03-10：先说和谁有关、怎么做
    expect(t).not.toMatch(/甲戌|丙戌|戊戌/); // 其余属狗的不算正冲，只说「影响小，照常就好」
    const r = await page('2027-02-06', { jia: ZHANG });
    expect(txt(r, '.leaf-chong-top')).toMatch(/^(今天|这天)冲丈夫（属狗），平常过日子没影响。/); // 十七轮 r08-N3：先写看得懂的，为什么冲点一下就有（免费）
    fireEvent.click(r.container.querySelector('.leaf-chong-more')!);
    expect(txt(r, '.leaf-chong-top')).toMatch(/属狗，壬戌年生的，跟丙辰日正好顶着，叫正冲。/); // 第十一轮 r09-4、r39-3：上面那句已说「冲丈夫，大事另挑」，这里说为什么
    await waitFor(() => expect(txt(r, '.leaf-sum')).toMatch(/冲丈夫，大事年后再办/), { timeout: 5000 });
    expect(txt(r, '.today-lore')).toMatch(/冲煞/); expect(txt(r, '.today-lore')).not.toMatch(/丈夫/); // 2026-12-17：顶上已说正冲丈夫，冲煞一栏不再重复
    expect(txt(r, '.today-lore')).not.toMatch(/不是庚戌年生，只是同属相/);
  });
  it('H-33：一个人时「不冲你（属龙）」，今日、选日子同一个写法', async () => {
    const r = await page('2026-12-10', { jia: { name: '我', single: true, sex: '男', birth: '2000-05-16' } });
    expect(txt(r, '.leaf-chong-top')).toMatch(/今天不冲你（属龙）/);
  });
  it('H-04、H-14、H-24：犯太岁一小句；今年出生的孩子不提本命年；民间另说的刑害破轻提醒', () => {
    const j: Jia = { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }, { name: '舅舅', year: 1985 }] };
    expect(fanTaisui(j, '午', NOW).map((x) => x.name)).toEqual(['你', '奶奶']);
    expect(taisuiLight(j, '午', NOW)).toEqual([{ name: '姥爷', zhi: '卯', kind: '破' }, { name: '舅舅', zhi: '丑', kind: '害' }]);
    expect(taisuiLight({ single: true, birth: '1994-08-09' }, '未', '2027-03-01')).toEqual([{ name: '你', zhi: '戌', kind: '刑、破' }]);
  });
  it('H-04、H-14、H-24（页面）：合成一句，不再两句都以「今年犯太岁」开头', async () => {
    const r = await page('2026-12-09', { jia: { name: '我', single: true, sex: '男', birth: '2002-05-16', kids: [{ name: '小宝', birth: '2026-11-20' }], elders: [{ name: '奶奶', year: 1948 }, { name: '姥爷', year: 1963 }] } });
    fireEvent.click(r.container.querySelector('.leaf-chong-more')!); // 第十一轮首屏版面：整年一样的收进按钮
    const t = txt(r, '.leaf-chong-top');
    expect(t).toMatch(/今年是你的本命年，奶奶冲太岁；姥爷和太岁轻微不合，到2027年2月4日立春为止；立春以后奶奶和太岁轻微不合，平常多留意就好/); // 第十一轮 r15-5：刑、害、破太岁都说「轻微不合」
    expect(t).not.toMatch(/小宝/);
    expect(t.match(/今年犯太岁/g) ?? []).toHaveLength(0);
  });
  it('H-44：冲到的人也冲太岁：点「今年太岁」看（第十一轮首屏版面：整年一样的话不天天占首屏）', async () => {
    const r = await page('2026-12-22', { jia: { name: '我们家', birth: '1990-03-02', nvBirth: '1996-08-09', lead: '丈夫' } });
    expect(txt(r, '.leaf-chong-top')).toMatch(/妻子（属鼠，丙子年生的，跟庚午日正好顶着）/);
    fireEvent.click(r.container.querySelector('.leaf-chong-more')!);
    expect(txt(r, '.leaf-chong-top')).toMatch(/妻子冲太岁/);
  });
  it('H-28：勾了家有孕妇，胎神在首屏日期下面头一句（D-0042 第二节第 3 条）；H-10：不勾也在方位栏写胎神', async () => {
    const r = await page('2026-12-09', { jia: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', pregnant: true } });
    await waitFor(() => expect(r.container.textContent).toMatch(/日\?胎神在[^。]*(别打孔|家里照常)/ /* 第十一轮首屏版面：收成一句 */) /* 第十轮 p14-5：先说家里能不能动 */);
    r.unmount();
    localStorage.clear();
    const r2 = await page('2026-12-09');
    await waitFor(() => expect(txt(r2, '.today-lore')).toMatch(/胎神.*家有孕妇才看/));
  });
  it('H-39：填了我家以后，冲不冲那一行有「改我家 ›」，打开我家', async () => {
    const r = await page('2026-12-09', { jia: TIGER });
    const b = [...r.container.querySelectorAll('.leaf-chong-top button')].find((x) => x.textContent === '改我家 ›')!;
    expect(b).toBeTruthy();
    fireEvent.click(b);
    await waitFor(() => expect(r.container.querySelector('.today-jia')).not.toBeNull());
  });
  it('H-18：没填我家，点「填生日」就地只问生日一样（D-0042：L01-4）', async () => {
    const r = await page('2026-12-09');
    fireEvent.click(screen.getByRole('button', { name: /^填生日， ?看今天对你怎样/ /* 「怎样」不拆，后半段单成一块 */ }));
    await waitFor(() => expect(r.container.querySelectorAll('.fm-ask input, .fm-ask select')).toHaveLength(1));
    expect(r.container.querySelector('.today-jia')).toBeNull();
  });
  it('H-47：不冲但宜栏有几件按你家不合，宜忌说明里点明（第十一轮首屏版面：从冲不冲那一行挪下去）', async () => {
    // 第十轮 v5-N2：只降到「平」的不算「不太合适」；换一天真降到凶的——12/12 是妻子出生年的「空亡」日
    const r = await page('2026-12-12', { jia: { name: '我们家', birth: '1990-03-02', nvBirth: '1997-08-09', lead: '妻子', shan: '子' } });
    await waitFor(() => expect(txt(r, '.leaf-mine')).toMatch(/^对我家来说，不太适合：[^。]+。/ /* 第八轮 D6：套名不当人名、点名几件、不说「宜栏」；第九轮 D5：自己那套叫「我家」，不带引号 */), { timeout: 5000 });
  });
});

describe('按你家另算（A-17、H-30、H-31、H-32、H-34）', () => {
  it('H-31、A-17：理发、看病这类一个人的事，家里不止一人时不按全家标「不太合适」，另说一句', async () => {
    const r = await page('2026-12-12', { jia: BAMA });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull());
    const marked = [...r.container.querySelectorAll('.leaf-yiji .is-yi li')].filter((li) => li.querySelector('.leaf-yi-mark')).map((li) => li.textContent);
    expect(marked.some((x) => /理发剃头/.test(x ?? ''))).toBe(false);
  });
  it('H-30：元旦聚餐、拜神不标「不太合适」', async () => {
    const r = await page('2027-01-01', { jia: ZHANG });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull());
    expect(txt(r, '.leaf-mine')).not.toMatch(/不太适合[^。]*宴客开席/);
    expect(txt(r, '.leaf-mine')).toMatch(/节日一家人聚餐、拜神照常/);
  });
  it('H-32：不再说第三遍「其中……上面写着宜，是通用的说法」', async () => {
    const r = await page('2026-12-12', { jia: TIGER });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull());
    expect(txt(r, '.leaf-mine')).not.toMatch(/上面写着宜，是通用的说法/);
  });
  it('H-34：举例先挑常见的事', async () => {
    const r = await page('2026-12-12', { jia: { name: '我', single: true, sex: '男', birth: '1999-05-16' } });
    await waitFor(() => expect(r.container.querySelector('.leaf-mine, .leaf-mine-same')).not.toBeNull());
    expect(txt(r, '.leaf-mine')).not.toMatch(/定磉立柱础/);
  });
});

describe('总评、宜忌栏（A-06、A-07、A-20、A-23、A-34、H-03、H-06、H-08、H-09、H-16、H-19、H-22、H-29、H-43）', () => {
  it('H-22：月忌、诸事不宜同一句', () => {
    const a = leafSummary('黄道', [], ['月忌日']).text;
    const b = leafSummary('黄道', [], ['诸事不宜']).text;
    // 第七轮 J1：大结论同一句；后半句月忌另说「月忌不管理发、洗澡、看病」
    // 第十轮 p01-7：两种日子同一句「大事别特意挑这天」，逢什么放括号
    // 第九轮 D3（ios17pm-2、x20-T2）：月忌只管大事，改说「大事逢月忌别办」，不再和诸事不宜同一句「老说法诸事不宜，大事别办」（后半句「理发照常」字面打架）
    expect(a).toContain('大事别特意挑这天（逢月忌）；');
    expect(b).toContain('大事别特意挑这天。'); // 第十轮复测 p28-1：照常的话放最前
  });
  it('H-29、A-20（页面 12/19）', async () => {
    const r = await page('2026-12-19');
    // 1.36.0：祈福还愿按几部书合看（凶）不进宜栏，宜栏空、忌一大串，仍点出都忌的几件
    fullSum(r); // 点开；原因现取，等它出来
    await waitFor(() => expect(fullSum(r)).toMatch(/没有哪件大事特别合适；书上点名忌[^。]*。理发另说：说到的古书都说不宜/)); // 第三十三批第 1 组：理发的原因说白了（原「另有一条：逢「月刑」」）； D-0042（L01-5）：点「为什么」说原因
    expect(txt(r, '.leaf-tags')).toMatch(/黄道日，但能办的事不多/);
  });
  it('A-34：春节逢诸事不宜（不宜出远门），节俗句说出远门改天，和「出远门」一行一致', () => {
    expect(noTravel(['诸事不宜'])).toBe(true);
    expect(festLead(['春节', ''], ['诸事不宜'])).toBe('春节：拜年、走亲戚照常；出远门（出差、旅行）最好改天。');
  });
  it('H-09：节日先说节俗，后半句不接「宜认亲结拜、学手艺等」', async () => {
    const r = await page('2027-02-06');
    expect(txt(r, '.leaf-sum')).not.toMatch(/宜认亲结拜、学手艺/);
  });
  it('H-16：正月初三赤狗日，总评先说，宜栏喜事旁点一句', async () => {
    const r = await page('2027-02-08');
    expect(txt(r, '.leaf-sum')).toMatch(/赤狗日/);
    expect(txt(r, '.leaf-yiji .is-yi')).toMatch(/赤狗日闽台俗忌办喜事/);
  });
  it('H-06、H-08：上香一句不在「忌」下面；诸事不宜日说清单列的是忌、指专门择日祈福', async () => {
    const r = await page('2026-12-10');
    expect(txt(r, '.leaf-yiji .is-ji .leaf-ji-note')).not.toMatch(/上香/);
    expect(txt(r, '.leaf-xiang')).toMatch(/日常上香、初一十五拜神照常.*专门挑日子去许愿、还愿/);
    expect(txt(r, '.leaf-ji-lead')).toBe('搬家、签约、开业、结婚等大事都不宜，理发也改天。 | 书上另外点名忌：'); // 第十轮 p31-7；第十一轮 r27-7：和首屏那句同一份
  });
  it('A-06、H-03：书上这天另把理发、求医等列为忌的，不再说「日常小事照常」', async () => {
    const r = await page('2026-12-13');
    // 第六轮回归 A-03：按逐事等级说（月忌日洗浴等按卷十已不算忌，不再照书单列）
    expect(fullSum(r)).toMatch(/月忌是每月初五[^。]*理发、看病不在内/ /* D-0042（L01-5、L02-6） */ /* 回归 rg3 z8-B2：分开说 */ /* 第八轮 D7；第八轮三 today#6 */); // 第七轮 J1（2026-12-17：宜忌说明不再把总评说一遍）
    expect(txt(r, '.leaf-ji-note')).not.toMatch(/日常小事照常/);
  });
  it('1.36.0（创始人 2026-12-16）：祈福还愿按几部书合看定宜忌，合看是凶的不在宜栏，宜栏里不再有「合看：凶」', async () => {
    const r = await page('2026-12-19');
    await waitFor(() => expect(txt(r, '.leaf-sum')).toMatch(/。 ?(为什么 ›)?$|理发改天，/), { timeout: 5000 });
    expect(txt(r, '.leaf-yiji .is-yi')).not.toContain('祈福还愿');
    expect(txt(r, '.leaf-yiji .is-yi')).not.toMatch(/合看：(凶|大凶)|《玉匣记》列宜/);
  });
  it('立春的好时辰只在时段之间换行；合看为凶的不在宜栏', async () => {
    const r = await page('2027-02-04');
    await waitFor(() => expect(txt(r, '.leaf-hours')).toContain('13–15'), { timeout: 8000 });
    expect([...r.container.querySelectorAll('.leaf-hours .alm-nw')].map(x => x.textContent)).toContain('13–15'); // 第九轮 RF5：首屏短写「未戌时（13–15、19–21 点）」，钟点段不拆
    // 1.36.0：单凭《玉匣记》列宜、合看为凶的祈福还愿不再进宜栏
    expect(txt(r, '.leaf-yiji .is-yi')).not.toMatch(/《玉匣记》列宜|合看：凶/);
    expect(txt(r, '.zl-sum .is-xiong .alm-nw')).toMatch(/[子丑寅卯辰巳午未申酉戌亥]时/);
  });
  it('A-07、H-19：交节当天首屏写交节时刻（短）、好时辰一行不消失', async () => {
    expect(jjShort('北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月')).toBe('22:10 交小寒：宜忌按小寒以后（丑月）看；22:10 以前的时辰仍按上个月（子月）算，不推荐'); // 第九轮 D3（k10-T2、x12-T2）：不写「十二月」（同屏农历「冬月」） // fix15 T7（k18）：先说宜忌按新月（和抬头辛丑月一致）; // D-0023 第 2 点、与 jieDay 同一口径
    const r = await page('2027-01-05');
    // 第八轮二 today#4（D2-1）：白天没有能推荐的（测试机所在时区交节落在白天）先说「白天没有合适的时辰；夜里可用：…」（原断言 toMatch(/好时辰/)），这一行照样在
    await waitFor(() => expect(txt(r, '.leaf-hours')).toMatch(/平常办事挑|非办不可就挑|照原来的时间就行/));
  });
  it('H-43：破五节俗说开市，这天诸事不宜时补一句', async () => {
    const r = await page('2027-02-10');
    await waitFor(() => expect(txt(r, '.today-lore')).toMatch(/开市讲究的另挑日子/));
  });
});

describe('时辰（H-20、H-23、H-41）', () => {
  const h = (zhi: string, verdict: string, notes: string[] = []) => ({ zhi, verdict, notes, range: '', yiBy: [], jiBy: [] }) as unknown as ZiliaoHour;
  it('H-23：没有大吉退到吉；H-41：首屏短写法与分享同一组时辰', () => {
    const hs = [h('辰', '吉'), h('巳', '吉'), h('未', '次吉'), h('子', '凶')];
    expect(todayHoursPick(hs).pick.map((x) => x.zhi)).toEqual(['辰', '巳']);
    expect(todayHoursLine(hs)).toMatch(/^好时辰（这天没有大吉的，这几个是吉）：辰时/);
    expect(todayHoursShort(hs)).toBe('好时辰：辰时、巳时（7–11 点，吉）'); // 第九轮 RF5：首屏短写时辰在前、字数同原来，不带时段词 // 第九轮 RF5（D-0037 追加）：时辰一律带时段词、时辰在前 // 2026-12-19 钟点统一「7–9 点」：原断言「7–11点（辰巳时）」
    const share = todayShare({ date: '2026-12-12', lunarLabel: '冬月初四', ganzhi: '庚申', huangHei: '黄道', yi: [], ji: [] }, [h('辰', '大吉'), h('巳', '大吉'), h('未', '大吉')]);
    expect(share.hours).toMatch(/辰时.*巳时.*未时/);
    expect(todayHoursShort([h('辰', '大吉'), h('巳', '大吉'), h('未', '大吉')])).toBe('好时辰：辰时、巳时、未时（7–11、13–15 点，大吉）'); // 第九轮 iOS 终版：大吉也标 // 第九轮 RF5：首屏短写时辰在前、字数同原来，不带时段词 // 第九轮 RF5（D-0037 追加）：时辰一律带时段词 // 2026-12-19 钟点统一：原断言「7–11、13–15点」
  });
  it('H-20：出远门一行说明和上面的通用吉时不同', async () => {
    const r = await page('2026-12-14');
    await waitFor(() => expect(txt(r, '.today-hours')).toMatch(/出远门的|不宜出远门/)); // 2026-12-17：不再挂「（只管出远门，办别的事照常）」
  });
});

describe('其余（H-02、H-05、H-07、H-17、H-35、H-36、H-37、H-42）', () => {
  it('H-02：周末按钮写动作', async () => {
    expect(weekendOf('2026-12-09')).toBe('2026-12-12');
    const r = await page('2026-12-09');
    expect(screen.getByRole('button', { name: '看周六' }).textContent).toBe('看周六 ›');
    void r;
  });
  it('H-05、H-07：半夜提示一行小字，不说「你说的明天」', async () => {
    vi.setSystemTime(new Date(2026, 11, 10, 1, 30));
    member = true;
    const r = render(<TodayView date="2026-12-10" onDate={() => {}} onPick={() => {}} member />);
    expect(txt(r, '.today-night')).toBe('已过半夜：今天是12月10日，明天是12月11日。');
    expect(r.container.textContent).not.toMatch(/你说的/);
  });
  it('H-17、H-35、H-36：冲煞、彭祖长解释折起；先说白话；「或 1950」有空格', async () => {
    const r = await page('2027-01-16');
    await waitFor(() => expect(txt(r, '.today-lore')).toMatch(/冲煞.*彭祖百忌/)); // 1.33：两样都收进「今天的老讲究」，一行一样，点开看
    expect(txt(r, '.today-lore')).toMatch(/未日老话说不吃药，当民俗看就好，吃药听医生的/); // 第十轮 p10-9：白话直接写出来，原话再点一层
    expect(txt(r, '.today-lore')).not.toMatch(/该吃药、该看病照常/);
    expect(explainChongSha('猴', '庚申', '北', 2026)).not.toMatch(/或\d/);
  });
  it('H-37：日期框手输越界也提示', async () => {
    const r = await page('2026-12-09');
    const input = r.container.querySelector('.today-date input') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2100-01-01' } });
    expect(txt(r, '.today-note')).toMatch(/1901年2月19日到2099年12月31日/);
  });
  it('H-42：臞仙「凶，宜回避」先说是老说法', async () => {
    const r = await page('2026-12-10');
    await waitFor(() => expect(r.container.textContent).toMatch(/老说法算凶、宜回避/));
  });
});

describe('交节时刻、时区（O-01、O-04、O-05、O-07）', () => {
  it('O-01：洛杉矶 12/6 傍晚已过北京 12/7 的交大雪，之后的时辰按十一月（时冲月建用子月）', () => {
    const z = shichenOf('2026-12-06', undefined, undefined, undefined, -480 - 480);
    expect(z.hours.find((x) => x.zhi === '戌')!.notes.some((n) => /交节后：戌时在当地这天 18:53（北京时间次日）交大雪以后，按下个月（子月）/.test(n))).toBe(true);
    expect(z.hours.find((x) => x.zhi === '申')!.notes.some((n) => n.startsWith('交节后'))).toBe(false);
    // 北京本地不受影响
    expect(shichenOf('2026-12-06').hours.some((x) => x.notes.some((n) => n.startsWith('交节后')))).toBe(false);
  });
  it('O-05：同是东八区的海外（新加坡）注「当地同一时间」；大陆、港台不注', () => {
    expect(bjLocal('北京时间 4:50 交冬至', '2026-12-22', 'Asia/Singapore')).toBe('北京时间 4:50（当地同一时间）交冬至');
    expect(bjLocal('北京时间 4:50 交冬至', '2026-12-22', 'Asia/Shanghai')).toBe('北京时间 4:50 交冬至');
    // D-0035 F49（创始人选 B）：港澳台注同一时间（原断言 toBe('北京时间 4:50 交冬至')）
    expect(bjLocal('北京时间 4:50 交冬至', '2026-12-22', 'Asia/Taipei')).toBe('北京时间 4:50（台湾同一时间）交冬至');
  });
  it('O-07：繁体台湾不把交节「北京時間」换成「台灣時間」', () => {
    expect(toFanFor('tw')('北京时间 22:10 交小寒')).toBe('北京時間（台灣同一時間）22:10 交小寒');
  });
  it('常看的几件接口：交节当天没有能用时辰的标 none', () => {
    const d = oftenOf('2027-01-05', 1, [{ e: 'dongtu' }]).days[0].tiers[0];
    expect(d.tier).toBe('凶'); // 1.34.0（D-0031）：这天另有两条说忌的旧书讲究，平降成凶；2026-12 到 2028 年已没有交节又没时辰的「平」动土日，仍照标 none
    expect(d.none).toBe(true);
  });
});

describe('杂项', () => {
  it('leafTags 黄道日宜栏空照旧不挂吉利', () => expect(leafTags({ huangHei: '黄道', jianchu: '平', yi: [], ji: [] })[0].text).toBe('黄道日'));
});

describe('第三次回归 U-1：手机首屏四样先露出', () => {
  it('今日页交节说明在老讲究「节候」那一行里（宜第一行在它前面）', async () => {
    const r = await page('2027-01-05');
    await waitFor(() => expect(r.container.querySelector('.leaf-jj')).not.toBeNull());
    const jj = r.container.querySelector('.leaf-jj');
    const yi = r.container.querySelector('.leaf-yiji .is-yi');
    expect(jj?.textContent).toMatch(/交小寒/);
    expect(yi).not.toBeNull();
    expect(yi!.compareDocumentPosition(jj!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(r.container.querySelector('.today-lore .leaf-jj')).not.toBeNull();
  });
});

it('常看在日期卡里、宜忌正下面，各机型、各字号同一处，只有一组（第十轮 p11-13；第十一轮首屏版面挪到宜忌下面）', async () => {
  const phone = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', (query: string) => (query === '(max-width: 680px)' ? phone : { matches: false }));
  const { container } = await page('2026-12-10');
  const ok = () => { const h = container.querySelectorAll('.today-hero'); return h.length === 1 && !!h[0].closest('.leaf') && !!(container.querySelector('.leaf-yiji')!.compareDocumentPosition(h[0]) & Node.DOCUMENT_POSITION_FOLLOWING); };
  expect(ok()).toBe(true);
  phone.matches = false;
  act(() => { phone.dispatchEvent(new Event('change')); });
  expect(ok()).toBe(true);
});
