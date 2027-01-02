/** 规则集 1.27.0（D-0023 第六轮裁决，R-YXJ-1Q0-001～009）：各条正反、边界例。基线逐日变化见 tests/baseline.test.ts 第 25 项。 */
import { eventMonth, leafOf, teaserOf } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { xiangzhuOf } from '../server/xiangzhu';
import { dayFacts, isQiWang, wangGuiOf } from '../server/yuxiaji';
import { chongWang, nearFirst, noHourDay, shuBackOf, tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { hourWindow, usableWindow, windowText } from '../src/domain/hourSay';
import { jiaMove, plainZonghe, tierTrace } from '../src/domain/plain';
import { bestCaution, bestWhy, dayTags, kidOrder, rankMonth } from '../src/domain/rank';
import { heedFromCodes, heedItems } from '../src/domain/share';
import { oftenMark } from '../src/ui/TodayView';

type Ev = Parameters<typeof eventMonth>[1];
const day = (ev: Ev, d: string, c?: Parameters<typeof eventMonth>[2], zhu?: Parameters<typeof eventMonth>[3]) => eventMonth(d.slice(0, 7), ev, c, zhu).days.find((x) => x.date === d)!;

describe('第 1 点：月忌日十事不算忌、杨公忌只管大事', () => {
  it('理发 2026-12-13（月忌）凶→平；理由写明不算忌；《玉匣记》专项仍是忌', () => {
    const d = day('titou', '2026-12-13');
    expect(d.level).toBe('忌');
    expect(d.zonghe!.tier).toBe('平');
    expect(d.zonghe!.why.some((w) => w.startsWith('月忌日：《协纪辨方书》卷十'))).toBe(true);
    expect(d.zonghe!.key[0]).toBe(0); // 不再因月忌排后
  });
  it('月忌又月破（2026-12-22）照月破，理发仍大凶；《协纪》月表本身忌的（12-13 求医）照旧', () => {
    expect(day('titou', '2026-12-22').zonghe!.tier).toBe('大凶');
    expect(day('qiuyi', '2026-12-13').zonghe!.tier).toBe('大凶');
  });
  it('搬家、出行不在十事里：月忌照旧排后', () => {
    const d = day('banjia', '2026-12-13');
    expect(d.zonghe!.why.some((w) => w.startsWith('月忌日：'))).toBe(false);
  });
  it('杨公忌：理发、看病、考试、洗浴不降等（2026-12-29 理发没有「杨公忌日，降一等」），搬家照降', () => {
    expect(day('titou', '2026-12-29').zonghe!.why.some((w) => w.startsWith('杨公忌日，降一等'))).toBe(false);
    expect(day('titou', '2026-12-29').zonghe!.why.some((w) => w.startsWith('杨公忌日：只管大事'))).toBe(true);
    expect(day('banjia', '2026-12-29').zonghe!.why.some((w) => w.startsWith('杨公忌日，降一等'))).toBe(true);
  });
  it('今日「常看的几件」与选日子同一结论（2026-12 逐日：理发、洗浴、看病、搬家、出行）', () => {
    for (const ev of ['titou', 'muyu', 'qiuyi', 'banjia', 'chuxing', 'qiyue'] as Ev[]) {
      const m = eventMonth('2026-12', ev).days;
      for (const d of m) {
        const t = tierOf(d);
        const want = t === '上吉' || t === '次吉' ? '宜' : t === '平' ? '平' : '忌';
        expect(oftenMark(ev as never, leafOf(d.date)), `${ev} ${d.date}`).toBe(want);
      }
    }
  });
});

describe('第 2 点：能用的时辰按这件事的时段', () => {
  it('理发时段 7–21 点（第 24 点）；丧事看 5–19 点', () => {
    expect(windowText(hourWindow('titou'))).toBe('9–21 点'); // D-0042（r02-5、L03-6）：只推店里开门的钟点；能不能用仍按 7–21 点看（usableWindow），等级不变
    expect(windowText(usableWindow('anzang'))).toBe('5–19 点');
  });
  it('开业 2027-01-05：7–19 点没有能用的时辰 → 平，卡上「只有北京时间 22:10 以后能用」，不当本月最好', () => {
    const m = eventMonth('2027-01', 'kaiye').days;
    const d = m.find((x) => x.date === '2027-01-05')!;
    expect(d.zonghe!.tier).toBe('平');
    expect(noHourDay(d)).toBe(true);
    // 1.30.0（D-0026 第 1 条）：上个月这天逢财离不能用，跨交节的亥时也不取，改说「这天没有能用的时辰」
    expect(d.cautions.find((c) => c.startsWith('这天没有能用的时辰'))).toContain('交节以后的时辰也不合适');
    expect(rankMonth(m).best.map((x) => x.date)).not.toContain('2027-01-05');
    expect(tierTrace(d).text).toContain('平常办这件事的那几个钟头里没有能用的时辰');
  });
  it('安葬 2027-01-05 不当「最近能用」；免费预告也不给它', () => {
    const m = eventMonth('2027-01', 'anzang').days;
    expect(rankMonth(m, true, undefined, { byDate: true }).best[0].date).not.toBe('2027-01-05');
    expect(teaserOf('2027-01', 'anzang', undefined, '2027-01-01').best?.date).not.toBe('2027-01-05');
  });
  // 1.29.0（D-0025 第 14 点）：搬家 2027-01-23 另逢《剋择讲义》入宅周堂值凶已不宜（不再算时辰），换出行 2027-02-26（同一家，5–21 点没有能用的）
  it('不是交节日也算（C-08）：出行 2027-02-26 属兔、房子坐子，5–21 点没有能用的 → 最多平，卡上说只有哪几个时辰能用', () => {
    const d = day('chuxing', '2027-02-26', undefined, { gz: '己卯', shan: '子' });
    expect(TIERS_OK(d)).toBe(true);
    expect(d.cautions.some((c) => /^只有\S*.*能用：这件事一般在 5–21 点办/.test(c))).toBe(true);
  });
  it('今日宜栏跟着：交节当天 7–19 点没有能用时辰的开业不在宜栏', () => {
    expect(leafOf('2027-01-05').yi).not.toContain('开业开张');
  });
});
const TIERS_OK = (d: AlmanacJudgedData) => ['平', '凶', '大凶'].includes(tierOf(d));

describe('第 3、4 点：往亡、气往亡、归忌', () => {
  it('搬家 2027-01-09（归忌）降一等，写在留意里、不排后', () => {
    const d = day('banjia', '2027-01-09');
    expect(d.zonghe!.why.some((w) => /归忌日（《协纪》忌般移、远回），降一等/.test(w))).toBe(true);
    expect(d.zonghe!.key[0]).toBe(0);
    expect(dayTags(d)).toContain('忌搬家的日子（归忌），所以差一些'); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，说「所以差一些」。原断言：'忌搬家的日子（归忌），已降一等'
  });
  it('气往亡：交节当天算第一日（2027-02-04 立春 → 02-10）', () => {
    expect(isQiWang(dayFacts('2027-02-10'))).toBe(true);
    expect(isQiWang(dayFacts('2027-02-09'))).toBe(false);
    expect(isQiWang(dayFacts('2027-02-11'))).toBe(false);
    expect(wangGuiOf(dayFacts('2027-02-10'))).toContain('气往亡');
    expect(day('chuxing', '2027-02-10').zonghe!.why.some((w) => /气往亡\S*日（/.test(w))).toBe(true);
  });
  it('嫁娶逢往亡降一等；求医逢往亡只提醒', () => {
    const c = { bride: '子', groom: '寅' };
    const d = day('jiaqu', '2026-11-17', c);
    expect(d.zonghe!.why.some((w) => /往亡\S*日（《协纪》忌嫁娶），降一等/.test(w))).toBe(true);
    expect(dayTags(d)).toContain('往亡：忌嫁娶，所以差一些'); // 第八轮第二轮 share#6（T3.7）：月表小标不说「已降一等」，说「所以差一些」。原断言：'往亡：忌嫁娶，已降一等'
    // 求医：2027-01-10 己丑（丑月往亡）
    const q = day('qiuyi', '2027-01-10');
    expect(q.zonghe!.why.some((w) => /往亡\S*日（/.test(w))).toBe(false);
    expect(q.cautions.some((x) => x.startsWith('往亡日：《协纪辨方书》说忌求医疗病'))).toBe(true);
  });
  it('F-01：出行 12/18 归忌只说一遍', () => {
    const d = day('chuxing', '2026-12-18');
    // 回归 F-01：卡片第一句（bestWhy）说归忌降一等，「要留意」不再说一遍
    const c = bestCaution(d);
    expect(`${bestWhy(d)}${c}`.match(/归忌/g)?.length).toBe(1);
    expect(c).toContain('回老家、回程的另挑日子');
    expect(plainZonghe(d.zonghe!).lines.some((l) => l.includes('归忌'))).toBe(false);
  });
});

describe('第 5 点：冲不主事的家人不降等', () => {
  it('搬家 2027-04-17：与妻子天克地冲只提醒；2026-12-12 只冲妻子也不降', () => {
    const r = xiangzhuOf('2027-04-17', 'banjia', dayFacts('2027-04-17'), { gz: '戊午', nv: '庚申' });
    expect(r.veto.join()).not.toContain('女主人');
    expect(r.notes.some((x) => x.startsWith('只提醒：日支寅冲女主人本命申'))).toBe(true);
    const a = day('banjia', '2026-12-12', undefined, { gz: '庚子' });
    const b = day('banjia', '2026-12-12', undefined, { gz: '庚子', nv: '壬寅' });
    expect(tierOf(b)).toBe(tierOf(a));
  });
  it('主事人照旧不宜；订婚另一方新人冲仍不选', () => {
    expect(xiangzhuOf('2027-04-17', 'banjia', dayFacts('2027-04-17'), { gz: '庚申' }).veto.length).toBeGreaterThan(0);
    expect(xiangzhuOf('2027-04-17', 'dinghun', dayFacts('2027-04-17'), { gz: '戊午', nv: '庚申' }).veto.length).toBeGreaterThan(0);
  });
});

describe('第 6 点：安葬冲过世的人降一等，冲主祭只提醒', () => {
  // 1.34.0（D-0031）：12-12 不填资料已因两条旧书讲究降成凶，再冲过世的人也看不出降等；换同是申日、不填资料仍是平、冲而不天克的 2027-01-17 丙申
  it('过世的人属虎（戊寅），2027-01-17 丙申：降一等，不当「最近能用」第一张', () => {
    const m = eventMonth('2027-01', 'anzang', undefined, { wang: '戊寅' }).days;
    const d = m.find((x) => x.date === '2027-01-17')!;
    expect(chongWang(d)).toBe(true);
    const plain = eventMonth('2027-01', 'anzang').days.find((x) => x.date === '2027-01-17')!;
    expect([tierOf(plain), tierOf(d)]).toEqual(['平', '凶']);
    expect(rankMonth(m.filter((x) => x.date >= '2027-01-10'), true, undefined, { byDate: true }).best[0]?.date).not.toBe('2027-01-17');
  });
  it('只填主祭的人（属虎）：不降等，只提醒', () => {
    const d = day('anzang', '2026-12-12', undefined, { gz: '戊寅' });
    const plain = day('anzang', '2026-12-12');
    expect(tierOf(d)).toBe(tierOf(plain));
    expect(d.zonghe!.xz!.notes.some((x) => x.startsWith('只提醒：日支申冲祭主本命寅'))).toBe(true);
  });
});

describe('第 7 点：成服、除灵不看坟的坐山', () => {
  it('坟坐子山与不填，成服戴孝 2026-12 逐日同一等级', () => {
    const a = eventMonth('2026-12', 'chengfu', undefined, { fen: '子' }).days.map(tierOf);
    const b = eventMonth('2026-12', 'chengfu').days.map(tierOf);
    expect(a).toEqual(b);
  });
});

describe('第 10、11 点：胎神在床、俗忌日排后', () => {
  it('1.29.0：原候选破土日逢土瘟，另有书同忌，不再只排后', () => {
    const d = day('pochou', '2026-12-18');
    expect(d.zonghe?.tier).toBe('凶');
    expect(d.zonghe?.why.join('')).toContain('土瘟');
    const t = teaserOf('2026-12', 'pochou', undefined, '2026-12-12');
    expect(t.sang?.[0]).toBe('2026-12-20');
    expect(t.best?.date).toBe('2026-12-20');
  });
  // 1.34.0（D-0031）：2028-06-10 另有说忌的旧书讲究，降成凶，不再是候选；换同样「最近的候选（周六）逢寅不祭祀、首选排到后一天」的 2027-07
  it('破土优先避开俗忌，首选可以晚于最近的候选和周末', () => {
    const t = teaserOf('2027-07', 'pochou', undefined, '2027-07-01');
    expect(t.sang?.[0]).toBe('2027-07-10'); // 周六
    expect(t.best?.date).toBe('2027-07-11');
    const days = eventMonth('2027-07', 'pochou').days.filter((d) => d.date >= '2027-07-01');
    const r = rankMonth(days, true, undefined, { byDate: true });
    expect(r.best[0].date).toBe(t.best?.date);
    expect(r.behind.find((d) => d.date === '2027-07-10')?.why.match(/寅日（老口诀说这天不宜祭拜）/g)).toHaveLength(1); // 第八轮 X3-5（w6）：和日课单同一句白话
  });
  it('开业两票对两票，按实际票数解释从严', () => {
    // 1.43.0 换例：原例 2026-12-24 是「天和」，《臞仙》不再算票，成了一票对两票
    const d = day('kaiye', '2026-12-12');
    expect([d.zonghe!.yes.length, d.zonghe!.no.length]).toEqual([2, 2]);
    const t = tierTrace(d);
    expect(t.text).toContain('一半对一半，稳妥起见算「凶」');
  });
  it('丧事逢除夕、辰日加俗忌一句，「最近能用」有别的日子时不挑', () => {
    // 1.43.0 换例：安葬 12 月只剩 12-08 一天能用，没有别的日子可让；换同一天、后面还有一样好的日子的出殡
    const d = day('chubin', '2026-12-08'); // 丙辰
    expect(d.cautions.some((c) => c.includes('辰不哭泣'))).toBe(true);
    const m = eventMonth('2026-12', 'chubin').days.filter((x) => x.date >= '2026-12-07');
    expect(nearFirst(m.filter((x) => ['上吉', '次吉', '平'].includes(tierOf(x))))[0].date).not.toBe('2026-12-08');
  });
  it('大年初一看病照建议说法', () => {
    expect(heedItems(day('qiuyi', '2027-02-06'), [], { ev: 'qiuyi' }).map(x => x.code)).toContain('cy');
    expect(heedFromCodes('cy').join()).toContain('别为挑日子拖着');
    expect(day('qiuyi', '2027-02-06').cautions.join()).toContain('别为挑日子耽误');
    expect(day('qiuyi', '2027-02-06').cautions.some((c) => c.includes('旧说大年初一不看病；真不舒服照常去，听医生的'))).toBe(true);
  });
});

describe('第 15 点：满月酒、剃胎头按离满月近排，最多 30 天', () => {
  it('满月 2026-12-20：只列 12-20～2027-01-19，好日子按日期，平排后', () => {
    const days = [...eventMonth('2026-12', 'manyue').days, ...eventMonth('2027-01', 'manyue').days];
    const o = kidOrder(days, '2026-12-20');
    expect(o.every((d) => d.date >= '2026-12-20' && d.date <= '2027-01-19')).toBe(true);
    const goods = o.filter((d) => tierOf(d) !== '平' && !shuBackOf(d).length && !d.zonghe?.jump).map((d) => d.date); // D-0037 Q1、Q3：赤口、初一这类排到后面
    expect(goods).toEqual([...goods].sort());
    expect(o.findIndex((d) => shuBackOf(d).length > 0 && tierOf(d) !== '平')).not.toBe(0);
    expect(rankMonth(days, true, undefined, { kidFrom: '2026-12-20' }).best[0].date).toBe(o[0].date);
  });
});

describe('第六轮 A-26（y2）、F-18：靠孩子贵人升上吉，推得出来、日历标 ↑', () => {
  it('剃胎头 2026-12-27 按孩子丙午：基础次吉，升一等成上吉', () => {
    const d = day('titai', '2026-12-27', undefined, { gz: '丙午' });
    expect(d.zonghe!.base).toBe('次吉');
    expect(tierTrace(d).text).toContain('升一等成「上吉」');
    expect(jiaMove(d)).toBe(1);
  });
  it('已是上吉、相合不再升、空亡降一等的（理发 2026-12-12 按丙子）标 ↓', () => {
    expect(jiaMove(day('titou', '2026-12-12', undefined, { gz: '丙子' }))).toBe(-1);
  });
  it('F-21：「很合」不再括号套括号', () => {
    const t = tierTrace(day('titai', '2026-12-27', undefined, { gz: '丙午' })).text;
    expect(t).toMatch(/很合：/);
    expect(t).not.toMatch(/很合（[^）]*（/);
  });
});

describe('第六轮 C-10、F-37：订婚只选了新人生肖，时辰也避冲', () => {
  it('2027-02-08 女方属兔：酉时（卯酉冲）最多算凶', () => {
    const h = shichenOf('2027-02-08', 'dinghun', undefined, { bride: '卯', groom: '辰' }).hours.find((x) => x.zhi === '酉')!;
    expect(['凶', '大凶']).toContain(h.verdict);
  });
});

describe('第六轮（主会话转）：安床只有确有女命才查六十女、埋儿杀', () => {
  const hits = (zhu: Parameters<typeof shichenOf>[2]) => {
    let n = 0;
    for (let d = 1; d <= 31; d++) for (const h of shichenOf(`2026-12-${String(d).padStart(2, '0')}`, 'anchuang', zhu).hours) if (h.bad.some((x) => x.includes('女命'))) n++;
    return n;
  };
  it('一个男的（只有 gz）：一个时辰都不按女命查', () => {
    expect(hits({ gz: '甲子' })).toBe(0);
  });
  it('有女命（nv）照查', () => {
    expect(hits({ gz: '甲子', nv: '甲子' })).toBeGreaterThan(0);
  });
});
