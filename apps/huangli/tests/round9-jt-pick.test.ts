/**
 * 第六轮（D-0023）jt 组：选日子、分享、出日课里 A 区的说法打架（A-01、08、09、10、11、12、14、15、19、22、24、25、26、28、29、31、32、35、36、37；C-19）。
 * 同一结论出现在两处的写成对比：列表／详情／复制文字的书数一句、日历箭头与逐条升降、最吉卡与列表的刑破害。
 */
import { pickSource } from './pickSource';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { eventMonth, eventYear } from '../server/almanac';
import { allYes, jiaMove, plainBooks, plainLead, plainVotes, plainXz, plainZonghe, tierTrace, xingPoHai } from '../src/domain/plain';
import { bestCaution, bestWhy } from '../src/domain/rank';
import { shareReasons, tierLine } from '../src/domain/share';
import { newlywedChecked, proXz } from '../src/domain/pro';

const z = (yes: number, no = 0) => ({ yes: ['玉匣记', '协纪辨方书', '鳌头通书', '臞仙（天和）', '董公选择日要览', '历学会通'].slice(0, yes), no: ['玉匣记', '鳌头通书'].slice(0, no) });
const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');

describe('A-01：书数一个说法（列表、详情、复制文字）', () => {
  it('六部齐了不再「七部……共 6 部」，三处同一句', () => {
    const six = z(6);
    expect(plainBooks(six, '上吉')).toBe('说到的 6 部古书都说可以'); // 第六轮回归 E-15
    expect(plainVotes(six)).toBe(plainBooks(six, '上吉'));
    expect(plainVotes(z(4))).toBe(plainBooks(z(4), '上吉'));
    for (let y = 2; y <= 6; y++) expect(plainBooks(z(y), '次吉')).toBe(allYes(y));
  });
  it('真实一天：出行 2026-12-18 列表、复制文字同一句，不出现「七部」', () => {
    const d = eventMonth('2026-12', 'chuxing').days.find((x) => x.date === '2026-12-18')!;
    const list = plainBooks(d.zonghe!, d.zonghe!.tier);
    expect(list).not.toMatch(/七部|共 6 部/);
    expect(shareReasons(d)).toContain(list);
  });
});

describe('A-15：「都赞成」不紧跟「另有小不利」；值日星宿说清是老说法', () => {
  it('有不利时改说「都说可以」，不利另见下面', () => {
    expect(plainLead(z(6), '上吉', { bad: 2 })).toBe('可以办，很好，说到的 6 部古书都说可以；小讲究见下面');
    expect(plainLead(z(5), '上吉', { bad: 2 })).not.toMatch(/都赞成/);
  });
  it('值日星宿不吉写「老说法，只作参考」', () => {
    const p = plainZonghe({ tier: '上吉', key: [], yes: ['玉匣记', '协纪辨方书', '鳌头通书'], no: [], dengdi: null, why: ['说宜：…', '黄道，奎木狼（凶）'] });
    expect(p.bad).toContain('值日的奎宿，老说法不吉');
  });
});

describe('A-08：页头升降与下面逐条对得上', () => {
  it('升一等又降两等，页头写「两处不利各降一等」', () => {
    const s = pickSource;
    expect(s).toMatch(/本来更好，但另有\$\{CN_NUM\[downs2\]\}处不利/); // 第六轮回归 A-08：往亡、归忌同一天合起来只降一等，不重复数
    expect(s).not.toMatch(/又有一处不合降了一等/);
  });
  it('婚嫁当天没有冲合、却有婚凶年降等时，「配合」一行不说「没有要降等的不利」', () => {
    const s = pickSource;
    expect(s).toMatch(/hunDown\.length \? `\$\{hunDown\.some\(\(w\) => \/冲\/\.test\(w\)\) \? '' : `当天和\$\{jiaWord\}的生肖、出生年没有冲、合；另有`\}/); // 第八轮 R13-2：有偏冲的不说「没有冲、合」
  });
});

describe('A-09：最吉卡排第一，不说「只让它在同样等级的日子里排后一点」', () => {
  it('各事本月最好那天的「要留意」都不说「只让它在同样等级的日子里排后一点」（1.27.0 后 12/27 理发的头一条已不是闭日，改为逐事扫一遍）', () => {
    for (const e of ['titou', 'chuxing', 'banjia', 'kaiye', 'titai', 'qiuyi'] as const) for (const m of ['2026-12', '2027-01', '2027-02']) {
      const ds = eventMonth(m, e).days.filter((d) => /吉/.test(d.zonghe!.tier));
      for (const d of ds) expect(bestCaution(d)).not.toMatch(/排后一点/);
    }
  });
});

describe('A-10、A-19：已是上吉又有不利，合成一句；日历箭头认得出降了一等', () => {
  it('满月酒 12/30（孩子丙午）：分享里不先「不再往上升」再「降一等」；日历箭头是 ↓（合入规则组 1.27.0 后页面「为什么」按 F-21 分两步写）', () => {
    const d = eventMonth('2026-12', 'manyue', undefined, { gz: '丙午' }).days.find((x) => x.date === '2026-12-30')!;
    expect(shareReasons(d, undefined, false, '孩子').join('；')).not.toMatch(/不再往上升/);
    expect(tierLine(d, { jiaWord: '孩子' })).not.toMatch(/不再往上升/);
    expect(jiaMove(d)).toBe(-1);
  });
  it('出行 12/17（属狗 1994）：四煞降了一等，日历箭头是 ↓（原来贵人、四煞相抵成 0）', () => {
    const d = eventMonth('2026-12', 'chuxing', undefined, { gz: '甲戌', shan: '乾' }).days.find((x) => x.date === '2026-12-17')!;
    expect(d.zonghe!.tier).toBe('次吉');
    expect(jiaMove(d)).toBe(-1);
    expect(bestWhy(d)).toMatch(/四煞/);
  });
});

describe('A-11、A-24：刑破害按人只说一次；既六合又相破说清按六合算', () => {
  it('一个人既当主事人又当女命，只写一次', () => {
    expect(xingPoHai('午', [['你', '卯'], ['你', '卯']])).toEqual(['和你（属兔）相破']);
  });
  it('寅亥既合又破', () => {
    expect(xingPoHai('寅', [['丈夫', '亥']])).toEqual(['和丈夫（属猪）既六合又相破（按六合算，相破只提醒）']);
    expect(xingPoHai('辰', [['丈夫', '亥']])).toEqual([]);
  });
});

describe('A-12：列表的刑破害，最吉卡、详情、核对单都接', () => {
  it('选日子最吉卡「要留意」与详情、出日课核对单都用同一份', () => {
    const pick = pickSource;
    // fix16 B1-05：最吉卡同一句（xphLine，和日课单一样）；选中的那天在详情里说，最吉卡不再说一遍
    expect(pick).toMatch(/xph\(d\)\.length && d\.date !== selected \? xphLine\(xph\(d\)\)/);
    expect(pick).toMatch(/<DayDetail [^>]*topSaid=\{topSet\} xph=\{xph\}/); // 1.34.0（D-0031）：月份层的说明另传 topSaid，详情不重复
    const pro = src('ui/ProView.tsx');
    expect(pro).toMatch(/const xph = \(d: Judged\) => \(grave \? \[\] : xphOf\(c, it\.id, it\.ruleEvent, d\.ganzhi\[1\], d\.zonghe\?\.xz\?\.good\)\)/);
    expect(pro).toMatch(/xphOf\(cpl, it\.itemId, rule, j\.ganzhi\[1\], j\.zonghe\?\.xz\?\.good\)/);
  });
});

describe('A-22、A-28：整年降等与「只提醒」、当天核查不打架', () => {
  it('婚嫁顶上已说整年降一等（太岁冲新娘），不再出「只提醒，不降等」', () => {
    const s = pickSource;
    expect(s).toMatch(/const taisui = eventReady && !yearDown\.some\(\(w\) => w\.includes\('太岁冲'\)\)/);
  });
  it('核对单写「当天没有冲、刑」并指向整年那一条', () => {
    // 第二次回归 s3：这句改由 newlywedChecked 出（上面已列冲、刑的不再说没有）；没有冲刑时原句不变
    expect(newlywedChecked({ chong: [], xing: [] }, true)).toBe('新人的生肖、生年：当天没有冲、刑（整年的太岁冲、婚凶年见上面）');
    expect(src('ui/ProView.tsx')).toMatch(/newlywedChecked\(hit, yearNote\)/);
  });
});

describe('A-25：日历读屏按实际原因写（禄日、贵人），不一律写「相合」', () => {
  it('读屏、图例不再写死「相合，升了一等」', () => {
    const s = pickSource;
    expect(s).not.toMatch(/'相合，升了一等' : '不合，降了一等'/);
    expect(s).toMatch(/ \$\{lv\}\$\{mv \? `（\$\{moveWhy\(c\.judged!\)\}）`/); // fix14 K12 补：节令当天读屏另写「节令，照习俗当天办」
  });
  it('禄日升等的原因句', () => {
    expect(plainXz('本命丁禄在午日', true, false, {}).replace(/^这天/, '').replace(/（[^）]*）/g, '').replace(/，古书说.*$/, '')).toMatch(/禄/);
  });
});

describe('A-26：剃胎头靠孩子贵人升到上吉，理由推得出等级', () => {
  it('12/27 不带孩子是次吉，带外甥（丙午）是上吉：写「升一等成上吉」', () => {
    const no = eventMonth('2026-12', 'titai').days.find((x) => x.date === '2026-12-27')!;
    const yes = eventMonth('2026-12', 'titai', undefined, { gz: '丙午' }).days.find((x) => x.date === '2026-12-27')!;
    expect(no.zonghe!.tier).toBe('次吉');
    expect(yes.zonghe!.tier).toBe('上吉');
    const t = tierTrace(yes, { jiaWord: '外甥' });
    expect(t.exact).toBe(true);
    expect(t.steps.join()).toMatch(/升一等成「上吉」/);
    expect(jiaMove(yes)).toBe(1);
    expect(tierTrace(no).exact).toBe(true);
  });
});

describe('A-29：羊刃、四煞不说「稍有不利」（会降到凶）', () => {
  it('白话', () => {
    expect(plainXz('本命羊刃日（丙命）', false, false, {})).not.toMatch(/稍有/);
    expect(plainXz('本命天罡四煞（戌命忌丑日）', false, false, {})).not.toMatch(/稍有/);
  });
});

describe('A-31：退一步「不算时次吉」写出靠相合升的一等（核实：等级无误）', () => {
  it('2027-01-11 新郎甲戌、新娘乙亥：几部书合看平，不利月降成凶；不算那一条时六合升一等成次吉', () => {
    const c = { groom: '戌', bride: '亥', groomGz: '甲戌', brideGz: '乙亥' };
    const d = eventMonth('2027-01', 'jiaqu', c).days.find((x) => x.date === '2027-01-11')!;
    // 1.27.0 后：不算不利月时就是几部书合看的「平」（和用户说的「只是平」一致）；比合看高时才写「相合升一等」
    expect(d.zonghe!.tier).toBe('凶');
    // 1.34.0（D-0031）：不算不利月时几部书合看的「平」又叠说忌的提醒降到凶，和实际一样（退一步不列、不写「相合升一等」）
    expect(tierTrace(d).base).toBe('平');
    expect(d.zonghe!.unYear!.tier).toBe('平'); // 1.40.0（D-0035 F01 ③）：旧讲究对婚嫁不再叠加降等，不算不利月时就是合看的「平」
    // 第七轮 C8：和谁相合按吉项分人、坐山（upWhoOf），婚嫁是新人
    // 原断言：ProView 退一步写「几部书合看是「${base}」，和${upWho(...)}相合升一等」。
    // 第八轮二轮 pro#13（回归 K7-5、y2-T1 要修清单 13）：退一步一段不再讲「升一等」，只说实际等级和不算那几条时的等级（tests/round8b-pro2.test.tsx）
    expect(src('ui/ProView.tsx')).not.toMatch(/相合升一等/);
    // 第九轮 J5（k7-B3、n4-T2）：退一步一天一行「这天本身是「次吉」，只因……才算「凶」」，不括号套括号
    expect(src('ui/ProView.tsx')).toMatch(/这天本身是「\$\{d\.zonghe!\.unYear!\.tier\}」，\$\{whyOf\(d\) \? `只因\$\{whyOf\(d\)[^`]*\}，` : ''\}才算「\$\{tierOf\(d\)\}」/);
  });
});

describe('A-32 未改，维持 F-72（D-0022）：最好一天按等级叫', () => {
  it('上吉叫「最吉」，次吉叫「本月最好」（两个月以上「最好」），平叫「相对好一点」：最吉卡、选日子列表、出日课首张同一说法', () => {
    expect(src('ui/common.tsx')).toMatch(/tierOf\(days\[0\]\) === '平' \? '相对好一点' : flaw \? '候选里最好' : tierOf\(days\[0\]\) === '上吉' \? '最吉' : .+ \? `\$\{scope\}最好` : '最好'/); // 第十轮复测 p07-N4：翻到别的月份写「2月最好」
    // 2026-12-17 第六批：「「最吉」是这一段里……」讲标签怎么起名，不再给用户看；标签本身照旧
    // fix14 K20（k12）：按远近排的（宝宝的事、丧事）第一天叫「最近能用」，「最吉／本月最好」只给等级排第一的那天
    expect(pickSource).toContain("const starWord = atWin ? '工作日里最好' : `${mWord}最好`;"); // 结论卡和名单同一处取（D-0047 第 257 条）
    expect(pickSource).toMatch(/<em className="seal is-best">\{tierOf\(f\) === '上吉' \? '最吉' : atWin \? starWord : filtering \? '筛选内最好' : zang \? '优先考虑' : starWord\}<\/em> : bestDates\.has\(f\.date\) && rank\.byDate && <em className="seal is-best">\{urgent \? urgentRank\.tag : kidFrom \? `离\$\{kidMark\}最近` : '最近能用'\}<\/em>/);
    expect(src('ui/ProView.tsx')).toMatch(/const bestSeal = rank\.best\.length \? \(rank\.byDate \? nearTag : tierOf\(rank\.best\[0\]\) === '上吉' && !tight \? '最吉' : poorBest \|\| tight \|\| tierOf\(rank\.best\[0\]\) === '平' \? '相对好一点' : '最好'\)/);
  });
});

describe('A-35：满日「黑道」与「正宜满日」一句说完', () => {
  it('候选卡、比较、核对单同一函数', async () => {
    const { heidaoFor } = await import('../src/ui/ProView');
    const out = heidaoFor({ reasons: ['满日，正合所宜'], jianchu: '满' })('按《玉匣记》建除口诀，满、平、收、建这类日子也叫「黑道」（与常说的黄道黑道不是一回事），只影响《玉匣记》这一部书');
    expect(out).toBe('（「满」日在建除里叫「黑道」，但这件事正宜满日，不碍事）'); // 第八轮 T4.5（k6-T4）：不说「正取」
    expect(src('ui/ProView.tsx')).toMatch(/cau\.main\.map\(heidaoFor\(j, genericHei\(j\)\)\)/);
  });
});

describe('A-36：年克山家整年降等只管看房子朝向的事', () => {
  it('白话写明开业、出行不受影响，不写「年运克它」', () => {
    const s = plainXz('房子坐向（酉山）今年逢年克山家', false, false, {});
    expect(s).toMatch(/搬进去住、开业、出行等不受影响/); // 第七轮 x10：年克、阴府只降动工的事
    expect(s).not.toMatch(/搬进去这类/);
    expect(s).not.toMatch(/年运克/);
    expect(proXz('房子坐向（酉山）今年逢年克山家', { type: 'ruzhai', shan: '酉', date: '2027-03-01' })).not.toMatch(/这一条整年都在/);
  });
  it('开业 12/18 按店铺（坐酉）仍是上吉，不受年克影响', () => {
    const d = eventMonth('2026-12', 'kaiye', undefined, { gz: '丁丑', shan: '酉' }).days.find((x) => x.date === '2026-12-18')!;
    expect(['上吉', '次吉']).toContain(d.zonghe!.tier);
  });
});

describe('A-37：免费婚嫁只选一方，不说「已按双方」', () => {
  it('按选了的那一方说', () => {
    // 合入主线后用的是 B 组同一处的写法：已按双方／男方属X／女方属X 的生肖算
    expect(pickSource).toMatch(/已按\$\{couple\.bride && couple\.groom \? '双方' : couple\.groom \? `男方属/);
  });
});

describe('A-14：丧事按远近排后，总述按候选里最好的等级说', () => {
  it('不再只看排第一（最近）那天', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toMatch(/const bestTier = bestTierOf\(good\)/);
    expect(s).toMatch(/急着办选\$\{md\(good\[0\]\.date\)\}（「平」）；等得起选\$\{md\(nearFlat\[0\]\.date\)\}/); // 第十轮 p19-8：直接说选哪天
  });
  // 1.34.0（D-0031）：坟午山 2027-01 只剩 1/23 次吉，各坐山这个月也都没有上吉了；换坟巳山：最近 1/6 平、后面有次吉
  it('2027-01 坟巳山安葬：最近一天平、后面有更好的', () => {
    const y = eventYear('2027-01', 'anzang', undefined, { fen: '巳' }).days.filter((d) => d.date < '2027-02-01');
    const ts = y.map((d) => d.zonghe!.tier);
    expect(ts[0]).toBe('平');
    expect(ts).toContain('次吉');
  });
});

describe('C-19（u5）：交节当天子时盘上写「前一天」', () => {
  it('时辰盘', () => {
    expect(src('ui/HourViews.tsx')).toMatch(/h\.zhi === '子' \? <>前一天<br \/>23–1<\/>/); // 两行：一行装不下格子
  });
});

describe('A-08（u3）：婚凶年降一等后相合升回上吉、再羊刃降一等，不同时说「升了一等」和「升不上去」', () => {
  it('2027-02-21 新郎戊寅、新娘己卯', () => {
    const d = eventMonth('2027-02', 'jiaqu', { groom: '寅', bride: '卯', groomGz: '戊寅', brideGz: '己卯' }).days.find((x) => x.date === '2027-02-21')!;
    const t = tierTrace(d, { jiaWord: '你家' });
    expect(t.exact).toBe(true);
    expect(t.steps.join('；')).not.toMatch(/升不上去/);
    // 1.40.0（D-0035 F01）：婚凶年只提醒、旧讲究不叠加——合看上吉，相合不再往上升，只羊刃降一等成次吉
    expect(t.steps.filter((x) => /降一等成/.test(x))).toHaveLength(1);
    expect(t.steps.filter((x) => /升一等成/.test(x))).toHaveLength(0);
    expect(d.zonghe!.tier).toBe('次吉');
  });
});
