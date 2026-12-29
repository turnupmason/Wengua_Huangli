/**
 * 第五轮 F 区（选日子结果与说法）、O 区（交节、时区、海外）可直接改的部分。等级与规则集都不变，只改提醒、说法与显示。
 */
import { describe, expect, it } from 'vitest';
import { eventMonth, judgeAs, teaserOf, TITAI_NOTES } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { bestCaution, dayTags, lateHead, rankMonth } from '../src/domain/rank';
import { plainLine, plainZonghe } from '../src/domain/plain';
import { sealOf } from '../src/domain/shareImage';
import { shareCaution } from '../src/domain/share';
import { toFanFor } from '../src/domain/fanti';
import { jieClient, noCandWhy } from '../src/domain/pro';
import { leastBad } from '../src/ui/PickView';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';

const day = (ev: Parameters<typeof eventMonth>[1], d: string, zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, undefined, zhu).days.find((x) => x.date === d)!;

describe('F-01、O-01、O-09：交节当天能用的时辰（等级不变，只说明）', () => {
  // 1.34.0（D-0031）：原用室内装修 2027-01-05，那天封顶平后又叠日干休囚、小犯土日两条说忌的提醒降成凶；换同一天的穿井修井（仍封顶平）
  it('穿井修井 2027-01-05：一句话说清没有能用的时辰；不再另起一句', () => {
    const d = day('chuanjing', '2027-01-05');
    expect(d.zonghe?.tier).toBe('平'); // 1.26.0（D-0022 第 1 点）：没有能用的时辰，最多算「平」
    expect(d.cautions.filter((c) => c.includes('交小寒'))).toEqual(['这天没有能用的时辰：北京时间 22:10 才交小寒，交节以前的时辰按上个月算，会落到「凶」，不用；交节以后的时辰也不合适']); // 第九轮 X5（u5-B1）
    expect(lateHead(d.cautions)).toBe('这天没有能用的时辰');
  });
  it('开业 2027-01-05：交节前按上个月更差，写明没有能用的时辰', () => {
    // 1.30.0（D-0026 第 1 条，R-YXJ-1T0-001）：开市表照三级，上个月（子月）这天逢财离（《永吉》《鳌头》同说）不能用，跨交节的亥时也不取
    const d = day('kaiye', '2027-01-05');
    expect(lateHead(d.cautions)).toBe('这天没有能用的时辰');
    expect(d.cautions[0]).toContain('交节以前的时辰按上个月算，会落到「凶」，不用');
  });
  it('免费那一句、最吉卡、分享都带上', () => {
    // 1.26.0（D-0022 第 1 点）：没有能用时辰的不当「最好」，免费那一句改指别的日子
    expect(teaserOf('2027-01', 'chuanjing', undefined, '2027-01-01').best?.date).not.toBe('2027-01-05');
    // 1.27.0（D-0023 第 2 点）：开业 7–19 点没有能用的时辰，也不当「最好」
    expect(teaserOf('2027-01', 'kaiye', undefined, '2027-01-01').best?.date).not.toBe('2027-01-05');
    const d = day('chuanjing', '2027-01-05'); // 1.34.0：室内装修这天已是凶，换穿井修井
    expect(bestCaution(d)).toMatch(/^这天没有能用的时辰：/);
    expect(shareCaution(d)).toMatch(/^这天没有能用的时辰：/);
    expect(sealOf('上吉', false, '这天没有能用的时辰')).toEqual({ text: '好日子', color: '#276a3f', sub: '可以办，很好（上吉）', hollow: false }); // 第十一轮 r38-6：先说白话，等级放括号；fix14 K23：印章只按等级，提醒在正文
    expect(sealOf('上吉').text).toBe('好日子');
  });
  it('客户单：交节以后也没有能用的时辰，不印「时辰请定在交节以后」', () => {
    expect(jieClient('2027-01-05')).not.toContain('时辰请定在交节以后'); // ri 组 G-41 已统一不再叫人定在交节以后
  });
});

describe('O-03：海外的时辰按同一时刻比交节', () => {
  const pre = (shift: number) => shichenOf('2026-12-07', undefined, undefined, undefined, shift).hours.filter((h) => h.notes?.some((n) => n.startsWith('交节注意'))).map((h) => h.zhi).join('');
  it('北京 10:53 交大雪：北京子到巳在交节前；洛杉矶这一天全在交节后；东京多一个时辰', () => {
    expect(pre(0)).toBe('子丑寅卯辰巳');
    expect(pre(-960)).toBe('');
    expect(pre(60)).toBe('子丑寅卯辰巳午');
  });
});

describe('F-02、F-21、F-72：节令与剃胎头的提醒', () => {
  it('清明扫墓：一句说完，不再和「俗例扫墓，不拘日表」各说一遍', () => {
    const cs = judgeAs('saomu', '2027-04-05').cautions;
    expect(cs.filter((c) => /清明/.test(c))).toEqual(['这天是清明：按节令扫墓、上坟的，照习俗当天办，不必另挑日子，下面帮你挑时辰；下面的等级是给另外择日办的人看的']);
  });
  it('剃胎头两句提醒只在逢丁、十五那天带', () => {
    const days = eventMonth('2027-01', 'titai').days;
    for (const d of days) {
      expect(d.cautions.includes(TITAI_NOTES[0])).toBe(d.ganzhi.startsWith('丁'));
      expect(d.cautions.includes(TITAI_NOTES[1])).toBe(d.lunarLabel.endsWith('十五'));
    }
  });
});

describe('F-04、F-06：鬼月、中元、归忌、往亡在列表与最吉卡上就标', () => {
  it('婚嫁 2027-08-16 中元；搬家 8/11 农历七月', () => {
    const d = eventMonth('2027-08', 'jiaqu', { bride: '子', groom: '午' }).days.find((x) => x.date === '2027-08-16')!;
    expect(dayTags(d)).toContain('中元节，民间不办喜事');
    expect(dayTags(day('banjia', '2027-08-11'))).toContain('农历七月（鬼月），民间多不办喜事');
  });
  it('出行 12/18 归忌：最吉卡要留意、列表小标', () => {
    const d = day('chuxing', '2026-12-18');
    expect(dayTags(d)).toContain('忌回家的日子（归忌）：回程另挑'); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，往亡说「所以差一些」、归忌只说「回程另挑」。原断言见行尾：'忌回家的日子（归忌）：回程另挑，已降一等' // 第六轮 F-57：按这件事写；第七轮 x2：降了等的写明
    // 回归 F-01：最吉卡第一句（bestWhy）已说归忌降一等，「要留意」只留回程另挑
    expect(bestCaution(d)).toMatch(/回老家、回程的另挑日子/);
    expect(bestCaution(d)).not.toMatch(/归忌/);
  });
});

describe('F-71：周堂写明值夫还是值妇（大月从夫顺数，小月从妇逆数）', () => {
  it('大月廿五值夫、廿三值妇；白话说新郎、新娘', () => {
    const ds = eventMonth('2026-12', 'jiaqu', { bride: '子', groom: '午' }).days;
    const z = (lunar: string) => ds.find((d) => d.lunarLabel === lunar)!.cautions.find((c) => c.includes('周堂'))!;
    expect(z('十月廿五')).toMatch(/^农历廿五周堂值夫（大月）/);
    expect(z('十月廿三')).toMatch(/^农历廿三周堂值妇（大月）/);
    expect(plainLine(z('十月廿五'))).toMatch(/^农历廿五这天，按「周堂」的排法（大月从夫顺数）正落在新郎身上/);
    expect(plainLine('农历初七周堂值夫（小月）：x')).toContain('（小月从妇逆数）正落在新郎身上');
  });
});

describe('说法', () => {
  it('F-08：轻凶神标「排序参考」；F-09：杨公忌一句说完', () => {
    const z = { tier: '上吉', yes: ['a'], no: [], why: ['x', '协纪宜忌等第：上（劫煞）', '杨公忌日，降一等'], key: [] } as unknown as Parameters<typeof plainZonghe>[0];
    const bad = plainZonghe(z).bad;
    // 第六轮 F-03、F-07：说短，不说「主劫夺」「偏重的一等」
    expect(bad[0]).toBe('排序参考：碰上一个较轻的凶神（劫煞，「三煞」之一），只管同样等级的日子里谁先谁后，等级不变'); // fix16 B3-02
    expect(bad[1]).toBe('这天逢杨公忌（老说法里一年十三天的凶日；《玉匣记》说诸事不宜，《协纪辨方书》《诹吉便览》认为不可靠），按老规矩降一等');
  });
  it('F-09：「一定要这个月办」里杨公忌只说一次', () => {
    const d = { date: '2026-12-29', level: '忌', reasons: [], cautions: [], ji: ['杨公忌日'], lunarLabel: '', ganzhi: '甲子', jianchu: '建', zonghe: { tier: '凶', key: [0], yes: ['a', 'b'], no: ['玉匣记'], why: ['x', '杨公忌日，降一等'] } } as unknown as AlmanacJudgedData;
    expect(leastBad([d])!.why.match(/杨公忌/g)).toHaveLength(1);
  });
  it('F-64：安葬碰上牛宿，直说牛宿为什么不行', () => {
    expect(plainLine('殡葬日忌二十八宿中七星：角亢奎娄鬼牛星（今日牛宿）')).toBe('这天值日的是牛宿，古书说出殡下葬碰上牛宿不吉（角、亢、奎、娄、鬼、牛、星这七个星宿都忌）');
  });
  it('F-76：求子、祈福的原话换成一句白话', () => {
    expect(plainLine('壬申日：诸神在天，止于地府，若人求福祭祀……收福十倍，大吉。')).toBe('《玉匣记》说这天（壬申日）求福祭祀最灵，大吉；原话见「各书怎么说」');
  });
  it('F-28：「另外几天为什么差一点」写明和谁相合', () => {
    const r = rankMonth(eventMonth('2026-12', 'titou', undefined, { gz: '丙午' }).days.filter((d) => d.date >= '2026-12-09'), false, undefined, { owners: { 丙: '你', 午: '你' }, single: true });
    expect(r.behind.map((b) => b.why).join('')).not.toMatch(/这天和生肖/);
  });
  it('F-42：整年都犯的，不说换年以后就不犯', () => {
    const d = (date: string) => ({ date, zonghe: { tier: '平', xz: { veto: [], minor: ['房子坐向（子山）今年逢年克山家（丁未年）'], good: [], notes: [], cls: '山重' }, why: [] } }) as never;
    expect(noCandWhy([d('2027-03-01')], '2026-12-08', { type: 'zaozang', shan: '子' })).not.toContain('以后才不犯');
  });
});

describe('O-02：繁体出生地第一项', () => {
  it('台湾、香港不把「北京时间」换成「台灣時間」「香港／北京時間」', () => {
    expect(toFanFor('tw')('中国大陆（北京时间）')).toBe('中國大陸（與台灣同時區）');
    expect(toFanFor('hk')('中国大陆（北京时间）')).toBe('中國大陸（與香港同時區）');
    expect(toFanFor('tw')('北京时间 22:10 交小寒')).toBe('北京時間（台灣同一時間）22:10 交小寒');
  });
});
