/**
 * 出日课第三轮试用（2026-12-08，G、O 区）：快照存朝向与生年、四柱冲煞、交节写法、门向提醒、两日比较、0 候选原因、客户单理由。
 * 资料一律虚构。
 */
import { birthGz, chongSha, clientReasons, fenOf, finalize, finalizeProblems, jieText, menSeasonShown, newCommission, noCandWhy, placeXz, proXz, sameFinal, siZhu, splitReasons, type Commission } from '../src/domain/pro';
import { eventMonth } from '../server/almanac';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

describe('快照：朝向、坟的坐山、主事人与女主人生年', () => {
  it('入宅存大门坐山、宅主与女主人生年干支；开业存店门坐山；生日本身不进快照', () => {
    const day = eventMonth('2026-12', 'banjia').days.find((d) => d.level !== '忌')!;
    const c: Commission = { ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'], shan: { shan: '子', jian: '' }, zhuBirth: '1990-05-01', nvBirth: '1992-02-04', nvTime: '09:00', choices: { banjia: { date: day.date } } };
    const v = finalize(c, () => day).finals[0];
    expect(v.shan).toEqual({ shan: '子', jian: '' });
    expect(v.zhuGz).toBe('庚午');
    expect(v.nvGz).toBe(birthGz('1992-02-04', '09:00'));
    expect(JSON.stringify(v)).not.toContain('1990-05-01');
  });

  it('造葬：竖造看房子、安葬看坟，可以分开填；旧委托只有一个坐山时坟同房子', () => {
    const c = { ...newCommission('zaozang', '2027-03'), office: '某某堂', master: '某师傅', items: ['shuzao', 'anzang'], shan: { shan: '子', jian: '' } };
    // 第七轮 C9：新建的坟坐山先是「不知道」，不随房子；旧委托（没有 fen 这一项）坟同房子
    expect(fenOf(c)).toBeNull();
    expect(fenOf({ ...c, fen: undefined })).toEqual({ shan: '子', jian: '' });
    expect(fenOf({ ...c, fen: { shan: '卯', jian: '' } })).toEqual({ shan: '卯', jian: '' });
    // 第五轮 G-24：坟的坐山可以不知道；选了四维山要选兼向
    expect(finalizeProblems({ ...c, fen: null, choices: { shuzao: { date: '2027-03-05' }, anzang: { date: '2027-03-06' } } })).toEqual([]);
    expect(finalizeProblems({ ...c, fen: { shan: '艮', jian: '' }, choices: { shuzao: { date: '2027-03-05' }, anzang: { date: '2027-03-06' } } })).toContain('坟背靠的方向（坐山）选了四维山，请再选兼向或正向'); // 第八轮 F14：四维山也可以选正向
    const v = finalize({ ...c, fen: { shan: '卯', jian: '' }, choices: { shuzao: { date: '2027-03-05' }, anzang: { date: '2027-03-06' } } }, () => null).finals[0];
    expect(v.shan!.shan).toBe('子');
    expect(v.fen!.shan).toBe('卯');
  });

  it('出生时刻：立春当天生的按交节时刻分年，没填时刻按立春当天起算', () => {
    // 2027 立春 2 月 4 日 09:46（北京时间）
    expect(birthGz('2027-02-04')).toBe('丁未');
    expect(birthGz('2027-02-04', '08:00')).toBe('丙午');
    expect(birthGz('2027-02-04', '10:00')).toBe('丁未');
    expect(birthGz('')).toBeUndefined();
  });

  it('内容没改不出新版；改了才算新版', () => {
    const day = eventMonth('2026-12', 'banjia').days.find((d) => d.level !== '忌')!;
    const c = finalize({ ...newCommission('ruzhai', '2026-12'), office: '某某堂', master: '某师傅', items: ['banjia'], choices: { banjia: { date: day.date } } }, () => day);
    const again = finalize(c, () => day);
    expect(sameFinal(again.finals[1], c.finals[0])).toBe(true);
    const changed = finalize({ ...c, choices: { banjia: { date: day.date, hour: '巳时' } } }, () => day);
    expect(sameFinal(changed.finals[1], c.finals[0])).toBe(false);
    // 我们改了判语措辞、升了规则集，老稿不算「改过」；等级变了才算（盲审三 t16m）
    const v = c.finals[0], it = v.items[0], j = it.judged!;
    expect(sameFinal({ ...v, ruleset: 'x@9', items: [{ ...it, judged: { ...j, cautions: [...j.cautions, '换了说法的一句'] } }] }, v)).toBe(true);
    expect(sameFinal({ ...v, items: [{ ...it, judged: { ...j, zonghe: { ...j.zonghe!, tier: '大凶' } } }] }, v)).toBe(false);
  });

  it('新委托默认打印客户称呼与双方生肖', () => {
    expect(newCommission('marriage', '2027-03').print).toEqual({ client: true, couple: true });
  });
});

describe('单子上的四柱、冲煞、交节', () => {
  it('四柱：时辰没定只写到日（年月按立春、交节当天起算）；定了时辰按时刻对交节、立春（第四轮 O-08），子时取这一天的子时', () => {
    // 第六轮 G-68：时辰没定、这天交节换月的，写明交节前后各是哪个月（立春连年柱）
    expect(siZhu('2027-02-04')).toBe('丁未年 壬寅月（9:46 交立春，以前为丙午年辛丑月） 甲寅日');
    expect(siZhu('2027-01-05')).toBe('丙午年 辛丑月（22:10 交小寒，以前为庚子月） 甲申日');
    expect(siZhu('2027-01-06')).toBe('丙午年 辛丑月 乙酉日');
    // 立春 9:46：子时在立春前，仍是丙午年丑月
    expect(siZhu('2027-02-04', '子时（23 点到次日 1 点，夜间）')).toBe('丙午年 辛丑月 甲寅日 甲子时');
    // 小寒 22:10：辰时还是子月（u2）；繁体「時」也认
    expect(siZhu('2027-01-05', '辰時（7–9點）')).toBe('丙午年 庚子月 甲申日 戊辰时');
    expect(siZhu('2027-02-04', '巳时（9–11点）')).toBe('丁未年 壬寅月 甲寅日 己巳时');
    expect(siZhu('2027-02-04', '师傅另定')).toBe(siZhu('2027-02-04'));
  });

  it('冲某煞某方带干支与方位', () => {
    expect(chongSha('2027-02-04')).toBe('冲猴（戊申）煞北');
  });

  it('交节写明北京时间、按秒四舍五入，说清这天按哪个节气月；中气注不换月', () => {
    // 第四轮 O-01、A-28：钟点写法与选日子一致；第五轮 G-73：直说当天几点以前仍属哪个月
    expect(jieText('2027-03-06')).toBe('北京时间 3:40 交惊蛰：日子按二月（卯月）论；当天 3:40 以前仍属正月（寅月）');
    expect(jieText('2027-01-05')).toBe('北京时间 22:10 交小寒：日子按十二月（丑月）论；当天 22:10 以前仍属十一月（子月）');
    expect(jieText('2027-02-04')).toBe('北京时间 9:46 交立春：日子按新一年的正月（寅月）论；当天 9:46 以前仍属上一年的十二月（丑月）');
    expect(jieText('2026-12-22')).toBe('北京时间 4:50 交冬至（中气，不换月）');
    expect(jieText('2026-12-23')).toBe('');
  });
});

describe('出日课的说法', () => {
  it('「春不作东门」一类只在门朝那一方时提醒；没选朝向不提醒；别的留意照旧', () => {
    expect(menSeasonShown('冬不作北门', '午')).toBe(true); // 坐午山＝门朝北
    expect(menSeasonShown('冬不作北门', '卯')).toBe(false); // 门朝西
    expect(menSeasonShown('春不作东门', '子')).toBe(false); // 门朝南
    expect(menSeasonShown('冬不作北门', undefined)).toBe(false);
    expect(menSeasonShown('日冲属虎：亡人或孝子属虎者不用', undefined)).toBe(true);
  });

  it('店门不说房子；年克山家；坟说坐山不说朝向；「今年」写明哪一年', () => {
    expect(proXz('房子坐向（子山）今年逢年克山家（丁未年）', { type: 'kaiye', shan: '子', date: '2027-03-01' })).toBe('店坐子山（店门朝南），丁未年犯年克山家');
    expect(proXz('房子坐向（午山）今年逢阴府太岁（丁未年在乾离）', { type: 'zaozang', grave: true, shan: '午', date: '2027-03-06' })).toBe('坟坐午山，丁未年逢阴府太岁');
    expect(placeXz('「年运克」「阴府太岁」这两项', { type: 'ruzhai' })).toBe('「年克山家」「阴府太岁」这两项');
  });

  it('两日比较：去掉日干支再比，同在一张吉日名单里算共同理由', () => {
    const r = splitReasons(['庚寅日在《入宅移居吉日》之列', '九星值直星，能解诸凶'], ['壬寅日在《入宅移居吉日》之列']);
    expect(r.common).toEqual(['庚寅日在《入宅移居吉日》之列']);
    expect(r.onlyA).toEqual(['九星值直星，能解诸凶']);
    expect(r.onlyB).toEqual([]);
  });

  it('客户单的理由不再自带「上吉」「次吉」（免得和综合等级打架）', () => {
    const j = { level: '上吉', reasons: ['甲申日为大葬日，上吉'], jianchu: '成', zonghe: undefined } as unknown as AlmanacJudgedData;
    expect(clientReasons(j)).toEqual(['这天在《玉匣记》「大葬日」的名单里']);
  });
});

describe('候选为 0 天时说真正的原因', () => {
  const day = (date: string, tier: string, xz?: { veto?: string[]; minor?: string[] }, why: string[] = []) =>
    ({ date, zonghe: { tier, key: [], yes: [], no: [], dengdi: null, why: ['说宜：无；说忌：无', ...why], ...(xz ? { xz: { cls: '山重', veto: xz.veto ?? [], minor: xz.minor ?? [], good: [], notes: [] } } : {}) } }) as unknown as AlmanacJudgedData;

  it('日子都已过去：请改起始月（1901 年起看）', () => {
    expect(noCandWhy([day('1901-01-05', '凶')], '2026-12-08', { type: 'zaozang' })).toContain('都已经过去了');
  });

  it('整段都犯年克：说年克，写明哪一年（不说「诸书合看」）', () => {
    const ds = ['2027-03-01', '2027-03-02'].map((d) => day(d, '平', { minor: ['房子坐向（子山）今年逢年克山家（丁未年）'] }));
    // 第七轮 k11：整年的讲究只是降一等（年克、婚凶年），不叫人等到换年
    // 第八轮 T4.2、K6-2（w6-T2、x6-B3）：只看一个月说「这个月」；不讲「降一等后仍是次吉」
    expect(noCandWhy(ds, '2026-12-08', { type: 'zaozang', shan: '子' })).toBe('这个月里，房子坐子山（大门朝南），丁未年犯年克山家：这一年办都要差一些（不是不能办），所以没有一天到「次吉」以上；可以再往后看看，不用等到换年。');
    const veto = ['2027-03-01', '2027-03-02'].map((d) => day(d, '平', { veto: ['房子坐向（子山）今年逢岁破（丁未年）'] }));
    expect(noCandWhy(veto, '2026-12-08', { type: 'zaozang', shan: '子' })).toContain('换年后再看');
  }); // 第五轮 F-42；裁决 37（G-66）说法不吓人

  it('新人太岁冲：从综合评级的说明里取', () => {
    const ds = ['2026-12-10', '2026-12-11'].map((d) => day(d, '平', undefined, ['今年（午年）太岁冲新郎的生肖（属鼠），降一等']));
    expect(noCandWhy(ds, '2026-12-08', { type: 'marriage' })).toContain('丙午年太岁冲新郎的生肖（属鼠）');
  });

  it('没有整段的原因：说各等级几天', () => {
    const ds = [day('2027-03-01', '平'), day('2027-03-02', '凶')];
    expect(noCandWhy(ds, '2026-12-08', { type: 'ruzhai' })).toBe('这个月诸书合看，没有一天到「次吉」以上（平 1 天、凶 1 天），可以再往后看。'); // 第八轮 T4.2：只看一个月
  });
});
