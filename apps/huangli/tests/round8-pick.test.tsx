/**
 * 第八轮修复组 F（pick）：选日子页、搜索、典籍检索。资料一律虚构。
 * 汇总 docs/feedback/2026-12-18-第八轮-汇总.md：X1–X12、R5/R9–R14（选日子页说法）、U12–U14；D-0035 F10、F16、F17、F40、F42、F43、F44、F45、F46、F48。
 */
import { pickSource } from './pickSource';
import { render, waitFor, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { searchHints } from '../src/domain/dianji';
import { cleanText } from '../src/domain/dianjiClean';
import { nearFirst, tipName, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { dayTags, leadWhy, oneBook, rankMonth } from '../src/domain/rank';
import { suOnce, splitWhy, nightUse, PickView } from '../src/ui/PickView';
import { noteCut, wrapRows, NOTE_MAX } from '../src/domain/shareImage';
import { babyDayHours, chongLine, hourBanSay, minorTail, snapChongLine } from '../src/domain/share';
import { chongSay, partnerSay, mineWhy, yearSay } from '../src/ui/common';
import { FOR_WHO } from '../src/services/pickArgs';
import { handleAlmanacRequest } from '../server/almanac';

const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);

describe('U12 搜索：漏词、子串误配（只对到已有事项，D-0035 F42、F43）', () => {
  it('子串不误配：交房租不是交房，请人吃饭不是招人', () => {
    expect(ids('交房租')).toEqual(['qiyue']);
    expect(searchEvents('交房租').hits[0].note).toMatch(/不用挑日子/);
    expect(ids('交房')).toEqual(['maifang', 'banjia']);
    for (const q of ['请人吃饭', '请朋友吃饭', '请室友吃饭']) expect(ids(q), q).toEqual(['yanke']);
    expect(ids('请人')).toEqual(['kaiye', 'shangren']);
  });
  it('字面近似不再配错：换房子先给搬家，买奶茶不配开业，拜公婆对婚嫁', () => {
    expect(ids('换房子')[0]).toBe('banjia');
    expect(ids('搬去和女朋友住')[0]).toBe('banjia');
    expect(ids('买奶茶')).toEqual([]);
    expect(searchEvents('买奶茶').none).toMatch(/日常小事，不用挑日子/);
    expect(ids('拜公婆')).toEqual(['jiaqu']);
    expect(ids('搬家好日子')).toContain('banjia'); // 只共两个字的近似照旧
  });
  it('缺的说法都有去处', () => {
    const want: Record<string, string> = { 订机票: 'chuxing', 订酒店: 'chuxing', 抢票: 'chuxing', 铺床: 'anchuang', 送嫁妆: 'jiaqu', 店铺转让: 'qiyue', 盘店: 'qiyue', 办营业执照: 'kaiye', 催款: 'shoucai', 发货: 'qiyue', 买保险: 'qiyue', 政审: 'shangren', 辞职: 'shangren', 离职: 'shangren', 冬节: 'jisi', 寒假回成都: 'chuxing', 过年去海南: 'chuxing', cafe: 'kaiye', coffee: 'kaiye', tiche: 'qiyue', 交屋: 'maifang', 点交: 'maifang', 装潢: 'zhuangxiu', 作醮: 'shezhai', 做十六岁: 'guanji', 普渡: 'jisi' };
    for (const [q, id] of Object.entries(want)) expect(ids(q)[0], q).toBe(id);
    expect(searchEvents('办营业执照').hits[0].note).toMatch(/跑手续，不用挑日子/);
    expect(searchEvents('普渡').hits[0].note).toMatch(/照庙方、社区的日子/);
    expect(searchEvents('订机票').hits[0].note).toMatch(/不用挑日子；出发那天按「出行远行」看/);
  });
  it('丧事、守灵、老人走了给一整套；三年到做七排期；安胎、待产同孕妇；贴春联、塔罗', () => {
    for (const q of ['丧事', '白事', '守灵']) expect(ids(q), q).toEqual(['rulian', 'chengfu', 'chubin', 'anzang', 'chuling']);
    expect(ids('老人走了')).toEqual(ids('过世')); // 第十轮复测 p19-1：说人过世的都同「过世」
    expect([...ids('老人走了')].sort()).toEqual(['anzang', 'chengfu', 'chubin', 'chuling', 'rulian']);
    expect(searchEvents('去世').hits.map((h) => h.id)).not.toContain('chuxing'); /* 第十轮 p19-1：过世、去世直接给丧事几件 */ // 去世不当出行（第七轮修复的断言照旧）
    expect(searchEvents('三年').link?.href).toBe('#/tuisuan/zuoqi');
    for (const q of ['安胎', '待产']) expect(searchEvents(q).none, q).toMatch(/家有孕妇/);
    expect(searchEvents('贴春联').none).toMatch(/^除夕贴，是\d{4}年.*不用另挑/); // 第三十三批 H1、H2：节俗直接写公历哪天
    expect(searchEvents('塔罗').none).toMatch(/子不问卜.*塔罗牌这里没有/); // 第三十三批 J2（r25h）
  });
  it('F42：抓周在周岁当天办，另挑日子按宴客开席', () => {
    expect(ids('抓周')).toEqual(['yanke']);
    expect(searchEvents('抓周').hits[0].note).toMatch(/周岁那天办，不用另挑/);
    expect(ids('洗三')).toEqual(['manyue']);
  });
  it('问几点的直接指好时辰，不说「古书里没有『出门』」', () => {
    const r = searchEvents('几点出门');
    expect(r.hits[0].note).not.toMatch(/古书里没有/);
    expect(r.hits[0].note).toMatch(/看今天的好时辰/);
    expect(r.link?.href).toBe('#/today');
  });
  it('F48：搜排班、休息日，说怎么只看自己点选的日子', () => {
    expect(searchEvents('排班').none).toMatch(/在月历上圈出那几天，替你排先后/); // N35-5：先说黄历不管排人手、圈日子是会员的
  });
});

describe('U13 典籍：整理笔记不外露；做七、掉牙、暂厝给同义写法（D-0035 F44）', () => {
  it('校勘话整句去掉', () => {
    expect(cleanText('某日宜嫁娶。疑为「戊」，无从核定（已看过：某书）。', {}, true)).toBe('某日宜嫁娶。');
    expect(cleanText('梦见掉牙主亲人亡。本条未给此类说法（编者注，可对照周公解梦）。', {}, true)).not.toMatch(/编者注/);
  });
  it('同义提示', () => {
    expect(searchHints('做七').flatMap((h) => h.alts)).toContain('作七');
    expect(searchHints('掉牙').flatMap((h) => h.alts)).toContain('齿落');
    expect(searchHints('暂厝').flatMap((h) => h.alts)).toEqual(expect.arrayContaining(['攒', '停柩']));
  });
});

describe('U14：降等理由点名「女方槟榔杀月」，不截成「这个月是女方」', () => {
  it('tipName', () => {
    expect(tipName('这个月是女方（属虎）的槟榔杀月：闽台俗说只忌订婚纳采、送聘（只提醒）')).toBe('女方槟榔杀月');
  });
});

const J = (date: string, tier: string, cautions: string[] = [], extra: Partial<AlmanacJudgedData> = {}) => ({ date, level: '吉', reasons: [], cautions, ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '成', zonghe: { tier, key: [0, 0, 0, 1], yes: ['玉匣记', '协纪辨方书'], no: [], dengdi: null, why: [] }, ...extra }) as unknown as AlmanacJudgedData;

describe('R11-2（D-0035 F16）：入殓、出殡三天内的俗忌日不让', () => {
  const C = ['寅日：彭祖百忌说「寅不祭祀」，留意（只提醒，等级不变）'];
  const a = J('2026-12-18', '次吉', C, { soon: 3 }); // 服务器给入殓、出殡带 soon=3（SOON_SANG）
  const b = J('2026-12-23', '次吉', [], { soon: 3 });
  const a0 = J('2026-12-18', '次吉', C); // 安葬：不带 soon
  it('入殓：今天的寅日照排第一；安葬照旧让开', () => {
    expect(nearFirst([a, b], '2026-12-18')[0].date).toBe('2026-12-18');
    expect(nearFirst([a, b], '2026-12-16')[0].date).toBe('2026-12-18'); // 后天也算
    expect(nearFirst([a, b], '2026-12-15')[0].date).toBe('2026-12-23'); // 三天以外照旧让开
    expect(nearFirst([a0, b], '2026-12-18')[0].date).toBe('2026-12-23');
    expect(rankMonth([a, b], true, undefined, { byDate: true, today: '2026-12-18' }).best[0].date).toBe('2026-12-18');
  });
});

describe('X3-5、F40、X5-3、R13-2：rank.ts 的说法', () => {
  it('寅日、辰日白话，和日课单同一句', () => {
    expect(dayTags({ cautions: ['寅日：彭祖百忌说「寅不祭祀」'] })).toContain('寅日（老口诀说这天不宜祭拜）');
    expect(dayTags({ cautions: ['民间习俗：彭祖百忌「辰不哭泣」'] })).toContain('辰日（老口诀说这天不宜哭丧）');
  });
  it('F40：同级排序那句写出日期', () => {
    const a = J('2027-01-14', '上吉', [], { zonghe: { tier: '上吉', key: [0, 1, 3, 1], yes: ['x'], no: [], dengdi: null, why: [] } } as never);
    const b = J('2027-01-23', '上吉', [], { zonghe: { tier: '上吉', key: [0, 1, 0, 3], yes: ['x'], no: [], dengdi: null, why: [] } } as never);
    expect(leadWhy(a, [a, b])).toBe('另有 1 天也是上吉（1月23日），1月14日和出生年配合更好，排在前面');
  });
  it('X5-3：只有一部书说到的，不说「古书都说可以」', () => {
    expect(oneBook({ yes: ['玉匣记'], no: [] }, '可考虑，古书都说可以，但另有不利')).toBe('可考虑，只有《玉匣记》提到这件事，说可以，但另有不利');
    expect(oneBook({ yes: ['玉匣记', '协纪辨方书'], no: [] }, '古书都说可以')).toBe('古书都说可以');
  });
});

describe('X4-3、X4-4、X4-7：详情理由不重说、按组列', () => {
  it('同一个值日宿只说一次', () => {
    const out = suOnce([
      { mark: '✕', text: '值日的牛宿，老说法不吉' },
      { mark: '✕', text: '还有几条旧讲究说这天不太好（日干休囚、牛宿值日、白虎等），所以差一些' },
      { mark: '·', text: '留意：这天牛宿值日：旧书说殡葬忌角、亢、奎、娄、鬼、牛、星七宿', note: true },
    ]).map((l) => l.text);
    expect(out).not.toContain('值日的牛宿，老说法不吉');
    expect(out[0]).toBe('还有几条旧讲究说这天不太好（日干休囚、白虎等），所以差一些');
    // 没有专门那句的，歌诀那句照留
    expect(suOnce([{ mark: '✕', text: '值日的虚宿，老说法不吉' }]).length).toBe(1);
  });
  it('「展开全部」里按组列（✓ 不混在「· 留意」后面）', () => {
    const w = splitWhy(['一', '二', '三'], [{ mark: '·', text: '留意：甲', note: true }, { mark: '·', text: '留意：乙', note: true }, { mark: '·', text: '留意：丙', note: true }], true);
    expect(w.restGroups.map((g) => g.head)).toEqual(['✓ 有利', '· 留意']);
    expect(w.rest).toHaveLength(2);
  });
});

describe('X7-1：时段外的时辰说法', () => {
  it('开业晚上写「晚上开张的可用」；签约有晚上的写下班后', () => {
    expect(nightUse('kaiye', false, false, true)).toBe('晚上开张的可用');
    expect(nightUse('qiyue', false, true, true)).toMatch(/上班前.*下班后/);
    expect(nightUse('qiyue', false, true)).toBe('7–9 点是上班前，赶早签的可用；其余太早或太晚，只作参考'); // 旧的三参数照旧
  });
});

describe('X9：分享图', () => {
  const m = (s: string) => s.length * 10;
  it('数字串不拆到两行', () => {
    const rows = wrapRows(m, '也可以：午時（11–13點，宜取11點到12點前半段）', 100);
    expect(rows.some((r) => /\d$/.test(r) && /^\d/.test(rows[rows.indexOf(r) + 1] ?? ''))).toBe(false);
  });
  it('图上那行字截断时不留半个括号', () => {
    const n = '陳記新店開張 · 電話 8123 4567 · 地址某某路某某號（虛構大廈三樓四室）'; // 第九轮 S6：NOTE_MAX 改 40，换一句更长的
    expect(n.length).toBeGreaterThan(NOTE_MAX);
    expect(noteCut(n)).toBe('陳記新店開張 · 電話 8123 4567 · 地址某某路某某號');
    expect(noteCut('短的（照印）')).toBe('短的（照印）');
  });
});

describe('X7-2：满月酒、百日宴带白天的好时辰', () => {
  it('babyDayHours', () => {
    const hours = '子丑寅卯辰巳午未申酉戌亥'.split('').map((zhi, i) => ({ zhi, verdict: zhi === '巳' ? '大吉' : zhi === '午' ? '吉' : '凶', range: `${(i * 2 + 23) % 24}–${(i * 2 + 1) % 24}`, bad: [], notes: [] }));
    expect(babyDayHours(hours as never)).toMatch(/^；白天剃头、拜神挑巳时/);
  });
});

describe('R5：冲到家里人、合伙人一种轻重，不说「不主事」', () => {
  it('家里人', () => {
    expect(chongSay([{ name: '妻子', zheng: true, gz: '甲戌' }], '狗', '这天', ['妻子'])).toBe('这天正冲妻子（甲戌年生，属狗）：当天留意即可');
    expect(minorTail(['宅主'], 'anzao')).not.toMatch(/不主事/);
    expect(chongLine('庚辰', { names: ['奶奶'], zheng: ['奶奶'] })).not.toMatch(/不主事/);
  });
  it('合伙人：不再「最要避开」又「只作提醒」', () => {
    const t = partnerSay([{ name: '阿强', zheng: true, gz: '壬申' }], '猴', '这天');
    expect(t).toBe('这天正冲合伙人阿强（壬申年生，属猴）：要一起出面的，可以另挑日子。'); // 合并组 E T3.3：不说「不影响日子的等级」（原断言带这半句）
    expect(t).not.toMatch(/最要避开|只作提醒/);
  });
  it('源码：选日子页 XzBlock 把服务器原句的「X不主事，留意即可」换成同一句', () => {
    expect(pickSource).toMatch(/不主事，留意即可\/g, '：当天留意即可'/);
  });
});

describe('R12：落地页正冲名单和今日页同一套，不列九十岁以上', () => {
  it('天干互克两个方向都算；1923年（103 岁）不列', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T04:00:00Z'));
    // 2026-12-18 丙寅日：冲申；丙克庚、壬克丙 → 庚申、壬申（x4：原来漏了壬申 1992）；1920、1932 年生的九十岁以上不列
    const t = snapChongLine('qiyue', '猴', false, '庚申', '丙寅');
    expect(t).toMatch(/庚申年（1980年）/);
    expect(t).toMatch(/壬申年（1992年）/);
    expect(t).not.toMatch(/1920|1932/);
    vi.useRealTimers();
  });
});

describe('R13-1：六十女时辰的名目说白话', () => {
  it('hourBanSay', () => {
    expect(hourBanSay(['按《剋择讲义》看女方的出生年，今年、本月、这天已有巳、卯，时辰不要选辰时，否则犯「夫星绝墓死」（古书说对丈夫不利）'])).toBe('这天时辰不要选辰时（老书说对丈夫不利）（按《剋择讲义》看新娘的出生年）');
  });
});

describe('R14、X2-7：「按我家另算」的理由', () => {
  it('寿命建破这类只管做寿材的，不拿来说出行', () => {
    const mine = { xzWhy: ['寿命建破魁罡年（只忌开生坟、合寿木）', '日支午冲事主本命子'] } as never;
    expect(mineWhy(mine, 'chuxing')).toBe('日支午冲事主本命子');
    expect(mineWhy(mine, 'shoumu')).toMatch(/^寿命建破/);
  });
  it('看的是别的年份不说「今年」', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T04:00:00Z'));
    expect(yearSay('今年犯三煞', '2027-03-01', '丁未')).toBe('2027年犯三煞');
    expect(yearSay('今年犯三煞', '2026-12-20', '丙午')).toBe('今年犯三煞');
    vi.useRealTimers();
  });
});

describe('F46：上任入职可选「为谁办」', () => {
  it('FOR_WHO', () => expect(FOR_WHO.has('shangren')).toBe(true));
});

describe('源码：选日子页几处说法（改前的写法不再出现）', () => {
  const s = () => pickSource;
  it('X1-1（F45）签约页顶同出行；X1-2 考试凶日说钟点对方定', () => {
    expect(s()).not.toMatch(/'日子定了就照常去，挑个好时辰。'/);
    expect(s()).toContain('go ? elseSay(levelText(j), ev, goName)'); // 第十一轮 D-0039：「还能挑日子的看这里：这天是「凶」」
  });
  it('X2-2 页顶不说「只算平」；X2-8 已用两人的出生年；X2-9 本月最好；X8-1 一个括号', () => {
    expect(s()).not.toMatch(/在办这件事的常用钟点里没有合适的时辰，只算「平」/);
    expect(s()).toMatch(/`出生年算\$\{ownCouple [^`]*，比只按生肖细，等级可能不同`/);
    // 第三十三批：不再读源码找字样，改看页面：round40-2「原来读源码找字样的几条」
    expect(s()).not.toMatch(/return `\$\{md\(x\.date\)\}（\$\{tierOf\(x\)\}）`/);
  });
  it('X5-1 不说「和你家相合，只是有下面那处小不利」', () => expect(s()).not.toMatch(/和你家相合，只是有下面那处小不利/));
});

describe('X12（z7-B7）：改了地址换事项，旧页面不把旧事项写回地址', () => {
  beforeEach(() => { localStorage.clear(); localStorage.setItem('huangli.holiday', ''); history.replaceState(null, '', '#/pick?e=titai&m=2027-01'); });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('地址已换成百日宴时，点日历不再调用 onRoute 改回剃胎头', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
    vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://test');
      const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(res.body), { status: res.status });
    });
    const onRoute = vi.fn();
    const r = render(<PickView initial={{ event: 'titai', month: '2027-01', date: null, bride: '', groom: '' }} entitlement="member" onRetryEntitlement={() => {}} onRoute={onRoute} />);
    await waitFor(() => expect(r.container.querySelector('.alm-cell[data-date="2027-01-12"]')).toBeTruthy(), { timeout: 15000 });
    fireEvent.click(r.container.querySelector('.alm-cell[data-date="2027-01-12"]')!);
    await waitFor(() => expect(onRoute).toHaveBeenCalled());
    const n = onRoute.mock.calls.length;
    history.replaceState(null, '', '#/pick?e=bairi'); // 地址栏改了，hashchange 还没到
    fireEvent.click(r.container.querySelector('.alm-cell[data-date="2027-01-13"]')!);
    await new Promise((ok) => setTimeout(ok, 50));
    expect(onRoute.mock.calls.length).toBe(n);
    expect(location.hash).toBe('#/pick?e=bairi');
  }, 30000);
});
