/**
 * fix16 C2（第七轮修复后独立回归 → 日课单：入宅、装修入伙、开业开店与通用）。资料一律虚构。
 * 不改等级、不改规则集、不重做基线：只改日课单的说法、先后提醒的合并、自定日的认法与无障碍名。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { eventMonth } from '../server/almanac';
import { type AlmanacJudgedData } from '../src/domain/almanacShared';
import { bestCaution, bestWhy, rankMonth } from '../src/domain/rank';
import { plainLine } from '../src/domain/plain';
import { hourWhy } from '../src/domain/hourSay';
import { BUYI_HOME, candBound, doorSay, downCause, finalizeProblems, newCommission, orderWarnings, suDup, xzGoodTail, type Commission } from '../src/domain/pro';

const at = (m: Record<string, string>) => (id: string) => m[id];
const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
type J = AlmanacJudgedData;

describe('C2-32、C2-33（回退优先）', () => {
  it('C2-32：定的日子和前一件同一天，卡头说「同一天」，不说「你自己定的，早于」', () => {
    const s = src('ui/ProView.tsx');
    expect(s).not.toContain('你自己定的，早于');
    expect(s).toContain("`${choice.date === bound!.date ? '和' : '早于'}${bound!.label}${choice.date === bound!.date ? '同一天' : ''}`");
  });
  it('C2-33：定稿前核对「自己定的凶日」点名整年的讲究，veto、minor 合看（阴府太岁在 minor 里，同候选卡）', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('yearXzLine(xzAll(j)');
    expect(s).not.toContain('yearXzLine(j.zonghe?.xz?.veto ?? []');
  });
});

describe('C2-03：先后次序合成一条', () => {
  it('几项都排在安门之前：「一般按……的先后」只说一次', () => {
    const w = orderWarnings('zhuangxiu', at({ dongtu: '2026-12-18', anzao: '2026-12-21', banjia: '2027-01-14', anchuang: '2027-01-14', anmen: '2027-02-08' }), true);
    const seq = w.filter((x) => x.text.includes('一般按'));
    expect(seq).toHaveLength(1);
    expect(seq[0].text).toBe('装修入伙一般按装修开工、安门、安灶、入宅、安床的先后：现在安灶（12月21日）、入宅（入伙）（1月14日）、安床（1月14日）排在了安门（装大门）（2月8日）之前。');
    expect(seq[0].pair).toBe(true);
    expect(seq[0].ids.sort()).toEqual(['anchuang', 'anmen', 'anzao', 'banjia']);
    // 工期不够那一条不是「先后反了」，候选卡上不说，照列
    expect(w.find((x) => x.text.includes('只隔'))!.pair).toBeUndefined();
  });
  it('定的那天卡上已写「先后：」的，面板下面不再逐条重复', () => {
    expect(src('ui/ProView.tsx')).toContain('warns.filter((w) => !(w.pair && choice.date && orderClash(c.type, it.id, choice.date, dateOf).length))');
  });
});

describe('C2-01、C2-21：定稿前核对', () => {
  it('C2-01：「自定日的理由默认留空」只对自定的那一项', () => {
    const s = src('ui/ProView.tsx');
    // 第八轮 T4.6（w3-T1）：不说「冲煞一句会点名…理由默认留空」这类给开发看的话，只说「单子上会写明」
    expect(s).toContain("`（${home ? '单子' : '客户单'}上会写明）`");
    expect(s).not.toContain('理由默认留空');
  });
  it('C2-21：冲家里人、合伙人按日子合成一条', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain("`${g.labels.join('、')}定在${md(d)}（${g.gz}日），这天冲${g.who.map(shuOf).join('、')}，留意即可`"); // 第十轮 v12-T6：同一换法收成 shuOf； 第八轮 K13-2；第九轮 J5：不两个括号连着
    expect(s).not.toContain('chongFamilyOf(c, j.ganzhi).map((w) => `${at}，这天冲${w}（只作提醒）`)');
  });
});

describe('C2-04、C2-06、C2-07、C2-35：说法与无障碍', () => {
  it('C2-04：家用版不用择日师口气', () => expect(BUYI_HOME).toBe('这天另有不宜，商量后仍定这天'));
  it('C2-06：家用版写「写给谁」（第十轮 p11-14、p30-9：不再带「客户称呼」这类行话）', () => expect(src('ui/ProView.tsx')).toContain('写给谁（选填）'));
  it('C2-07：「这天 7–21 点没有好时辰」数字前空一格', () => expect(src('ui/ProView.tsx')).toContain('`这天 ${windowText(win)}没有好时辰`'));
  it('C2-35：用事勾选框、各下拉有 aria-label', () => {
    const s = src('ui/ProView.tsx');
    for (const x of ['aria-label={it.label}', 'aria-label="从「我家」带入（选填）"', "aria-label={`${isShop(c.type) ? '店门' : '大门'}朝向（选填）`}", 'aria-label="看几个月"', 'aria-label="装修大约要多久"'])
      expect(s).toContain(x);
    expect(s.match(/<select(?![^>]*aria-label)/g)).toBeNull();
  });
});

describe('C2-08：值日宿说两遍', () => {
  it('歌诀已说「这天值日的是牛宿……不吉」的，一般的「值日星宿（牛宿）的老说法不吉」不再说', () => {
    const j = { ji: ['殡葬日忌二十八宿中七星：角、亢、奎、娄、鬼、牛、星（今日牛宿）'], cautions: [] };
    expect(suDup('值日的牛宿，老说法不吉', j)).toBe(true);
    expect(suDup('值日星宿（鬼宿）的老说法不吉，只作参考', j)).toBe(false);
    expect(suDup('值日星宿（牛宿）的老说法不吉，只作参考', { ji: [], cautions: [] })).toBe(false);
  });
});

describe('C2-10：相合不升等写清原因', () => {
  it('几部书已是上吉、又降了一等的：「相合不再往上升」', () => {
    const d = { level: '吉', ji: [], zonghe: { tier: '次吉', base: '上吉', yes: ['玉匣记', '协纪辨方书'], no: [], why: ['说宜：玉匣记、协纪辨方书'], key: [], xz: { cls: '命重', veto: [], minor: ['旬空：本命庚辰旬空在寅'], good: ['本命庚禄在申'], notes: [] } } } as unknown as J;
    // 第二十轮 M8：相合不升、另有不利降等的，说清相抵后是几等
    // 第八轮 T4.1：不讲「不再往上升」，只说本来几等、相抵后几等
    expect(xzGoodTail(d)).toBe('（本来是「上吉」；这天另有不利，相抵后是「次吉」）');
    expect(xzGoodTail({ ...d, zonghe: { ...d.zonghe!, tier: '上吉' } } as J)).toBe('（几部书合看本来就是「上吉」）');
  });
});

describe('C2-11：时辰「调和」说清克在哪', () => {
  it('日干克出生年、五行克坐向分开说', () => {
    const h = (g: string) => hourWhy({ zhi: '辰', range: '07-09', verdict: '吉', huang: true, dao: '青龙', good: [g], bad: [], notes: [] } as never);
    expect(h('你家：通关：日干癸克本命丙，甲时属木，化克为生')).toContain('能调和这天天干克我家出生年的不利');
    expect(h('你家：通关：日柱吊到子山（坎宫水）的是土，辰时吊到的是金，化克为生')).toContain('能调和这天五行克坐向的不利');
  });
});

describe('C2-13：安床上吉都在胎神月', () => {
  it('最吉卡不说「没有上吉的日子」，说上吉的都碰上胎神在床', () => {
    const mk = (date: string, tier: string, lunar: string) => ({ date, level: '吉', lunarLabel: lunar, cautions: [], ji: [], reasons: [], zonghe: { tier, yes: [], no: [], why: [], key: [0] } }) as unknown as J;
    const days = [mk('2027-02-26', '上吉', '正月廿一'), mk('2027-01-01', '次吉', '冬月廿三')];
    const r = rankMonth(days, true, { of: (d) => (d.date === '2027-02-26' ? 0 : 1), loss: '这个月胎神在床（家有孕妇，安床排后）', notTop: true });
    expect(r.best[0].date).toBe('2027-01-01');
    expect(r.skipped).toBe('2月26日虽是「上吉」，但碰上胎神在床（家有孕妇），所以不排第一'); // 第十轮 z7-T3：说成一句人话 // 第九轮 X9（z7-T3）：一句一层；D-0037 Q1、Q2 起只有一天的写日子
    expect(src('ui/common.tsx')).toContain('rank.skipped ? `最合适的一天。${rank.skipped}`'); // 回归 rg2 y2-T2：不再冒号连冒号；第十轮 z7-T3 改短
  });
});

describe('C2-15：安门卡降等说一次、说全', () => {
  // 宅主 1994 甲戌（属狗）、坐乾：卯日羊刃（降一等）。原用 2027-01-24 癸卯（＋丙午年年克山家）；1.34.0（D-0031）起那天又叠天火与
  // 两条旧书讲究落到「凶」，卡头不再走升降几步，换同是卯日羊刃、又六合升等的 2027-02-05 乙卯
  const d = eventMonth('2027-02', 'anmen', undefined, { gz: '甲戌', nv: '丙子', shan: '乾' }).days.find((x) => x.date === '2027-02-05')!;
  it('卡头不只说「升了一等」，羊刃那一步照说（整年那半句另在页顶）', () => {
    const w = bestWhy(d, { jiaWord: '宅主' });
    // 第十轮 z7-N1：卡头只写一句结论（好在什么、碰上什么），不列「升一等：」「降一等：」，一步步怎么来的在详情
    expect(w).toMatch(/好在/);
    expect(w).toMatch(/抵得过「羊刃」/);
    expect(w).not.toMatch(/[升降]一等：/);
    expect(w).not.toContain('（小有不利），所以降了一等');
    expect(bestCaution(d, { said: w })).not.toContain('羊刃');
  });
  it('候选卡降等几条合一行，写明合起来只降一等', () => {
    expect(src('ui/ProView.tsx')).toContain("降一等\", minorLines.length > 1 ? '（这几条合起来只降一等）' : ''");
  });
});

describe('C2-18：债木日只提醒（ZHENGLI R28，已定不改），白话写明等级不变', () => {
  it('不再只剩「均忌安门」', () => {
    expect(plainLine('安门周堂值「债木」：《剋择讲义》《永吉通书》（债不星日）均忌安门；专项按《玉匣记》门光星，只作提醒')).toBe('安门的「周堂」这天落在凶位「债木」：《剋择讲义》《永吉通书》（债不星日）忌安门；安门周堂里只有「争讼」降等，「债木」照旧只提醒，等级不变'); // 第十二轮回归 j2-2
  });
});

describe('C2-19：括号不截半', () => {
  it('「只有《玉匣记》说不宜：……」括号闭合', () => {
    const days = eventMonth('2027-02', 'zhuangxiu').days;
    for (const d of days) {
      const t = bestCaution(d);
      expect((t.match(/（/g) ?? []).length).toBe((t.match(/）/g) ?? []).length);
    }
  });
});

describe('C2-29、C2-30', () => {
  it('C2-29：「夏天不宜造南门」按自家大门朝向说', () => {
    expect(doorSay('夏天不宜造南门（大门朝南的才要留意）', '癸')).toBe('夏天不宜造南门（大门朝南偏西，正要留意）');
    expect(doorSay('夏天不宜造南门（大门朝南的才要留意）', '酉')).toBe('夏天不宜造南门（大门朝东，不碍事）');
    expect(doorSay('夏天不宜造南门（大门朝南的才要留意）', undefined)).toBe('夏天不宜造南门（大门朝南的才要留意）');
  });
  it('C2-30：年克山家单独说，没填女主人的不说女主人', () => {
    const d = { zonghe: { tier: '次吉', yes: [], no: [], why: [], key: [], xz: { cls: '山重', veto: [], minor: ['今年逢年克山家（丁未年纳音水克癸山）'], good: [], notes: [] } } } as unknown as J;
    // 第八轮 T4.2：不说「降过一等」
    expect(downCause([d], '宅主', '房子')).toBe('因房子的朝向这一年逢年克山家，差了一些');
    expect(downCause([d], '宅主')).toBe('因对宅主不利，差了一些');
    expect(src('ui/ProView.tsx')).toContain("downCause(good, downWho2, downPlace)");
  });
});

describe('C2-31、C2-34：自定日的认法', () => {
  it('C2-31：被先后次序剔掉的日子仍算自定', () => {
    const s = src('ui/ProView.tsx');
    // 合并 C1-13：与「这一天在不在候选里」那句同一判定 inRange（afterBound && beforeCap）
    expect(s).toContain("const inRange = (d: Pick<Judged, 'date'>) => afterBound(d.date, bound) && beforeCap(d.date, cap);");
    expect(s).toContain('custom: !good0.some((d) => d.date === v && inRange(d))');
    expect(s).toContain('ch.custom ? inGood && afterBound(day, boundOf(it)) && beforeCap(day,');
    expect(s).toContain('const inBound = (d: Pick<Judged, \'date\'>) => inRange(d) &&'); // 深色清单 14：不在前后之间的那天不进列表、不进推荐卡，单写一句「你自己定的」
  });
  it('C2-34：资料改了以后候选里没有原定的日子，定稿区说清', () => {
    const c: Commission = { ...newCommission('zhuangxiu', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { date: '2027-03-21', custom: true, fell: true } } };
    expect(finalizeProblems(c).join()).toContain('入宅（入伙）原定的2027年3月21日按现在的资料（生日、朝向、以谁为主）已不在候选里，算自定的日子，须写明意见');
  });
});

describe('其余几条（源码）', () => {
  const s = src('ui/ProView.tsx');
  it('C2-02：重印旧版按那一版的「以谁为主」称呼', () => expect(s).toContain('const cpl = { ...c, couple: v.couple ?? c.couple, nvLead: v.nvLead };'));
  // 2026-12-14 交互自查：免费「开通会员后」、确认中「确认会员资格后」、查不到「查到会员资格后」（lockWhen）
  it('C2-05：免费版勾了用事不留白', () => (expect(s).toContain("[lockWhen, '，这里列这一项的候选日子"), expect(s).toContain("entitlement === 'free' ? '开通会员后'")));
  it('C2-09：核对单「已查」写合伙人', () => expect(s).toContain('的生肖：没有冲`)((c.family ?? []).filter((p) => p.rel === \'合伙人\''));
  it('C2-12：整年的提醒按年份先后', () => expect(s).toContain('const yearNotes = [...noteDays.keys()].sort((a, b) => firstDay(a).localeCompare(firstDay(b)));'));
  it('C2-14：自定改候选，意见不跟过来', () => expect(s).toContain('...(choice.custom && choice.date !== d.date ? { note: undefined, buyi: undefined } : {})'));
  it('C2-16：只有「平」时同选日子说法', () => {
    expect(s).not.toContain('都只是「平」（古书说法不一），最好再往后看。');
    expect(s).toContain("(tierOf(top0) === '平' || guiyueDay(top0.cautions)) ? '最近能用的一天'"); // 第三十三批：等级章就在日期旁边，不再括号里说一遍
  });
  it('C2-17：两日比较也列刑破害', () => expect(s).toContain("...(hx.xph.length ? [['·', xphLine(hx.xph)] as [Mark, string]] : [])"));
  it('C2-22：「只有……以后能用」和「时段里没有能用的时辰」不说两遍', () => expect(s).toContain('!(lateOf(it) && /^(这件事的时段里|交节当天)没有能用的时辰/.test(l))'));
  it('C2-23、C2-24：开业开店只带店铺', () => expect(s).toContain('.filter(([p]) => !isShop(c.type) || p.shop)'));
  it('C2-25：「当天起」同页首', () => expect(s.replace(/ : \/\^装修\(\?:后段\|完工\)[^\n]*?是哪天（盲审五 w16m-11） \*\//, '')).toContain("bound!.strict ? `排在「${shortLabel(bound!.label)}」之后` : bound!.date < today ? '从今天起' : (/前 \\d+ 天（[^）]*）$/.test(bound!.label) ? `从「${shortLabel(bound!.label).replace(/前 (\\d+) 天$/, '」前 $1 天起')}` /* 第九轮回归 z6-B4：安床可在入宅前几天 */ : (/是丁日/.test(bound!.label) ? '从满月前一天起' : `从「${shortLabel(bound!.label)}」当天起`)")); // 第九轮 J5
  // 第三十三批：装修多久在上面资料里填（没填按约一个月），这里直接说从哪天排起，不再每张卡提醒「装修要几个月的，往后挑」
  it('C2-27：开店日课拜神入伙、开张从装修完工以后排，写明是哪天', () => {
    expect(candBound({ ...newCommission('kaidian', '2027-01'), items: ['dongtu', 'banjia', 'kaiye'], gongqi: 60 } as Commission, 'banjia', (id) => (id === 'dongtu' ? '2027-01-08' : undefined))?.label).toBe('装修完工（开工后约 2 个月，3月9日）');
    expect(s).toContain("起排。`))(fo?.after ?? bound!.label)");
  });
  // 第八轮 K6-3（n4-B2）：「最近的」就是下面那张卡，写明它的等级
  it('C2-28：单看这件事最好的、晚了几天', () => expect(s).toContain('dated ? "」之后，最近能用的是" : "」之后，排第一的是", md(nearDay!.date), "（", tierOf(nearDay!), "），晚了 ", lateBy, " 天。"'));
});
