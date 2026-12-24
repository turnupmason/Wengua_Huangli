/**
 * D-0019 第 6、8、9、10、11 条（展示类，不改判定）：合婚提示、全年可办的日子、坐向工具分行、九宫两书并列、最不坏的一天、交节时刻。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { answerMember, eventMonth, eventYear, hunNoteOf } from '../server/almanac';
import { coupleChecks, dayFacts } from '../server/yuxiaji';
import { isGood, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { jiaojieOf } from '../src/domain/jiaojie';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { dayHour, leastBad } from '../src/ui/PickView';
import { zxRows } from '../src/ui/dianji/Tools';

describe('交节时刻（第 11 条）', () => {
  it('交节当天写时刻，中气不写，立春兼说新年', () => {
    // 第三轮 O-02、O-03、O-06：秒数四舍五入（10:52:32 → 10:53），写明北京时间；第四轮 O-03、O-04：不说「整天」、不出「子月」，交节以前的时辰仍属上个月
    expect(jiaojieOf('2026-12-07')).toBe('北京时间 10:53 交大雪：交节以后才按节气算十一月，交节以前的时辰仍属十月');
    expect(jiaojieOf('2027-01-05')).toBe('北京时间 22:10 交小寒：交节以后才按节气算十二月，交节以前的时辰仍属十一月'); // 22:09:58
    expect(jiaojieOf('2026-12-08')).toBe('');
    expect(jiaojieOf('2026-12-22')).toBe(''); // 冬至是中气，不换月；候选与日课表不写
    expect(jiaojieOf('2026-12-22', true)).toMatch(/^北京时间 \d+:\d{2} 交冬至$/); // 第九轮 RF5：交节时刻写「4:50」，前后留空格 // 撕页上写（O-07）
    expect(jiaojieOf('2027-02-04')).toMatch(/交立春：交节以后才按节气算新一年的正月，交节以前的时辰仍属上一年的十二月$/);
  });
});

describe('婚嫁顶部合婚提示（第 6 条）', () => {
  const c = { bride: '午', groom: '寅' };
  it('写婚凶年与每年不利的月份，且与降等的 coupleChecks 一致', () => {
    const note = hunNoteOf('2026-12', c);
    expect(note).toMatch(/^按两人的生肖合婚：/); // 走查 2026-12-20 改名
    expect(note).toContain('2027、2029 年，老讲究说新郎（属虎）宜缓'); // 1.21.0：男方两个忌年（生年支后第五、第七位）
    // 2027（未年）coupleChecks 确实算到（1.40.0 D-0035 起只提醒，在 tips）
    expect(coupleChecks({ ...dayFacts('2027-06-15'), yearZhi: '未' }, c).tips.some((x) => x.includes('婚凶年'))).toBe(true);
    expect(note).toMatch(/对新娘的父母不利/);
  });
  it('只在婚嫁、填了双方生肖时给', () => {
    expect(eventMonth('2026-12', 'jiaqu', c).hunNote).toBe(hunNoteOf('2026-12', c));
    expect(eventMonth('2026-12', 'banjia').hunNote).toBeUndefined();
  });
});

describe('全年可办的日子（第 6 条）', () => {
  it('12 个月里只给次吉以上与平的日子，与逐月结论一致', () => {
    const y = eventYear('2026-12', 'kaiye');
    expect(y.days.length).toBeGreaterThan(0);
    expect(y.days.every(isGood)).toBe(true);
    expect(y.days[0].date >= '2026-12-01' && y.days[y.days.length - 1].date <= '2027-11-30').toBe(true);
    const dec = eventMonth('2026-12', 'kaiye').days.filter(isGood).map((d) => d.date);
    expect(y.days.filter((d) => d.date.startsWith('2026-12')).map((d) => d.date)).toEqual(dec);
  });
  it('会员接口 kind:year 校验参数', () => {
    expect(answerMember({ kind: 'year', month: '2026-12' }).status).toBe(400);
    expect(answerMember({ kind: 'year', month: '2026-12', event: 'jiaqu' }).status).toBe(400);
    expect(answerMember({ kind: 'year', month: '2026-12', event: 'jiaqu', couple: { bride: '午', groom: '寅' } }).status).toBe(200);
  });
});

describe('最不坏的一天（第 10 条）', () => {
  const day = (date: string, tier: string, key: number[], no: string[] = []): AlmanacJudgedData =>
    ({ date, level: '忌', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '建', zonghe: { tier, key, yes: [], no, why: ['x', '协纪宜忌等第：下（月破）'], dengdi: '下' } }) as unknown as AlmanacJudgedData;
  it('按综合排序取第一，并给一条不利原因', () => {
    const r = leastBad([day('2027-01-03', '大凶', [0]), day('2027-01-05', '凶', [0])]);
    expect(r?.d.date).toBe('2027-01-05');
    expect(r?.why).toMatch(/月破/);
    expect(leastBad([])).toBeNull();
  });
  it('白天时辰取等级最高的，同级取上午', () => {
    const hs = ['子', '卯', '辰', '午', '酉', '亥'].map((zhi) => ({ zhi, verdict: zhi === '子' ? '大吉' : zhi === '亥' || zhi === '午' || zhi === '卯' ? '吉' : '凶' }));
    expect(dayHour(hs)?.zhi).toBe('午');
  });
});

describe('坐向工具分行（第 8 条）', () => {
  it('年、月、当天分开，用白话', () => {
    const rows = zxRows({ cls: '山重', veto: ['房子坐向（子山）今年逢岁破（午年冲子）'], minor: ['当日午日冲房子坐向（子山）'], good: [], notes: ['月建午冲本命子（较日冲为轻）'] } as never);
    expect(rows.年[0]).toEqual({ mark: '✕', text: '房子坐的那一方（大门背后）今年逢岁破（背后正冲着今年的太岁）' });
    expect(rows.日[0].text).toBe('这天和房子朝向相冲');
    expect(rows.月[0].text).toBe('这个月和生肖相冲（比当天相冲轻，只提醒）');
  });
});

describe('合婚九宫两书并列（第 9 条）', () => {
  const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
  const t: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json'), aotou: json('B013-v3-jiaqu.json')['三元合婚'] };
  it('男 6 宫配女 2 宫：本书绝体中婚，《鳌头》福德上吉，加按语', () => {
    const it9 = hehun({ y: 1994, m: 6, d: 1 }, { y: 1996, m: 6, d: 1 }, t, 2026, '2026-12-07').items.find((i) => i.method === '吕才九宫合婚')!;
    expect(it9.text).toContain('「绝体」，属于中等婚');
    expect(it9.more).toContain('叫「福德」。'); // 走查 2026-12-20：等级正文已说「另一部书算上等婚」，对照里不再重复
    expect(it9.more).toContain('两书命宫起法相同，两宫配名不同');
    expect(it9.text + it9.more).not.toContain('排法不同');
    expect(it9.text).toContain('另一部书《鳌头通书》算上等婚（上吉）'); // 第四轮 I-14：对照折起来，正文点一句
    expect(it9.verdict).toBe('中'); // 结论仍按本书
  });
});
