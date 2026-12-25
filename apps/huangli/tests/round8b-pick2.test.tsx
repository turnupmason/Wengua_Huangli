/**
 * 第八轮第二轮修复组 pick2（独立回归 pick.md、share.md 要修清单里归选日子与服务器的几条）。
 * 都只改说法、显示，不改等级、先后（pick#1 按创始人 2026-12-18 追加裁定：日子不降等、时辰退一步列出，R-YXJ-2D0-009）。
 */
import { render, waitFor } from '@testing-library/react';
import { answerVerify, basisOf, eventMonth, handleAlmanacRequest, hunNoteOf, NO_HOUR_WHY } from '../server/almanac';
import { ruleChangeOf } from '../server/ruleChange';
import { signShare } from '../server/shareSign';
import { RULESET, noHourDay, type AlmanacJudgedData, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { searchEvents } from '../src/domain/eventSearch';
import { dayTags, fewTag, wgSay } from '../src/domain/rank';
import { say } from '../src/domain/say';
import { HOURS_LINE, hoursLine, snapChongLine } from '../src/domain/share';
import { bannedHours, hourWindow, xphFallback } from '../src/domain/hourSay';
import { PickView, splitWhy, type PickRoute } from '../src/ui/PickView';
import T from '../server/data/rule-change.json';

const C = (g: string, b: string): Couple => ({ groom: g[1], bride: b[1], groomGz: g, brideGz: b });
const MONTHS = new Map<string, AlmanacJudgedData[]>();
const day = (ev: EventId, d: string, couple?: Couple, zhu?: Zhu) => {
  const k = `${d.slice(0, 7)}|${ev}|${JSON.stringify(couple ?? '')}|${JSON.stringify(zhu ?? '')}`;
  if (!MONTHS.has(k)) MONTHS.set(k, eventMonth(d.slice(0, 7), ev, couple, zhu).days as AlmanacJudgedData[]);
  return MONTHS.get(k)!.find((x) => x.date === d)!;
};

describe('pick#1（R-YXJ-2D0-009，创始人 2026-12-18：日子不降等，时辰退一步列出）', () => {
  // D-0036 追加（R-YXJ-2D0-010）：1.40.1 正式用于单身女性安床时辰不看六十女；pick#1 这一条仍只改说法（原断言「仍是 1.40.0」）
  it('规则集 1.40.1 起不是 pick#1 那次撤回的「最多平」', () => expect(RULESET.version >= '1.40.1').toBe(true));
  const K14 = C('乙亥', '丁丑');
  it('k14（乙亥郎、丁丑娘）2028-05-18：等级仍次吉，不算「没有能用的时辰」', () => {
    const d = day('jiaqu', '2028-05-18', K14);
    expect(d.zonghe!.tier).toBe('次吉');
    expect(d.zonghe!.why).not.toContain(NO_HOUR_WHY);
    expect(noHourDay(d)).toBe(false);
  });
  it('页面、分享、日课单同一句：好时辰都和新人相冲，实在要用这天可用午时，介意的另挑', () => {
    const b = basisOf('2028-05-18', 'jiaqu', K14);
    const win = hourWindow('jiaqu');
    const ban = bannedHours(b.judged?.cautions);
    const x = xphFallback(b.hours!, ban, win)!;
    expect(x.h.zhi).toBe('午');
    expect(x.kinds).toContain('相害');
    const line = hoursLine(b.hours, ban, win, 'jiaqu')!;
    // 第九轮 X5：刑破害不说成「相冲」，退一步写明也和新人不合（原断言：相冲（…相害…），实在要用这天，可用午时）
    expect(line).toMatch(/^5–21 点的好时辰都和新人[^，]*相害[^，]*，实在要用这天，可退一步用午时（11–13 点[^）]*；也和新人[^）]+），介意的另挑一天$/);
    expect(line).not.toContain('没有好时辰');
    expect(HOURS_LINE.test(line)).toBe(true);
  });
  it('书上点名「时辰勿取」的不拿来退一步；ban 里混着刑破害时辰时按 hard 判（主会话补，原 shortcut）', () => {
    const b = basisOf('2028-05-18', 'jiaqu', C('乙亥', '丁丑'));
    const win = hourWindow('jiaqu');
    const first = xphFallback(b.hours!, new Set(), win)!;
    // 第一候选被书上点名勿取：退一步换下一个，或不给，但不会是它
    expect(xphFallback(b.hours!, new Set(), win, new Set([first.h.zhi]))?.h.zhi).not.toBe(first.h.zhi);
    // ban 里混进刑破害新人的时辰（选日子页的 xphBan）：另传 hard 时照样退一步
    const mixed = new Set(b.hours!.filter((h) => (h.bad ?? []).some((x) => x.endsWith('：婚嫁不推荐'))).map((h) => h.zhi));
    expect(xphFallback(b.hours!, mixed, win, new Set())?.h.zhi).toBe(first.h.zhi);
    expect(hoursLine(b.hours, mixed, win, 'jiaqu', new Set([first.h.zhi]))).not.toContain(`可用${first.h.zhi}时`);
  });
  it('反例：有能推荐的时辰的日子不退一步（戊寅郎庚辰娘 2027-05-24）', () => {
    const b = basisOf('2027-05-24', 'jiaqu', C('戊寅', '庚辰'));
    expect(xphFallback(b.hours!, bannedHours(b.judged?.cautions), hourWindow('jiaqu'))).toBeUndefined();
  });
  it('反例：别的事没有「婚嫁不推荐」，不退一步（搬家同一天）', () => {
    const b = basisOf('2028-05-18', 'banjia');
    expect(xphFallback(b.hours!, new Set(), hourWindow('banjia'))).toBeUndefined();
  });
  it('规则变化表从 1.27.0 到现行（D-0037 Q6 覆盖各版；原断言 1.39.0→1.40.1）', () => {
    expect([T.from, T.to]).toEqual(['1.27.0', RULESET.version]);
    expect(ruleChangeOf('jiaqu', '2027-02-21', { bride: '卯', groom: '酉' })?.say ?? '').not.toContain('最多算「平」');
  });
});

describe('share#2（F04 新-1）：规则变化原因句不说内部话、不点名婚嫁', () => {
  it('原因句里没有「只提醒的」「降一等」', () => {
    for (const r of T.reasons) expect(r).not.toMatch(/只提醒的|降一等/);
    expect(T.reasons[2]).not.toContain('婚嫁');
  });
  it('免费收件人核对旧链接也拿到这天怎么变的（change.say）', async () => {
    const q = new URLSearchParams('e=zhuangxiu&d=2027-05-15&off=480&v=上吉');
    q.set('s', await signShare('k', q));
    const a = await answerVerify({ q: q.toString() }, 'k');
    expect(a.body).toMatchObject({ ok: true, ruleChanged: true });
    expect((a.body as { change?: { say: string } }).change?.say).toMatch(/从「上吉」改成「次吉」/);
  });
});

describe('share#6（T3.5、T3.7、z8）：月表小标、结论、合婚提示说人话', () => {
  it('往亡、气往亡同一天：不说「同一天两样只算一次」', () => {
    const s = wgSay(['往亡日：《协纪辨方书》《永吉通书》忌入宅、移徙，合看降一等', '气往亡日：《协纪辨方书》《剋择讲义》均忌，合看降一等'])[0];
    expect(s).not.toContain('同一天两样只算一次');
    expect(say(s)).toMatch(/这天又是气往亡日，所以差一些$/);
  });
  it('「几部书怎么说」里往亡只说一遍', () => {
    expect(say('3 部古书说可以；和「爸妈家」很合，但这天逢往亡、气往亡，不因此变好（降的那一等不被相合抵掉）；逢往亡、气往亡（《协纪》等忌入宅、移徙），降一等成「凶」')).toBe('3 部古书说可以；和「爸妈家」很合，但这天逢往亡、气往亡（《协纪》等忌入宅、移徙），相合也抵不掉，所以差一些');
  });
  it('看病逢往亡：「看病照常」，不说「只提醒」；归忌只说「回程另挑」', () => {
    expect(dayTags({ cautions: ['往亡日：《协纪辨方书》忌求医疗病；这里只提醒'] }).join()).toBe('往亡：看病照常');
    expect(dayTags({ cautions: ['归忌日：《协纪辨方书》忌远回，合看降一等'] }).join()).toMatch(/回程另挑$/);
    for (const t of dayTags({ cautions: ['往亡日：忌远行，合看降一等', '归忌日：忌远回，合看降一等'] })) expect(t).not.toMatch(/只提醒|降一等|已算差一些/);
  });
  it('合婚提示不说「只作提醒」', () => {
    const s = hunNoteOf('2027-03', { bride: '辰', groom: '寅' });
    expect(s).not.toContain('只作提醒');
    expect(s).toContain('逢宜缓、太岁冲的年份照样能办');
    expect(s).not.toContain('婚凶年'); // D-0039：各页同一句「宜缓」
  });
});

describe('share#7、share#8、pick#25：术语白话、同句不说两遍', () => {
  it('T6.1：按称呼说的两句同书避开合成一句', () => {
    const t = say('避开申时（15–17 点）：旧说按小雯的出生年不利子嗣（《剋择讲义》），只作提醒，信的避开即可；又古书按小雯的出生年说，这个时辰不宜（《剋择讲义》），避开即可；又申时与小雯的生肖相害（属猪）');
    expect(t.match(/剋择讲义/g)?.length).toBe(1);
    expect(t).toContain('按《剋择讲义》看小雯的出生年不利');
  });
  it('T6.4：偏冲天嗣（书说偏冲权用）、河上翁杀说白话', () => {
    expect(say('《剋择讲义》：女方乙亥命偏冲天嗣（巳日，天嗣落寅申巳亥，书说偏冲权用）')).toBe('这天的天干克新娘出生年的天干，老书说对求子稍有不顺，不得已时可以用'); // D-0037 Q5 说法
    expect(say('这天逢属鸡的阿宏的「河上翁杀」')).toContain('（老书说对本人不利，也有说两家破财）');
  });
  it('S2-2：详情「贵人」后补白话', () => expect(say('有你出生年的「贵人」，更好一些')).toBe('有你出生年的「贵人」，主有人相助，更好一些'));
  it('pick#25①：冲夫星半句不说两遍', () => {
    const t = say('《剋择讲义》：女方乙亥命正冲夫星（丁巳日）：只这部书说冲夫星，官修的书不忌，留意即可');
    expect(t.match(/官修的书不忌/g)?.length).toBe(1);
  });
});

describe('pick#6（x20-T3）：丧事落地页正冲不说「最要避开」', () => {
  it('出殡：入殓、封棺、下葬那一刻回避一下；开业照旧', () => {
    expect(snapChongLine('chubin', '牛', false, '乙丑')).toContain('入殓、封棺、下葬那一刻回避一下');
    expect(snapChongLine('chubin', '牛', false, '乙丑')).not.toContain('最要避开');
    expect(snapChongLine('kaiye', '猴', false, '庚申')).toContain('古书说最要避开');
  });
});

describe('pick#17（X3-2）、pick#22（U12-4）、z2', () => {
  it('出行 2027-02-20（属兔）：时段里只剩卯时，列表注「能用的时辰只有卯时」，等级不变', () => {
    const d = day('chuxing', '2027-02-20', undefined, { gz: '己卯' });
    expect(d.zonghe!.tier).toBe('上吉');
    expect(fewTag(d)).toBe('白天能用的时辰只有卯时（5–7 点，清早）'); // 第九轮 X4、X5：钟点一种写法，时段外另有吉时时说「白天」
    expect(d.cautions.some((c) => c.includes('卯时（清早'))).toBe(false); // 不进 cautions，不改先后
  });
  it('搜「搬工位」：日常小事，不猜开业开张', () => {
    const r = searchEvents('搬工位');
    expect(r.hits).toEqual([]);
    expect(r.none).toContain('日常小事');
  });
  it('时段里只有次吉：说「都一般，挑次吉的」，不说「没有大吉、吉的时辰；也可以」', () => {
    const h = (zhi: string, verdict: '大吉' | '次吉') => ({ zhi, verdict, range: '' });
    const s = hoursLine([h('丑', '大吉'), h('午', '次吉')])!;
    expect(s).toMatch(/^7–21 点的时辰都一般，挑次吉的：午时/);
    expect(s).not.toContain('没有大吉、吉的时辰');
  });
});

describe('pick#18（X4-6）：收进「展开全部」的「· 留意」组不再以「留意：」开头', () => {
  it('restGroups 也去前缀', () => {
    const cons = ['a', 'b', 'c', 'd'].map((x) => ({ mark: '·', text: `留意：${x}`, note: true }));
    const w = splitWhy(['好1', '好2', '好3'], cons, true, 2);
    for (const g of w.restGroups) if (g.head === '· 留意') for (const i of g.items) expect(i.text).not.toMatch(/^留意：/);
  });
});

describe('选日子页（组件）', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
    vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u, 'http://x');
      const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
      return new Response(JSON.stringify(a.body), { status: a.status });
    }));
  });
  afterEach(() => (vi.unstubAllGlobals(), vi.useRealTimers()));
  const open = async (ev: EventId, month: string, jia: object, route: Partial<PickRoute> = {}, ready = '.alm-list li') => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [jia] }));
    const r = render(<PickView entitlement="member" onRetryEntitlement={() => {}} initial={{ event: ev, month, date: null, bride: '', groom: '', ...route }} onRoute={() => {}} />);
    await waitFor(() => expect(r.container.querySelector(ready)).not.toBeNull(), { timeout: 30000 });
    return r;
  };
  it('pick#20（y1-T2）：选了姐姐家没选为谁办，顶上写「还没选为谁办」', async () => {
    const r = await open('titou', '2026-12', { name: '姐姐家', birth: '1990-02-10', nvBirth: '1992-05-10', nanName: '姐夫', nvName: '姐姐', shan: '子', kids: [{ name: '宝宝', birth: '2025-06-01' }] }, {}, '.pick-brief');
    expect(r.container.querySelector('.pick-brief')!.textContent).toContain('还没选为谁办');
    r.unmount();
  }, 90_000);
  it('pick#19（X6-6、y4-B1）：套里只有预产期宝宝，穿耳洞页顶说宝宝还没出生', async () => {
    const r = await open('chuaner', '2026-12', { name: '爸妈家', birth: '1990-02-10', nvBirth: '1992-05-10', shan: '子', pregnant: true, kids: [{ name: '宝宝', birth: '2027-04-10' }] }, {}, '.pick-brief');
    expect(r.container.querySelector('.pick-brief')!.textContent).toContain('宝宝预计4月10日出生，还没出生');
    r.unmount();
  }, 90_000);
  it('pick#13（R10-1）：填了过世的人的生日，「其他依据」不再列「过世的人属×的……」假设句', async () => {
    localStorage.setItem('huangli.wang', '1938-02-10');
    const r = await open('chubin', '2026-12', { name: '爸妈家', birth: '1962-03-01', nvBirth: '1964-06-01', lead: '丈夫', shan: '子' }, { date: '2026-12-23' }, '.alm-orig');
    expect(r.container.querySelector('.alm-orig')!.textContent).not.toContain('填了过世的人的生日会自动算进去');
    r.unmount();
  }, 90_000);
});
