/**
 * 各书怎么说：对照数据表原值与知识稿里的例（B056 经文例二月十七日→氐、整理者例 2026-12-06→心宿；
 * B043 例 2026-12-06 六元第 51 日、星日马）。
 */
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { Lunar } from 'lunar-javascript';
import { BOOK_DAY_TABLES, BOOK_YEAR_TABLES, bookDay, bookYear, type BookEntry } from '../src/domain/bookDay';

import { Solar } from 'lunar-javascript';
import { dayGz } from '../src/domain/ganzhi';

it('第四轮 J-04：日干支（典籍书页「今天是某日」）与历法库一致', () => {
  for (const d of ['1901-01-01', '1999-12-31', '2026-12-08', '2027-02-06', '2099-12-31'])
    expect(dayGz(d), d).toBe(Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar().getDayInGanZhi());
});

const tables = Object.fromEntries(
  [...BOOK_DAY_TABLES, ...BOOK_YEAR_TABLES].map((p) => [basename(p), JSON.parse(readFileSync(resolve('../../docs', p), 'utf8'))]),
);
const pick = (es: BookEntry[], book: string) => {
  const e = es.find((x) => x.book === book)!;
  return { ...e, get: (label: string) => e.lines.find((l) => l.label === label)?.text };
};

describe('bookDay', () => {
  const day = bookDay(2026, 12, 6, tables); // 甲寅日，亥月，农历十月廿八

  it('五本书都有结果', () => {
    expect(day.map((e) => e.book)).toEqual(['《董公选择日要览》', '《诹吉便览》', '《宿曜经》', '《禽星易见》', '《备急千金要方》']);
  });

  it('董公：亥月平日寅支，甲寅细判上吉', () => {
    const d = pick(day, '《董公选择日要览》');
    expect(d.title).toBe('十月「平」日：上吉');
    expect(d.get('建除')).toBe('平');
    expect(d.get('总断')).toBe('按日干支分别论断');
    expect(d.get('甲寅日细判')).toBe('上吉');
    expect(d.get('忌')).toBe('大作');
  });

  it('诹吉便览：甲寅日十月格', () => {
    const z = pick(day, '《诹吉便览》');
    expect(z.get('纳音')).toBe('大溪水');
    expect(z.get('建除')).toBe('平');
    expect(z.get('吉神')).toContain('鸣吠对');
    expect(z.get('宜')).toContain('移徙');
  });

  it('宿曜经：2026-12-06 心宿（毒害类，裁衣必盗贼）', () => {
    const x = pick(day, '《宿曜经》');
    expect(x.title).toBe('月宿：心宿');
    expect(x.get('宿性')).toBe('毒害类');
    expect(x.get('裁衣')).toBe('必盗贼');
  });

  it('宿曜经：经文例二月十七日为氐', () => {
    const s = Lunar.fromYmd(2026, 2, 17).getSolar();
    expect(pick(bookDay(s.getYear(), s.getMonth(), s.getDay(), tables), '《宿曜经》').title).toBe('月宿：氐宿');
  });

  it('禽星易见：星日马，六元第 51 日，将星觜（六元己酉将）', () => {
    const q = pick(day, '《禽星易见》');
    expect(q.title).toBe('值日禽：星日马');
    expect(q.get('七元')).toBe('第六元第 51 日，当令将星觜宿');
    expect(q.get('昼夜')).toBe('日禽');
  });

  it('千金方：廿八在阴、甲日在头、寅日在口、平日亥时在腰背', () => {
    const r = pick(day, '《备急千金要方》');
    expect(r.title).toBe('人神在下身');
    expect(r.get('日干人神')).toBe('甲日在头');
    expect(r.get('日支人神')).toBe('寅日在口（另说：胸面）');
    expect(r.get('建除人神')).toBe('平日亥时在腰背');
    expect(r.get('四季人神')).toBe('冬季在腰');
  });

  it('第三轮试用：每本书一句白话；月份写「正月」不写「一月」', () => {
    expect(day.every((e) => e.plain.length > 4)).toBe(true);
    expect(pick(day, '《董公选择日要览》').plain).toBe('董公说这天很好，宜小小修为，忌大作。');
    expect(pick(day, '《宿曜经》').plain).not.toContain('裁新衣会遭盗贼'); // 第五轮 I-55：吓人的裁衣旧说不进白话
    const jan = bookDay(2026, 2, 20, tables); // 寅月
    expect(pick(jan, '《董公选择日要览》').get('月份')).toMatch(/^正月（寅月/);
    expect(jan.flatMap((e) => [e.title, ...e.lines.map((l) => l.text)]).join('')).not.toMatch(/一月/);
    // 人神在尻：说明是哪里
    const all = Array.from({ length: 30 }, (_, i) => bookDay(2026, 3, 1 + i, tables)).map((es) => pick(es, '《备急千金要方》').plain);
    expect(all.find((p) => p.includes('在尻'))).toContain('尾骨、臀部');
  });

  it('逐日两年：董公与诹吉便览的建除一致，输出无英文、无编号', () => {
    for (let i = 0; i < 730; i++) {
      const d = new Date(Date.UTC(2025, 0, 1 + i));
      const es = bookDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), tables);
      expect(es).toHaveLength(5);
      expect(pick(es, '《董公选择日要览》').get('建除')).toBe(pick(es, '《诹吉便览》').get('建除'));
      expect(es.flatMap((e) => [e.title, ...e.lines.flatMap((l) => [l.label, l.text])]).join('')).not.toMatch(/[A-Za-z]/);
    }
  });
});

describe('bookYear', () => {
  it('地母经：抄错的字换成校定的，原来作什么另起一行写明，底本不动（第三轮 J-18、D-0028 Q115、盲审 v15m-1）', () => {
    const m = (y: number) => pick(bookYear(y, tables), '《地母经》');
    const gz = (y: number) => '甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(y - 4) % 12];
    const all: [string, string][] = [];
    for (let y = 1984; y < 2044; y++) all.push([`${gz(y)}诗`, m(y).get('诗')!], [`${gz(y)}卜`, m(y).get('卜辞')!]);
    // 每条只在目标一处换了字
    const want: [string, string, string][] = [
      ['丙寅诗', '父子居山薮', '燕子居山岩'], ['丙寅诗', '虾鱼入庭牖', '虾鱼入庭（一字显示不出）'], ['丁卯诗', '犹未得时丰', '犹米得时丰'], ['己巳诗', '龟鳖入沟渠', '龟（一字显示不出）入沟渠'], ['己巳诗', '扬楚及湖苏', '杨楚及胡苏'],
      ['辛未卜', '青牛陌上黄', '青年陌上黄'], ['壬申卜', '水牯半山青', '水枯半山青'], ['癸酉卜', '禾稻物增上', '禾稿物增上'], ['甲戌卜', '一半是蓬蒿', '一半是篷篙'], ['乙亥诗', '九夏甘泉竭', '九忧甘泉竭'], ['乙亥诗', '丝帛人皆贵', '丝帛入皆贵'],
      ['庚辰诗', '六畜尽遭伤', '六畿尽遭伤'], ['癸未卜', '田蚕多称意', '用蚕多种意'], ['丙戌诗', '扬益桑麻乏', '豆益桑麻乏'], ['戊子诗', '簇上如霜雪', '簇上盖雪霜'], ['庚寅诗', '田蚕如金价', '田蚕女金价'], ['庚寅卜', '青牛卧陇前', '青年卧陇前'],
      ['癸巳卜', '晚禾宜及早', '晚秋宜及早'], ['乙未诗', '六畜多瘴气', '六畜多瘴难'], ['丁酉诗', '荆扬虚叹息', '荆杨虚叹息'], ['甲辰诗', '桑叶末后贵', '桑弃末后贵'], ['丁未诗', '枯焦在秋后', '枯焦在秋土'], ['己酉诗', '六种宜于早', '六种植于早'],
      ['甲寅卜', '桑柘叶难得', '桑枯叶难得'], ['甲寅卜', '五谷价初高', '五谷兵初高'], ['戊午诗', '扬楚遭淹没', '杨楚遭淹没'], ['庚申诗', '六畜多灾瘴', '六畜多灾障'],
    ];
    const year = (at: string) => 1984 + [...Array(60).keys()].find((i) => gz(1984 + i) === at.slice(0, 2))!;
    for (const [at, now, was] of want) {
      expect(all.filter(([, t]) => t.includes(now)).map(([k, t]) => [k, t.split(now).length - 1]).filter(([k]) => k !== '辛巳诗' /* 本来就有「六畜多瘴气」 */), now).toEqual([[at, 1]]);
      expect(all.filter(([, t]) => t.includes(was) && was !== '六畜多瘴难'), was).toEqual([]);
      expect(m(year(at)).get('用字'), at).toContain(`「${now}」抄本作「${was}」`);
    }
    // 丁丑诗也有「六畜多瘴难」，没改；几部通书说法不一的三处照底本，写明另一种
    expect(m(1997).get('诗')).toContain('六畜多瘴难');
    for (const [at, was, two] of [['庚午卜', '谶候在其年', '识候在其年'], ['甲戌诗', '多种青年草', '多种青牛草'], ['甲申卜', '早枯切须防', '旱枯切须防']]) {
      expect(all.filter(([, t]) => t.includes(was)).map(([k]) => k)).toEqual([at]);
      expect(m(year(at)).get('用字')).toContain(`「${was}」也有通书写作「${two}」。`);
    }
    expect(m(2026).get('用字')).toBeUndefined();
    expect(all.map(([, t]) => t).join('')).not.toMatch(/[\ue000-\uf8ff□'（]/);
    expect(pick(bookYear(2000, tables), '《地母经》').plain).toContain('牲畜受灾');
  });
  it('2026 丙午：地母经与五运六气', () => {
    const y = bookYear(2026, tables);
    expect(pick(y, '《地母经》').get('诗')).toMatch(/^太岁丙午年/); // 与今日页一样转简体（第三轮试用 y1）
    expect(pick(y, '《地母经》').plain).toContain('春夏');
    expect(pick(y, '《黄帝内经·素问》').plain).toMatch(/^按岁运，这一年总体寒气偏重；按司天、在泉，上半年偏热，下半年偏燥。/);
    const q = pick(y, '《黄帝内经·素问》');
    expect(q.title).toBe('丙午年五运六气：水运太过');
    expect(q.get('司天（主上半年）')).toBe('少阴君火');
    expect(q.get('在泉（主下半年）')).toBe('阳明燥金');
  });

  it('1984 甲子土运太过敦阜之纪；1985 乙丑金不及，热胜寒复、灾七宫', () => {
    expect(pick(bookYear(1984, tables), '《黄帝内经·素问》').get('岁运')).toBe('土运太过（太宫，敦阜之纪）');
    expect(pick(bookYear(1985, tables), '《黄帝内经·素问》').get('胜复')).toBe('先有热化之胜，后有寒化之复；灾在七宫（西方）');
  });

  it('六十年都有两本书的结果', () => {
    for (let y = 1984; y < 2044; y++) expect(bookYear(y, tables)).toHaveLength(2);
  });
});

describe('第三轮 P-02 禽星喜忌只留与宜忌有关的句子', () => {
  it('亢金龙值日（2026-12-11）：留「宜壬癸乡」，不出「聋，以鼻闻」', () => {
    const q = pick(bookDay(2026, 12, 11, tables), '《禽星易见》');
    expect(q.title).toBe('值日禽：亢金龙');
    expect(q.get('喜忌')).toBe('喜猛风细雨云雾，宜壬癸乡');
  });
  it('第五轮 I-53、I-55：董公细判的「宜慎」不丢；宿曜经白话不写裁新衣会生病', () => {
    const days = Array.from({ length: 366 }, (_, i) => { const d = new Date(Date.UTC(2026, 0, 1 + i)); return bookDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), tables); });
    const dong = days.map((es) => pick(es, '《董公选择日要览》'));
    for (const x of dong) if (x.lines.some((l) => /细判$/.test(l.label) && /宜慎/.test(l.text))) expect(x.plain).toMatch(/要谨慎/);
    expect(dong.some((x) => /要谨慎/.test(x.plain))).toBe(true);
    for (const es of days) expect(pick(es, '《宿曜经》').plain).not.toMatch(/裁新衣会(生病|遭)/);
  });
});

it('董公细判未明确等级时不推断为慎用', () => {
  const day = pick(bookDay(2026, 5, 17, tables), '《董公选择日要览》');
  expect(day.title).toContain('未标吉凶');
  expect(day.get('辛卯日细判')).toBe('未标吉凶：天德');
  expect(day.plain).toContain('总断为「大吉」，辛卯日的细判没有明确标注吉凶');
  expect(day.plain).not.toContain('要谨慎');
});
