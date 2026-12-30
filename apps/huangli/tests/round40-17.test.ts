/**
 * 第四十批第 17 组：「我家九宫格」的推算（src/domain/wojia.ts）。
 * 八个朝向 × 2027 年十二个节气月（外加正中）逐格对修房动土、文昌位、迎亲方位、本命与流年各自的算法，同一方同一月两处说法不许打架；
 * 每句的原话逐句对 docs/sources/tools/wojia.md 里登记的（那张表记着看过哪一页扫描、录在哪一行）。资料全是虚构的。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { menXiang } from '../src/domain/almanacShared';
import { benming, GONG_FANG } from '../src/domain/benming';
import { bookSays } from '../src/domain/bookNames';
import { BOOKS } from '../src/domain/dianjiBooks';
import { JIAZI, ZHI } from '../src/domain/ganzhi';
import { mainZhi, wenchang } from '../src/domain/wenchang';
import { canDig, changes, digOf, jieMonth, jieMonthOf, monthSay, nextFree, partSay, stepMonth, wojia, type Home, type Wojia } from '../src/domain/wojia';
import { GONG, GONG_DIR, gongOf, gongShans, gradeOf, xiufang } from '../src/domain/xiufang';
import { yingqin } from '../src/domain/yingqin';
import { nextOk } from '../src/ui/dianji/tools/XiufangTool';

/** 大门朝八方 → 坐山（对面）。 */
const DOORS: [string, string][] = [['南', '子'], ['西南', '艮'], ['西', '卯'], ['西北', '巽'], ['北', '午'], ['东北', '坤'], ['东', '酉'], ['东南', '乾']];
const MS = Array.from({ length: 12 }, (_, i) => i + 1);
const at = (w: Wojia, dir: string) => w.cells.find((c) => c.dir === dir)!;
const shorts = (w: Wojia, dir: string) => at(w, dir).says.map((s) => s.short);
/** r17：女，1991 年生（辛未），大门朝南，一个人住。 */
const R17: Home = { shan: '子', people: [{ name: '你', gz: '辛未' }] };

describe('节气月', () => {
  it('2027 年：小寒 1月5日、立春 2月4日换月；立春前算上一年', () => {
    expect(jieMonthOf('2027-01-04')).toEqual({ y: 2026, m: 11, a: '2026-12-07', b: '2027-01-04' });
    expect(jieMonthOf('2027-01-05')).toEqual({ y: 2026, m: 12, a: '2027-01-05', b: '2027-02-03' });
    expect(jieMonthOf('2027-02-04')).toEqual({ y: 2027, m: 1, a: '2027-02-04', b: '2027-03-05' });
    expect(stepMonth({ y: 2026, m: 12 }, 1)).toEqual(jieMonth(2027, 1));
    expect(stepMonth({ y: 2027, m: 1 }, -1)).toEqual(jieMonth(2026, 12));
  });
  it('一个接一个，一天不漏、一天不重', () => {
    for (let k = 0, j = jieMonth(2026, 1); k < 60; k++) {
      const n = stepMonth(j, 1);
      expect(Date.parse(n.a) - Date.parse(j.b)).toBe(864e5);
      expect([jieMonthOf(j.a), jieMonthOf(j.b)]).toEqual([j, j]);
      j = n;
    }
  });
});

describe('和别的几页说得一样', () => {
  it('动工：八个朝向 × 2027 年十二个月 × 八方和正中，都和修房动土方位同一个结论', () => {
    let n = 0;
    for (const [door, shan] of DOORS) for (const m of MS) {
      const w = wojia({ shan }, { y: 2027, m });
      expect(menXiang(shan).dir).toBe(door);
      for (const [i, g] of GONG.entries()) {
        const c = at(w, GONG_DIR[i]), picks = xiufang(2027, `${g}宫`, { m, shan }).picks;
        expect(c.parts.map((p) => p.grade)).toEqual(picks.map((p) => p.grade));
        const ok = picks.filter((p) => canDig(p.grade)).length;
        expect(c.dig).toBe(ok === 3 ? 'ok' : ok ? 'part' : 'no');
        expect(c.says.some((s) => s.key === 'no')).toBe(!ok);
        expect(c.says.some((s) => s.key === 'ok')).toBe(ok === 3);
        n++;
      }
      expect(canDig(xiufang(2027, '中', { m, shan, where: '中' }).zhongGrade!)).toBe(at(w, '正中').dig === 'ok');
      // 修方页「屋里能动的是…边」那一句的算法
      const rows = new Map(xiufang(2027, '坎宫', { m, shan }).rows.flatMap((r) => r.shans.map((s) => [s.shan, gradeOf(s.items)] as const)));
      expect(digOf(w, 'ok')).toEqual(GONG_DIR.filter((_, i) => gongShans(GONG[i]).every((s) => canDig(rows.get(s)!))));
    }
    expect(n).toBe(8 * 12 * 8);
  }, 60000);
  it('「哪个月能动」和修方页「改到…」同一个月；碰上家里人出生年的才往后再找', () => {
    let later = 0;
    for (const g of GONG) for (const m of [1, 4, 7, 10]) {
      const page = nextOk(2027, m, { fang: `${g}宫`, shan: '子', where: '' });
      const mine = nextFree({ shan: '子' }, { y: 2027, m }, g);
      expect([mine?.a, mine?.b]).toEqual([page?.a, page?.b]);
    }
    // 连着九个干支正好各落一宫
    for (const [i, g] of GONG.entries()) for (const gz of JIAZI.slice(0, 9)) {
      const home = { shan: '子', people: [{ name: '你', gz }] };
      const page = nextOk(2027, 1, { fang: `${g}宫`, shan: '子', where: '' }), hers = nextFree(home, { y: 2027, m: 1 }, g);
      if (hers?.a !== page?.a) { later++; expect(at(wojia(home, jieMonthOf(page!.a)), GONG_DIR[i]).ming).toEqual(['你']); }
    }
    expect(later).toBeGreaterThan(0);
  }, 60000);
  it('书桌：十个天干生的，都和文昌位那页同一边；甲年乙年写上另一处', () => {
    for (const gan of '甲乙丙丁戊己庚辛壬癸') {
      const gz = JIAZI.find((x) => x[0] === gan)!, z = mainZhi(wenchang(gz, '2027-03-01'));
      const w = wojia({ shan: '子', people: [{ name: '你', gz }] }, { y: 2027, m: 2 });
      const on = w.cells.filter((c) => c.says.some((s) => s.key === 'desk'));
      expect(on.map((c) => c.gong)).toEqual([gongOf(z.zhi)]);
      expect(on[0].says[0]).toMatchObject({ short: '书桌放这边' });
      expect(/也行/.test(on[0].says[0].why!)).toBe('甲乙'.includes(gan));
    }
  });
  it('婚床：十二个属相的新娘，床头床尾和迎亲方位那页同字；这时不再说平常睡觉头朝哪', () => {
    for (const z of ZHI) {
      const c = yingqin(z, '2027-05-01').chuang, w = wojia({ shan: '子', bride: z }, { y: 2027, m: 4 });
      const on = w.cells.filter((x) => x.says.some((s) => s.key === 'hun'));
      expect(on.map((x) => x.gong)).toEqual([gongOf(c.zuo)]);
      expect(on[0].says.find((s) => s.key === 'hun')!.say).toBe({ 丙: '婚床的床头靠南偏东，床尾朝北偏西。', 庚: '婚床的床头靠西偏南，床尾朝东偏北。', 壬: '婚床的床头靠北偏西，床尾朝南偏东。', 甲: '婚床的床头靠东偏北，床尾朝西偏南。' }[c.zuo]);
      expect(w.cells.some((x) => x.says.some((s) => s.key === 'bed'))).toBe(false);
    }
  });
  it('出生年：六十甲子 × 两年，落在哪一边、挪床是不是好年份，都和本命与流年那页同一个算法', () => {
    const [door, back] = ['离', '坎'];
    for (const gz of JIAZI) for (const y of [2026, 2027]) {
      const b = benming(gz, y, null), w = wojia({ shan: '子', people: [{ name: '你', gz }] }, { y, m: 5 });
      const on = w.cells.filter((c) => c.ming.length);
      expect(on.map((c) => c.gong)).toEqual([b.nianDe]);
      expect(on[0].says.some((s) => s.key === 'ok')).toBe(false);
      const hit = b.zhen.filter((z) => [door, back, '中'].includes(z.gong));
      expect(!!w.move).toBe(hit.length > 0);
      if (w.move) expect(hit.map((z) => [z.name, GONG_FANG[z.gong]])).toContainEqual([w.move.star, w.move.dir]);
      expect(w.yearEnd).toBe(b.to);
    }
  });
  it('孩子只有书桌，不看挪床、出生年落哪边', () => {
    const w = wojia({ shan: '子', people: [{ name: '小宝', gz: '辛未', kid: true }] }, { y: 2027, m: 1 });
    expect(w.move).toBeUndefined();
    expect(w.cells.flatMap((c) => c.ming)).toEqual([]);
    expect(shorts(w, '北')).toContain('书桌放这边');
  });
  it('几个人的：写谁的书桌；同一边的并成一句', () => {
    const w = wojia({ shan: '子', people: [{ name: '你', gz: '辛未' }, { name: '小宝', gz: '辛丑', kid: true }, { name: '小妹', gz: '甲辰', kid: true }] }, { y: 2027, m: 1 });
    expect(shorts(w, '北')[0]).toBe('你、小宝的书桌');
    expect(shorts(w, '东南')[0]).toBe('小妹的书桌');
    expect(at(w, '东南').says[0]).toMatchObject({ say: '小妹的书桌放在屋里东南这一边。挪桌子不动工，哪天都行。', why: '老书说文昌星管读书、考试，方位按出生那年定。《永宁通书》把甲年、乙年生的合在一起说，小妹的放正南也行。' });
  });
});

describe('每一句都有书可查，没有书外的东西', () => {
  /** 家里人、办婚事的都带上，两年各月全过一遍。 */
  const all = DOORS.flatMap(([, shan]) => MS.flatMap((m) => [wojia({ ...R17, shan }, { y: 2026, m }), wojia({ shan, bride: '未' }, { y: 2027, m })]));
  const says = all.flatMap((w) => w.cells.flatMap((c) => c.says));
  const flat = (s: string) => s.replace(/[\s，。、；：！？「」……（）“”]/g, '');
  it('每句带书名、卷次、原话；原话都登记在出处说明里，书名是全站统一的叫法', () => {
    const doc = flat(readFileSync(path.resolve(__dirname, '../../../docs/sources/tools/wojia.md'), 'utf8'));
    const seen = new Set<string>(), names = Object.keys(BOOKS).flatMap(bookSays);
    for (const s of says) {
      expect(s.src.length, s.short).toBeGreaterThan(0);
      for (const x of s.src) {
        expect(names).toContain(x.book);
        expect(x.juan).toBeTruthy();
        const quotes = [...x.text.matchAll(/「([^」]+)」/g)].map((q) => q[1]);
        expect(quotes.length, x.text).toBeGreaterThan(0);
        // 婚床那条是照表写的四行，和迎亲方位的表已经在上面对过
        if (s.key !== 'hun') for (const part of quotes.flatMap((q) => q.split('……')).map(flat).filter(Boolean)) { expect(doc, part).toContain(part); seen.add(part); }
      }
    }
    expect(seen.size).toBeGreaterThan(20);
  });
  it('不写书里没有的摆件，不点吓人的名字，不把打孔挂画说成要避的', () => {
    const lines = says.flatMap((s) => [s.short, s.say, s.why ?? '']).join('\n');
    expect(lines).not.toMatch(/水晶|铜钱|鱼缸|招财|貔貅|葫芦|白虎|小儿|大祸|煞|死|病|灾|凶/);
    expect(says.filter((s) => s.key === 'no').every((s) => s.say.endsWith('平常住着没事，打孔、挂画、装柜子照常做。'))).toBe(true);
  });
  it('一格最多四句，图上每句不超过七个字（几个人名并在一起的除外）', () => {
    for (const w of all) for (const c of w.cells) expect(c.says.length, `${w.a} ${c.dir}`).toBeLessThanOrEqual(4);
    expect(Math.max(...says.map((s) => s.short.length))).toBeLessThanOrEqual(7);
  });
  it('有的格子书上没话说，就空着', () => {
    expect(all.some((w) => w.cells.some((c) => !c.says.length))).toBe(true);
  });
});

describe('大门朝南那户（1991年生，一个人住）两张图', () => {
  const [dec, jan, feb] = ['2026-12-24', '2027-01-20', '2027-02-04'].map((d) => wojia(R17, jieMonthOf(d)));
  it('2027 年 1月5日–2月3日', () => {
    expect(Object.fromEntries(jan.cells.map((c) => [c.dir, c.says.map((s) => s.short)]))).toEqual({
      北: ['书桌放这边', '头别朝这边', '动工避开'], 东北: [], 东: [], 东南: ['上香挂画选这边'], 南: ['动工避开'], 西南: [],
      西: ['睡觉头朝这边', '坐着朝这边', '动工避开'], 西北: ['动工避开'], 正中: ['动工避开'],
    });
    expect(jan.move).toBeUndefined();
    expect(monthSay(jan)).toBe('坐着办事朝西，睡觉头朝西；动工避开北、东、南、西、西北'); // 东：出生年落在这边
    expect(at(jan, '东').mark).toEqual({ short: '动工避开', no: true });
    expect(at(jan, '西南').mark).toEqual({ short: '动工要分着看' });
    expect(changes(dec, jan)).toEqual(['坐着办事：从朝东南换成朝西。', '动工：南开始要避；西南有的地方能动了；东南偏东先别动了。']);
    expect(partSay(at(jan, '西南'))).toBe('正西南、西南偏西能动，西南偏南先别动');
  });
  it('2027 年 2月4日–3月5日：换了坐着朝、睡觉头朝，挪床是好年份', () => {
    expect(Object.fromEntries(feb.cells.map((c) => [c.dir, c.says.map((s) => s.short)]))).toEqual({
      北: ['书桌放这边', '头别朝这边'], 东北: [], 东: ['睡觉头朝这边'], 东南: ['上香挂画选这边', '动工可以'], 南: ['坐着朝这边', '动工避开'], 西南: [],
      西: ['动工避开'], 西北: ['动工避开'], 正中: ['动工避开'],
    });
    expect(feb.move).toEqual({ who: '你', star: '真禄', at: 'back', dir: '正北' });
    expect(feb.yearEnd).toBe('2028-02-03');
    expect(monthSay(feb)).toBe('坐着办事朝南，睡觉头朝东；动工避开南、西南、西、西北，东南可以动');
    expect(changes(jan, feb)).toEqual(['坐着办事：从朝西换成朝南。', '睡觉头：从朝西换成朝东。', '挪床、换床：从这天起是好年份。', '动工：西南开始要避；东南可以动了；北、东这几边，有的地方能动了。']);
  });
  it('什么时候换：坐着朝哪边月月换，睡觉头立春、立秋换，上香挂画三年一换', () => {
    const at12 = MS.map((m) => wojia(R17, { y: 2027, m }));
    expect(at12.map((w) => w.bed).join('')).toBe('东东东东东东西西西西西西');
    expect(at12.map((w) => w.sit)).toEqual(['南', '西南', '北', '西', '西北', '东', '北', '东北', '南', '东', '东南', '西']);
    expect([2025, 2026, 2027, 2028, 2031, 2034].map((y) => wojia(R17, { y, m: 1 }).altar)).toEqual(['东南', '东南', '东南', '西南', '西北', '东北']);
    expect(at(feb, '东南').says[0].why).toContain('2028年立春换到西南');
    expect(at(feb, '东').says[0].why).toBe('到立秋（8月8日）换成朝西。床不好挪的，不用跟着来回搬。');
    expect(at(jan, '西').says[0].why).toBe('到立春（2月4日）换成朝东。床不好挪的，不用跟着来回搬。');
    expect(changes(wojia(R17, { y: 2027, m: 12 }), wojia(R17, { y: 2028, m: 1 }))).toContain('上香、挂画：从东南边换到西南边。');
  });
});
