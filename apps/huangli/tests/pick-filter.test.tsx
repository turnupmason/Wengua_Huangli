import { onTestFinished } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { handleAlmanacRequest } from '../server/almanac';
import { PickView, pickClock, type PickRoute } from '../src/ui/PickView';
// waitFor 只是轮询上限：单跑约 3 秒，整套并行（6–7 个 worker）时 8 秒不够，会偶发超时；放宽到 60 秒，通过时不多花时间。
const WAIT = 60000;

/** 结论卡里写着这一天的那一行。 */
const rowOf = (node: (s: string) => HTMLElement | null, day: string) => Array.from(node('.pick-sum')?.querySelectorAll<HTMLElement>('.pick-sum-row') ?? []).find((x) => x.textContent?.includes(day));

function setup(event: PickRoute['event'], date: string | null, member = true, month = '2026-12', couple = { bride: '', groom: '' }, zone?: string, birth?: string, waitForPanel?: (path: string) => Promise<void>, now = '2026-12-12T14:00:00Z') {
  localStorage.clear();
  localStorage.setItem('huangli.holiday', '');
  if (birth) localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', kids: [{ name: '宝宝', birth }] }] }));
  if (zone) localStorage.setItem('huangli.where', zone);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(now));
  vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
    const url = new URL(u, 'http://test');
    if (waitForPanel) await waitForPanel(url.pathname);
    const res = await handleAlmanacRequest({
      method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null,
      json: async () => JSON.parse(String(init?.body ?? 'null')),
    }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => member });
    return new Response(JSON.stringify(res.body), { status: res.status });
  });
  let route: PickRoute = { event, month, date, ...couple };
  const view = render(<PickView initial={route} entitlement={member ? 'member' : 'free'}
    onRetryEntitlement={() => {}} onRoute={(r) => { route = r; }} />);
  return { ...view, current: () => route.date, node: (selector: string) => view.container.querySelector<HTMLElement>(selector) };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
});

// 1.34.0（D-0031）时 2026-12 搬家 12 日以后的平日（17、24）逢两条旧书讲究降成凶，曾换到 2028-06；1.40.0（D-0035 F03 B）搬家不动土、只排序不降等，
// 2026-12 回到原来的格局（只剩周四 17、24 日，平；安床周末最好是周六 26 日），2028-06 反而多了周日 25 日的候选，换回 2026-12
it('搬家没有周末候选时清空详情，换安床后仅推荐周六，所选、分享和地址一致', async () => {
  const { node, getByText, current } = setup('banjia', null);
  // 盲测十一：卡上头一行荐 1月23日，月历就翻到 1 月停在那天；回 12 月再筛
  await waitFor(() => expect(current()).toBe('2027-01-23'), { timeout: WAIT });
  fireEvent.click(node('[aria-label="上个月"]')!);
  await waitFor(() => expect(current()).toBe('2026-12-24'), { timeout: WAIT });
  fireEvent.click(node('#candidates .alm-year-wk button')!);
  await waitFor(() => expect(current()).toBeNull());
  expect(node('.alm-side .leaf-day')).toBeNull();
  expect(node('.alm-rank-row.is-best')).toBeNull();
  expect(node('.alm-side')?.textContent).not.toContain('复制文字');
  expect(node('.alm-side a[href*="e=anchuang"]')?.getAttribute('href')).toBe('#/pick?e=anchuang&m=2026-12&wk=1');
  fireEvent.click(getByText('更换事项'));
  fireEvent.click(getByText('安床', { selector: '[role=radio]' }));
  await waitFor(() => expect(current()).toBe('2026-12-26'));
  expect(node('.alm-rank-row.is-best')?.textContent).toContain('12月26日');
  expect(node('#candidates li button[aria-pressed="true"]')?.textContent).toContain('周六');
  await waitFor(() => expect(node('.alm-side .leaf-day')?.textContent).toBe('26'));
  const writeText = vi.fn().mockResolvedValue(undefined);
  const old = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  try {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    fireEvent.click(await waitFor(() => getByText('复制文字'), { timeout: WAIT })); // 全量并跑时详情比日签晚到，等一下再点
    await waitFor(() => expect(writeText.mock.calls[0]?.[0]).toContain('12月26日'));
  } finally {
    if (old) Object.defineProperty(navigator, 'clipboard', old);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
}, 18000);

it('搬家直达安床带上手选周四和周末筛选，取消筛选后链接同步更新', async () => {
  const { node } = setup('banjia', '2026-12-17');
  const link = () => node('.alm-side a[href*="e=anchuang"]')?.getAttribute('href');
  const toggle = () => fireEvent.click(node('#candidates .alm-year-wk button')!);
  await waitFor(() => expect(node('#candidates .alm-year-wk button')).toBeTruthy(), { timeout: WAIT });
  toggle();
  expect(link()).toBe('#/pick?e=anchuang&m=2026-12&d=2026-12-17&wk=1');
  toggle();
  expect(link()).toBe('#/pick?e=anchuang&m=2026-12&d=2026-12-17');
});

it('用户指定的 26 日换事项后仍可查看，次吉不会被说成不合适', async () => {
  const { node, getByText, current } = setup('anchuang', '2026-12-26');
  await waitFor(() => expect(node('.leaf-sum')?.textContent).toContain('次吉'), { timeout: WAIT });
  fireEvent.click(getByText('更换事项'));
  fireEvent.click(getByText('搬家入宅', { selector: '[role=radio]' }));
  await waitFor(() => expect(node('.leaf-sum')?.textContent).toContain('搬家入宅'));
  expect(current()).toBe('2026-12-26');
  expect(node('.alm-toast-inline')?.textContent ?? '').not.toContain('不合适');
}, 12000);

it('免费预告只剩平日时明确为可考虑，重复点同一天也能进入结论', async () => {
  const { node, current } = setup('banjia', null, false);
  await waitFor(() => expect(current()).toBe('2027-01-23'), { timeout: WAIT }); // 盲测十一：荐 1月23日就翻到那天，12 月的「平」写在上面
  expect(node('.alm-teaser.is-flat')?.textContent?.replace(/[\s\u200b\u2060]/g, '')).toMatch(/这个月往后没有更合适的，先看2027年1月。等不及的：12月24日（周四），平/);
  fireEvent.click(node('[aria-label="上个月"]')!);
  // 第十一轮结论卡：第一行是往后最近的好日子，当月的「平」在第二行，标题先说这个月没有
  await waitFor(() => expect(rowOf(node, '12月24日')).toBeTruthy(), { timeout: WAIT });
  expect(node('.pick-sum-title')?.textContent).toBe('这个月往后没有搬家的好日子');
  expect(node('.pick-sum-foot details')?.textContent).toMatch(/\d+ 天可以考虑/); // 天数收进「为什么，几部书怎么说」，标题只说结论
  expect(rowOf(node, '12月24日')?.textContent).toMatch(/^这个月就要搬：.*平古书说法不一/);
  await waitFor(() => expect(current()).toBe('2026-12-24'));
  expect(node('[data-date="2026-12-24"]')?.getAttribute('aria-pressed')).toBe('true');
  const scroll = vi.fn();
  node('.alm-side')!.scrollIntoView = scroll;
  fireEvent.click(rowOf(node, '12月24日')!);
  await waitFor(() => expect(current()).toBe('2026-12-24'));
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1));
  fireEvent.click(rowOf(node, '12月24日')!);
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(2));
  fireEvent.click(node('[data-date="2026-12-24"]')!);
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(3));
  expect(node('.pick-now-row p')?.textContent).toContain('12月24日'); // 第十一轮 r13-10：月历下一句结论带日子，按钮只写「看这天」
  fireEvent.click(node('.pick-day-details')!);
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(4));
  expect(document.activeElement).toBe(node('.alm-side'));
}, 12000);

it('先手选周四、再筛周末，保留原日和筛选，可明确改看周六', async () => {
  const { node, current } = setup('anchuang', '2026-12-24');
  await waitFor(() => expect(node('#candidates .alm-year-wk button')).toBeTruthy(), { timeout: WAIT });
  fireEvent.click(node('#candidates .alm-year-wk button')!);
  await waitFor(() => expect(node('.alm-side .pick-outside')?.textContent).toContain('12月24日'));
  expect(current()).toBe('2026-12-24');
  expect(node('.pick-outside button')?.textContent).toContain('12月26日');
  fireEvent.click(node('.pick-outside button')!);
  await waitFor(() => expect(current()).toBe('2026-12-26'));
  expect(node('.pick-outside')).toBeNull();
  expect(node('#candidates .alm-year-wk button')?.getAttribute('aria-pressed')).toBe('true');
}, 12000);

it('周末筛选的时段例外不带工作日', async () => {
  // 小寒在北京 22:10，换成海外当地钟点后当天可能还有能用的时辰。
  const { node } = setup('kaiye', null, true, '2027-01', undefined, 'Asia/Shanghai');
  await waitFor(() => expect(node('.alm-calnote-nohour')?.textContent).toContain('1月5日'), { timeout: WAIT });
  fireEvent.click(node('#candidates .alm-year-wk button')!);
  await waitFor(() => expect(node('#candidates .alm-year-wk button')?.getAttribute('aria-pressed')).toBe('true'));
  expect(node('.alm-calnote-nohour')?.textContent ?? '').not.toContain('1月5日');
});

it('剃胎头没有宝宝生日时，先问宝宝哪天出生，不先给日子', async () => {
  const { node } = setup('titai', null);
  await waitFor(() => expect(node('.pick-kidask')?.textContent).toContain('宝宝哪天出生'), { timeout: WAIT }); // 第十轮：没填生日不点名哪天最好
  expect(node('.alm-calnote-best')).toBeNull();
});

it('婚嫁整月无候选时，可从空态查看全年周末，并取消筛选', async () => {
  const { node } = setup('jiaqu', '2027-12-31', true, '2027-12', { bride: '卯', groom: '午' });
  await waitFor(() => expect(node('.pick-sum-title')?.textContent).toMatch(/没有婚礼的好日子/), { timeout: WAIT }); // 第三十三批：结论挪到上面那张卡
  const year = node('.alm-year') as HTMLDetailsElement;
  year.scrollIntoView = vi.fn();
  const button = Array.from(document.querySelectorAll('.alm-calwrap button')).find(b => b.textContent === '看全年');
  expect(button).toBeDefined();
  fireEvent.click(button!);
  expect(year.open).toBe(true);
  const toggle = node('.alm-year .alm-year-wk button')!;
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-pressed')).toBe('false');
});

it('从理发详情直接找剃胎头，保留当前月份', async () => {
  const { node } = setup('titou', '2026-12-20');
  await waitFor(() => expect(node('.alm-side a[href*="e=titai"]')?.getAttribute('href')).toBe('#/pick?e=titai&m=2026-12'));
});

it('开业预告不改写入口已经选定的日期', async () => {
  const { node, current } = setup('kaiye', '2026-12-23', false);
  await waitFor(() => expect(node('.pick-sum-row.is-first' /* 第十一轮结论卡：等级最高里最早的一天 */)?.textContent).toContain('12月18日'), { timeout: WAIT });
  expect(current()).toBe('2026-12-23');
  expect(node('[data-date="2026-12-23"]')?.getAttribute('aria-pressed')).toBe('true');
}, 12000);

it.each([
  // 第八轮（同今日页 D12）：不写「比北京晚 N 小时」
  ['2026-12', '洛杉矶时间'],
  ['2027-07', '洛杉矶时间'],
])('开业预告和手选详情按办事地在 %s 的时差显示', async (month, clock) => {
  const { node } = setup('kaiye', month + '-18', false, month, undefined, 'America/Los_Angeles');
  await waitFor(() => expect(node('.alm-teaser')?.textContent).toContain(clock), { timeout: WAIT });
  expect(node('.alm-side')?.textContent).toContain('时辰按' + clock) /* 复审 g2-33：不用「 · 」拼 */;
  expect(node('.alm-side')?.textContent).not.toContain('比北京');
}, 15000);

// 1.34.0（D-0031）时 12/18 开业叠讲究降成次吉；1.40.0（D-0035 F03 B）开业不动土，回到上吉；通用日评仍不算吉日，以专项为准的说明照查
it('开业好日子与通用日评不同，先明确开业以专项结果为准', async () => {
  const { node } = setup('kaiye', '2026-12-18', false, '2026-12', undefined, 'America/Los_Angeles');
  await waitFor(() => expect(node('.alm-side .leaf-gen')?.textContent)
    .toContain('通用说法（不论办什么事，「开业开张」看上面那句）：宜'), { // 第十一轮 r01-9：通用那句不再用「不算吉日」开头
     timeout: WAIT });
  expect(node('.alm-side .leaf-sum > .alm-nw + .alm-nw')?.textContent).toBe('上吉');
  // 2026-12-17 第七批：不再「以上面的「次吉」为准」绕一遍；补做2（v9-T3）：「不论办什么事」放在通用说法前头
  expect(node('.alm-side .leaf-gen')?.textContent).toContain('通用说法（不论办什么事，「开业开张」看上面那句）：');
  expect(node('.alm-side')?.querySelector('.leaf-gen')?.textContent).not.toMatch(/为准/);
}, 15000);

it('官网开业示例为凶但通用忌栏未列出，仍解释专项结论', async () => {
  // 1.43.0 换例：1 月 23 日成了「平」，换 21 日（凶，当天通用忌栏也没列开业）
  const { node } = setup('kaiye', '2027-01-21', false, '2027-01', undefined, 'America/Denver');
  await waitFor(() => expect(node('.alm-side .leaf-sum')?.textContent)
    .toMatch(/对「开业开张」来说：凶/), { timeout: WAIT });
  expect(node('.alm-side .leaf-sum')?.textContent).not.toMatch(/下表只列|为准/); // 2026-12-17 第七批：第一句已说凶，不再绕
  expect(node('.pick-wide-hint')).toBeNull(); // 第十轮 P 组撤了这行提示：右侧就在眼前
}, 15000);

it('方向键跨过闰日后，首次回车确认自动选中的日期，再次回车进入详情', async () => {
  const { node, current } = setup('jiaqu', '2028-02-29', false, '2028-02', { bride: '卯', groom: '午' });
  const leap = await waitFor(() => {
    const cell = node('[data-date="2028-02-29"]');
    expect(cell).toBeTruthy();
    return cell!;
  }, { timeout: WAIT });
  const scroll = vi.fn();
  const originalScroll = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = scroll;
  onTestFinished(() => { HTMLElement.prototype.scrollIntoView = originalScroll; });
  leap.focus();
  fireEvent.keyDown(leap, { key: 'ArrowRight' });
  // 跨月会重新计算整月候选，等待新月日期和键盘焦点一起就绪。
  await waitFor(() => {
    expect(current()).toBe('2028-03-01');
    expect(document.activeElement).toBe(node('[data-date="2028-03-01"]'));
  }, { timeout: WAIT });
  const march = node('[data-date="2028-03-01"]')!;
  expect(scroll.mock.contexts).toContain(march);
  fireEvent.click(march, { detail: 0 });
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  expect(document.activeElement).toBe(march);
  fireEvent.click(march, { detail: 0 });
  await waitFor(() => expect(document.activeElement).toBe(node('.alm-side')));
}, 15000);

it.each([null, '2026-12-24'])('访客换事项时只保留主动指定的日期，入口日为 %s', async (date) => {
  const { node, getByText, current } = setup('banjia', date, false);
  if (!date) {
    await waitFor(() => expect(current()).toBe('2027-01-23'), { timeout: WAIT });
    fireEvent.click(node('[aria-label="上个月"]')!);
  }
  await waitFor(() => expect(rowOf(node, '12月24日')).toBeTruthy(), { timeout: WAIT });
  await waitFor(() => expect(current()).toBe('2026-12-24'));
  fireEvent.click(getByText('更换事项'));
  fireEvent.click(getByText('安床', { selector: '[role=radio]' }));
  // 1.43.0：18 日「人和」不再算一票，和 17 日同是次吉，先列早的 17 日（1.40.0 起是 18 日上吉）
  await waitFor(() => expect(node('.pick-sum-row.is-first' /* 第十一轮结论卡：等级最高里最早的一天 */)?.textContent).toContain('12月17日'), { timeout: WAIT });
  const expected = date ?? '2026-12-17';
  await waitFor(() => expect(current()).toBe(expected));
  expect(node(`[data-date="${expected}"]`)?.getAttribute('aria-pressed')).toBe('true');
}, 20000);

// 1.34.0（D-0031）：2026-12 订婚剩下的平日里周六 26 日讲究最少、排成最好，预告只剩一张；换到最好那天是平日、另有周末平日的 2027-03（不用 2027-04：下面「直达日签」要冷开那个月）
it('平日预告和周末候选均标注实际等级，卡片不套用吉日底色', async () => {
  const { node } = setup('dinghun', null, false, '2027-03', undefined, undefined, undefined, undefined, '2027-03-12T14:00:00Z');
  await waitFor(() => expect(node('.pick-sum-row.is-first')).toBeTruthy(), { timeout: WAIT });
  fireEvent.click(node('[aria-label="上个月"]')!); // 先翻到了 4 月荐的那天，回 3 月看
  await waitFor(() => expect(node('.pick-sum.is-flat')?.querySelectorAll('em.seal')).toHaveLength(3), { timeout: WAIT });
  const teaser = node('.pick-sum')!;
  const labels = Array.from(teaser.querySelectorAll('em.seal'));
  // 第十一轮结论卡：第一行往后最近的好日子、第二行当月的「平」、第三行最近的周末好日子
  // 1.43.0：4 月 8 日从次吉到了上吉
  expect(labels.map(x => x.textContent)).toEqual(['上吉', '平', '次吉']);
  expect(labels.map(x => x.getAttribute('data-lv'))).toEqual(['上吉', '平', '次吉']);
});

it('出生第 30 天和农历满月相邻，丁日说明要指明哪一天', async () => {
  const { node } = setup('titai', null, true, '2026-12', undefined, undefined, '2026-11-20');
  const notes = () => node('.alm-manyue-box')?.textContent;
  await waitFor(() => expect(notes()).toContain('按农历满一个月是12月20日'), { timeout: WAIT });
  await waitFor(() => expect(notes()).toContain('12月19日（出生第 30 天）是丁日'), { timeout: WAIT });
  expect(notes()).not.toContain('能剃的是下面列的日子');
});

it.each(['teaser', 'month'])('直达日签时，等上方的 %s 展开后才定位到结论', async (panel) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  // 月历按月复用，两个场景分别冷开。
  const month = panel === 'month' ? '2027-06' : '2027-01';
  const hold = vi.fn(async (path: string) => { if (path.endsWith('/' + panel)) await pending; });
  const { node } = setup('chuxing', month + '-20', false, month, /* 不挑上面卡里那天：那天停在页顶（r02-I） */ undefined, undefined, undefined, hold);
  const scroll = vi.fn();
  node('.alm-side')!.scrollIntoView = scroll;
  try {
    await waitFor(() => expect(node('.alm-side .leaf-sum')?.textContent).toMatch(/上吉|次吉|平|凶|不算好/ /* D-0039：出行的凶日第一句是「照常走」，等级在第二行 */), { timeout: WAIT });
    expect(hold).toHaveBeenCalledWith(expect.stringMatching(new RegExp('/' + panel + '$')));
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(scroll).not.toHaveBeenCalled();
  } finally {
    release();
  }
  await waitFor(() => expect(scroll).toHaveBeenCalledTimes(1), { timeout: WAIT });
});

it('奥克兰结束夏令时的凌晨，按当地此刻显示与北京的日期差', () => {
  localStorage.clear();
  localStorage.setItem('huangli.where', 'Pacific/Auckland');
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2027-04-03T11:15:00Z'));
    expect(pickClock('2027-04-04')).toContain('北京还是4月3日');
    expect(pickClock('2027-04-03')).not.toContain('北京已是');
    vi.setSystemTime(new Date('2027-04-03T16:15:00Z'));
    expect(pickClock('2027-04-04')).not.toContain('北京已是');
  } finally {
    vi.useRealTimers();
    localStorage.clear();
  }
});

// 第十轮 p08-1：从今日页点进来正落在不宜的那天，总评下面当场给一天能点的（会员给日子；免费同预告）
it('落在不宜的那天：总评下面接往后最近的好日子，点了就过去', async () => {
  const { node, current } = setup('banjia', '2026-12-23');
  await waitFor(() => expect(node('.leaf-wayout')?.textContent).toBe('最近的好日子：1月23日（周六） ›'), { timeout: WAIT }); // 第十一轮：本月只有「平」的，会员也指到免费结论卡第一行那天
  fireEvent.click(node('.leaf-wayout button')!);
  await waitFor(() => expect(current()).toBe('2027-01-23'), { timeout: WAIT });
  await waitFor(() => expect(node('.leaf-wayout button')).toBeNull(), { timeout: WAIT }); // 能办的那天不再指到别的天
});
it('免费用户落在不宜的那天，本月没有好日子的指到预告里最近那一天（和预告同一天）', async () => {
  const { node } = setup('kaiye', '2026-12-23', false, '2026-12', { bride: '', groom: '' }, undefined, undefined, undefined, '2026-12-21T14:00:00Z');
  await waitFor(() => expect(node('.leaf-wayout')?.textContent).toMatch(/^最近的好日子：2027年4月5日（周一） ›这天是清明/ /* 句号不再单独跟在箭头后面（34h-排2） */), { timeout: WAIT });
});
