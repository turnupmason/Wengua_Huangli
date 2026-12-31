// @vitest-environment jsdom
/**
 * 第三十三批第 4 组：日课单的单子页（真的 App ＋ 真的服务器函数）。不改任何一天的等级。
 * 定了一天就收起、一句话不说两遍、一屏一个主按钮。资料均为虚构。
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { linesOf, see, setup, tap } from './one-voice/kit';

beforeAll(async () => { await setup(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });

const KEY = 'huangli.pro.v1';
const base = (type: string, items: string[], over: object = {}) => ({ id: '20261222-0001', type, createdAt: '2026-12-22T01:00:00.000Z', office: '', master: '', client: '', couple: null, print: { client: true, couple: true }, from: '2026-12', months: 2, items, choices: {}, finals: [], home: true, ...over });
const open = async (c: { id: string } & Record<string, unknown>, tag: string, ...acts: ((el: HTMLElement) => Promise<void>)[]) => see(`#/pro?c=${c.id}`, { member: true, ls: { [KEY]: [c] }, tag, act: async (el) => { for (const a of acts) await a(el); } });
const flat = (el: Element | null) => (el?.textContent ?? '').replace(/[\u200b\u2060]/g, '').replace(/\u00a0/g, ' ');
const item = (p: { el: Element }, id: string) => p.el.querySelector(`#pro-item-${id}`)!;
const RU = base('ruzhai', ['banjia']);
const SET = tap(/^定为此日$/), AGAIN = tap(/^换一天$/), KEEP = tap(/^不换了$/);

describe('每件事一张卡', () => {
  it('定了一天就只留那一天和时辰；「换一天」列回来，「不换了」再收起', async () => {
    const before = await open(RU, '没定'), set = await open(RU, '定了', SET), again = await open(RU, '换', SET, AGAIN), kept = await open(RU, '不换', SET, AGAIN, KEEP);
    const cards = (p: { el: Element }) => item(p, 'banjia').querySelectorAll('.pro-cands > li').length, rank = (p: { el: Element }) => !!item(p, 'banjia').querySelector('.alm-rank');
    expect(cards(before)).toBeGreaterThan(1);
    expect([cards(set), rank(set), cards(kept), rank(kept)]).toEqual([1, false, 1, false]);
    expect([cards(again), rank(again)]).toEqual([cards(before), true]);
    expect(flat(item(again, 'banjia'))).toMatch(/现在定的是\d{4}年\d+月\d+日（周.）。/);
  });
  it('推荐的那天日期、等级、几点能用只写一遍（下面第一张只留读屏听的日期）', async () => {
    const p = await open(RU, '没定'), li = item(p, 'banjia').querySelector('.pro-cands > li')!;
    expect(li.className).toContain('is-top');
    expect(li.querySelector('.pro-d > .sr b')!.textContent).toMatch(/\d+月\d+日/);
    const both = flat(item(p, 'banjia').querySelector('.alm-rank-row.is-best')) + flat(li);
    expect((both.match(/这天只有/g) ?? []).length).toBeLessThan(2);
  });
  it('跟着前一件排，只说一句；定了以后不再问从哪个月起', async () => {
    const SHOP = base('kaidian', ['qiyue', 'dongtu', 'kaiye'], { choices: { qiyue: { date: '2026-12-30' }, dongtu: { date: '2027-01-14' } } });
    const p = await open(SHOP, '开店'), kai = flat(item(p, 'kaiye'));
    expect(kai).toMatch(/从装修完工[^。]*起排。/); // 开业从装完那天起排，不是动工第二天（盲审三 t07m-1）
    expect(kai).not.toMatch(/现在跟着|只能排在它之后|往后挑/);
    expect(kai).toContain('这一项从哪个月起');
    expect(flat(item(p, 'dongtu'))).not.toContain('这一项从哪个月起');
  });
  it('自己填日期的不马上收起（手机上转日期轮，停一下就算填了一次），点「就这天」才收', async () => {
    const TYPE = async (el: HTMLElement) => { fireEvent.change([...el.querySelectorAll('.pro-form label')].find((x) => x.textContent!.includes('自己定日期'))!.querySelector('input[type=date]')!, { target: { value: '2027-01-09' } }); };
    const typed = await open(RU, '自定', TYPE), done = await open(RU, '自定收起', TYPE, tap(/^就这天$/));
    expect(item(typed, 'banjia').querySelector<HTMLInputElement>('input[type=date]')!.value).toBe('2027-01-09');
    expect(item(done, 'banjia').querySelector('input[type=date]')).toBeNull();
    expect(flat(item(done, 'banjia').querySelector('.pro-custom'))).toContain('2027年1月9日');
  });
  it('点了的时辰是选中的；要避开的：家用一句钟点，替客户出的列全、按凶大凶归拢', async () => {
    const HOUR = tap(/^[子丑寅卯辰巳午未申酉戌亥]时（/);
    const home = item(await open(RU, '家用时辰', SET, HOUR), 'banjia'), pro = item(await open({ ...RU, home: false, office: '某某堂', master: '某师傅' }, '专业时辰', SET), 'banjia');
    const on = [...home.querySelectorAll('.pro-hours button[aria-pressed="true"]')];
    expect(on).toHaveLength(1);
    expect(home.querySelector<HTMLTextAreaElement>('.pro-form textarea[aria-label="时辰（选填）"]')!.value[0]).toBe(on[0].textContent![0]);
    expect(flat(home)).toMatch(/避开：(?:前一晚 23 点到 \d+(?: 点、)?)?[\d–、]* 点。/);
    expect(flat(pro)).toMatch(/避开：[子丑寅卯辰巳午未申酉戌亥、]+时（(大凶|凶)）/);
  });
});

it('定稿后按钮变成一句状态，下面说改了怎么办；定稿前只有一个主按钮', async () => {
  const c = { ...RU, choices: { banjia: { date: '2027-01-08', hour: '巳时（9–11 点，上午）' } } };
  const sure = async (el: HTMLElement) => { const b = [...el.querySelectorAll<HTMLInputElement>('#pro-review input[type=checkbox]')][0]; b?.click(); };
  const p = await open(c, '定稿', sure, tap(/^定稿$/)), b = p.el.querySelector<HTMLButtonElement>('#pro-review .pro-final')!;
  expect([flat(b), b.disabled]).toEqual(['已定稿（第 1 版）', true]);
  expect(flat(p.el.querySelector('#pro-review'))).toContain('改完再定稿一次');
});

describe('几家店分得开（34h-1）', () => {
  it('填了抬头的，单子列表和单子页标题都写店名；没填的写是哪种单子', async () => {
    const shops = [base('kaidian', ['kaiye'], { id: '20261222-0011', office: '城东店（虚构）' }), base('kaidian', ['kaiye'], { id: '20261222-0012', office: '城西店（虚构）' }), base('kaidian', ['kaiye'], { id: '20261222-0013' })];
    const home = await see('#/pro', { member: true, ls: { [KEY]: shops }, tag: '三家店' });
    const rows = [...home.el.querySelectorAll('.pro-list li')].map((x) => linesOf(x)[0]);
    expect(rows.join('｜')).toMatch(/城东店（虚构）/);
    expect(rows.join('｜')).toMatch(/城西店（虚构）/);
    expect(rows.filter((x) => /开业开店日课/.test(x)).length).toBeGreaterThan(0);
    expect(flat((await open(shops[0], '店名')).el.querySelector('.pro-page h2'))).toBe('城东店（虚构）');
  });
});

it('月份框和日期框一样不许比格子宽（iPhone 上原生框自带宽度，伸出卡片 22px）', () => {
  expect(readFileSync('src/redesign.css', 'utf8')).toMatch(/\.app input:is\(\[type='date'\], \[type='time'\], \[type='month'\]\) \{ min-width: 0; max-width: 100%;/);
});

describe('一句话只在一处说', () => {
  it('两件都定了才有的提醒只在后看到的那张卡说；已定稿没改过的不再叫人「去定稿」', async () => {
    const WED = base('marriage', ['anchuang', 'jiaqu'], { couple: { groom: '戌', bride: '子' }, from: '2027-01', months: 6, choices: { anchuang: { date: '2027-01-14' }, jiaqu: { date: '2027-01-23' } } });
    const p = await open(WED, '安床离婚期九天'), said = ['jiaqu', 'anchuang'].map((id) => /通常婚前几天安床/.test(flat(item(p, id))));
    expect(said).toEqual([false, true]);
    expect(flat(p.el.querySelector('.pro-page'))).toContain('去定稿');
    const fin = await open({ ...RU, choices: { banjia: { date: '2027-01-08', hour: '巳时（9–11 点，上午）' } } }, '定稿了', async (el) => { el.querySelector<HTMLInputElement>('.pro-sure input')?.click(); }, tap(/^定稿$/));
    expect(flat(fin.el.querySelector('.pro-page'))).not.toContain('去定稿');
  });
  it('建房安葬没选坐山，不摆空的坐山资料卡', async () => {
    const p = await open(base('zaozang', ['anzang']), '没坐山');
    expect([...p.el.querySelectorAll('.pro-card h3')].map(flat).filter((x) => /坐山/.test(x))).toEqual([]);
  });
});

describe('盖章的那天要有好钟点（主线补充 1）', () => {
  const wed = (groom: string, bride: string, over: object = {}) => base('marriage', ['nacai', 'jiaqu'], { couple: { groom, bride }, from: '2027-01', months: 6, ...over });
  const head = (p: { el: Element }, id: string) => flat(item(p, id).querySelector('.alm-rank-row.is-best .alm-rank-head')), day = (p: { el: Element }, id: string) => flat(item(p, id).querySelector('.alm-rank-row.is-best b'));
  it('同是上吉：1月23日的好时辰都和新人相刑，「最吉」给时辰没毛病的 2月26日；23日等级不变，照列', async () => {
    const p = await open(wed('戌', '子'), '最吉有钟点');
    expect(head(p, 'jiaqu')).toBe('候选里最好：等级最高，所以排第一');
    expect(day(p, 'jiaqu')).toMatch(/^2027年2月26日/);
    expect([...item(p, 'jiaqu').querySelectorAll('.pro-cands > li')].map(flat).find((x) => x.includes('2027年1月23日'))).toMatch(/^上吉.*好时辰都和新人相刑/);
    const set = await open(wed('戌', '子', { choices: { jiaqu: { date: '2027-01-23' } } }), '老单子定了 23 日');
    expect(item(set, 'jiaqu').querySelector('.seal.is-best')).toBeNull();
  });
  it('同一等级里哪天都没有好钟点：章照给，当场说「这天没有好钟点」；定了以后也写着', async () => {
    const p = await open(wed('午', '卯'), '都没好钟点');
    expect(head(p, 'jiaqu')).toContain('排第一。这天没有好钟点');
    expect(head(await open(wed('戌', '子'), '过大礼'), 'nacai')).toMatch(/最近的好日子：.*这天没有好钟点$/);
    const set = item(await open(wed('午', '卯'), '定了', async (el) => { [...el.querySelectorAll<HTMLElement>('#pro-item-jiaqu button')].find((b) => /定为此日/.test(flat(b)))!.click(); }), 'jiaqu');
    expect(set.querySelector('.seal.is-best')).toBeTruthy();
    expect(flat(set.querySelector('.pro-cands'))).toContain('这天没有好钟点');
  });
});

it('没有好钟点怎么算：只剩「平」的算；签约只剩 7–9 点（人家没上班）的算；下葬午后有吉时的不算', async () => {
  const { withHours } = await import('../src/domain/proHours');
  const nh = (event: string, good: Record<string, string>) => !!withHours({ cautions: [] } as never, [...'子丑寅卯辰巳午未申酉戌亥'].map((zhi) => ({ zhi, verdict: good[zhi] ?? '凶', range: '' })) as never, event).nh;
  expect([nh('banjia', { 巳: '平' }), nh('banjia', { 巳: '次吉' }), nh('qiyue', { 辰: '吉' }), nh('qiyue', { 巳: '吉' }), nh('anzang', { 未: '吉' })]).toEqual([true, false, true, false, false]);
});

describe('填资料（主线补充 2、3）', () => {
  it('属狗的先看到 1994、2006、1982，1958 排最后；替客户出的也不列还没成年的 2018（大屏 13）', async () => {
    const years = async (home: boolean) => { const p = await open(base('marriage', ['jiaqu'], { home, couple: { groom: '戌', bride: '' } }), `生年${home}`); return [...p.el.querySelector('#pro-groom')!.closest('.pro-pair')!.querySelectorAll('select')[1].options].slice(1).map((o) => o.textContent!.replace(/ \S\S(?=、|$)/g, '')); };
    expect(await years(true)).toEqual(['1994', '2006', '1982', '1970', '1958']);
    expect(await years(false)).toEqual(['1994、1934', '2006、1946', '1982', '1970', '1958']);
  });
  it('必填只有一种写法：写在后面，前面不打星', async () => {
    const p = await open(base('baobao', ['manyue'], { home: false }), '必填');
    const need = [...p.el.querySelectorAll('.pro-form :required')].map((x) => flat(x.closest('label')!.querySelector('span')));
    expect(need).toHaveLength(3);
    for (const t of need) expect(t).toMatch(/必填$/);
    expect(readFileSync('src/ui/pro.css', 'utf8')).not.toMatch(/:required/);
  });
});

describe('自家开店的店名（34h-1）', () => {
  const shop = (over: object = {}) => base('kaidian', ['qiyue', 'kaiye'], { office: '旺角店', choices: { qiyue: { date: '2026-12-30', hour: '巳时' }, kaiye: { date: '2027-01-23', hour: '巳时' } }, ...over });
  const FIN = [async (el: HTMLElement) => { el.querySelector<HTMLInputElement>('.pro-sure input')?.click(); }, tap(/^定稿$/)];
  it('定稿后倒数、「我的」写「旺角店开业」，和选日子里自己写店名同一个叫法；同一天两处定的只列一次', async () => {
    let kept = '', names: string[] = [], called = '', ls: Record<string, unknown> = {};
    await open(shop(), '开店定稿', ...FIN, async () => { kept = localStorage.getItem('huangli.kept.v1') ?? ''; const m = await import('../src/services/picked'); names = m.comingDates('').map((x) => x.name); localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaiye: '2027-01-23' })); called = m.calledAs('kaiye', '2027-01-23'); names.push('|', ...m.comingDates('').map((x) => x.name)); ls = { 'huangli.kept.v1': JSON.parse(kept) }; });
    expect(names).toEqual(['旺角店签约', '旺角店开业', '|', '旺角店签约', '旺角店开业']); // 同一张单子是同一家店（34i-1）
    expect(called).toBe('旺角店开业');
    expect(flat((await see('#/today', { member: true, ls: { 'huangli.kept.v1': { x: (Object.values(ls['huangli.kept.v1'] as object)[0] as { shop?: string }[]).filter((k) => k.shop) } }, tag: '首页' })).el)).toMatch(/旺角店开业/);
    expect((await see('#/wode', { member: true, ls, tag: '我的' })).el.querySelector('[aria-label*="旺角店开业"]')).toBeTruthy();
    const { chainOf } = await import('../src/domain/after');
    expect(chainOf('旺角店开业')).toBe('open');
  });
  it('替客户出的单子还是写客人；单子没写抬头、选日子里写过店名的，照选日子的', async () => {
    let guest: string[] = [], own: string[] = [];
    const m = await import('../src/services/picked');
    const { keepSheet } = await import('../src/ui/ProView');
    const { finalize } = await import('../src/domain/pro');
    const J = { level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '壬寅', jianchu: '除' } as never;
    localStorage.clear(); keepSheet(finalize({ ...shop({ home: false, office: '某某堂', master: '某师傅', client: '陈先生' }) } as never, () => J), true); guest = m.comingDates('').map((x) => x.name);
    localStorage.clear(); localStorage.setItem('huangli.picked.v1', JSON.stringify({ kaiye: '2027-01-23' })); localStorage.setItem('huangli.picked.info.v1', JSON.stringify({ 'kaiye|2027-01-23': { n: '二店开张' } }));
    keepSheet(finalize({ ...shop({ office: '' }) } as never, () => J)); own = m.comingDates('').map((x) => x.name);
    expect(guest).toEqual(['陈先生：签约交易', '陈先生：开业开张']);
    expect(own).toEqual(['签约', '二店开张']);
  });
});

describe('繁体设置：客人、店名、地址、署名照填的写', () => {
  const OWN = { client: '陈东风（老客户）', office: '叶记（旺角店）', master: '张师傅（岁寒堂）', addr: '东门街 8 号（楼上叶记旁）' };
  const c = base('ruzhai', ['banjia'], { ...OWN, home: false, zhuBirth: '1985-06-06', choices: { banjia: { date: '2027-01-23', hour: '巳时（9–11 点，上午）' } } });
  it('标题、客户单横排竖排、核对单里原样，旁边 App 自己的字照转；复制和倒数那句也一样', async () => {
    const { setLang, follow, toFan } = await import('../src/domain/fanti');
    for (const x of Object.values(OWN)) expect(toFan(x)).not.toBe(x); // 样本里都有转了会变的字
    const fan = async (el: HTMLElement) => { setLang('fan', false); await new Promise((ok) => setTimeout(ok, 50)); void el; };
    const FIN = [async (el: HTMLElement) => { el.querySelector<HTMLInputElement>('.pro-sure input')?.click(); }, tap(/^定稿$/)];
    try {
      const page = await open(c, '繁体单子页', fan);
      expect(flat(page.el.querySelector('h2'))).toBe(OWN.client);
      expect(flat(page.el)).toContain('資料');
      for (const [tag, red] of [['横排', false], ['竖排', true]] as const) {
        const p = await open(c, `繁体${tag}`, ...FIN, async (el) => { el.querySelector<HTMLElement>('#pro-client-1')!.click(); await new Promise((ok) => setTimeout(ok, 300)); const box = [...el.querySelectorAll('label')].find((l) => /^竖排/.test(flat(l)))?.querySelector('input'); if (box && box.checked !== red) fireEvent.click(box); await new Promise((ok) => setTimeout(ok, 100)); }, fan);
        const t = flat(p.el.querySelector('.print-sheet'));
        for (const x of Object.values(OWN)) expect(t.replace(/\s/g, ''), tag).toContain((red ? x.replace('8', '八') : x).replace(/\s/g, ''));
        expect(t).toMatch(/擇日師/); expect(t).toMatch(/農曆/);
      }
      expect(follow(`致 ${OWN.client}，这天宜搬家`)).toBe(`致 ${OWN.client}，${toFan('这天宜搬家')}`);
    } finally { setLang('jian', false); }
  });
  it('存成的图：折了行、字间空开、竖排一个字一个字画，名字都不转', async () => {
    const { setLang } = await import('../src/domain/fanti');
    const { shareSheetImage } = await import('../src/domain/shareImage');
    const { shareRedSheet } = await import('../src/domain/redSheetImage');
    localStorage.setItem(KEY, JSON.stringify([c]));
    let drawn = '';
    const ctx = new Proxy({ font: '', fillText: (s: string) => { drawn += s; }, measureText: (s: string) => ({ width: [...s].length * 60 }) } as Record<string, unknown>, { get: (o, k) => (k in o ? o[k as string] : () => ({})) });
    const get = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never), blob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((ok) => ok(null));
    const bare = () => drawn.replace(/\s/g, '').replace(/︵/g, '（').replace(/︶/g, '）'); // 竖排的括号是竖写体
    try {
      setLang('fan', false);
      await shareSheetImage({ office: OWN.office, title: '入宅日课', to: `致 ${OWN.client}`, meta: [], day: '2026年12月22日择', items: [{ what: '入宅', day: '2027年1月23日', hour: '巳时', rows: [['农历', ['腊月十六']]] }], master: `择日师：${OWN.master}`, shop: `馆址：${OWN.addr}`, seal: true, basis: '依据' }, 'x.png');
      for (const x of Object.values(OWN)) expect(bare()).toContain(x.replace(/\s/g, ''));
      expect(bare()).toContain('農曆');
      drawn = '';
      await shareRedSheet([{ text: `致　${OWN.client}`, kind: 'body' }, { text: '农历腊月十六', kind: 'body' }, { text: `馆址：东门街八号（楼上叶记旁）`, kind: 'note' }, { text: OWN.office, kind: 'head', end: true }] as never, 'x.png');
      expect(bare()).toContain(OWN.client); expect(bare()).toContain('东门街八号（楼上叶记旁）'); expect(bare()).toContain(OWN.office); expect(bare()).toContain('農曆');
    } finally { setLang('jian', false); get.mockRestore(); blob.mockRestore(); localStorage.clear(); }
  });
});
