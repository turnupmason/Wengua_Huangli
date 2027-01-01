/**
 * 第六轮裁决（D-0023）日课组：G 区、M-10 与第 10、15、20、21、26 点。资料一律虚构。
 * 一致性：同一委托里每一项发给服务器的资料，和「选日子」按同一套「我家」挑同一件事时一样，逐日等级相同（规则组改等级后仍要过）。
 */
import { eventMonth } from '../server/almanac';
import { tierOf, isGood, type AlmanacJudgedData } from '../src/domain/almanacShared';
import {
  KE_TYPES, NEW_TYPES, BABY_SPAN, babyDays, bestTierOf, buyiAsk, buyiOn, candBound, candCap, candRange, chongNamedLine, dueNear, finalize, heXing, importText, mainName, nearOrder,
  newCommission, noUseHour, withJiaZang, orderClash, orderWarnings, prevBound, sheetFile, siZhu, stripNoWork, noWorkTail, yearNoteSay, zhuOfItemOf, defaultReasons, type Commission,
} from '../src/domain/pro';
import { unitsOf, cellsOf } from '../src/domain/redSheetImage';
import { zhuFor, type Jia } from '../src/services/jia';
import { plainXz } from '../src/domain/plain';

const at = (m: Record<string, string>) => (id: string) => m[id];
const day = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '次吉', cautions, zonghe: { tier } }) as unknown as AlmanacJudgedData;

describe('根因：出日课按日期处理，不按名次', () => {
  it('G-03 整年提醒的起止按日期先后', () => {
    expect(candRange('丁未年五黄', ['2027-02-26', '2027-02-20', '2027-03-08'], 5)).toBe('丁未年五黄（2月20日至3月8日的候选）');
    expect(candRange('丁未年五黄', ['2027-02-26'], 2)).toBe('丁未年五黄（2月26日的候选）');
    expect(candRange('都一样', ['2027-01-02', '2027-01-01'], 2)).toBe('都一样');
  });
  it('G-07 有前一件的：从它之后最近的次吉以上排起，再平；交节当天只有夜里能用的排最后', () => {
    const ds = [day('2027-06-03', '上吉'), day('2027-03-10', '平'), day('2027-03-08', '次吉', ['只有北京时间 22:10 以后能用：那时才交惊蛰，交节以前的时辰仍属上个月，不推荐；这件事一般在 7–19 点办，这段时间里没有能用的时辰，交节以后能用的只有亥时'] /* 第十轮 p18-2：照服务器真句子写全——时段里没有能用时辰的才排到平后面 */), day('2027-03-12', '次吉'), day('2027-04-01', '上吉')];
    expect(nearOrder(ds).map((d) => d.date)).toEqual(['2027-03-12', '2027-04-01', '2027-06-03', '2027-03-10', '2027-03-08']);
    // 丧事只按日期（等级照标），夜里才能用的同样排后（G-10 n3）
    expect(nearOrder(ds, true).map((d) => d.date)).toEqual(['2027-03-10', '2027-03-12', '2027-04-01', '2027-06-03', '2027-03-08']);
  });
  it('G-09 候选里最好的那一等按全部候选算', () => {
    expect(bestTierOf([day('2026-12-12', '平'), day('2027-01-05', '上吉')])).toBe('上吉');
    expect(bestTierOf([])).toBeNull();
  });
  it('G-72 先定了后面的，前面的只列它之前的（上限）；G-34 装修开工当天不能就拜神入伙', () => {
    const c: Commission = { ...newCommission('marriage', '2027-01') };
    expect(candCap(c, 'anchuang', at({ jiaqu: '2027-02-21' }))).toEqual({ date: '2027-02-21', strict: true, label: '「嫁娶（迎亲）」（2月21日）' });
    expect(candCap(c, 'nacai', at({ anchuang: '2027-02-01', jiaqu: '2027-02-21' }))).toEqual({ date: '2027-02-01', strict: false, label: '「安床」（2月1日）' });
    expect(prevBound('kaidian', 'banjia', at({ dongtu: '2027-01-14' }))).toEqual({ date: '2027-01-14', strict: true, label: '「装修开工」（1月14日）' });
    expect(prevBound('zhuangxiu', 'anmen', at({ dongtu: '2027-01-14' }))!.strict).toBe(false);
    expect(orderWarnings('kaidian', at({ dongtu: '2027-01-14', banjia: '2027-01-14' }))[0].text).toBe('装修开工和拜神入伙定在同一天（1月14日）：拜神入伙一般要在装修开工之后另挑一天。');
  });
  it('G-22 同一天不写「晚于」', () => {
    expect(orderClash('kaidian', 'anmen', '2026-12-18', at({ kaiye: '2026-12-18' }))).toEqual(['和开业开张同一天（12月18日）：按理安门要在开业开张之前']);
    expect(orderClash('kaidian', 'kaiye', '2026-12-18', at({ anmen: '2026-12-18' }))).toEqual(['和安门同一天（12月18日）：按理安门要在开业开张之前']);
    expect(orderClash('kaidian', 'anmen', '2026-12-20', at({ kaiye: '2026-12-18' }))).toEqual(['晚于开业开张（12月18日）：按理安门要在开业开张之前']);
  });
});

describe('D-0023 第 15 点：宝宝日课（G-04、G-11、G-51、G-53、G-49）', () => {
  const c: Commission = { ...newCommission('baobao', '2026-12'), zhuBirth: '2026-11-29', zhuName: '小希' };
  it('满月酒、剃胎头从满月起、最多看到满月后 30 天；百日从第 100 天起、最多 30 天', () => {
    const b = babyDays(c)!;
    expect(b).toEqual({ manyue: '2026-12-28', bairi: '2027-03-08' });
    expect(candBound(c, 'manyue', at({}))!.date).toBe('2026-12-28');
    expect(candCap(c, 'titai', at({}))).toEqual({ date: '2027-01-27', strict: false, label: `满月后 ${BABY_SPAN} 天（1月27日）` });
    expect(candBound(c, 'bairi', at({ manyue: '2026-12-30' }))!.date).toBe('2027-03-08');
    expect(candCap(c, 'bairi', at({}))!.date).toBe('2027-04-07');
  });
  it('满月后最近的好日子排第一（不是满月后几个星期的上吉）', () => {
    const days = eventMonth('2026-12', 'manyue').days.concat(eventMonth('2027-01', 'manyue').days, eventMonth('2027-02', 'manyue').days);
    const lo = candBound(c, 'manyue', at({}))!;
    const hi = candCap(c, 'manyue', at({}))!;
    const list = nearOrder(days.filter((d) => isGood(d) && d.date >= lo.date && d.date <= hi.date));
    expect(list[0].date >= '2026-12-28' && list[0].date <= '2027-01-27').toBe(true);
    const top = list.filter((d) => ['上吉', '次吉'].includes(tierOf(d)));
    if (top.length) expect(list[0].date).toBe(top.map((d) => d.date).sort()[0]);
    expect(list.every((d) => d.date <= '2027-01-27')).toBe(true);
  });
  it('没填生日不给日子（无下限也无上限，由页面先请填生日）；新建不默认家用版（第七轮 x7、x9：六种一致）；称呼用孩子的名字（G-52）', () => {
    expect(babyDays({ zhuBirth: undefined })).toBeNull();
    expect(newCommission('baobao', '2026-12').home).toBeUndefined();
    expect(newCommission('ruzhai', '2026-12').home).toBeUndefined();
    expect(mainName(c)).toBe('小希');
    expect(mainName({ ...c, zhuName: undefined })).toBe('宝宝');
  });
  it('冲家里其他人：专业版客户单不点家里人（G-54）；D-0024 第 8 点家用版点名', () => {
    const cc: Commission = { ...c, family: [{ name: '丈夫', gz: '乙亥' }] };
    expect(chongNamedLine(cc, 'titai', '2027-01-08', '辛巳', false)).not.toContain('丈夫');
    expect(chongNamedLine(cc, 'titai', '2027-01-08', '辛巳', true)).toContain('正冲孩子爸爸（属猪，天克地冲）'); // 第九轮 J7：乙亥正是辛巳的天克地冲，照说「正冲」；第十一轮回归 h2：宝宝日课「丈夫」写孩子爸爸
  });
});

describe('D-0023 第 20 点：开业开店日课（G-02）', () => {
  it('合成一个，进去勾；旧的开业日课委托照样打开、导入', () => {
    expect(NEW_TYPES).not.toContain('kaiye');
    expect(NEW_TYPES.filter((t) => /开业|开店/.test(KE_TYPES[t].label))).toEqual(['kaidian']);
    expect(KE_TYPES.kaidian.label).toBe('开业开店日课');
    expect(newCommission('kaidian', '2027-01').items).toEqual([]);
    const old = { ...newCommission('kaiye', '2027-01'), items: ['kaiye', 'qiyue', 'anmen'], id: 'K20261201-OLD1' };
    localStorage.clear();
    expect(importText(JSON.stringify({ commissions: [old] }))).toMatchObject({ added: 1, bad: 0 });
    expect(KE_TYPES.kaiye.items.map((i) => i.id)).toEqual(expect.arrayContaining(['kaiye', 'qiyue', 'anmen']));
  });
});

describe('第 10 点、G-70：胎神、预产期', () => {
  it('预产期前后一个月的入宅、安床提醒；别的事不提', () => {
    expect(dueNear({ due: '2027-04-10' }, 'anzao', '2027-04-17')).toContain('很近（后 7 天），安灶怎么安排，家里先商量好');
    expect(dueNear({ due: '2027-04-10' }, 'banjia', '2027-04-17')).toBe('这天离预产期（4月10日）很近（后 7 天），搬家怎么安排，家里先商量好');
    expect(dueNear({ due: '2027-04-10' }, 'anchuang', '2027-03-20')).toContain('前 21 天');
    expect(dueNear({ due: '2027-04-10' }, 'anchuang', '2027-06-20')).toBe('');
    expect(dueNear({ due: '2027-04-10' }, 'kaiye', '2027-04-10')).toBe('');
  });
});

describe('G-16 没有能用的时辰', () => {
  const j = (c: string) => ({ date: '2027-01-05', cautions: [c] });
  it('交节当天没有能用的时辰、或只有交节以后能用而时辰在交节以前：说出来；时辰在交节以后不提', () => {
    expect(noUseHour(j('这天没有能用的时辰：交节以后的时辰也不合适'))).toBe('这天没有能用的时辰');
    expect(noUseHour(j('只有北京时间 22:10 以后能用：交节以前仍属上个月'))).toBe('只有北京时间 22:10 以后能用');
    expect(noUseHour(j('只有北京时间 22:10 以后能用：交节以前仍属上个月'), '辰时')).toBe('只有北京时间 22:10 以后能用，定的辰时在交节以前');
    expect(noUseHour(j('只有北京时间 22:10 以后能用：交节以前仍属上个月'), '亥时（22:30 以后）')).toBe('');
    expect(noUseHour({ date: '2027-01-06', cautions: [] })).toBe('');
  });
  it('这样的日子，单子理由默认不列好处', () => {
    const d = eventMonth('2027-01', 'zhuangxiu').days.find((x) => x.date === '2027-01-05')!;
    const c: Commission = { ...newCommission('zhuangxiu', '2026-12'), home: true };
    const r = defaultReasons(c, 'dongtu', { date: d.date }, { ...d, cautions: [...d.cautions, '这天没有能用的时辰：示例'] });
    expect(r).toEqual([]);
  });
});

describe('G-64、G-66 此日另有不宜', () => {
  const bad = eventMonth('2027-01', 'banjia').days.find((d) => !isGood(d))!;
  const good = eventMonth('2027-01', 'banjia').days.find(isGood)!;
  it('职业版自定凶日默认勾上；候选日按时辰成了凶的也问、默认勾', () => {
    // 第八轮 K8-3（z6-T5）：职业版默认不勾，家用版照旧默认勾
    expect(buyiOn({}, { custom: true, date: bad.date }, bad)).toBe(false);
    expect(buyiOn({ home: true }, { custom: true, date: bad.date }, bad)).toBe(true);
    expect(buyiAsk({ date: good.date }, good)).toBe(false);
    expect(buyiAsk({ date: bad.date, hour: '子时' }, bad)).toBe(true);
    expect(buyiOn({ home: true }, { date: bad.date, hour: '子时' }, bad)).toBe(true);
  });
});

describe('G-42、G-43 整年提醒', () => {
  it('「只安床、不动工就不受影响」去掉，整段末尾说一次；安床不说「要装修请另挑室内装修」；标题已说不降等的不再说', () => {
    expect(stripNoWork('只安床、不动工就不受影响（要装修请另挑「室内装修」的日子）：丁未年「五黄」到了房子坐子山（大门朝南）')).toBe('丁未年「五黄」到了房子坐子山（大门朝南）');
    expect(stripNoWork('房子坐子山，丙午年逢岁破、犯三煞：只安床、不动工就不受影响（要装修请另挑「室内装修」的日子）')).toBe('房子坐子山，丙午年逢岁破、犯三煞');
    expect(noWorkTail('anchuang')).toBe('只安床、不动工就不受影响');
    expect(noWorkTail('banjia')).toContain('室内装修');
    expect(yearNoteSay('丁未年太岁冲新娘（属牛）的生肖，整年都要留意（只提醒，不降等；民间习惯年初拜太岁）')).toBe('丁未年太岁冲新娘（属牛）的生肖，整年都要留意（民间习惯年初拜太岁）');
  });
});

describe('G-23 又合又刑合成一句', () => {
  it('同一人六合又相刑：并进六合那一句', () => {
    const r = heXing(['这天和女主人（属猴）的生肖六合（十二生肖里最相配的一对），最好'], ['和女主人（属猴）相刑', '和妈妈（属鼠）相破']);
    expect(r.good[0]).toContain('六合，也相刑，不碍事'); // 第八轮 T2.3：括号不连串（原断言「（也算相刑，只提醒）」）
    expect(r.xph).toEqual(['和妈妈（属鼠）相破']);
  });
});

describe('G-12 单子上的冲煞句点名', () => {
  it('冲到委托里的人写出来；家用版连家里其他人', () => {
    const c: Commission = { ...newCommission('ruzhai', '2027-01'), zhuBirth: '1966-08-01', nvBirth: '1968-03-01', family: [{ name: '妈妈', gz: '庚申' }] };
    // 寅日冲猴：女主人 1968 年（戊申）、妈妈都属猴
    const d = eventMonth('2027-01', 'banjia').days.find((x) => x.ganzhi[1] === '寅')!;
    const s = chongNamedLine(c, 'banjia', d.date, d.ganzhi, true);
    expect(s).toMatch(/^冲猴（\S\S、\S\S正冲），煞北，属猴 .+ 岁的人当天多留意；/); // 第八轮 R12：两个正冲干支
    expect(s).toContain('女主人（属猴）、家里的妈妈（属猴）当天也留意');
    expect(chongNamedLine(c, 'banjia', d.date, d.ganzhi, false)).not.toContain('妈妈');
  });
});

describe('G-63 存图文件名、G-27 亡者主祭、G-68 四柱、G-75 六十女说法', () => {
  it('文件名分红单、家用版不带委托号', () => {
    const c = { id: 'K20261210-N0D2', type: 'marriage' as const };
    expect(sheetFile(c, { office: '', version: 1 }, '')).toBe('婚嫁日课-K20261210-N0D2.png');
    expect(sheetFile(c, { office: '', version: 1 }, '红单')).toBe('婚嫁日课-K20261210-N0D2-红单.png');
    expect(sheetFile({ ...c, type: 'ruzhai' }, { office: '林家', version: 2, home: true }, '')).toBe('林家-入宅日课-第2版.png');
  });
  it('安葬按填的人称呼', () => {
    const c = { ...newCommission('zaozang', '2027-01'), items: ['anzang'] };
    expect(mainName({ ...c, wangRole: '亡者' }, 'anzang')).toBe('亡者');
    expect(mainName(c, 'anzang')).toBe('亡者'); // 第七轮 C10：新建的默认亡者
    expect(mainName({ ...c, wangRole: undefined }, 'anzang')).toBe('亡者或主祭'); // 没选过的旧委托
  });
  it('时辰没定的交节日写明交节前后的月柱', () => {
    expect(siZhu('2027-01-05')).toContain('辛丑月（22:10 交小寒，以前为庚子月）');
  });
  it('埋儿杀说「以后的子女」', () => {
    expect(plainXz('女命丁丑年生，卯时犯埋儿杀', false, false, { 女主人: 'Amy' })).toBe('卯时：旧说按Amy的出生年不利子嗣（《剋择讲义》），只作提醒，信的避开即可');
  });
});

describe('G-15 竖排存图避头尾', () => {
  it('句号、右括号连着前一格；左括号连着后一格；短括号、汉字数字不拆', () => {
    const u = unitsOf(cellsOf('冲猪（丁亥）煞东，属龙五十一岁者。'));
    // 第三十批 7：「冲猪（」也粘住了（栏末不剩「冲猪」两个字），短括号现在连在「冲猪」后面那一格里，仍然不拆
    expect(u.some((x) => x.join('').includes('（丁亥）'))).toBe(true);
    expect(u).toContainEqual(['五', '十', '一']);
    expect(u).toContainEqual(['者', '。']);
    expect(u.some((x) => x[0] === '。' || x[0] === '）')).toBe(false);
  });
});

describe('G-62 导入认不出说原因', () => {
  it('称呼等超过 100 字的另数', () => {
    localStorage.clear();
    const long = { ...newCommission('ruzhai', '2027-01'), id: 'K20261210-LONG', client: '某'.repeat(528) };
    expect(importText(JSON.stringify({ commissions: [long, { junk: 1 }] }))).toMatchObject({ added: 0, bad: 2, long: 1 });
  });
});

/**
 * 一致性：日课 vs 选日子（D-0023 第 33 点）。同一套「我家」，日课每一项发给服务器的资料（zhuOfItemOf）和选日子按「我家」
 * 挑同一件事（services/jia.ts zhuFor）逐日结论一样。不写死等级，规则组改完等级仍要过。
 */
describe('一致性：日课每项候选的等级 = 选日子同事同日', () => {
  const JIA: Jia = { name: '我们家', birth: '1985-06-12', nvBirth: '1987-03-08', shan: '午', kids: [{ name: '小希', birth: '2026-11-29' }] };
  const tiers = (m: string, ev: Parameters<typeof eventMonth>[1], couple: Parameters<typeof eventMonth>[2], zhu: Parameters<typeof eventMonth>[3]) => eventMonth(m, ev, couple, zhu).days.map((d) => `${d.date}:${tierOf(d)}`);
  for (const lead of ['丈夫', '妻子'] as const)
    for (const type of ['ruzhai', 'zhuangxiu'] as const)
      it(`${KE_TYPES[type].label}（以${lead}为主）`, () => {
        const c: Commission = { ...newCommission(type, '2027-03'), zhuBirth: JIA.birth, nvBirth: JIA.nvBirth, shan: { shan: '午', jian: '' }, nvLead: lead === '妻子' || undefined };
        for (const it of KE_TYPES[type].items) {
          const ev = it.ruleEvent!;
          expect(tiers('2027-03', ev, undefined, zhuOfItemOf(c, it)), `${it.label}`).toEqual(tiers('2027-03', ev, undefined, zhuFor({ ...JIA, lead }, ev)));
        }
      });
  it('婚嫁日课：准备结婚那一对（纳采、安床、嫁娶）', () => {
    const j: Jia = { name: '我们俩', engaged: true, birth: '1993-03-02', nvBirth: '1995-07-19' };
    const c: Commission = { ...newCommission('marriage', '2027-03'), couple: { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' } };
    const couple = { bride: '亥', groom: '酉', brideGz: '乙亥', groomGz: '癸酉' };
    for (const it of KE_TYPES.marriage.items) {
      const ev = it.ruleEvent!;
      const pick = ev === 'jiaqu' ? tiers('2027-03', ev, couple, zhuFor(j, ev)) : tiers('2027-03', ev, undefined, zhuFor(j, ev));
      expect(tiers('2027-03', ev, ev === 'jiaqu' ? couple : undefined, zhuOfItemOf(c, it)), it.label).toEqual(pick);
    }
  });
  it('宝宝日课：按孩子的出生年', () => {
    const c: Commission = { ...newCommission('baobao', '2027-01'), zhuBirth: '2026-11-29' };
    for (const it of KE_TYPES.baobao.items) expect(tiers('2027-01', it.ruleEvent!, undefined, zhuOfItemOf(c, it)), it.label).toEqual(tiers('2027-01', it.ruleEvent!, undefined, { gz: '丙午' }));
  });
  it('开业开店日课：店主生日、店门朝向', () => {
    const c: Commission = { ...newCommission('kaidian', '2027-03'), items: KE_TYPES.kaidian.items.map((i) => i.id), zhuBirth: JIA.birth, shan: { shan: '子', jian: '' } };
    for (const it of KE_TYPES.kaidian.items) expect(tiers('2027-03', it.ruleEvent!, undefined, zhuOfItemOf(c, it)), it.label).toEqual(tiers('2027-03', it.ruleEvent!, undefined, zhuFor({ ...JIA, shan: '子' }, it.ruleEvent!)));
  });
  it('建房安葬：安葬按过世的人生年与坟的坐山（同选日子安葬页填了过世的人生日）', () => {
    const c: Commission = { ...newCommission('zaozang', '2026-12'), items: ['anzang'], wangBirth: '1956-03-10', fen: { shan: '午', jian: '' } };
    const it = KE_TYPES.zaozang.items.find((i) => i.id === 'anzang')!;
    // 选日子 PickView zangZhu：填了过世的人生日按 wang 发
    expect(tiers('2026-12', 'anzang', undefined, zhuOfItemOf(c, it))).toEqual(tiers('2026-12', 'anzang', undefined, { wang: '丙申', fen: '午' }));
  });
  // G-55（创始人 2026-12-09）：没填过世的人生日，日课单按「我家」的主祭算，和选日子一样（PickView：有坟的坐山时 {...famZhu, nv、shan 去掉, fen}，没有时 famZhu 整套）
  for (const lead of ['丈夫', '妻子'] as const)
    for (const fen of ['午', ''])
      it(`建房安葬：没填过世的人生日，按「我家」主祭（以${lead}为主，${fen ? '填了' : '没填'}坟的坐山）`, () => {
        const j: Jia = { ...JIA, lead };
        const fam = zhuFor(j, 'anzang')!;
        const pick = fen ? { ...fam, nv: undefined, shan: undefined, fen } : fam;
        const c = withJiaZang({ ...newCommission('zaozang', '2026-12'), items: ['anzang'], ...(fen ? { fen: { shan: fen, jian: '' } } : {}) }, fam);
        const it = KE_TYPES.zaozang.items.find((i) => i.id === 'anzang')!;
        expect(c.jiaZang?.gz).toBe(lead === '丈夫' ? '乙丑' : '丁卯');
        for (const m of ['2026-12', '2027-01']) expect(tiers(m, 'anzang', undefined, zhuOfItemOf(c, it)), m).toEqual(tiers(m, 'anzang', undefined, pick));
      });
  it('G-55：填了过世的人生日、竖造带宅主的旧委托，都不按「我家」主祭；选了「主祭」的按主祭只提醒（不按亡者降等）', () => {
    const fam = zhuFor(JIA, 'anzang')!;
    const base = { ...newCommission('zaozang', '2026-12'), items: ['anzang'] };
    expect(withJiaZang({ ...base, wangBirth: '1956-03-10' }, fam).jiaZang).toBeUndefined();
    expect(withJiaZang({ ...base, zhuBirth: '1950-01-10' }, fam).jiaZang).toBeUndefined();
    expect(withJiaZang({ ...base, items: ['shuzao'] }, fam).jiaZang).toBeUndefined();
    const c = withJiaZang(base, fam);
    expect(c.wangRole).toBe('主祭');
    expect(finalize({ ...c, home: true, choices: { anzang: { date: '2026-12-12' } } }, (_id, d) => eventMonth('2026-12', 'anzang').days.find((x) => x.date === d)!).finals[0]).toMatchObject({ wangGz: '乙丑', wangRole: '主祭' });
    const it = KE_TYPES.zaozang.items.find((i) => i.id === 'anzang')!;
    expect(zhuOfItemOf({ ...base, wangBirth: '1950-01-10', wangRole: '主祭' }, it)).toMatchObject({ gz: '己丑' });
    expect(zhuOfItemOf({ ...base, wangBirth: '1956-03-10' }, it)).toMatchObject({ wang: '丙申' });
  });
  it('定稿快照里的等级就是候选那天的等级（日课单与候选卡同一结论）', () => {
    const d = eventMonth('2027-03', 'banjia', undefined, { gz: '乙丑', nv: '丁卯', shan: '午' }).days.find(isGood)!;
    const c: Commission = { ...newCommission('ruzhai', '2027-03'), home: true, items: ['banjia'], zhuBirth: JIA.birth, nvBirth: JIA.nvBirth, shan: { shan: '午', jian: '' }, choices: { banjia: { date: d.date } } };
    const v = finalize(c, () => d).finals[0];
    expect(tierOf(v.items[0].judged!)).toBe(tierOf(d));
  });
});

describe('G-32 交节前的时辰：日的建除也按上个月', () => {
  it('2027-01-05 小寒 22:10：辰时按子月是成日（不是丑月的危日），等级、理由按上个月', async () => {
    const { byHour, oldJianchu } = await import('../src/domain/pro');
    const d = eventMonth('2027-01', 'banjia', undefined, { gz: '壬子', shan: '卯' }).days.find((x) => x.date === '2027-01-05')!;
    expect(d.jianchu).toBe('危');
    expect(oldJianchu('2027-01-05')).toBe('成');
    const j = byHour(d, '2027-01-05', '辰时（7–9 点）');
    expect(j.jianchu).toBe('成');
    expect(j.zonghe).toEqual(d.jieOld!.zonghe);
    expect(byHour(d, '2027-01-05', '亥时（22:30 以后）').jianchu).toBe('危');
  });
});

describe('G-41 时辰理由点名', () => {
  it('「和属狗的家人相害」写成「和新郎（属狗）相害」', async () => {
    const { namedKin } = await import('../src/domain/pro');
    expect(namedKin('黄道；只是和属狗的家人相害，介意的可避开', { 戌: '新郎', 甲: '新郎' })).toBe('黄道；只是和新郎（属狗）相害，介意的可避开');
    expect(namedKin('和属狗的家人相害', {})).toBe('和属狗的家人相害');
  });
});

describe('G-39 单子上的午时', () => {
  it('午时注明取前半段（推荐带入的已带的不重复）；子时写清前一晚', async () => {
    const { hourText } = await import('../src/domain/pro');
    expect(hourText('午時（11–13點）', '2027-02-21', 'jiaqu')).toBe('午时（11–13点）（宜取 11 点到 12 点前半段）');
    // 午时前半段只给婚嫁（D-0022 第 20 点出自新娘中午前进门；第六轮回归 rC）
    expect(hourText('午时（11–13点）', '2027-02-21', 'anchuang')).toBe('午时（11–13点）');
    expect(hourText('午时（11–13点）', '2027-02-21')).toBe('午时（11–13点）');
    expect(hourText('午时（11–13点，宜取 11 点到 12 点前半段）', '2027-02-21', 'jiaqu')).toBe('午时（11–13点，宜取 11 点到 12 点前半段）');
    expect(hourText('午时（11:30）', '2027-02-21')).toBe('午时（11:30）');
    expect(hourText('子时', '2027-03-06')).toBe('子时（3月5日 23 点到 3月6日 1 点，半夜）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词 // 2026-12-19 钟点统一（数字与「点」之间一个空格）：原断言「3月5日23点到3月6日1点」
  });
});
