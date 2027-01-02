/**
 * 第八轮修复组 B（日课单）：汇总 K1–K16、T4、T8、T9、R10，D-0035 F11–F14、F17、F18、F24–F31 在日课单里的部分。
 * 每条对着汇总里的原复现写；只用虚构资料。
 */
import { fireEvent, render, waitFor, within } from '@testing-library/react';
import * as api from '../src/services/api';
import {
  buyiAsk, buyiOn, candBound, candCap, chongFamilyOf, chongHead, chongLine, dedupeLines, downCause, fenjinOf, finalize, isBlank, KE_TYPES, loadCommissions,
  newCommission, newYearDay, nearOrder, noCandWhy, orderWarnings, prevBound, saveCommission, sanitizeImport, sinkSame, siZhuClash, xzGoodTail, zhuOfItemOf, ZHENG_XIANG,
  type Commission,
} from '../src/domain/pro';
import { ProView, sortCautions, zxPlain, heiBoth } from '../src/ui/ProView';
import { deadKnownSay } from '../src/domain/plain';
import { toFanFor } from '../src/domain/fanti';
import { taishenWarn } from '../src/domain/taishen';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const day = (date: string, ganzhi: string, tier: string, more: Partial<AlmanacJudgedData> = {}): AlmanacJudgedData =>
  ({ date, ganzhi, lunarLabel: '腊月初一', jianchu: '开', level: '吉', reasons: [], cautions: [], ji: [], zonghe: { tier, why: [], yes: [], no: [], key: [] }, ...more }) as unknown as AlmanacJudgedData;

describe('pro.ts 说法与先后（K、T4、F）', () => {
  it('K13-4、R12：冲煞一句和今日页同一套——两个正冲干支、不列九十岁以上', () => {
    // 2027-01-17 丙申日：正冲庚寅、壬寅
    const s = chongLine('2027-01-17');
    expect(s).toMatch(/^冲虎（庚寅、壬寅正冲），煞南，属虎 [\d、]+ 岁的人当天多留意$/);
    expect(s.match(/\d+/g)!.map(Number).every((a) => a <= 90)).toBe(true);
  });
  it('K14-5：四柱只有相刑不说「不可互冲」，只有相冲不说贵人解', () => {
    const all = ['2027-03-06', '2027-05-18', '2028-02-21'].flatMap((d) => '子丑寅卯辰巳午未申酉戌亥'.split('').map((z) => siZhuClash(d, `${z}时`))).filter(Boolean);
    expect(all.length).toBeGreaterThan(0);
    for (const x of all) {
      expect(/相冲/.test(x)).toBe(/不可互冲/.test(x));
      expect(/[月日时]\S相刑/.test(x)).toBe(/贵人、六合来解/.test(x)); // 巳申写「合中带刑」的不算（N39-11）
      expect(x).not.toMatch(/只提醒/);
    }
  });
  it('K8-3：专业版自定的凶日默认不印「此日另有不宜」，家用版照旧默认印；K8-4：自定的平日也给勾', () => {
    const bad = { level: '忌' as const, zonghe: { tier: '凶' } } as unknown as AlmanacJudgedData;
    const flat = { level: '吉' as const, zonghe: { tier: '平' }, cautions: [] } as unknown as AlmanacJudgedData;
    expect(buyiOn({ home: false }, { custom: true }, bad)).toBe(false);
    expect(buyiOn({ home: true }, { custom: true }, bad)).toBe(true);
    expect(buyiOn({ home: false }, { custom: true, buyi: true }, bad)).toBe(true);
    expect(buyiAsk({ custom: true }, flat)).toBe(true);
    expect(buyiOn({ home: true }, { custom: true }, flat)).toBe(false);
  });
  it('K6-2、K7-2、K7-3、T4.2：没日子时不说「降一等后仍是次吉」「换年以后」，按月数说', () => {
    const one = [day('2027-05-10', '甲子', '凶'), day('2027-05-11', '乙丑', '平')];
    expect(noCandWhy(one, '2027-01-01', { type: 'marriage' })).toMatch(/^这个月诸书合看/);
    const yr = (d: string) => ({ ...day(d, '甲子', '凶'), zonghe: { tier: '凶', why: ['今年（未年）太岁冲新娘的生肖，降一等'], yes: [], no: [], key: [] } }) as unknown as AlmanacJudgedData;
    const s = noCandWhy([yr('2027-03-10'), yr('2027-04-10')], '2027-01-01', { type: 'marriage', later: '2028-05-18' });
    expect(s).toMatch(/^这两个月/);
    expect(s).not.toMatch(/换年（|降一等后仍是「次吉」|降一等后没有/);
    expect(s).toMatch(/最早能办的日子见下面/);
    // 跨立春：只有立春前几天那一年（丙午）犯的，不拿来说整段
    const mixed = [yr('2027-02-02'), day('2027-02-10', '甲子', '平'), day('2027-03-10', '乙丑', '平')];
    expect(noCandWhy(mixed, '2027-01-01', { type: 'marriage' })).not.toMatch(/丙午年/);
  });
  it('T4.1、T4.2：相合说明、降等原因不讲「不再往上升」「降过一等」', () => {
    const j = { level: '吉', zonghe: { tier: '次吉', base: '上吉', why: [], yes: [], no: [], key: [], xz: { cls: '命重', veto: [], minor: ['x'], good: ['x'], notes: [] } }, ji: [] } as unknown as AlmanacJudgedData;
    expect(xzGoodTail(j)).not.toMatch(/不再往上升|不升等/);
    const d = { zonghe: { why: ['另有 2 条旧书讲究说这天不太好，降一等'] } } as unknown as AlmanacJudgedData;
    expect(downCause([d], '宅主')).toBe('因几条旧讲究不太好，差了一些');
  });
  it('K13-2：冲人的卡头说「留意即可」，不说「只作提醒」；K13-3：合伙人不出「合伙人合伙人甲」', () => {
    expect(chongHead(['女主人（属虎）'], 'zhuangxiu', false, true, true)).toBe('这天冲女主人（属虎），留意即可');
    expect(chongFamilyOf({ family: [{ name: '合伙人甲（虚构）', gz: '庚申', rel: '合伙人' }] }, '甲寅')).toEqual(['合伙人甲（虚构）（属猴）']);
  });
  it('F29：开店日课装修开工不和签约同一天；装修入伙填了工期，安门、安灶排在装修后段', () => {
    expect(prevBound('kaidian', 'dongtu', (id) => (id === 'qiyue' ? '2027-02-05' : undefined))?.strict).toBe(true);
    const c = { ...newCommission('zhuangxiu', '2027-01'), gongqi: 60, choices: { dongtu: { date: '2027-01-10' } } };
    const b = candBound(c, 'anmen', (id) => c.choices[id as 'dongtu']?.date);
    expect(b?.date).toBe('2027-02-09');
    expect(b?.label).toMatch(/^装修后段（开工后约 30 天/);
    expect(candBound(c, 'banjia', (id) => c.choices[id as 'dongtu']?.date)?.label).toMatch(/开工后约 2 个月/); // K14-1
  });
  it('F29：没填工期，安门和装修开工同一天提醒一句；K2-5：纳采和安床同一天提醒一句', () => {
    const w = orderWarnings('zhuangxiu', (id) => (id === 'dongtu' || id === 'anmen' ? '2026-12-26' : undefined)).map((x) => x.text).join('\n');
    expect(w).toMatch(/安门（装大门）和装修开工定在同一天/);
    const m = orderWarnings('marriage', (id) => (id === 'nacai' || id === 'anchuang' ? '2027-01-23' : undefined)).map((x) => x.text).join('\n');
    expect(m).toMatch(/纳采（过大礼）和安床定在同一天/);
    expect(orderWarnings('marriage', (id) => (id === 'anchuang' ? '2027-01-01' : id === 'jiaqu' ? '2027-02-21' : undefined))[0].text).not.toMatch(/不必理会/); // K8-6
  });
  it('K11-1：自己定的后一项早于已定的前一项（先后已反），不拿来缩前一项的候选', () => {
    const c = { ...newCommission('zhuangxiu', '2027-01'), choices: { dongtu: { date: '2027-02-17' }, anzao: { date: '2027-01-03', custom: true } } } as Commission;
    expect(candCap(c, 'dongtu', (id) => c.choices[id]?.date)).toBeUndefined();
    const c2 = { ...c, choices: { anzao: { date: '2027-01-03', custom: true } } } as Commission;
    expect(candCap(c2, 'dongtu', (id) => c2.choices[id]?.date)?.date).toBe('2027-01-03');
  });
  it('F06 B：按日期挑的，除夕、正月初一有别的能用的日子时不当第一张，就算只有它是次吉', () => {
    expect(newYearDay('2027-02-05')).toBe('除夕');
    expect(newYearDay('2027-02-06')).toBe('正月初一');
    const xs = nearOrder([day('2027-02-05', '乙卯', '次吉'), day('2027-02-17', '丁卯', '平')]);
    expect(xs[0].date).toBe('2027-02-17');
    // 丧事（按日子先后）照 nearFirst，不在这里让
    expect(nearOrder([day('2027-02-05', '乙卯', '次吉'), day('2027-02-17', '丁卯', '平')], true)[0].date).toBe('2027-02-05');
  });
  it('F30、K12：同一等级里排后的只在同级里挪，等级不变', () => {
    const xs = [{ t: '次吉', n: 'a' }, { t: '次吉', n: 'b' }, { t: '平', n: 'c' }, { t: '平', n: 'd' }];
    expect(sinkSame(xs, (x) => x.t, (x) => x.n === 'a' || x.n === 'c').map((x) => x.n).join('')).toBe('badc');
  });
  it('K14-7、K14-8：核对单「最多算平」和「只有几点以后能用」、同一宿不吉只留一条', () => {
    expect(dedupeLines([['·', '值日的柳宿，老说法不吉'], ['·', '这天值日的星宿是柳土獐，老说法不吉，只提醒']])).toHaveLength(1);
    const out = dedupeLines([['✕', '只有北京时间 22:10 以后能用：交节以前按上个月'], ['·', '这件事的时段里没有能用的时辰，最多算「平」'], ['·', '值日的虚宿，老说法不吉'], ['·', '虚宿值日，安葬古书说忌']]);
    expect(out.length).toBe(2);
  });
  it('F28：分金选填，没填不印；只收有坐山的那几处', () => {
    const c = { ...newCommission('kaidian', '2027-01'), items: ['kaiye'], shan: { shan: '巽', jian: '' }, fenjin: { 店门: '丙午', 坟: '甲子' } } as Commission;
    expect(fenjinOf(c)).toEqual([['店门', '丙午']]);
    expect(fenjinOf({ ...c, fenjin: { 店门: '  ' } })).toEqual([]);
    const v = finalize({ ...c, home: true, choices: { kaiye: { date: '2027-03-15' } } }, () => null).finals[0];
    expect(v.fenjin).toEqual([['店门', '丙午']]);
  });
  it('F14：四维山可选「不兼（正向）」，发给服务器不带兼向；导入照收', () => {
    const c = { ...newCommission('zaozang', '2027-01'), items: ['shuzao'], shan: { shan: '巽', jian: ZHENG_XIANG }, zhuBirth: '1980-04-04' } as Commission;
    const z = zhuOfItemOf(c, KE_TYPES.zaozang.items[0]);
    expect(z?.shan).toBe('巽');
    expect(z?.jian).toBeUndefined();
    expect(sanitizeImport(c).dropped).toEqual([]);
  });
  it('F26：家用版新建时自动带入「我家」、之后什么都没动的，退出时算空委托', () => {
    const c = { ...newCommission('ruzhai', '2027-01'), home: true, zhuBirth: '1980-04-04', jiaAuto: '0:0' } as Commission;
    expect(isBlank(c)).toBe(true);
    expect(isBlank({ ...c, choices: { banjia: { date: '2027-01-23' } } })).toBe(false);
  });
  it('F18：丧事日课三件都按过世的人看，安葬另带坟的坐山；填了过世的日子附做七', () => {
    expect(KE_TYPES.sangshi.items.map((i) => i.ruleEvent)).toEqual(['chengfu', 'chubin', 'anzang']);
    const c = { ...newCommission('sangshi', '2026-12'), wangBirth: '1938-02-10', fen: { shan: '子', jian: '' }, death: '2026-12-16', home: true } as Commission;
    const [cf, , az] = KE_TYPES.sangshi.items;
    expect(zhuOfItemOf(c, cf)).toEqual({ wang: '戊寅' });
    expect(zhuOfItemOf(c, az)).toEqual({ wang: '戊寅', fen: '子' });
    const v = finalize({ ...c, choices: { chengfu: { date: '2026-12-20' }, chubin: { date: '2026-12-22' }, anzang: { date: '2026-12-22' } } }, () => null).finals[0];
    expect(v.zuoqi?.map((x) => x.label)).toEqual(['头七', '二七', '三七', '四七', '五七', '六七', '七七']);
    expect(v.zuoqi?.[0].date).toBe('2026-12-22');
    expect(v.wangGz).toBe('戊寅');
    expect(orderWarnings('sangshi', (id) => (id === 'chengfu' ? '2026-12-25' : id === 'anzang' ? '2026-12-22' : undefined)).length).toBe(1);
  });
});

describe('显示层（ProView、plain、fanti、taishen）', () => {
  it('R10：已填过世的人生日，「过世的人属某的…差一些」那句假设句（改字以后）也去掉', () => {
    expect(deadKnownSay('这天冲属虎的人：过世的人属虎的，安葬差一些（填了过世的人的生日会自动算进去）；属虎的孝子当天留意即可')).toBe('这天冲属虎的人：属虎的孝子当天留意即可');
  });
  it('F12、T6.2：《剋择讲义》六十女逢日半吉、时辰勿取合成一句白话，名目不外露', () => {
    const { main, minnan } = sortCautions([
      '《剋择讲义》六十女：乙亥女逢巳日半吉——冲夫宫、犯破碎（闽台通书口径，只作提醒）',
      '《剋择讲义》六十女：年月日已有寅子，乙亥女天嗣绝墓死——时辰勿取丑时',
    ]);
    expect(minnan).toEqual([]);
    expect(main).toEqual(['按《剋择讲义》看新娘的出生年（乙亥）：这天按闽台通书只算半吉；时辰不要选丑时']);
  });
  it('F11：家用版坐向专忌原词合成一句白话（同一天两条只说一次）', () => {
    const s = zxPlain(['坐向专忌（《剋择讲义》子山）：星曜杀日，书说日犯大忌', '坐向专忌（《剋择讲义》子山）：曜杀日，书说日犯大忌', '坐向专忌（《剋择讲义》子山）：刺穴杀（过世的人纳音金），书说取分金相生、吉多可用'], '坟');
    // 第九轮 J6（v6-B1、x14-T3）：写明是哪几条（老通书的说法），不只说「另有 2 条」
    expect(s).toBe('坟的朝向这天另有几条老讲究：星曜杀、刺穴杀（老通书的说法），下葬时分金对好就能用，只是提醒、不影响等级；在意的可以另挑一天，或再请懂行的人看');
    expect(s).not.toMatch(/剋择/);
  });
  it('T4.5：满日黑道一句说完，不说「正取」', () => {
    expect(heiBoth('满')).toBe('按通用说法是黑道日，「满」日在建除里也叫「黑道」，但这件事正宜满日，不碍事');
  });
  it('T4.7：胎神那句不带「（只作提醒）」（竖排存图不过 sayLite）', () => {
    for (const m of ['正月初一', '二月初一', '三月初一', '四月初一', '五月初一', '六月初一', '七月初一', '八月初一', '九月初一', '十月初一', '冬月初一', '腊月初一'])
      expect(taishenWarn(m, '甲子', 'anchuang') + taishenWarn(m, '甲子', 'anzao')).not.toMatch(/只作提醒/);
  });
  it('K3-3：繁体台湾，括号里的「北京时间」不再套「（台灣同一時間）」', () => {
    expect(toFanFor('tw')('当地 6:10（北京时间 22:10）交小寒')).toBe('當地 6:10（北京時間 22:10）交小寒');
    expect(toFanFor('tw')('北京时间 22:10 交小寒')).toBe('北京時間（台灣同一時間）22:10 交小寒');
  });
});

describe('页面', () => {
  const stubRO = () => vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const sheet = (c: Commission, kind: 'client' | 'master' = 'client') => render(<ProView query={`c=${c.id}&print=${kind}&v=1`} entitlement="free" onRetryEntitlement={() => {}} />);
  const judged = (date: string, more: Partial<AlmanacJudgedData> = {}) => ({ ...day(date, '丁亥', '凶'), level: '忌', ...more }) as AlmanacJudgedData;

  it('K4（u5-B1）：家用备注里的「降一等」「只作提醒」一字不改；F13：家用单子不印等级', () => {
    stubRO();
    const c0 = { ...newCommission('kaidian', '2027-01'), home: true, items: ['kaiye'], choices: { kaiye: { date: '2027-01-08', custom: true, note: '老钱说这天只作提醒不碍事，降一等也开，等级不变照办。' } } } as Commission;
    const c = finalize(c0, (_i, d) => judged(d));
    saveCommission(c);
    const v = sheet(c);
    const t = v.getByRole('article').textContent!;
    expect(t).toContain('老钱说这天只作提醒不碍事，降一等也开，等级不变照办。');
    expect(t).not.toMatch(/等级：/);
    expect(t).toContain('这天另有不宜，商量后仍定这天');
  });
  it('K10：安葬客户单「暂避片刻」印「暂避」，不出「暂暂避」；K14-9：丧事单不挂节日名', () => {
    stubRO();
    const c0 = { ...newCommission('zaozang', '2027-01'), office: '某某堂（虚构）', master: '某师傅', items: ['anzang'], choices: { anzang: { date: '2027-02-05' } } } as Commission;
    const c = finalize(c0, (_i, d) => ({ ...judged(d), level: '吉', zonghe: { tier: '次吉', why: [], yes: [], no: [], key: [] }, huibi: ['葬日周堂值「女夫」：下葬那一刻女婿暂避片刻'] }) as unknown as AlmanacJudgedData);
    saveCommission(c);
    const t = sheet(c).getByRole('article').textContent!;
    expect(t).toContain('女婿暂避');
    expect(t).not.toContain('暂暂避');
    expect(t).not.toMatch(/春节|除夕/);
  });
  it('K9、F28：专业版客户单没填分金不印空的「分金：」，填了照印', () => {
    stubRO();
    const base = { ...newCommission('kaidian', '2027-01'), office: '某某堂（虚构）', master: '某师傅', items: ['kaiye'], shan: { shan: '巽', jian: '' }, choices: { kaiye: { date: '2027-03-15' } } } as Commission;
    const a = finalize(base, () => null);
    saveCommission(a);
    const r1 = sheet(a);
    expect(r1.getByRole('article').textContent).not.toMatch(/分金：/);
    r1.unmount();
    localStorage.clear();
    const b = finalize({ ...base, id: 'x2', fenjin: { 店门: '丙午' } }, () => null);
    saveCommission(b);
    expect(sheet(b).getByRole('article').textContent).toContain('店门分金：丙午');
  });
  it('K14-13（z7-T5）：写给孩子本人的不出「致 二宝 · 二宝丙午年生」', () => {
    stubRO();
    const c0 = { ...newCommission('baobao', '2027-01'), home: true, client: '二宝', zhuName: '二宝', zhuBirth: '2026-12-05', items: ['manyue'], choices: { manyue: { date: '2027-01-08' } } } as Commission;
    const c = finalize(c0, () => null);
    saveCommission(c);
    const t = sheet(c).getByRole('article').textContent!;
    expect(t).toContain('致 二宝（丙午年生）');
    expect(t).not.toContain('二宝丙午年生');
  });
  it('K3-2（w8-B5）：「某日择」按定稿记的办事地的日子（北京已过零点印北京那天）', () => {
    stubRO();
    const c0 = { ...newCommission('ruzhai', '2027-01'), home: true, items: ['banjia'], choices: { banjia: { date: '2027-01-23' } } } as Commission;
    const c1 = finalize(c0, () => null, new Date('2026-12-17T17:00:00Z'));
    const c = { ...c1, finals: [{ ...c1.finals[0], where: 'cn' as const, zone: 'Asia/Shanghai' }] };
    saveCommission(c);
    expect(sheet(c).getByRole('article').textContent).toContain('2026年12月18日择');
  });
  it('K15-8（z15-B5）：地址里的版次不存在，页面说一声', () => {
    const c = { ...newCommission('ruzhai', '2027-01'), home: true };
    saveCommission(c);
    const v = render(<ProView query={`c=${c.id}&print=client&v=2`} entitlement="free" onRetryEntitlement={() => {}} />);
    expect(v.container.textContent).toMatch(/没有第 2 版定稿/);
  });
  it('新建时未选用途，焦点移到提示，取消后回到原按钮且不误建委托', () => {
    const v = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    const trigger = [...v.container.querySelectorAll('button')].find((b) => b.textContent!.startsWith('新建：入宅日课'))!;
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(v.getByRole('alert'));
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    fireEvent.click(within(v.getByRole('alert')).getByText('取消'));
    expect(v.queryByRole('alert')).toBeNull();
    expect(loadCommissions()).toEqual([]);
  });
  it('F26（D-0035 A）：首页先问自己家用还是替客户出单，没选就点新建会就地问；家用版新建自动带入「我家」', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们家', birth: '1984-11-02', nvBirth: '1986-03-20', places: [{ name: '新房', shan: '子', newHome: true }] }] }));
    const v = render(<ProView query="" entitlement="free" onRetryEntitlement={() => {}} />);
    expect(v.container.textContent).toContain('先选这张单子给谁用'); // 第三十三批 4-01：两张卡上就写着「自己家用」「替客户出单」，句子里不再念一遍
    fireEvent.click([...v.container.querySelectorAll('button')].find((b) => b.textContent!.startsWith('新建：入宅日课'))!);
    const ask = v.getByRole('alert');
    expect(ask.textContent).toContain('新建「入宅日课」：这张单子是自己家用，还是替客户出单？');
    expect(loadCommissions()).toEqual([]);
    fireEvent.click(within(ask).getByRole('button', { name: '自己家用' }));
    await waitFor(() => expect(loadCommissions()[0]?.home).toBe(true));
    const c = loadCommissions()[0];
    v.rerender(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    await waitFor(() => expect(loadCommissions()[0].zhuBirth).toBe('1984-11-02'));
    expect(loadCommissions()[0].jiaAuto).toBeTruthy();
  });
  it('F26：专业版新建不自动带入「我家」（K5-3 z7-B4）；F27：专业版安葬没填过世的人生日不按本机主祭', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们家', birth: '1984-11-02', nvBirth: '1986-03-20', kids: [{ name: '二宝', birth: '2026-12-05' }] }] }));
    const b = newCommission('baobao', '2026-12');
    saveCommission(b);
    render(<ProView query={`c=${b.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    await new Promise((r) => setTimeout(r, 30));
    expect(loadCommissions()[0].zhuBirth).toBeUndefined();
    localStorage.removeItem('huangli.pro.v1');
    const z = { ...newCommission('zaozang', '2027-01'), items: ['anzang'] } as Commission;
    saveCommission(z);
    const v = render(<ProView query={`c=${z.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    expect(v.container.textContent).not.toMatch(/先按「我家」/);
  });
  it('F25（D-0035 A）、K2-2：婚嫁日课嫁娶卡放第一张，「建议先定下面的嫁娶」不再出', async () => {
    vi.spyOn(api, 'fetchEvent').mockResolvedValue({ days: [], nextGood: null, yearWarn: [] } as never);
    const c = { ...newCommission('marriage', '2027-03'), home: true, couple: { bride: '丑', groom: '亥' } } as Commission;
    saveCommission(c);
    const v = render(<ProView query={`c=${c.id}`} entitlement="member" onRetryEntitlement={() => {}} />);
    const hs = [...v.container.querySelectorAll('.pro-card h3')].map((h) => h.textContent);
    expect(hs.slice(1, 4)).toEqual(['嫁娶（迎亲）', '纳采（过大礼）', '安床'] /* 第三十三批：去掉「二、三、」编号，先后看步骤条 */);
    expect(v.container.textContent).not.toMatch(/建议先定/);
  });
  it('F33 后半（D-0035 A）：竖造挑不出次吉以上时，退一步给到「平」的几天（同安葬口径，实际等级照写）', async () => {
    const { tuiYiBu } = await import('../src/domain/almanacShared');
    const d = { date: '2027-03-08', level: '忌', cautions: [], zonghe: { tier: '凶', why: [], yes: [], no: [], key: [], unYear: { tier: '平', why: ['房子坐向（子山）今年逢岁破'] } } } as unknown as AlmanacJudgedData;
    expect(tuiYiBu([d], false)).toEqual([]);
    expect(tuiYiBu([d], true).map((x) => x.date)).toEqual(['2027-03-08']);
    const src = (await import('node:fs')).readFileSync(require.resolve('../src/ui/ProView.tsx'), 'utf8');
    expect(src).toContain("const loose = grave || it.id === 'shuzao';");
  });
  it('D15-6（n1-R10）：一个人带孩子的女性在宝宝日课里叫「孩子妈妈」，不叫「家里的妈妈」', () => {
    expect(chongFamilyOf({ type: 'baobao', family: [{ name: '孩子妈妈', gz: '甲戌', rel: '孩子妈妈' }] }, '庚辰')).toEqual(['孩子妈妈（属狗）']);
  });
  it('D3-5（m2-R3）：交节前手填的时辰只说按上个月这天的等级，不接「按这个月算」的好话；U11：竖排单复制时去掉 U+2060', async () => {
    const src = (await import('node:fs')).readFileSync(require.resolve('../src/ui/ProView.tsx'), 'utf8');
    expect(src).not.toContain('按这个月算是「${th.verdict}」');
    expect(src).toContain("仍属上个月${oldTier ? `，按上个月算这天是「${oldTier}」` : ''}，不能用");
    expect(src).toContain("e.clipboardData.setData('text/plain', t.replace(/\u2060/g, ''))");
  });
  it('F24（D-0035 A）：已婚两人都填了生日、没选以谁为主，只说「请选一位」', async () => {
    const src = (await import('node:fs')).readFileSync(require.resolve('../src/ui/JiaCard.tsx'), 'utf8');
    expect(src).toContain('以谁为主（已婚的搬家、开业等按主事的那位算，请选一位）'); // 组 D 已做（合并时取 claude/round8 的说法）
  });
});
