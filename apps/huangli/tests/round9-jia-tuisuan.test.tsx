/** 第六轮（D-0023）我家组·推算：I 区、M-02、第 17 点。只改显示、说法与请求，不改等级。 */
import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { resolve } from 'node:path';
import Tools, { trialNote, zxZhu } from '../src/ui/dianji/Tools';
import { LOOSE, ZG_HEAVY, dreamSummary, matchDream, matchZhougong, zgRead, type DreamSymbol, type ZhougongEntry } from '../src/domain/dream';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { zuoqi } from '../src/domain/zuoqi';
import { nameVerdict } from '../src/domain/qiming';
import { BOOK_DAY_TABLES, bookDay } from '../src/domain/bookDay';
import { toolTried } from '../src/domain/dianji';

const DOCS = resolve(__dirname, '../../../docs');
const doc = (p: string) => readFileSync(resolve(DOCS, p), 'utf8');
const zg: ZhougongEntry[] = JSON.parse(doc('sources/data/B097-zhougong.json')).entries;
const ju = (q: string) => matchZhougong(zg, q).map((e) => e.ju);

describe('解梦（I-04、I-07、I-08、I-09、I-27、I-28）', () => {
  it('I-04：飞机、高铁、天花板、举铁整词认，不拆成飞、铁、花去配书', () => {
    expect(ju('梦见坐飞机延误，赶不上开会，很着急')).not.toContain('蚤飞不茧主小吉');
    expect(ju('梦见坐高铁赶不上车')).not.toContain('见铁器物主得财');
    expect(ju('夢見搬進新家，水從天花板漏下來'.replace('夢見搬進', '梦见搬进').replace('從', '从').replace('漏下來', '漏下来'))).not.toContain('花压妻妾生外心');
    expect(ju('梦见健身房举铁')).not.toContain('见铁器物主得财');
    const west: DreamSymbol[] = [{ name: '举', theme: '', text: '' }, { name: '牙齿', theme: '', text: '' }];
    expect(matchDream(west, '健身房举铁、牙掉了').map((d) => d.name)).toEqual(['牙齿']);
  });
  it('I-08：梦里没站着、没吃东西，不列「死人立」「死人食」；说到吃饭的才列「死人食」', () => {
    const a = ju('梦见去世的外婆来看我，跟我说话');
    expect(a).not.toContain('死人立者主大凶');
    expect(a).not.toContain('死人食者主疾病');
    const b = ju('梦见过世的父亲回家吃饭，还跟我说话');
    expect(b).not.toContain('死人立者主大凶');
  });
  it('I-09：说得很重的凶句（人死亡、外私情）算「很重」，页面收起来', () => {
    const e = zg.find((x) => x.ju === '狂风大雨人死亡')!;
    expect(ZG_HEAVY.test(zgRead(e).duan)).toBe(true);
    expect(ZG_HEAVY.test(zgRead(zg.find((x) => x.ju === '妻有孕主外私情')!).duan)).toBe(true);
    expect(ZG_HEAVY.test(zgRead(zg.find((x) => x.ju === '自跌水中不出凶')!).duan)).toBe(false);
  });
  it('I-27：最贴近的一句是凶、其余多吉时，总评先说最贴近那句，不只说「大体是好兆头」', () => {
    // 第八轮 P4：「手机掉进水里」掉的是手机，「自跌水中不出」（自己跌进水里出不来）意思对不上，不再当最贴近的一句；换成意思对得上的梦
    const q = '梦见自己跌进水里出不来';
    const s = dreamSummary(matchZhougong(zg, q), [], q);
    expect(s).toContain('最贴近的一句「自跌水中不出凶」是凶兆');
    expect(dreamSummary(matchZhougong(zg, '梦见手机掉进水里'), [], '梦见手机掉进水里')).not.toContain('好兆头');
    expect(s).not.toContain('大体是好兆头');
  });
  it('I-07：只沾到一样东西、说的是别的情景（追猫配猫捕鼠）不说「好兆头」；只对上一部分的说出对上了哪样', () => {
    const q = '梦见追一只猫';
    const s = dreamSummary(matchZhougong(zg, q), [], q);
    expect(s).toContain('没有贴近的句子');
    expect(s).not.toContain('好兆头');
    const q2 = '梦见自己开车在雪山公路上，车子差点滑下山';
    expect(dreamSummary(matchZhougong(zg, q2), [], q2)).toContain('只对上梦里的「雪」');
    // 「开新车撞墙」：鹤驾车只沾到车，排在贴近的后面
    const r = ju('梦见自己开新车撞到了墙，车没事');
    const es = matchZhougong(zg, '梦见自己开新车撞到了墙，车没事');
    const i = es.findIndex((e) => e.ju === '鹤驾车主征代事');
    if (i >= 0) expect(es.slice(i).every((e) => LOOSE.has(e))).toBe(true);
    // 第八轮 P4（x6-T1）：撞墙的车不再配车的句子（原断言「列出几句」按此改）
    expect(r.filter((x) => /车/.test(x))).toEqual([]);
  });
});

describe('合婚（I-16、I-22、I-25、I-26）', () => {
  const tables: HehunTables = {
    hehun: JSON.parse(doc('sources/data/B080-hehun.json')),
    peihun: JSON.parse(doc('sources/data/B080-peihun.json')),
    nv60: JSON.parse(doc('sources/data/B050-60nv.json')),
    aotou: JSON.parse(doc('sources/data/B013-v3-jiaqu.json'))['三元合婚'],
  };
  it('I-25：八字对看不再括号套括号', () => {
    for (let y = 1980; y < 2000; y++) {
      const x = hehun({ y, m: 3, d: 8, hh: 9 }, { y: y + 2, m: 9, d: 15, hh: 9 }, tables, 2026, '2026-12-09');
      expect(x.summary).not.toMatch(/（[^）]*（/);
    }
  });
  it('I-26：女方带阴差阳错时，「没有婚姻忌讳」一句点明女方另有提示', () => {
    const r = hehun({ y: 1998, m: 9, d: 2, hh: null }, { y: 2000, m: 5, d: 18, hh: null }, tables, 2026, '2026-12-09');
    expect(r.items.find((i) => i.method === '阴差阳错')!.verdict).toBe('凶');
    expect(r.summary).toContain('缺时刻的一方只核对了日柱（女方个人另有一条提示）');
    expect(r.items.find((i) => i.method === '生日里的婚姻忌讳')!.short).toContain('女方个人另有一条提示');
  });
  it('I-16：降一等的年份写明原本上吉、次吉仍可办；I-22：最近能办的按时间取，书里「也可以」的不降等月份更近的也算', () => {
    const r = hehun({ y: 1998, m: 9, d: 2, hh: null }, { y: 2000, m: 5, d: 18, hh: null }, tables, 2026, '2026-12-09');
    for (const x of r.plan.soon) if (x.includes('降一等')) expect(x).toContain('原本上吉、次吉的日子仍可办');
    expect(r.plan.okAt.length).toBe(r.plan.ok.length);
    expect(r.plan.okSpan.length).toBe(r.plan.ok.length);
    for (let y = 1985; y < 2000; y++) {
      const x = hehun({ y, m: 6, d: 25, hh: 13 }, { y: y + 2, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-09');
      const near = [...x.plan.soon, ...x.plan.ok].map((s) => s.slice(0, s.indexOf('至'))).filter((s) => !x.plan.best[0] || s < x.plan.best[0]);
      // 最近能办的第一个，不晚于「也可以」里比最理想还早的第一个
      const okFirst = x.plan.ok.find((s) => !x.plan.best[0] || s.slice(0, 10) < x.plan.best[0].slice(0, 10));
      if (okFirst && x.plan.soon.length) expect(x.plan.soon[0].slice(0, 12) <= okFirst.slice(0, 12) || x.plan.soon.some((s) => s === okFirst.replace(/）$/, '；书里「也可以」的月份）'))).toBe(true);
      expect(near.length).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('做七、论日、起名、坐向', () => {
  it('I-14：周年、三周年写明按农历；那个月没有这一天时写取月底', () => {
    const r = zuoqi('2026-12-08');
    expect(r.at(-2)!.note).toContain('按农历过世那天算');
    let found = '';
    for (let d = Date.parse('2026-11-01'); d < Date.parse('2027-12-31') && !found; d += 86400000) {
      const x = zuoqi(new Date(d).toISOString().slice(0, 10)).at(-1)!;
      if (x.note?.includes('取月底')) found = x.note;
    }
    expect(found).toMatch(/那年农历.月只有 29 天，取月底/);
    expect(r.slice(0, 8).every((x) => !x.note)).toBe(true);
  });
  it('I-39：董公的应验之说，「不必当真」放在前面', () => {
    const t = Object.fromEntries(BOOK_DAY_TABLES.map((p) => [p.split('/').pop()!, JSON.parse(doc(p))]));
    let hit = '';
    for (let d = 1; d <= 400 && !hit; d++) {
      const day = new Date(Date.UTC(2026, 11, d));
      const e = bookDay(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), t).find((x) => x.book === '《董公选择日要览》')!;
      hit = e.lines.find((l) => l.label === '应验之说' && /死|亡/.test(l.text))?.text ?? '';
    }
    expect(hit).toMatch(/^旧时的应验说法，不必当真：/);
  });
  it('I-19：笔画有凶时，同一句结论里说清五格是近代算法、不必为此改名', () => {
    const v = nameVerdict({ grades: ['凶', '吉', '凶'], sancai: '凶', yin: 0, yong: 0, que: [], bu: [] });
    expect(v).toMatch(/^笔画上有书里说不吉的地方：/);
    expect(v).toContain('近代从日本传来的五格算法');
  });
  it('I-03：「我家」没填大人的生日，坐向工具按「你」称呼，不出丈夫、妻子', () => {
    expect(zxZhu({}, '子', '2000-08-15', 'anchuang').who).toEqual(['你', '你']);
    expect(zxZhu({ single: true, nanName: '苏苏', sex: '女', birth: '2000-08-15' }, '子', '2000-08-15', 'anchuang').who).toEqual(['苏苏', '苏苏']);
    expect(zxZhu({ birth: '1990-01-01', nvBirth: '1992-01-01' }, '子', '1990-01-01').who).toEqual(['丈夫', '妻子']);
  });
  it('I-05：试用说明只一句，用过后换成「已经用过了」，不再写「可以免费用 1 次」', () => {
    expect(trialNote('zuoqi', false, false, '排日期')).toContain('免费可以排 2 次'); // 第八轮 S12：做七排期本来就能排 2 次，开头照实说（原断言「可以免费用 1 次」）
    expect(trialNote('qiming', false, false, '测算')).toContain('可以免费用 1 次');
    const used = trialNote('zuoqi', true, true, '排日期');
    expect(used).toContain('已经用过了');
    expect(used).not.toContain('可以免费用');
    expect(trialNote('jiemeng', true, true, '解梦')).toContain('明天可以再解一次');
  });
});

describe('免费试用页面（M-02、I-02、I-05、I-18）', () => {
  const calls: string[] = [];
  beforeEach(() => {
    localStorage.clear();
    calls.length = 0;
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = decodeURIComponent(String(u));
      calls.push(`${url} ${String(init?.body ?? '')}`);
      const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (m) return new Response(JSON.stringify({ path: m[1], text: doc(m[1]) }), { status: 200, headers: { 'content-type': 'application/json' } });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  const fillHehun = () => {
    fireEvent.change(screen.getByLabelText('男方出生日期'), { target: { value: '1998-09-02' } });
    fireEvent.change(screen.getByLabelText('女方出生日期'), { target: { value: '2000-05-18' } });
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
  };
  it('M-02、I-12：免费合婚测一次，不去取会员的选日子接口（不再一片 403）；会员照取', async () => {
    const { unmount } = render(<Tools id="hehun" trial spent={false} />);
    fillHehun();
    await screen.findByText(/几种老合婚法里/, undefined, { timeout: 8000 });
    await new Promise((r) => setTimeout(r, 300));
    // D-0036 第 15 条：免费只取免费的选日子预告（最近能办的月份），不取会员接口
    expect(calls.filter((c) => c.includes('/api/almanac') && !c.includes('/api/almanac/teaser'))).toEqual([]);
    unmount();
    render(<Tools id="hehun" />);
    fillHehun();
    await screen.findByText(/几种老合婚法里/, undefined, { timeout: 8000 });
    await waitFor(() => expect(calls.some((c) => c.includes('/api/almanac'))).toBe(true));
  });
  it('I-02、I-05：用过免费试用后输入框锁住，「已经用过了」整页只说一次', async () => {
    render(<Tools id="hehun" trial spent={false} runLabel="测算" />);
    fillHehun();
    await screen.findByText(/几种老合婚法里/, undefined, { timeout: 8000 });
    await waitFor(() => expect(toolTried('hehun')).toBe(true));
    expect(screen.getByLabelText('男方出生日期').matches(':disabled')).toBe(true);
    // 第九轮 T4（z1-B2）：刚用掉的这一次说「这是这一项免费的 1 次」，整页只说一次，不说「已经用过了」
    expect(document.body.textContent!.split('这是这一项免费的 1 次').length - 1).toBe(1);
    expect(document.body.textContent).not.toContain('已经用过了');
    expect(document.body.textContent).not.toContain('可以免费用 1 次');
  });
  it('I-18（第 17 点）：做七排期有复制文字、分享图片，复制的文字带农历；I-38：每一次能点到选日子祭祀', async () => {
    render(<Tools id="zuoqi" />);
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-08' } });
    fireEvent.click(screen.getByRole('button', { name: '排日期' }));
    expect(await screen.findByRole('button', { name: '复制文字' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '分享图片' })).toBeTruthy();
    expect(screen.getAllByText((_, el) => /过世当天（2026年12月8日，农历十月/.test(el?.textContent ?? '') && ![...(el?.children ?? [])].some((c) => /过世当天（2026年12月8日/.test(c.textContent ?? '')))[0] /* 日期被断行包成一块 */).toBeTruthy();
    expect(document.querySelector(`a[href="#/pick?e=jisi&m=2026-12&d=2026-12-14&zq=${encodeURIComponent('头七')}"]`)).toBeTruthy();
    const copied: string[] = [];
    Object.assign(navigator, { clipboard: { writeText: async (t: string) => void copied.push(t) } });
    Object.assign(navigator, { share: undefined });
    fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
    await waitFor(() => expect(copied.length).toBe(1));
    expect(copied[0]).toContain('头七：2026年12月14日');
    expect(copied[0]).toMatch(/头七：[^\n]*（农历/);
  });
});

describe('坐向工具年份栏（I-34）', () => {
  it('岁破、三煞的「只搬进去、不动工就不受影响」合成一句', async () => {
    const { mergeNoWork } = await import('../src/ui/dianji/Tools');
    const a = '只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐的那一方（大门背后）今年逢岁破（背后正冲着今年的太岁）';
    const b = '只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：房子坐的那一方（大门背后）今年犯三煞（三煞落在背后这一方）';
    const r = mergeNoWork([{ mark: '·', text: a }, { mark: '·', text: b }, { mark: '✓', text: '别的' }]);
    expect(r.length).toBe(2);
    expect(r[0].text.split('不受影响').length - 1).toBe(1);
    expect(r[0].text).toContain('今年逢岁破（背后正冲着今年的太岁）、犯三煞');
  });
});

describe('坐向工具说法（I-29、I-33）', () => {
  it('I-29：室内装修不说「已经是上吉，不再往上升」；别的事照旧', async () => {
    const { zxSteps } = await import('../src/ui/dianji/Tools');
    const st = ['和你很合（三合），但已经是「上吉」，不再往上升'];
    expect(zxSteps(st, 'zhuangxiu')[0]).toBe('和你很合（三合），但室内装修按老规矩不因生肖相合升等');
    expect(zxSteps(st, 'dongtu')[0]).toBe(st[0]);
  });
  it('I-33：相合的时辰没进推荐的说清为什么', async () => {
    const { notRecWhy } = await import('../src/ui/dianji/Tools');
    const win = '辰巳午未申酉戌';
    expect(notRecWhy({ zhi: '辰', bad: ['旬中空亡：嫁娶上任等忌（本事所忌）'] }, new Set(), new Set(), win)).toBe('（逢旬中空亡，这件事忌）');
    expect(notRecWhy({ zhi: '丑' }, new Set(), new Set(), win)).toBe('（不在 7–21 点里）');
    expect(notRecWhy({ zhi: '午' }, new Set(), new Set(['午']), win)).toBe('（这天古书说这个时辰勿取）');
    expect(notRecWhy({ zhi: '午' }, new Set(['午']), new Set(), win)).toBe('');
  });
});

describe('坐向免费试用换了一套（I-30、I-31、I-13）', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
  });
  afterEach(() => vi.unstubAllGlobals());
  const zhang = { name: '张哥家', birth: '1985-04-10', nvBirth: '1987-09-01', shan: '子' };
  const wang = { name: '王姐家', single: true, nanName: '王姐', sex: '女', birth: '1990-06-15', shan: '午' };
  it('那次按张哥家算的，切到王姐家：说清结果在张哥家那一套，不说「下面是你那次算的结果」；生日栏写王姐', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 1, sets: [zhang, wang] }));
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ zuoxiang: 1 }));
    localStorage.setItem('huangli.toolTrial.last', JSON.stringify({ zuoxiang: { shan: '子', place: '家', birth: '1985-04-10', event: 'dongtu', date: '2026-12-09', time: '', set: '张哥家' } }));
    render(<Tools id="zuoxiang" trial spent />);
    expect(screen.getByText(/结果在那一套下面/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('下面是你那次算的结果');
    expect(screen.getByText(/王姐的生日/)).toBeTruthy();
  });
  it('I-13：要办的事不默认；选了店铺默认开业开张', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ ...wang, places: [{ name: '二店', shan: '卯', shop: true }] }] }));
    render(<Tools id="zuoxiang" />);
    const ev = screen.getByLabelText(/要办的事/) as HTMLSelectElement;
    expect(ev.value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: '二店' }));
    expect((screen.getByLabelText(/要办的事/) as HTMLSelectElement).value).toBe('kaiye');
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
  });
});
