/**
 * 八字合婚：对照 B080 书中例（p053–p054 合婚软件例四柱与命卦）、吕才宫数年表（p042–p044，除 3 格书中误印）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { baziOf, hehun, lvcaiGong, type HehunTables } from '../src/domain/hehun';

const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };

describe('八字合婚（B080）', () => {
  it('书例四柱：男 1970-06-25 13:08、女 1972-11-24 13:08', () => {
    expect(baziOf({ y: 1970, m: 6, d: 25, hh: 13 })).toMatchObject({ year: '庚戌', month: '壬午', day: '丙子', time: '乙未', nayin: '钗钏金' });
    expect(baziOf({ y: 1972, m: 11, d: 24, hh: 13 })).toMatchObject({ year: '壬子', month: '辛亥', day: '己未', time: '辛未', nayin: '桑柘木' });
  });

  it('只有一方缺火，摘要和明细都说清方向', () => {
    const a = { y: 1990, m: 2, d: 15 };
    // 交节那个时辰里生的，按分钟比（盲审 d4：立春 10:13，10:30 生的已是庚午年）
    expect(baziOf({ y: 1990, m: 2, d: 4, hh: 10, mm: 30 })).toMatchObject({ year: '庚午', month: '戊寅' });
    expect(baziOf({ y: 1990, m: 2, d: 4, hh: 10, mm: 5 })).toMatchObject({ year: '己巳', month: '丁丑' });
    const b = { y: 1992, m: 9, d: 23, hh: 15 };
    expect(hehun(a, b, tables).summary).toContain('女方缺火，男方正好有');
    expect(hehun(b, a, tables).summary).toContain('男方缺火，女方正好有');
  });

  it('吕才宫数：书表 1925–1984 年（除 1930、1947、1967 三格误印）全合', () => {
    const printed: Record<string, string> = json('B080-hehun.json').lvcai_jiugong.year_table_printed;
    let n = 0;
    for (const [y, v] of Object.entries(printed)) {
      if (['1930', '1947', '1967'].includes(y)) continue;
      const g = lvcaiGong(Number(y));
      expect(`${g.male}-${g.female}`).toBe(v);
      n++;
    }
    expect(n).toBe(57);
  });

  it('书例命卦：男 1970 震三、女 1972 中宫', () => {
    expect(lvcaiGong(1970).male).toBe(3);
    expect(lvcaiGong(1972).female).toBe(5);
  });

  it('书例合婚各法逐项', () => {
    const r = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07');
    const by = (m: string) => r.items.find((i) => i.method === m)!;
    expect(by('纳音合婚').verdict).toBe('吉'); // 男金女木：吉（p038）
    expect(by('属相合婚').verdict).toBe('中'); // 戌子无合冲害刑
    expect(by('吕才九宫合婚').text).toContain('「游魂」，属于中等婚'); // 3-8（女 5 寄艮）
    expect(by('新人宜缓的年份').text).toContain('男方宜缓的是兔年'); // D-0040：和选日子同一轻重，不出「婚凶年」当标题
    expect(by('适合出嫁的月份').text).toContain('六月、十二月最好');
    expect(r.items.find((i) => i.method === '新娘择日要点')).toBeUndefined(); // 与「适合出嫁的月份」大利月相同，不重复列（AI 用户 u3）
    expect(r.summary).not.toMatch(/\d项/); // 不出「几项」这类内部计数（创始人 2026-12-07）
    expect(r.items.every((i) => i.verdict === '参考' || i.short)).toBe(true);
    // 婚期写成公历起止。2026 马年（立春年）太岁冲女方属鼠，整年降一等，「最好」从 2027 年起（第三轮 I-04）
    expect(r.hubu.text).toMatch(/缺|不缺/);
    expect(Object.values(r.hubu.male).reduce((x, y) => x + y, 0)).toBe(8);
    // 第九轮 T5（k11-B2）：婚凶年、太岁冲新人只提醒后，大利月不跳过那几年，只在那一行注一句
    expect(r.plan.best[0]).toBe('2027年1月5日至2月3日（节气十二月，丑月；有老讲究说这年新人宜缓）');
    expect(r.plan.best).toContain('2027年7月7日至8月7日（节气六月，未月）');
    expect(r.plan.best).toContain('2028年1月6日至2月3日（节气十二月，丑月）'); // 节气月：小寒到立春前一天
    expect(r.plan.down).toEqual(['2026年立春到2027年立春前（马年）：太岁冲女方的生肖（属鼠）']); // 1.40.0 D-0035 F01；「选日子不降等、同级排后」改在表前说一次（走查 2026-12-20）
  });

  it('第三轮试用：「偏多」过半才说；少一柱要提示；立春、盂兰月加注', () => {
    const r = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07');
    const graded = r.items.filter((i) => i.verdict !== '参考' && !i.personal);
    const good = graded.filter((i) => i.verdict === '吉').length;
    const bad = graded.filter((i) => i.verdict === '凶').length;
    // D-0021 第 30 条（I-03）：第一句先说好的，等级放后头
    const mid = graded.filter((i) => i.verdict === '中').length;
    expect(r.summary.startsWith(good ? '好的地方：' : mid ? '平常的：' : '要留意的：')).toBe(true);
    expect(r.summary).toContain(`合起来看：`); expect(r.summary).not.toMatch(/合起来看：(上等|中上|中等|中下|下等)/); // 第七轮 k1（fix14 K9）：手填也不写等级字眼
    if (bad > good && bad * 2 <= graded.length) expect(r.level).toBe('中下');
    expect(r.summary).not.toMatch(/这是古人合婚最看重的一条/); // 「大体相合…没有补上，这是最看重的一条」前后矛盾（u5）
    // 所有生年组合：凶的不过半数就不说「偏多」
    for (let y = 1980; y < 1992; y++) {
      const x = hehun({ y, m: 3, d: 10 }, { y: y + 1, m: 8, d: 20 }, tables, 2026, '2026-12-07');
      const g = x.items.filter((i) => i.verdict !== '参考' && !i.personal);
      if (x.summary.includes('偏多')) expect(g.filter((i) => i.verdict === '凶').length * 2).toBeGreaterThan(g.length);
    }
    const noTime = hehun({ y: 1990, m: 5, d: 1, hh: 8 }, { y: 1992, m: 7, d: 1 }, tables, 2026, '2026-12-07');
    expect(noTime.hubu.text).toContain('女方没填出生时刻，只数了年、月、日六个字，少算了一柱');
    expect(r.items.find((i) => i.method === '新人宜缓的年份')!.text).toContain('按立春分');
    const seventh = Array.from({ length: 12 }, (_, i) => hehun({ y: 1988, m: 6, d: 1 }, { y: 1990 + i, m: 6, d: 1 }, tables, 2026, '2026-12-07'))
      .flatMap((x) => [...x.plan.best, ...x.plan.ok])
      .filter((x) => x.includes('（节气七月'));
    expect(seventh.length).toBeGreaterThan(0);
    for (const x of seventh) expect(x).toContain('和农历七月盂兰月大半重叠，民间多避');
  });

  it('第四轮：好的地方按好的一面说；凶项后有「书里另有说法」；孤寡注明只看一方；已办婚事不说晚婚；最近能办的；长辈已不在', () => {
    // I-26：男 1998-05-20、女 2004-03-10（虎配猴）
    const a = hehun({ y: 1998, m: 5, d: 20, hh: 7 }, { y: 2004, m: 3, d: 10 }, tables, 2026, '2026-12-08');
    expect(a.summary).not.toContain('好的地方：生日里的婚姻忌讳');
    for (const i of a.items.filter((x) => x.verdict === '凶')) expect(i.jie, i.method).toBeTruthy();
    const gu = a.items.find((i) => i.method === '孤辰寡宿')!;
    expect(gu.about).toContain('只看各人自己的生日，和对方是谁无关');
    // I-08：k11 男 1998-05-20 07:30、女 2000-08-16：最好排到几年后，先给最近能办的（降一等）
    const b = hehun({ y: 1998, m: 5, d: 20, hh: 7 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-08');
    if (b.plan.best[0] && !b.plan.best[0].startsWith('2027')) expect(b.plan.soon[0]).toContain('有老讲究说这年新人宜缓'); // 1.40.0 D-0035 F01：选日子不再降等；D-0040 轻重同选日子
    expect(b.plan.bestAt.length).toBe(b.plan.best.length);
    // u3：已在办婚事
    const c = hehun({ y: 1998, m: 5, d: 20, hh: 7 }, { y: 2000, m: 8, d: 16 }, tables, 2026, '2026-12-08', { engaged: true });
    expect([...c.items.map((i) => i.text + i.short)].join()).not.toMatch(/晚婚(?!（已在办婚事)/);
    // I-32：公婆、女方父母已不在，这两类月份不再降一等
    const d = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07', { noWengGu: true, noFumu: true });
    const e = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07');
    expect(d.plan.avoidMonths.split('、').length).toBeLessThan(e.plan.avoidMonths.split('、').length);
  });

  it('D-0021 第 30 条（I-33）：孤辰寡宿只作个人提示，不算进两人的等级', () => {
    for (let y = 1980; y < 2000; y++) {
      const x = hehun({ y, m: 3, d: 10, hh: 8 }, { y: y + 2, m: 8, d: 20 }, tables, 2026, '2026-12-08');
      const gu = x.items.find((i) => i.method === '孤辰寡宿')!;
      expect(gu.personal).toBe(true);
      const graded = x.items.filter((i) => i.verdict !== '参考' && !i.personal);
      const bad = graded.filter((i) => i.verdict === '凶').length;
      if (!bad) expect(x.level).toBe('上等'); // 只有孤寡带凶也是上等
      expect(x.summary.includes('个人提示（不算进两人合不合）')).toBe(x.items.some((i) => i.personal && i.verdict === '凶')); // D-0022 第 39 点：阴差阳错也是个人提示
      expect(x.summary).not.toMatch(/(好的地方|要留意的)：[^。]*孤/);
    }
  });

  it('立春前出生，命年属上一年', () => {
    expect(baziOf({ y: 1984, m: 1, d: 20 }).year).toBe('癸亥');
    expect(baziOf({ y: 1984, m: 1, d: 20 }).yearSolar).toBe(1983);
  });

  it('第三轮 I-04、F-30：太岁冲新人、婚凶年整年降一等（与选日子同一套），用词「降一等，仍可办」，注明红鸾两说', () => {
    // 男 1986 属虎（寅）、女 1987 属兔（卯）：婚凶年男未（羊）、酉（鸡），女子（鼠）；太岁冲男申（猴）、冲女酉（鸡）
    const r = hehun({ y: 1986, m: 6, d: 1 }, { y: 1987, m: 6, d: 1 }, tables, 2027, '2027-01-10');
    expect(r.plan.down.map((x) => x.slice(0, 5))).toEqual(['2027年', '2028年', '2029年', '2032年']);
    expect(r.plan.down[0]).toMatch(/男方宜缓$/); // 1.40.0 D-0035 F01；「选日子不降等」改在表前说一次（走查 2026-12-20）
    expect(r.plan.down[2]).toContain('男方宜缓（《剋择讲义》）、太岁冲女方的生肖（属兔）');
    expect(r.plan.years).toEqual([2030, 2031, 2033, 2034, 2035]);
    // 第九轮 T5（k11-B2）：合婚书说不宜的年份也列，注明新人宜缓
    for (const x of [...r.plan.best, ...r.plan.ok]) if (/^2027年([3-9]|1[0-2])月|^2028年([2-9]|1[0-2])月|^2029年/.test(x)) expect(x).toContain('有老讲究说这年新人宜缓');
    const all = r.items.map((i) => i.text).join() + r.plan.down.join();
    expect(all).not.toMatch(/避开|不宜结婚|不宜出嫁|这一年不宜|先别办/);
    expect(r.items.find((i) => i.method === '新人宜缓的年份')!.text).toContain('这年也是她的红鸾年，八字书反说易有婚事。选日子里这几年照常定等级，讲究的先问长辈'); // 第九轮 T5（z7-T5）：不说「只作提醒」
  });
  it('第五轮 I-05、I-36、I-43：已婚不写等级字眼；八字对看带上哪里冲；最近能办的也能连到选日子', () => {
    const a = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07');
    const b = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1972, m: 11, d: 24, hh: 13 }, tables, 2026, '2026-12-07', { married: true });
    expect(a.summary).not.toMatch(/上等|中上|中等|中下|下等/); // 第七轮 k1（fix14 K9）：没说已婚的也不写
    expect(b.summary).not.toMatch(/上等|中上|中等|中下|下等/);
    expect(b.summary).toContain(`合起来看：`);
    expect(a.plan.soonAt.length).toBe(a.plan.soon.length);
    for (const y of [1980, 1985, 1990, 1995]) {
      const x = hehun({ y, m: 3, d: 8, hh: 9 }, { y: y + 2, m: 9, d: 15, hh: 9 }, tables, 2026, '2026-12-07');
      if (x.items.some((i) => i.method === '八字对看' && i.verdict === '凶')) expect(x.summary).toMatch(/八字对看（[^）]+）/);
    }
  });
});

it('日支、生月均冲时不把另一处冲当成合，缺时刻说明核对范围', () => {
  const r = hehun({ y: 1970, m: 6, d: 25, hh: 13 }, { y: 1970, m: 12, d: 16, hh: null }, tables, 2026, '2026-12-12');
  const short = r.items.find(i => i.method === '八字对看')!.short;
  expect(short).toContain('两人的日支（夫妻宫）子、午，出生月午月、子月相冲'); // 第九轮 T5（v4-T5）：说清哪两处
  expect(short).not.toContain('也有相合之处');
  expect(r.summary).toContain('缺时刻的一方只核对了日柱');
  expect(r.items.find(i => i.method === '生日里的婚姻忌讳')!.text).toContain('孤鸾要看出生时刻，补上时刻可再看');
  expect(JSON.stringify(r.items)).not.toContain('十二个农历月');
});
