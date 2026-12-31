/**
 * 第七轮修复后回归（fix16 C1，日课单：婚嫁、宝宝、建房安葬）。资料一律虚构。
 * 不改等级、不改规则集：只改日课单的排序口径（同已定的俗忌排后）、说法与单子上印的内容。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { guSuName } from '../src/domain/hourSay';
import { plainLine } from '../src/domain/plain';
import { buyiAsk, buyiOn, candBound, candCap, chongFamilyOf, heXing, newCommission, noCandWhy, pushedWhy, wedOrder, type Commission } from '../src/domain/pro';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
type J = AlmanacJudgedData;
const dayOf = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '吉', cautions, zonghe: { tier, yes: [], no: [], why: [], key: [] } }) as unknown as J;
const GUI = '民间习俗：农历七月俗称鬼月、盂兰月，民间多不办喜事（只提醒）';

describe('C1-24、C1-23：安床按婚期往前挑', () => {
  const ds = [dayOf('2027-07-23', '次吉'), dayOf('2027-08-10', '次吉', [GUI]), dayOf('2027-08-13', '上吉', [GUI]), dayOf('2027-08-16', '上吉', [GUI]), dayOf('2027-08-28', '上吉'), dayOf('2027-09-02', '次吉')];
  it('C1-23：先按上下限筛、再排——婚期之后的日子不会把俗忌对调落空，列表第一张和卡同一天', () => {
    const wed = { date: '2027-08-25', strict: true };
    const before = ds.filter((d) => d.date < wed.date);
    expect(wedOrder(before, wed)[0].date).toBe('2027-07-23');
    // 婚期之后的（还没定婚期时的「眼下最近的好日子」之后）排在最后
    expect(wedOrder(ds, wed).map((d) => d.date).slice(-2)).toEqual(['2027-08-28', '2027-09-02']);
    expect(wedOrder(ds, wed)[0].date).toBe('2027-07-23');
  });
  it('C1-23：离婚期更近、因俗忌排后的说原因', () => {
    expect(pushedWhy([ds[1], ds[2]], '离婚期更近')).toBe('8月10日、8月13日离婚期更近，但都在农历七月（鬼月，民间多不办喜事）');
    expect(pushedWhy([ds[1]])).toContain('更早，但');
  });
  it('C1-24：婚期没定时按嫁娶眼下最近的好日子往前挑（不再按好坏排、把婚期挤到几个月后）', () => {
    const p = src('ui/ProView.tsx');
    expect(p).toContain('const wedGuess =');
    expect(p).toContain("婚期还没定，先按${toWed.label}往前、离它最近的好日子排起");
    // 第八轮 F25 C（D-0035）：纳采在婚期没定时也按嫁娶眼下最近的好日子往前排
    expect(p).toContain('const toWed: { date: string; strict: boolean; label: string; guess?: boolean } | undefined = c.type === \'marriage\' && it.id === \'anchuang\' ? cap ?? wedGuess : preWed ? wedGuess : undefined;'); // 第十一轮 r11-8：纳采、订婚同一做法（preWed）
  });
  it('C1-05：婚期定了，安床看到婚期那个月为止', () => {
    const p = src('ui/ProView.tsx');
    expect(p).toContain("fo?.wed ? `排在${after}之前。`" /* 第十一轮 r11-8：安床、纳采、订婚共用一句；第三十三批写短，几个月上面一句已说 */);
    const c: Commission = { ...newCommission('marriage', '2027-03'), months: 2, choices: { nacai: { date: '2027-03-08' }, jiaqu: { date: '2027-08-11' } } };
    expect(candCap(c, 'anchuang', (id) => c.choices[id]?.date)?.date).toBe('2027-08-11');
  });
});

describe('C1-25：往后看最早一天已过立春，不说「不用等到换年」', () => {
  const d = (date: string) => ({ date, cautions: [], zonghe: { tier: '凶', why: ['今年（未年）是属虎的新郎不宜娶亲的年份（合婚说的婚凶年），降一等'] } }) as unknown as J;
  const ds = [d('2027-09-01'), d('2027-10-31')];
  it('最早要到 2028-02-21（换年后）', () => {
    const t = noCandWhy(ds, '2026-12-11', { type: 'marriage', later: '2028-02-21' });
    expect(t).not.toContain('不用等到换年');
    // 第八轮 K6-2、K7-3（x6-B3、k23-B3）：不说往后是「次吉」、不说「换年以后」（最早那天可能在再下一年、只是「平」），最早的日子由下面按钮直接给
    expect(t).not.toMatch(/降一等后仍是「次吉」|换年（2028年2月4日立春）以后/);
    expect(t).toContain('最早能办的日子见下面');
  });
  it('最早一天还在这一年里：照旧说不用等到换年', () => {
    // 第八轮 K7-3：有最早那天的直接说「见下面」；没有的照旧说不用等到换年
    expect(noCandWhy(ds, '2026-12-11', { type: 'marriage', later: '2027-11-17' })).toContain('最早能办的日子见下面');
    expect(noCandWhy(ds, '2026-12-11', { type: 'marriage' })).toContain('可以再往后看看，不用等到换年');
  });
});

describe('C1-02：自定的上吉日子不问「此日另有不宜」', () => {
  it('吉日自定不问；不是吉日、没有能用时辰的自定照问', () => {
    const top = dayOf('2027-01-23', '上吉');
    expect(buyiAsk({ date: top.date, custom: true }, top)).toBe(false);
    expect(buyiOn({}, { date: top.date, custom: true, buyi: true }, top)).toBe(false);
    expect(buyiAsk({ date: '2026-12-14', custom: true }, dayOf('2026-12-14', '凶'))).toBe(true);
    expect(buyiAsk({ date: top.date, custom: true }, { ...top, cautions: ['这天没有能用的时辰：这件事一般在白天办'] } as J)).toBe(true);
    expect(buyiAsk({ date: top.date, custom: true }, null)).toBe(true);
  });
});

describe('C1-06：同一人既六合又相破，核对单、候选卡合成一句', () => {
  it('「既六合又相破，按六合算，相破」也认', () => {
    const r = heXing(['这天和新郎（属猪）的生肖六合（十二生肖里最相配的一对），最好'], ['和新郎（属猪）既六合又相破，按六合算，相破']);
    expect(r.xph).toEqual([]);
    expect(r.good[0]).toContain('六合，也相破，不碍事'); // 第八轮 T2.3：括号不连串（原断言「（也算相破，只提醒）」）
    const p = src('ui/ProView.tsx');
    expect(p).toContain('const xphHx = ');
    expect(p).toContain("xphLine(xs)");
  });
});

describe('C1-08：孤辰、寡宿说清是哪一个（选日子、日课单同一句）', () => {
  it('亥是孤辰，未是寡宿', () => {
    expect(guSuName('亥')).toBe('新娘本命的孤辰');
    expect(guSuName('未')).toBe('新娘本命的寡宿');
    // 合并 B1-15：选日子改用 share.ts hourBanSay（和分享同一句），guSuName 在那里
    expect(src('domain/share.ts')).toContain('guSuName(z)');
    // 第八轮 F12（D-0035 b）：日课单六十女、孤辰寡宿的「时辰勿取」合成一句白话，不再列名目（选日子、分享照旧用 guSuName）
    expect(src('ui/ProView.tsx')).not.toContain('guSuName(z)');
    expect(pickSource).not.toContain('新娘本命的孤辰寡宿');
  });
});

describe('C1-26：六十女「吉」与名目不并列', () => {
  it('吉：说明书里仍判吉', () => {
    const t = plainLine('《剋择讲义》六十女：庚辰女逢丑日吉——犯破碎（闽台通书口径，只作提醒）');
    expect(t).toContain('逢丑日算「吉」（表上虽注了「犯破碎」，书里仍判吉，不用避）');
    expect(t).not.toContain('（名目：犯破碎）');
    expect(plainLine('《剋择讲义》六十女：庚辰女逢卯日凶——反目（闽台通书口径，只作提醒）')).toContain('（名目：反目）'); // plainLine 原句照旧（日课单按它合并）；选日子、分享的白话见 round8-share T6
  });
});

// C1-09（婚嫁按好坏排时俗忌日同级排后、不当最好）合并时按主会话退回，排序口径待创始人定；这里只守住已退回
describe('C1-09 已退回', () => {
  it('婚嫁 prefer 不带俗忌排后', () => {
    expect(src('ui/ProView.tsx')).not.toContain("c.type === 'marriage' ? { of: (d: Judged) => (d.cautions.some((x) => /^民间习俗：/.test(x)) ? 0 : 1)");
  });
});

describe('宝宝日课（C1-10～C1-16）', () => {
  const c: Commission = { ...newCommission('baobao', '2026-12'), zhuBirth: '2026-11-29' };
  it('C1-15：单子上不叫「你」', () => {
    expect(chongFamilyOf({ family: [{ name: '你', gz: '丙戌' }] }, '壬辰')).toEqual(['家长（属狗）']);
    expect(src('ui/ProView.tsx')).toContain("name: name === '你' ? me : name");
  });
  it('C1-14：早于委托起始月的满月、百日写上年份', () => {
    const big: Commission = { ...newCommission('baobao', '2026-12'), zhuBirth: '2016-03-10' };
    expect(candCap(big, 'manyue', () => undefined)?.label).toBe('满月后 30 天（2016年5月8日）');
    expect(candBound(c, 'bairi', () => undefined)?.label).toBe('百日（3月8日）');
    expect(candBound(c, 'manyue', () => undefined)?.label).toBe('满月（12月28日）');
    expect(src('ui/ProView.tsx')).toContain('早就过了，这一项没有能排的日子');
  });
  it('C1-13：百日早于第 100 天提醒；不说「在候选里」', () => {
    const p = src('ui/ProView.tsx');
    expect(p).toContain("还没到百日");
    expect(p).toContain('这一天不在下面的候选里');
  });
  it('C1-12：比较里还没到的百日不给等级', () => {
    expect(src('ui/ProView.tsx')).toContain('这天还没到", from!.label, "，不比');
  });
  it('C1-10：月忌对这件事不算忌的，候选卡、比较不再说「《玉匣记》说不宜」', () => {
    const p = src('ui/ProView.tsx');
    expect(p).toContain("d.ji.some((x) => !softJi(d, x)) && <small className=\"c\">");
    expect(p).toContain("d.ji.filter((x) => !softJi(d, x) && !haiOnly(x)).map((x) => `《玉匣记》说不宜："); // 第九轮 J10（k11-B4）：婚嫁六害只提醒
  });
  it('C1-11：满月酒、百日没定时辰，定稿区和单子同说「开席不择时」；时辰旁同选日子一句', () => {
    const p = src('ui/ProView.tsx');
    expect(p).toContain("'开席不择时' : '时辰另定'");
    expect(p).toContain('{banquetLine(data?.hours)}');
    expect(p).not.toContain('满月酒、百日晚上开席的，开席不择时');
  });
  it('C1-16：新建宝宝、婚嫁日课默认带入当前这一套', () => {
    expect(src('ui/ProView.tsx')).toContain("if (c.type === 'marriage' && !sets[cur]?.engaged && !pickedChoices('marriage', ymd(new Date()), '').jiaqu");
  });
});

describe('建房安葬（C1-17～C1-22、C1-27）', () => {
  const p = src('ui/ProView.tsx');
  it('C1-17：带入在世家人的生日算主祭', () => {
    expect(p).toContain("{ wangBirth: wb, wangTime: wt, wangRole: '主祭' as const }");
  });
  it('C1-18：核对单「已查」照选的写', () => {
    expect(p).toContain("v.wangGz && (v.wangRole ?? '亡者或主祭')");
  });
  it('C1-19、C1-20：竖造也列房子；坟的栏名同选日子', () => {
    expect(p).toContain("(c.type !== 'zaozang' && c.type !== 'sangshi') || c.items.includes('shuzao') ? placesOf(j)"); // 第八轮 F18：丧事日课同只办安葬，不列房子
    expect(p).toContain("坟背靠的方向（坐山，选填）"); // 第三十三批：括号里塞三样，大字号下「选填」拆成两行
    expect(p).not.toContain("'坟的坐山（安葬；选填）'");
  });
  it('C1-21：白事单不印放假；退一步说年关、俗忌', () => {
    // 第八轮 K14-9（w10-B2）：丧事单连节日名也不挂（除夕放假叫「春节」）
    expect(p).toContain("if (h && mourn) return '';");
    expect(p).toContain('假期` :');
  });
  it('C1-22：过世的人生日能切农历', () => {
    expect(p).toContain('<BirthInput label={label} value={b} example="1938-05-07"');
  });
});

describe('C1-03、C1-04、C1-01：说两遍、往后看、时辰认人', () => {
  const p = src('ui/ProView.tsx');
  it('C1-03：冲新人已在「不宜」说了，卡头（不折起时）和「不利」不再说', () => {
    expect(p).toContain('(fold || !xzChong)');
    expect(p).toContain('!who.some((w) => l.startsWith(`这天冲${whoName(w)}的生肖`))');
  });
  it('C1-04：上吉不叫往后看；后一项挡住的说改后一项', () => {
    expect(p).toContain("bestTier === '上吉' ? '' : '，也可以再往后看看'");
    expect(p).toContain('const capShut =');
  });
  it('C1-01：推荐时辰按生年认人，禄、贵人不说相合', () => {
    expect(p).toContain("/^本命禄到时/.test(raw) ? '主财禄' : /^本命贵人到时/.test(raw) ? '有贵人'");
    expect(p).toContain('hourWhy(h, xzName, ppl');
  });
});
