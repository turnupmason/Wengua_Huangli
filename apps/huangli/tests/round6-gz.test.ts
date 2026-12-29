/** 第六轮规则组（D-0023）：F 区等说法、排序的单元测试（等级规则见 tests/rule-1270.test.ts）。 */
import { NO_HOUR_WHY, answerFree, answerMember, answerOften, basisOf, eventMonth, leafAnswer, leafOf, oftenOf, teaserOf, tzFnOf, type Tz } from '../server/almanac';
import { judge } from '../server/yuxiaji';
import { tuiYiBu, tierOf, type AlmanacEventAnswer, type AlmanacJudgedData, type AlmanacZonghe } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { searchEvents } from '../src/domain/eventSearch';
import { jieSay } from '../src/domain/hourSay';
import { hasKaishi } from '../src/domain/lunarManyue';
import { downWhy, plainCaution, plainXz, plainZonghe, xzOwners } from '../src/domain/plain';
import { bestCaution, compareWith, leadWhy, rankMonth } from '../src/domain/rank';
import { taishenMonthWarn } from '../src/domain/taishen';
import { BANQUET_LINE, banquetLine, chongLine } from '../src/domain/share';

const day = (ev: Parameters<typeof eventMonth>[1], d: string, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, undefined, zhu).days.find((x) => x.date === d)!;

describe('第六轮 F 区说法', () => {
  it('F-07、F-71：四煞说成小有不利，写明推法出处', () => {
    const t = plainXz('本命天罡四煞（戌命忌丑日）', false, false, xzOwners({ gz: '甲戌' }, true));
    // 第八轮二 today#5（D5-3）：App 页面不写卷数（原断言含「《协纪辨方书》卷三十三：」）
    expect(t).toContain('小有不利（四煞日；《协纪辨方书》：属虎、马、狗的忌丑日）');
    expect(t).not.toContain('一种凶煞');
  });
  it('F-03、F-70：闭日不叫凶神，排序参考不当「要留意」', () => {
    const z = { tier: '上吉', yes: ['a', 'b', 'c'], no: [], why: ['x', '协纪宜忌等第：中次（闭日）'], key: [] } as unknown as AlmanacZonghe;
    expect(plainZonghe(z).bad[0]).toBe('排序参考：这天逢闭日（建除十二日之一），只管同样等级的日子里谁先谁后，等级不变');
    expect(bestCaution({ date: '2026-12-27', level: '上吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '乙亥', jianchu: '闭', zonghe: z } as AlmanacJudgedData)).toBe('');
  });
  it('F-20：伏断日（2026-12-17 乙丑斗宿）不拿斗宿当吉利理由，只写一句提醒', () => {
    const d = day('banjia', '2026-12-17');
    const p = plainZonghe(d.zonghe!);
    expect(p.good.join()).not.toContain('斗宿古书说吉利');
    expect(p.lines.some((l) => l.startsWith('这天是伏断日'))).toBe(true);
  });
  it('F-22、A-16：「去世的人或孝子属虎的不要用这天」改成照第 6 点说', () => {
    expect(plainCaution('日冲属虎：亡人或孝子属虎者不用（忌冲亡人命、孝子命）')).toBe('这天冲属虎的人：过世的人属虎的，安葬降一等；属虎的孝子当天留意即可');
  });
  it('F-48：个人小事的分享只写冲煞，不点名冲到不去办的家里人', () => {
    expect(chongLine('甲子', { names: ['孩子'], small: true })).toBe('这天冲属马、煞南');
  });
  it('F-80：两样叠起来降成凶的，不说「稍有不利」', () => {
    const z = { tier: '凶', yes: ['a'], no: [], why: ['x', '杨公忌日，降一等（《协纪辨方书》卷三十六辨其为伪）'], key: [], xz: { cls: '通用', veto: [], minor: ['本命天罡四煞（午命忌丑日）'], good: [], notes: [] } } as unknown as AlmanacZonghe;
    const t = downWhy(z, { owners: { 午: '小希' } });
    expect(t).toMatch(/两样叠起来，所以是「凶」$/);
    expect(t).not.toContain('稍有不利');
  });
  it('F-82：满月酒、宴客写「开席不择时」', () => {
    expect(BANQUET_LINE.startsWith('开席不择时')).toBe(true);
    expect(banquetLine([{ zhi: '酉', verdict: '凶' }, { zhi: '戌', verdict: '凶' }])).toMatch(/^开席不择时：这天晚宴/);
  });
  it('F-14：跨交节的亥时后半段单说能用，不和「不作数」混在一起', () => {
    const h = (zhi: string, verdict: string, part = false) => ({ zhi, verdict, notes: [`交节注意：${zhi}时${part ? '有一部分' : ''}在北京时间 22:10 交小寒之前，仍属上个月（子月）`] }) as never;
    const s = jieSay([h('子', '大吉'), h('丑', '大吉'), h('亥', '吉', true)]);
    expect(s).toContain('亥时交节以后的那半段按这个月算是'); expect(s.split('22:10').length).toBe(2);
    expect(s).toContain('交节以前的子、丑时仍属上个月，按上个月算的好坏见时辰盘，不推荐'); // 第六轮回归 C-20；第八轮 F20：盘上照写按上个月的好坏
    expect(s).not.toContain('大吉」是按')
  });
  it('F-78：破土动工的说明不再以事名开头', () => {
    expect(EVENT_PLAIN.dongtu.startsWith('破土动工')).toBe(false);
  });
  it('F-85：搜「成服」有白话说明', () => {
    const r = searchEvents('成服');
    expect(JSON.stringify(r)).toContain('一般过世后第三天');
  });
  it('F-76：过年开市只在含正月初四到初八的月份说', () => {
    expect(hasKaishi('2027-01')).toBe(false);
    expect(hasKaishi('2027-02')).toBe(true);
  });
  it('F-75：家用不说「尚未计入，请师傅复核」', () => {
    expect(judge('anzang', '2027-03-10').cautions.join()).not.toContain('请师傅复核');
  });
});

describe('第六轮 F 区排序与免费预告', () => {
  it('F-17：同级书少的排前，卡上一句说清赢在哪', () => {
    const m = eventMonth('2027-01', 'banjia', undefined, { gz: '辛未' }).days.filter((d) => d.date >= '2027-01-10');
    const r = rankMonth(m);
    if (r.lead) expect(r.lead).toMatch(/^另有 \d+ 天也是(上吉|次吉)（[^）]+），\d+月\d+日.+，排在前面$/); // D-0035 F40（a）：写出另外几天、排前的是哪一天
    const fake = (date: string, key: number[], yes: number) => ({ date, level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '成', zonghe: { tier: '上吉', key, yes: Array(yes).fill('x'), no: [], dengdi: null, why: [] } }) as unknown as AlmanacJudgedData;
    const c = fake('2027-01-20', [0, 0, 0, 2], 3);
    const d = fake('2027-01-22', [0, 0, 0, 1], 3);
    c.zonghe!.no = ['甲'];
    d.zonghe!.no = ['甲', '乙'];
    expect(leadWhy(c, [c, d])).toContain('宜票减去忌票后的得分较高');
    c.zonghe!.tier = '平';
    d.zonghe!.tier = '次吉';
    const { best, behind } = rankMonth([c, d], false, undefined, { kidFrom: c.date });
    expect(best[0].date).toBe(d.date);
    expect(behind[0].why).toBe('「平」，排在上吉、次吉之后');
    const a = fake('2027-01-14', [0, 1, 3, 1, 0], 1);
    const b = fake('2027-01-23', [0, 1, 0, 3, 0], 3);
    // 第六轮回归 A-03（第五轮）：两天都没说到坐向的，只说出生年
    expect(leadWhy(a, [a, b])).toBe('另有 1 天也是上吉（1月23日），1月14日和出生年配合更好，排在前面'); // D-0035 F40（a）
    a.zonghe!.xz = { good: ['房子坐向（子山）今年合'], minor: [], veto: [] } as never;
    expect(leadWhy(a, [a, b])).toBe('另有 1 天也是上吉（1月23日），1月14日和出生年、门的朝向配合更好，排在前面');
  });
  it('F-86：丧事退一步按先后，俗忌日（除夕、辰日）有别的日子时不排第一', () => {
    const mk = (date: string, c: string[]) => ({ date, level: '忌', cautions: c, zonghe: { tier: '凶', key: [], yes: [], no: ['x'], why: [], unYear: { tier: '平', why: ['房子坐向（子山）今年逢岁破（午年冲子）'] } } }) as unknown as AlmanacJudgedData;
    const t = tuiYiBu([mk('2027-02-05', ['民间习俗：除夕一般不出殡、不办丧事，闽南等地年关尤其避开（只提醒，等级不变）']), mk('2027-02-07', [])], true);
    expect(t[0].date).toBe('2027-02-07');
  });
  it('F-11：免费那一句带上归忌（出行 2026-12 按丈夫丙辰）', () => {
    const t = teaserOf('2026-12', 'chuxing', undefined, '2026-12-10', { gz: '丙辰' });
    if (t.best?.date === '2026-12-18') expect(t.best.wg).toContain('归忌');
    const d18 = day('chuxing', '2026-12-18', { gz: '丙辰' });
    expect(tierOf(d18)).not.toBe('上吉');
  });
  it('F-15（D-0023 第 10 点）：家有孕妇，胎神在床的月份安床同级排后、不当最吉', () => {
    const mk = (date: string, lunarLabel: string) => ({ date, level: '吉', reasons: [], cautions: [], ji: [], lunarLabel, ganzhi: '甲子', jianchu: '开', zonghe: { tier: '上吉', key: [0, 1, 0, 3], yes: ['a', 'b', 'c'], no: [], dengdi: null, why: [] } }) as unknown as AlmanacJudgedData;
    const bed = mk('2027-06-10', '五月初六'); // 五月胎神在身床
    const ok = mk('2027-08-20', '七月十九'); // 七月胎神在碓磨
    const prefer = { of: (d: AlmanacJudgedData) => (taishenMonthWarn(d.lunarLabel, 'anchuang') ? 0 : 1), loss: '这个月胎神在床' };
    expect(rankMonth([bed, ok], true, prefer).best.map((d) => d.date)).toEqual(['2027-08-20']);
    expect([bed, ok].sort(compareWith(prefer))[0].date).toBe('2027-08-20');
  });
  it('F-66、F-42（D-0023 第 11 点）：农历七月嫁娶、正月初三订婚逢俗忌，同级排后（排序键第一项）', () => {
    const c = { bride: '午', groom: '戌' };
    const aug = eventMonth('2027-08', 'jiaqu', c).days.filter((d) => d.cautions.some((x) => x.startsWith('民间习俗：农历七月')));
    expect(aug.length).toBeGreaterThan(0);
    for (const d of aug) expect(d.zonghe!.key[0], d.date).toBeLessThan(0);
    expect(eventMonth('2027-02', 'dinghun').days.find((d) => d.date === '2027-02-08')!.zonghe!.key[0]).toBeLessThan(0);
  });
  it('F-56：免费版丧事列本月和下个月能用的日子', () => {
    const t = teaserOf('2026-12', 'anzang', undefined, '2026-12-10');
    expect(t.sang?.length).toBeGreaterThan(0);
    expect(t.sang!.every((d) => d >= '2026-12-10' && d < '2027-02-01')).toBe(true);
  });
});

describe('第六轮 O-06：带时区按当地钟点判时段里能用的时辰', () => {
  const LA = tzFnOf('America/Los_Angeles')!;
  const kaiye = (tz?: Tz) => eventMonth('2027-01', 'kaiye', undefined, undefined, tz).days.find((x) => x.date === '2027-01-05')!;
  it('2027-01-05 小寒（北京 22:10）：北京开业封顶「平」，洛杉矶当地 6:10 已交节、白天能用，不封顶', () => {
    expect(tierOf(kaiye())).toBe('平');
    expect(kaiye().zonghe!.why).toContain(NO_HOUR_WHY);
    const la = kaiye(LA);
    expect(tierOf(la)).toBe('上吉');
    expect(la.zonghe!.why).not.toContain(NO_HOUR_WHY);
    // fix16 B3-23：当地 6:10 已交节、时段 7–19 点整段在交节以后，不说「只有 X 以后能用」，直说时段里能用的
    expect(la.cautions.join()).toContain('只有辰时（7–9 点，早上）、巳时（9–11 点，上午）能用：'); // 第十轮 v12-N5：能用的时辰一句里只说一遍 // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    // 纽约当地 9:10 交节：1.30.0（D-0026 第 1 条）起上个月这天逢财离不能用，跨交节的巳时整个不取，时段里没有能用的
    expect(tierOf(kaiye(tzFnOf('America/New_York')!))).toBe('平');
    expect(kaiye(tzFnOf('America/New_York')!).cautions.join()).not.toContain('巳时后段');
    // 东京当地 23:10 才交节，白天都在交节前，仍封顶
    expect(tierOf(kaiye(tzFnOf('Asia/Tokyo')!))).toBe('平');
  });
  it('常看的几件、免费预告、出日课（同一 eventMonth）、依据页（tz 分钟）同一个判定；撕页宜栏照书按北京日期（第七轮 C1）', () => {
    expect(leafOf('2027-01-05').yi.some((x) => x.startsWith('开业'))).toBe(false);
    expect(answerFree('/api/almanac/day', new URLSearchParams('d=2027-01-05&tzn=America/Los_Angeles')).body).toEqual(leafAnswer('2027-01-05')); // 第八轮三 today#6：接口另带 smallWhy
    expect(oftenOf('2027-01-05', 1, [{ e: 'kaiye' }], LA).days[0].tiers[0]).toMatchObject({ tier: '上吉', tzDiff: { bj: '平', hours: '7–11 点' } });
    expect(oftenOf('2027-01-05', 1, [{ e: 'kaiye' }]).days[0].tiers[0]).toEqual({ tier: '平', none: true });
    expect(teaserOf('2027-01', 'kaiye', undefined, '2027-01-01', undefined, LA).best?.date).toBe('2027-01-05');
    expect(tierOf(basisOf('2027-01-05', 'kaiye', undefined, undefined, -960).judged!)).toBe('上吉');
    expect(tierOf(basisOf('2027-01-05', 'kaiye').judged!)).toBe('平');
  });
  it('接口：tzn 按每一天换算（夏令时跟着日子走），格式不对 400，认不得的按北京', () => {
    expect(LA('2027-01-05')).toBe(-960);
    expect(LA('2027-03-15')).toBe(-900);
    expect(tzFnOf('Asia/Shanghai')!('2027-01-05')).toBe(0);
    expect(tzFnOf('')).toBeUndefined();
    expect(tzFnOf('Mars/Olympus')).toBeUndefined();
    expect(tzFnOf('a b')).toBeNull();
    expect(tzFnOf(undefined, '-480')!('2027-01-05')).toBe(-960);
    const ev = answerMember({ kind: 'event', month: '2027-01', event: 'kaiye', tzn: 'America/Los_Angeles' });
    expect(tierOf((ev.body as AlmanacEventAnswer).days[4])).toBe('上吉');
    expect(answerMember({ kind: 'event', month: '2027-01', event: 'kaiye', tzn: 'x y' }).status).toBe(400);
    expect(answerFree('/api/almanac/day', new URLSearchParams('d=2027-01-05&tzn=America/Los_Angeles')).status).toBe(200);
    expect(answerOften({ d: '2027-01-05', items: [{ e: 'kaiye' }], tzn: 'America/Los_Angeles' }).body).toMatchObject({ days: [{ date: '2027-01-05', tiers: [{ tier: '上吉', tzDiff: { bj: '平', hours: '7–11 点' } }] }] });
  });
});

describe('第六轮 L-11：坐山、归忌、四煞、凶煞说白话，括号留原名', () => {
  it('理由、列表小标、时辰表、今日冲煞', async () => {
    const { FEN_ZUO, fenZuo, plainCaution: pc, tierTrace } = await import('../src/domain/plain');
    const { dayTags } = await import('../src/domain/rank');
    const { explainChongSha } = await import('../src/domain/leafExplain');
    expect(fenZuo('子')).toBe('坟坐北（子山）');
    expect(plainXz('子时冲房子坐向', false, true)).toBe(`和${FEN_ZUO}相冲`);
    const d = day('chuxing', '2026-12-18');
    expect(dayTags(d)).toContain('忌回家的日子（归忌）：回程另挑'); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：'忌回家的日子（归忌）：回程另挑，已降一等'
    expect(tierTrace(d).text).toContain('逢归忌（《协纪》忌远回、归家）'); // fix16 B3-11
    expect(pc('归忌日：《协纪辨方书》忌远回、归家；《玉匣记》不忌，合看降一等')).toMatch(/^这天是归忌日（/);
    expect(plainXz('本命天罡四煞（戌命忌丑日）', true, false, xzOwners({ gz: '甲戌' }, true))).toMatch(/^这天对你（属狗）出生年小有不利（四煞日；/);
    expect(explainChongSha('猴', '壬申', '北', 2026, '丙寅')).toContain('不吉的方位（凶煞）在北方');
    expect(dayTags(day('banjia', '2027-01-09'))).toContain('忌搬家的日子（归忌），所以差一些'); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，说「所以差一些」。原断言：'忌搬家的日子（归忌），已降一等'
  });
});
