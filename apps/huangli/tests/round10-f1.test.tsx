/**
 * 第十轮 F1 组（今日页与「我家」表单）：常看放日期卡里、全不宜时给最近的日子、神诞、宝宝第几天、给你的一句、胎神、方位、表单入口。
 * 组件测试真的渲染页面，fetch 接服务器同一个处理函数。
 */
import { configure, fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { todayZiliao } from '../server/today-extra';
import { explainPengzu } from '../src/domain/leafExplain';
import { jiLead, leafSummary, leafTags, taishenSay } from '../src/domain/plain';
import { SHENDAN } from '../src/domain/shendanData';
import { shenPlain } from '../src/domain/shenPlain';
import type { Jia } from '../src/services/jia';
import { JiaCard } from '../src/ui/JiaCard';
import { daySay, kidSay, lunarMD, shenNames } from '../src/ui/TodayExtras';
import { workOffset } from '../src/domain/almanacShared';
import { fangOf, TodayView } from '../src/ui/TodayView';
configure({ asyncUtilTimeout: 8000 }); // 整套一起跑时首次加载超过默认的 1 秒

const put = (jia: Jia) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-22T10:00:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://x');
    const a = await handleAlmanacRequest(
      { method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) },
      { supabaseUrl: '', supabaseAnonKey: '', member: async () => true },
    );
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
async function page(d: string, onPick: (e: string, d?: string) => void = () => {}) {
  const r = render(<TodayView date={d} onDate={() => {}} onPick={onPick} member free={false} />);
  await waitFor(() => expect(r.container.querySelector('.today-hero button.is-often b')).not.toBeNull(), { timeout: 5000 });
  return r.container;
}

describe('常看的几件（p11-13、p39-4、p28-1、p31-8、p01-8）', () => {
  it('在宜忌下面第二张卡里打头（1.33：牌讲这天，这张讲他自己的事），标题在格子上方，「查别的事」就在标题旁', async () => {
    const c = await page('2026-12-22');
    const hero = c.querySelector('.today-own .today-hero')!;
    const before = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(before(c.querySelector('.leaf-sum')!, hero)).toBe(true);
    expect(before(c.querySelector('.leaf-yiji')!, hero)).toBe(true);
    expect(before(hero.querySelector('.today-often-head')!, hero.querySelector('.today-quick')!)).toBe(true);
    expect(hero.querySelector('.more')!.textContent).toContain('查别的事');
  });
  it('常看的都不宜：不摆「大凶」，每件给最近能挑的日子，点了去那一天', async () => {
    const pick = vi.fn();
    const c = await page('2026-12-22', pick);
    await waitFor(() => expect(c.querySelector('.today-hero')!.textContent).toContain('今天都不合适，最近的一天' /* 第十一轮 r21-13 */));
    const cells = [...c.querySelectorAll<HTMLElement>('.today-hero .is-often')];
    expect(cells).toHaveLength(3); // 搬家看过、定过才摆（N07-7）
    for (const x of cells) expect(x.textContent).not.toMatch(/凶/);
    const hair = cells.find((x) => x.textContent!.startsWith('理发'))!;
    await waitFor(() => expect(hair.textContent).toBe('理发12月27日 次吉')); // 1.43.0：出远门 12 月没有能挑的，最近是 1月5日，跨月了几件都写月份； 最近能挑的日子另取一次，标题先出来、日子后到（机器忙时偶尔读到「理发…」）
    expect(hair.getAttribute('aria-description')).toContain('今天按这件事合看是不宜'); // 第十一轮 r02-5：理发这类小事不写「凶」
    fireEvent.click(hair);
    expect(pick).toHaveBeenCalledWith('titou', '2026-12-27');
  });
  it('有好有坏：次序不跟着好坏变（D-0042：r02-4），等级照标', async () => {
    const c = await page('2026-12-27');
    await waitFor(() => expect([...c.querySelectorAll('.today-hero .is-often')].map((x) => x.textContent)).toContain('理发次吉'));
    expect(c.querySelector('.today-hero .is-often')!.textContent).toMatch(/^出远门/);
  });
});

describe('分享（p38-8、p38-9）', () => {
  afterEach(() => { location.hash = ''; });
  it('同一时区打开朋友的链接不写时区，不同才说明', async () => {
    const here = workOffset('2026-12-22');
    location.hash = `#/today?d=2026-12-22&off=${here}`;
    expect((await page('2026-12-22')).querySelector('.today-note')!.textContent).toBe('朋友分享给你12月22日的黄历。冬至：做冬、拜祖先照常，一家团圆。'); // 过节那天带上节日那句（38h-1）
    location.hash = `#/today?d=2026-12-22&off=${here - 60}`;
    const t = (await page('2026-12-22')).querySelector('.today-note')!.textContent!;
    expect(t).toMatch(/^朋友分享给你12月22日的黄历。冬至.*分享的人那边.*重排，结果可能不同/);
    expect(t).toContain('改办事地时区');
  });
  it('分享只有一处，在老讲究后面（1.33：同一个去处只出现一次）', async () => {
    const c = await page('2026-12-22');
    expect(c.querySelector('.today-side')!.lastElementChild!.id).toBe('today-share');
    expect([...c.querySelectorAll('button')].filter((x) => x.textContent!.startsWith('分享图片'))).toHaveLength(1);
  });
});

describe('时辰盘（p07-6）', () => {
  it('盘上标「吉」、出远门却要避开的那天，「出远门」那行写避开几点，格子只给读屏留一句（第十轮复测 p07-6；D-0042 第二节第 5 条）；没有这种时辰就不写', async () => {
    const odd = (d: string) => todayZiliao(d).hours.some((h) => /吉/.test(h.verdict) && h.notes.some((n) => /^(出门注意|嫁娶、上任、修造注意)/.test(n)));
    const days = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10));
    for (const d of [days.find(odd)!, days.find((x) => !odd(x))].filter((x): x is string => !!x)) {
      const c = await page(d);
      await waitFor(() => expect(c.querySelector('.today-hours')!.textContent).toContain('平常办事看这个盘'));
      expect(c.querySelector('.today-hours')!.textContent!.includes('（跑长途避开）')).toBe(odd(d));
      if (odd(d)) expect(c.querySelector('.today-hours')!.textContent).toMatch(/出远门[^]{0,40}避开/);
    }
  });
});

describe('大凶是什么意思（p28-10）', () => {
  it('常看里有「大凶」的日子，格子下面说一句；几件都不宜时格子不写大凶，也不说', async () => {
    const says = (c: Element) => c.querySelector('.today-own')!.textContent!.includes('不是会出事');
    const c = await page('2026-12-13');
    await waitFor(() => expect(c.querySelector('.today-hero')!.textContent).toContain('大凶'));
    expect(says(c)).toBe(true);
    expect(says(await page('2026-12-22'))).toBe(false);
  });
});

describe('总评与忌栏（p01-7、p31-7、p25-10）', () => {
  it('坏日子先说能照做的话，破日只叫一个名', () => {
    const t = Object.fromEntries(['banjia', 'kaiye', 'qiyue', 'chuxing', 'dinghun', 'anchuang', 'dongtu', 'maifang', 'xiuzao', 'titou', 'muyu', 'qiuyi', 'kaoshi', 'jiaqu'].map((k) => [k, '大凶'])) as never;
    const s = leafSummary('黄道', [], ['诸事不宜', '月忌日', '月破（破日）'], '今天', t).text;
    expect(s).toMatch(/^总的来说：今天上班、平常出门照常；大事小事都别专门挑/);
    expect(s).not.toContain('月破');
    expect(jiLead(t)).toBe('搬家、签约、开业、结婚等大事都不宜');
  });
  it('大事不宜的日子标签不挂「吉利」「容易办成」这类话', () => {
    for (const x of leafTags({ huangHei: '黄道', jianchu: '成', ji: ['诸事不宜', '月忌日'], yi: [] } as never)) expect(x.text).not.toMatch(/吉利|容易办成/);
  });
});

describe('神诞、宝宝、给你的一句（p20-2、p40-7、p01-3）', () => {
  it('农历日取得出，闰月不算', () => {
    expect(lunarMD('冬月十五')).toEqual([11, 15]);
    expect(lunarMD('正月初九')).toEqual([1, 9]);
    expect(lunarMD('腊月三十')).toEqual([12, 30]);
    expect(lunarMD('六月二十')).toEqual([6, 20]);
    expect(lunarMD('三月廿三')).toEqual([3, 23]);
    expect(lunarMD('闰六月初三')).toBeNull();
  });
  it('只出神名：玉皇、观音排得出，不带善恶功德的话', () => {
    expect(shenNames(SHENDAN as never, 1, 9)[0]).toMatch(/玉皇/);
    expect(shenNames(SHENDAN as never, 2, 19)[0]).toMatch(/观音/);
    for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (const n of shenNames(SHENDAN as never, m, d)) expect(n).not.toMatch(/功德|罪|减寿|夺纪|阎/);
  });
  it('宝宝第几天：出生当天是第 1 天，百日是第 100 天，过了周岁不说', () => {
    expect(kidSay('小宝', '2026-10-05', '2026-12-22', '今天')).toBe('小宝第 79 天，百日还有 21 天。');
    expect(kidSay('小宝', '2026-10-05', '2027-01-12', '今天')).toBe('今天是小宝的百日（出生第 100 天）。');
    expect(kidSay('小宝', '2026-10-05', '2027-10-05', '今天')).toBe('今天是小宝的周岁生日。');
    expect(kidSay('小宝', '2026-10-05', '2027-10-06', '今天')).toBe('');
    expect(kidSay('小宝', '2027-03-01', '2026-12-22', '今天')).toBe('');
  });
  it('给你的一句：黄历说不吉的事不说合适', () => {
    expect(daySay('友', () => false)).toBe('适合和朋友、家人说说话。');
    expect(daySay('友', () => true)).toBe('适合和朋友、家人说说话；聚会请客也合适。');
    for (const p of '命胎业荣衰危坏安成友亲') expect(daySay(p, () => false)).not.toMatch(/签约|搬|出门|请客|凶|[●◎○□]/);
    expect(daySay('无', () => true)).toBe('');
  });
  it('今天对你（D-0040，取代「给你的一句」）：没填生日的只有一行入口，点了就地问（D-0042，r02-3、L01-4）；填了的按生日出', async () => {
    const a = await page('2026-12-22');
    expect(a.querySelector('.leaf-foryou')).toBeNull();
    fireEvent.click(a.querySelector('.leaf-chong-top button')!);
    await waitFor(() => expect(a.querySelector('.leaf-foryou .fm-ask input[type="date"]')).not.toBeNull(), { timeout: 8000 });
    document.body.innerHTML = '';
    put({ name: '我', single: true, sex: '女', birth: '2004-05-16' });
    const b = await page('2026-12-24');
    await waitFor(() => expect(b.querySelectorAll('.leaf-foryou .fm-four button').length).toBe(4), { timeout: 8000 });
  });
});

describe('胎神、方位、神煞（p14-5、p04-3、p27-2、p26-11）', () => {
  it('胎神先说家里能不能动，旧物不算', () => {
    const t = (at: string, w: string) => taishenSay(`这天在${at}一带、${w}；农历这个月在灶炉。家里没有孕妇不用管。`, '今天')!;
    expect(t('石碓（舂米的石臼）、石磨', '屋外正南方').day).toBe('今天胎神在屋外，家里照常收拾、打扫');
    expect(t('石碓（舂米的石臼）、石磨', '屋外正南方').old).toBe('书上还写了石碓、石磨，现代家里没有就不用管。');
    expect(t('床、厕所', '屋里正北方').day).toContain('床、厕所、屋里正北方：这里先别打孔、钉钉子、搬重物，别处照常');
    expect(taishenSay('格式变了', '今天')).toBeNull();
  });
  it('财神、喜神方位；和煞方同一方的说清只管头几步', () => {
    const z = { sections: [{ id: 'fangwei', now: '喜神西北，财神正东，贵神白天东北、夜里西南。' }], hours: [] } as never;
    expect(fangOf(z, '东')).toEqual({ xi: '西北', cai: '正东', clash: '正东' });
    expect(fangOf(z, '北')!.clash).toBe('');
  });
  it('真实一年的胎神、方位都套得上，不落回原句', () => {
    for (let i = 0; i < 366; i += 3) {
      const z = todayZiliao(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
      expect(taishenSay(z.sections.find((s) => s.id === 'taishen')!.now, '今天')).not.toBeNull();
      expect(fangOf(z, '东')).not.toBeNull();
    }
  });
  it('常见的吉神凶神都有半句话，一百多位里同名的不重复写', () => {
    for (const n of ['天恩', '五虚', '鸣吠', '母仓', '不将', '四相', '五离', '重日', '三合', '月德', '土府', '玉宇', '九空', '八专', '游祸', '厌对', '招摇']) expect(shenPlain(n), n).not.toBe('');
  });
  it('彭祖百忌直接写白话', () => { expect(explainPengzu('庚午').split('。')[0]).toMatch(/庚日.*午日/); });
});

describe('「我家」表单从哪件事进来就先问哪一样（p40-1、p11-9、p16-8、p01-11）', () => {
  it('百日宴：只问宝宝的生日', () => {
    const { container: c } = render(<JiaCard need="kid" event="bairi" initialOpen />);
    expect(c.querySelectorAll('.alm-jia-body [aria-label="身份"]')).toHaveLength(0);
    expect(c.querySelector('.alm-jia-body')!.textContent).toContain('只填宝宝生日或预产期即可');
  });
  it('婚嫁：一开就是两位新人的生日，不摆「以谁为主」，称呼和出生时刻收在「更多」', () => {
    const { container: c } = render(<JiaCard need="birth" fold event="jiaqu" initialOpen />);
    expect(c.querySelector('input[name=birth]')).not.toBeNull();
    expect(c.querySelector('input[name=nvBirth]')).not.toBeNull();
    expect(c.querySelector('[aria-label="以谁为主"]')).toBeNull();
    expect(c.querySelector('[aria-label="新郎的称呼"]')!.closest('details.alm-jia-fine')).not.toBeNull();
  });
  it('搬家：先问新家大门朝哪，存成要搬进的新家', () => {
    const { container: c } = render(<JiaCard need event="banjia" initialOpen />);
    const q = c.querySelector('[aria-label="新家大门朝向"]')!;
    fireEvent.click([...q.querySelectorAll('button')].find((b) => b.textContent === '南')!);
    fireEvent.click(c.querySelector('.alm-jia-ok')!);
    const s = JSON.parse(localStorage.getItem('huangli.jia.v2')!);
    expect(s.sets[0].places).toEqual([expect.objectContaining({ name: '新房', newHome: true })]);
    expect(s.sets[0].shan).toBeUndefined();
  });
  it('性别那句一眼读完', () => {
    const { container: c } = render(<JiaCard initialOpen />);
    expect(c.querySelector('[aria-label="性别"] .alm-jia-label')!.textContent).toBe('性别选填，挑安床、安灶的日子才用');
  });
});
