/**
 * 第三十批第 7 组：日课单（#/pro）。只改说法、版面、默认带出的理由，不改任何一天的等级。
 * 7-1 三煞要等到哪一年写明；7-2「这两个月里，」；7-3 生年下拉按成年年份排；7-4 竖排不拆栏；7-5 丧事三件加做七用表格；
 * 7-6 回避的岁数写数字；7-7 客户单理由拿相合的好处补；7-11 工期说明只说勾了的；委托资料不出本机。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { eventMonth } from '../server/almanac';
import { KE_TYPES, clientReasons, defaultReasons, listSay, hourText, newCommission, noCandWhy, proTime, shaWait, shaYears, zhuOfItemOf, type Commission } from '../src/domain/pro';
import { hourBads } from '../src/domain/hourSay';
import { KEEP, cellsOf, unitsOf } from '../src/domain/redSheetImage';
import { zhuWire } from '../src/services/api';
import { nobr, tailCount } from '../src/ui/ProView';
import { tidyUser } from '../src/ui/tidy';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const day = (date: string, veto: string[]) => ({ date, zonghe: { tier: '凶', xz: { veto, minor: [], good: [], notes: [] } } }) as never;
const SHA = '房子坐向（酉山）今年逢坐三煞（丁未年三煞在申酉戌、坐煞丙丁）';

describe('7-1：年底排明年立春以后的日子，三煞那句不说「今年」「明年」', () => {
  it('候选在丁未年、今天还在丙午年：写明丁未年、等到 2028年立春以后', () => {
    const s = shaWait([day('2027-03-01', [SHA]), day('2027-03-02', [SHA])], '2026-12-24', { shop: true, ruzhai: true });
    expect(s).toBe('店坐酉山（店门朝东），丁未年犯三煞：按坐山算，这一年不宜装店门，要等2028年立春以后；要先装好门再拜神入伙的，也得等到那时（下面排拜神入伙时没把装门算进去）。这是整年的讲究，不是这些天本身不好');
    expect(s).not.toMatch(/今年|明年/);
    expect(shaYears('2027-03-01', '2026-12-24')).toEqual(['丁未年', '2028年立春以后', '到那时']);
    // 立春前的日子还在丙午年，等的是 2027 年立春
    expect(shaYears('2027-01-20', '2025-12-24')[1]).toBe('2027年立春以后');
  });
  it('同一年里看的，照旧说今年、明年', () => {
    expect(shaYears('2027-03-01', '2027-02-20')).toEqual(['今年', '明年', '明年']);
    expect(shaWait([day('2027-03-01', [SHA])], '2027-02-20')).toContain('今年不宜装大门，要等明年（立春以后）');
  });
  it('入宅卡上那句也照这个说', () => expect(src('src/ui/ProView.tsx')).toMatch(/（安门）\$\{yr\}犯三煞，要等\$\{till\}/));
});

it('7-2：整年的讲究那句先说「这两个月里，」，不读成「这两个月房子坐子山」', () => {
  const ds = ['2026-12-25', '2027-01-05'].map((d) => day(d, ['房子坐向（子山）今年逢岁破']));
  expect(noCandWhy(ds, '2026-12-24', { type: 'ruzhai', shan: '子' })).toMatch(/^这两个月里，房子坐子山（大门朝南），丙午年逢岁破/);
});

it('7-3：替客户出单的生年下拉也按成年那一年排', () => {
  const pv = src('src/ui/ProView.tsx');
  // 第三十三批第 4 组：离三十岁近的排前（属狗先是 1994、2006、1982），原来按年份从近到远，头一项是 2006
  expect(pv).toContain('.sort((a, b) => fromThirty(a) - fromThirty(b))');
  expect(pv).not.toContain('Math.max(0, ...gzYears(b)) - Math.max(0, ...gzYears(a))');
});

describe('7-4：竖排不拆栏', () => {
  const glued = (s: string, part: string) => nobr(s).includes([...part.replace(/ /g, '\u00a0')].join('\u2060'));
  it('四柱整组、「这天（戊寅日）」、「煞东」、八个字以内的括号、「岁的人当天多留意」都粘住', () => {
    expect(glued('四柱：丁未年 壬寅月 癸酉日 辛酉时　这天', '丁未年 壬寅月 癸酉日 辛酉时')).toBe(true);
    expect(glued('年月日：丙午年 辛丑月 壬寅日', '丙午年 辛丑月 壬寅日')).toBe(true);
    expect(glued('这天（戊寅日）在《玉匣记》', '这天（戊寅日）')).toBe(true);
    expect(glued('冲蛇（乙巳、丁巳正冲），煞东，', '（乙巳、丁巳正冲）')).toBe(true);
    expect(glued('冲蛇（乙巳、丁巳正冲），煞东，', '煞东')).toBe(true);
    expect(glued('的名单里　冲蛇（乙巳、丁巳正冲），煞东，', '冲蛇（乙巳、丁巳正冲）')).toBe(true); // 第二轮：「冲蛇」不单独留在上一栏的末尾
    expect(glued('属猴二十三、三十五、八十三岁的人当天多留意', '八十三岁的人当天多留意')).toBe(true);
  });
  it('没要粘的地方不动；字没少', () => {
    expect(nobr('择日为传统民俗参考。')).toBe('择日为传统民俗参考。');
    expect(nobr('四柱：丁未年 壬寅月 癸酉日 辛酉时').replace(/\u2060/g, '').replace(/\u00a0/g, ' ')).toBe('四柱：丁未年 壬寅月 癸酉日 辛酉时');
  });
  it('第二轮：粘住的地方，整理标点时不再往里补断点（原来「四柱：」后面补了一个，四柱照样另起一栏）', () => {
    const html = renderToStaticMarkup(<p>{tidyUser(nobr('农历正月十八　四柱：丁未年 壬寅月 癸酉日 辛酉时　这天（戊寅日）在《玉匣记》「安床吉日」的名单里；值日的壁宿古书说吉利　冲蛇（乙巳、丁巳正冲），煞东，属蛇二十三、三十五岁的人当天多留意'))}</p>);
    expect(html).not.toMatch(/<span class="zw"><\/span>\u2060/);
    expect(html).toMatch(/；<span class="zw"><\/span>值/); // 没粘的地方照旧能断
  });
  it('存成图片的那一份同一套（KEEP）', () => {
    const one = (s: string, part: string) => unitsOf(cellsOf(s)).some((u) => u.join('') === part);
    // 7-17：「四柱：」「年月日：」跟着四柱走（原来标签留在上一栏的末尾，四柱另起一栏）
    expect(one('农历正月十八　四柱：丁未年 壬寅月 癸酉日 辛酉时。', '四柱：丁未年 壬寅月 癸酉日 辛酉时。')).toBe(true);
    expect(one('年月日：丙午年 辛丑月 壬寅日', '年月日：丙午年 辛丑月 壬寅日')).toBe(true);
    expect(one('，煞东，', '煞东，')).toBe(true);
    expect('这天（戊寅日）'.match(KEEP)?.[0]).toBe('这天（戊寅日）');
  });
  it('最后一项紧挨落款，只留一条竖线', () => expect(src('src/ui/pro.css')).toContain('.ps-red-item:has(+ footer:not(.is-bare)) { border-left: 0; }'));
});

it('7-5：丧事三件再加做七用表格排；做七和落款不分到两页', () => {
  expect(src('src/ui/ProView.tsx')).toContain('items.length >= 4 || (items.length === 3 && qiDays.length > 0)');
  expect(src('src/ui/pro.css')).toContain('.pro-print .ps-table tbody.ps-keep { break-inside: avoid; page-break-inside: avoid; }'); // 第二轮 7-8：做七和落款一起进了表格最后一行
});

it('7-6：回避的岁数和冲煞的岁数一样写数字', () => expect(src('src/ui/ProView.tsx')).toContain(".replace('七、十六、二十五、三十四、四十三、五十二岁', ' 7、16、25、34、43、52 岁')"));

describe('7-7：客户单理由不到两条的，拿和事主相合的好处补上', () => {
  const c: Commission = { ...newCommission('kaidian', '2026-12', new Date('2026-12-24T10:05:00')), items: ['qiyue', 'kaiye'], shan: { shan: '卯', jian: '' }, zhuBirth: '1985-07-15' } as Commission;
  const it0 = KE_TYPES.kaidian.items.find((x) => x.id === 'qiyue')!;
  const zhu = zhuOfItemOf(c, it0);
  // 1.43.0 换例：1 月 9 日签约成了凶，换 5 月 18 日（次吉，酉丑三合，书上没有可印的好处）；六合、贵人的另用 2 月 2 日
  const j = eventMonth('2027-05', it0.ruleEvent!, undefined, zhu).days.find((d) => d.date === '2027-05-18')!;
  it('名单里没有这天、书上没有可印的好处：原来整格空着，现在印三合、六合、贵人', () => {
    expect(zhu?.gz).toBe('乙丑');
    expect(j.zonghe?.xz?.good.length).toBeGreaterThan(0);
    expect(clientReasons(j)).toEqual([]); // 「只印好的、没有就空着」这个函数本身不变（N39-3、N40-6）
    const rs = defaultReasons(c, 'qiyue', { date: j.date }, j);
    expect(rs).toEqual(['这天和店主（属牛）的生肖三合（三个生肖相配成一组）']);
    const he = eventMonth('2027-02', it0.ruleEvent!, undefined, zhu).days.find((d) => d.date === '2027-02-02')!;
    expect(he.zonghe!.xz!.good).toEqual(['日支子与本命丑六合', '本命乙天乙贵人在子日']);
    expect(clientReasons(he)).toHaveLength(1);
    expect(defaultReasons(c, 'qiyue', { date: he.date }, he)).toEqual([listSay(clientReasons(he)[0]), '这天和店主（属牛）的生肖六合（十二生肖里最相配的一对）']);
    expect(rs.join('')).not.toMatch(/不宜|降一等|事主|本命/);
  });
  it('自己定的不好的日子、既六合又相破的，照旧不补', () => {
    expect(defaultReasons(c, 'qiyue', { date: j.date, custom: true }, { ...j, zonghe: { ...j.zonghe!, tier: '凶' } })).toEqual([]);
    const po = { ...j, ganzhi: '甲寅', zonghe: { ...j.zonghe!, xz: { ...j.zonghe!.xz!, good: ['日支寅与本命亥六合'] } } };
    expect(defaultReasons(c, 'qiyue', { date: j.date }, po)).toEqual(clientReasons(po));
  });
  it('本来就有两条的不动', () => {
    const k = eventMonth('2027-05', 'kaiye', undefined, zhu).days.find((d) => d.date === '2027-05-24')!;
    expect(clientReasons(k)).toHaveLength(2);
    expect(defaultReasons(c, 'kaiye', { date: k.date }, k)).toEqual(clientReasons(k).map(listSay));
  });
});

it('7-11：工期那一栏的说明只说勾了的那几件（开店没有安灶）', () => {
  const pv = src('src/ui/ProView.tsx');
  expect(pv).not.toContain('先填这一项；安门、安灶从工期一半以后排');
  expect(pv).toContain("const gqHalf = [c.items.includes('anmen') && '安门', c.items.includes('anzao') && '安灶'].filter(Boolean);");
});

describe('委托资料只存在本机：送去推算的只有生年干支和坐山', () => {
  const fill = (type: Commission['type'], more: Partial<Commission>): Commission => ({ ...newCommission(type, '2026-12', new Date('2026-12-24T10:05:00')), items: KE_TYPES[type].items.map((x) => x.id), office: '某某堂', master: '某师傅', client: '甲先生、乙女士（虚构）', addr: '某某路某号（虚构）', phone: '000-0000（虚构）', zhuBirth: '1988-02-04', zhuTime: '08:30', nvBirth: '1990-11-20', zhuName: '甲先生', shan: { shan: '乾', jian: '兼戌辰' }, ...more }) as Commission;
  const all: Commission[] = [
    fill('marriage', { couple: { bride: '子', groom: '戌', groomGz: '戊戌', brideGz: '庚子' } as never }),
    fill('ruzhai', {}), fill('zhuangxiu', { nvLead: true }), fill('kaidian', {}), fill('kaiye', {}),
    fill('zaozang', { fen: { shan: '卯', jian: '' }, wangBirth: '1940-03-03' } as never), fill('sangshi', { wangBirth: '1940-03-03', death: '2026-12-23' } as never), fill('baobao', { zhuBirth: '2026-12-10' }),
  ];
  it('八种日课每一件：只有 gz、nv、shan、fen、jian、wang 这几格，值都是干支、山名', () => {
    let n = 0;
    for (const c of all) for (const it0 of KE_TYPES[c.type].items) {
      const z = zhuOfItemOf(c, it0);
      if (!z) continue;
      n++;
      expect(Object.keys(z).every((k) => ['gz', 'nv', 'shan', 'fen', 'jian', 'wang'].includes(k)), `${c.type}/${it0.id}: ${Object.keys(z)}`).toBe(true);
      const wire = JSON.stringify(z);
      for (const secret of ['某某堂', '某师傅', '甲先生', '乙女士', '某某路', '000-0000', '1988', '1990', '1940', '02-04', '11-20', '08:30', '2026-12-10', '2026-12-23']) expect(wire, `${c.type}/${it0.id}`).not.toContain(secret);
      expect(wire).not.toMatch(/\d/); // 没有任何数字：生日、电话、门牌都带不出去
    }
    expect(n).toBeGreaterThan(20);
  });
  it('发请求前再筛一遍：多带的格子（称呼、生日）一律丢掉', () => {
    const w = zhuWire({ gz: '乙丑', shan: '卯', client: '甲先生（虚构）', zhuBirth: '1985-07-15', who: ['店主', ''], her: '女主人' } as never);
    expect(w).toEqual({ gz: '乙丑', shan: '卯' });
  });
});

describe('7-13 至 7-16：师傅自己写的字照原样；时辰的写法说清楚', () => {
  const pv = src('src/ui/ProView.tsx');
  it('7-13：横排单上师傅自己写的理由不换称呼（原来「男方女方都说好」印成「新郎新娘」，竖排和图上却照原样）', () => {
    expect(pv).toContain('reasonsOf(it).includes(x) ? tidyUser(sayLite(x)) : tidy(x)');
  });
  it('7-14：馆址、电话各成一块，电话号码不从中间折', () => {
    expect(pv).toContain('{v.phone && <span>电话：{v.phone.split(/(?=（)/)');
    expect(src('src/ui/pro.css')).toContain('.print-sheet .ps-address > span { display: inline-block; max-width: 100%; }');
  });
  it('7-15：同一位新人的两样不合并成一句（第二轮挪到公共的 hourSay，日课单本地那份去掉）', () => {
    const bad = (...xs: string[]) => hourBads({ bad: xs, zhi: '巳' });
    expect(bad('你家：巳时与新娘的生肖相害（属虎）：婚嫁不推荐', '你家：巳时与新娘的生肖相刑（属虎）：婚嫁不推荐')).toBe('和新娘（属虎）的生肖相害、相刑，婚嫁不推荐');
    expect(bad('你家：申时冲新娘的生肖（属虎）', '你家：申时与新娘的生肖相刑（属虎）：婚嫁不推荐')).toBe('和新娘（属虎）的生肖相冲、相刑，婚嫁不推荐');
    // 两位新人各一样的不并；只有一样的照旧
    expect(bad('你家：巳时与新郎的生肖相害（属狗）：婚嫁不推荐', '你家：巳时与新娘的生肖相刑（属虎）：婚嫁不推荐')).toBe('和新郎（属狗）的生肖相害，婚嫁不推荐；和新娘（属虎）的生肖相刑，婚嫁不推荐');
    expect(bad('你家：巳时与新娘的生肖相害（属虎）：婚嫁不推荐')).toBe('和新娘（属虎）的生肖相害，婚嫁不推荐');
    expect(pv).not.toContain('named(once(');
  });
  it('7-16：「子时」写明是前一晚 23 点起；「早子时」「晚子时」照师傅写的印，不替他补成整个子时', () => {
    expect(hourText('子时', '2026-12-24')).toBe('子时（12月23日 23 点到 12月24日 1 点，半夜）');
    for (const h of ['早子时', '晚子时', '夜子時']) expect(hourText(h, '2026-12-24')).toBe(h.replace('時', '时'));
    // 这几种写法排不了时柱，定稿前页面要说清该怎么写
    for (const h of ['23:30', '早子时', '晚子时', '晚上十一点半']) expect(proTime(h), h).toBeNull();
    const re = new RegExp(/const ZI_LATE = \/(.+)\/;/.exec(pv)![1]);
    for (const h of ['23:30', '23点', '早子时', '晚子時', '晚上十一点半', '夜里 11 点']) expect(re.test(h), h).toBe(true);
    for (const h of ['辰时', '08:00', '下午三点', '12:30', '2:30']) expect(re.test(h), h).toBe(false);
    expect(pv).toContain('要用这一段请直接写「子时」');
  });
});

describe('第二轮 7-8：落款不独占一页（PDF 逐张数页在 e2e/pro-pdf.cjs）', () => {
  const p = (t: string, cls?: string) => <p className={cls}>{t}</p>;
  const long = Array.from({ length: 12 }, (_, i) => p(`· 第 ${i} 条：${'这天逢凶神，但对这件事不碍事；'.repeat(3)}`));
  it('核对单最后一件够长：末两条跟落款走；前面正好是小标题的，连小标题一起', () => {
    expect(tailCount(long)).toBe(2);
    expect(tailCount([...long.slice(0, 9), p('提醒：', 'ps-grp'), p('· 甲'), p('· 乙')])).toBe(3);
  });
  it('不够长（前面估不到 12 行）：不拆，整行跟落款走；第三轮 4：估到 12 行就拆（原来要 18 行，丧事的安葬那行估 16 行没拆、第一页空四成）', () => {
    const line = (n: number) => Array.from({ length: n + 2 }, (_, i) => p(`· 第 ${i} 条，一行以内`)); // 前面 n 条各估一行，再加末两条
    expect(tailCount(line(12))).toBe(2);
    expect(tailCount(line(11))).toBe(0);
    expect(tailCount([p('上吉，定日'), p('说到的 3 部古书都说可以'), p('✓ 这天是黄道日')])).toBe(0);
    expect(tailCount([p('上吉，定日')])).toBe(0);
    expect(tailCount([])).toBe(0);
  });
  it('落款是表格最后一行，和最后一件（或它的末两条）在同一个不拆页的行组里；没写意见留下的空串不算一条', () => {
    const pv = src('src/ui/ProView.tsx');
    expect(pv).toContain('<tbody className="ps-keep">');
    expect(pv).toContain('<tr className="ps-end">');
    expect(pv).toContain("x === '' ? []");
    expect(pv).toContain("const n = kind === 'master' ? tailCount(lines) : (it.note ?? '').length >= LONG_NOTE ? 1 : 0;");
  });
  it('样式：行组不拆页；落款的长句不参与算栏宽；打印时单子不按内容收窄', () => {
    const css = src('src/ui/pro.css');
    expect(css).toContain('.pro-print .ps-table tbody.ps-keep { break-inside: avoid; page-break-inside: avoid; }');
    expect(css).toContain('.ps-table tr.ps-end > td > div { width: 0; min-width: 100%; }');
    expect(css).toContain('.pro-print.print-wrap { display: block; justify-items: normal; }');
    expect(css).not.toMatch(/tbody tr:only-child/); // 「只有一件」改看 .ps-one：落款进了表格，那一行不再是独一行
  });
});

describe('第二轮：320 宽超大字（截图在走查里看，这里守住那三处写法）', () => {
  it('「2 个月内最该避开的一天」是一块，不成两栏', () => {
    expect(src('src/ui/common.tsx')).toContain("<summary><span>{tidy([scope === '本月' ? '这个月' : <span className=\"alm-nw\">{scope}</span>, '最该避开的一天'])}</span>");
  });
  it('长事名、比较里的时辰放不下才在块里折；预览上方两颗半宽的键内边距收成 10px', () => {
    const css = src('src/ui/pro.css');
    expect(css).toContain('.app .pro-page .alm-nw-fit { display: inline-block; max-width: 100%; white-space: normal; }'); // 第三轮 5：放开的只是 NwFit 外面那层（tests/round37-7c.test.tsx）
    expect(css).toContain('@media (max-width: 360px) { .app .print-tools > button:not(:first-child) { padding-inline: 10px; } }');
  });
});

describe('第二轮 7-15：「不推荐」那行只接「只是和某人相刑」这半句', () => {
  // 页面上的样子在走查里看（新娘属虎的巳时）；这里守住取那半句的写法不越过逗号、分号
  const pick = /只是(和[^，；。\s]+?相[刑破害])/;
  it('日课单用的就是这一条', () => expect(src('src/ui/ProView.tsx')).toContain(`...(${pick}.exec(say(h))?.slice(1) ?? [])`));
  it('「只是和这天稍有相犯，介意的可避开；这个时辰和年月日相刑」不接；「只是和新娘（属虎）相刑」照接', () => {
    expect(pick.exec('可以用，只是和这天稍有相犯，介意的可避开；这个时辰和年月日相刑')).toBeNull();
    expect(pick.exec('一般，只是和新娘（属虎）相刑，不碍大事')?.[1]).toBe('和新娘（属虎）相刑');
    expect(pick.exec('一般，只是和宅主（属牛）、女主人（属马）相害')?.[1]).toBe('和宅主（属牛）、女主人（属马）相害');
  });
});
