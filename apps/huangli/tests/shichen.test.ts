/** 时辰诸书合看（1.18.0，D-0014，R-YXJ-1H0-001）。日期为实算；估算例子出自 docs/sources/scripts/shichen-heikan/est.py。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BIG_EVENTS, hourGan, maierOf, shichenOf, wubuyu } from '../server/shichen';
import { qiYuan, todayZiliao } from '../server/today-extra';
import { dayFacts } from '../server/yuxiaji';
import { basisOf } from '../server/almanac';
import QIN from '../server/data/B043-qinxing.json';
import XIEJI from '../server/data/B007-p269-305.json';

const docs = (f: string) => readFileSync(resolve('../../docs/sources/data', f), 'utf8');
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const at = (date: string, zhi: string, ...a: Parameters<typeof shichenOf> extends [string, ...infer R] ? R : never) => shichenOf(date, ...a).hours[ZHI.indexOf(zhi)];

it('数据副本与 docs/sources/data 一致', () => {
  expect(readFileSync(resolve('server/data/B013-v7-shijia.json'), 'utf8')).toBe(docs('B013-v7-shijia.json'));
});

describe('估算里的例子', () => {
  it('2026-12-01 己酉日子时：搬家（大事）冲太岁，不吉；今日页只提醒', () => {
    expect(dayFacts('2026-12-01').ganzhi).toBe('己酉');
    const b = at('2026-12-01', '子', 'banjia');
    expect(['凶', '大凶']).toContain(b.verdict);
    expect(b.bad.some((x) => x.startsWith('时冲太岁'))).toBe(true);
    expect(b.bad.some((x) => x.includes('司命只管白天'))).toBe(true);
    const t = todayZiliao('2026-12-01').hours[0];
    expect(t.notes.some((x) => x.startsWith('大事注意：时冲太岁'))).toBe(true);
    expect(['凶', '大凶']).not.toContain(t.verdict);
  });
  it('2026-12-26 甲戌日寅时：四家都说宜，大吉', () => {
    expect(dayFacts('2026-12-26').ganzhi).toBe('甲戌');
    const h = at('2026-12-26', '寅');
    expect(h.yiBy).toEqual(['《协纪》', '《臞仙》', '《鳌头》', '《宗镜》']);
    expect(h.jiBy).toEqual([]);
    expect(h.verdict).toBe('大吉');
  });
  it('2026-12-16 甲子日午时：贵登天门但犯时破、五不遇、冲月建；1.21.0 起时破最多算凶（D-0019 第 4 条），并列两说', () => {
    expect(dayFacts('2026-12-16').ganzhi).toBe('甲子');
    const h = at('2026-12-16', '午');
    expect(h.good[0]).toMatch(/^贵人登天门/);
    expect(h.bad.some((x) => x.startsWith('时破'))).toBe(true);
    expect(h.bad.some((x) => x.startsWith('五不遇'))).toBe(true);
    expect(h.bad.some((x) => x.startsWith('时冲月建'))).toBe(true);
    expect(h.verdict).toBe('凶');
    expect(h.notes.some((x) => x.startsWith('两说') && x.includes('时破最多算凶'))).toBe(true);
  });
});

describe('H3 时冲月建、时冲太岁', () => {
  it('冲太岁：大事算凶，小事只提醒', () => {
    expect(BIG_EVENTS.has('banjia') && !BIG_EVENTS.has('caiyi')).toBe(true);
    for (let i = 0; i < 30; i++) {
      const d = addDays('2026-12-01', i);
      const big = at(d, '子', 'anzang');
      const small = at(d, '子', 'caiyi');
      expect(small.notes.some((x) => x.includes('本事不算大事'))).toBe(true);
      expect(small.bad.some((x) => x.startsWith('时冲太岁'))).toBe(false);
      expect(big.bad.some((x) => x.startsWith('时冲太岁'))).toBe(true);
      expect(big.verdict === '次吉' ? big.good[0].startsWith('贵人登天门') : ['凶', '大凶'].includes(big.verdict)).toBe(true);
    }
  });
  it('冲月建：不论什么事一律算凶（贵登天门除外，改次吉）', () => {
    let n = 0;
    for (let i = 0; i < 60; i++) {
      const d = addDays('2027-01-10', i);
      const cz = ZHI[(ZHI.indexOf(dayFacts(d).monthZhi) + 6) % 12];
      for (const e of [undefined, 'caiyi', 'banjia'] as const) {
        const h = at(d, cz, e);
        expect(h.bad.some((x) => x.startsWith('时冲月建'))).toBe(true);
        expect(h.good.some((x) => x.startsWith('贵人登天门')) ? h.verdict === '次吉' : ['凶', '大凶'].includes(h.verdict)).toBe(true);
        n++;
      }
    }
    expect(n).toBe(180);
  });
});

describe('H4 五不遇一律时干克日干', () => {
  it('与《协纪》卷七五鼠遁所得时辰逐干一致（附表己日漏乙亥时，按推法补）', () => {
    const t = (XIEJI as unknown as Record<string, { rows: Record<string, string[]> }>)['五不遇时'].rows['五鼠遁所得时辰(笔记者推算)'];
    '甲乙丙丁戊己庚辛壬癸'.split('').forEach((g, k) => expect([...ZHI].filter((_, i) => wubuyu(g, i)).join('')).toBe(g === '己' ? '丑亥' : t[k]));
    expect(t[5]).toBe('丑');
    expect(hourGan('甲', 6)).toBe('庚'); // 甲日庚午时
  });
  it('《选择》直时图按时支克日干所列五不遇只作参考，不算进臞仙', () => {
    let seen = 0;
    for (let i = 0; i < 60; i++) {
      const d = addDays('2026-12-01', i);
      shichenOf(d).hours.forEach((h, k) => {
        if (!h.ref.some((x) => x.startsWith('五不遇（《选择》')) || wubuyu(dayFacts(d).gan, k)) return;
        seen++;
        expect(h.bad.some((x) => x.startsWith('五不遇'))).toBe(false);
      });
    }
    expect(seen).toBeGreaterThan(10);
  });
});

it('H5 时建作吉：鳌头列时建为凶也不算忌', () => {
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const d = addDays('2026-12-01', i);
    const f = dayFacts(d);
    const h = at(d, f.zhi);
    if (!wubuyu(f.gan, ZHI.indexOf(f.zhi))) expect(h.good.some((x) => x.startsWith('时建'))).toBe(true);
    if (h.yiBy.includes('《鳌头》')) seen++;
  }
  expect(seen).toBeGreaterThan(5);
});

describe('H7 我家', () => {
  const zhu = { gz: '庚午', shan: '子' };
  it('冲本命、冲坐向封顶凶；吉项升一等', () => {
    const d = '2026-12-08'; // 丙辰日
    const z = at(d, '子', 'banjia', zhu); // 子冲午命
    expect(['凶', '大凶']).toContain(z.verdict);
    expect(z.bad.some((x) => x.startsWith('你家：'))).toBe(true);
    const w = at(d, '午', 'dongtu', { shan: '子' }); // 午时冲子山
    expect(['凶', '大凶']).toContain(w.verdict);
    let up = 0;
    for (let i = 0; i < 31; i++) {
      const dd = addDays('2026-12-01', i);
      const base = shichenOf(dd, 'banjia').hours;
      shichenOf(dd, 'banjia', zhu).hours.forEach((h, k) => {
        const mine = h.good.filter((x) => x.startsWith('你家：') && !x.includes('化解不了'));
        if (!mine.length || h.bad.some((x) => x.startsWith('你家：'))) return;
        const T = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
        const b = T.indexOf(base[k].verdict);
        // 1.23.0（C-09）：犯时破、五不遇、冲月建、大事冲太岁的不升
        const hard = h.bad.some((x) => /^(时破|五不遇|时冲月建|时冲太岁)/.test(x));
        expect(T.indexOf(h.verdict)).toBe(b >= 1 && b <= 3 && !hard ? b - 1 : b);
        if (b >= 1 && b <= 3 && !hard) up++;
      });
    }
    expect(up).toBeGreaterThan(0);
  });
  it('婚嫁、安床：女命埋儿时算凶（《剋择讲义》）', () => {
    expect(maierOf('甲子')).toBe('丑');
    expect(maierOf('乙丑')).toBe('卯');
    expect(maierOf('丙寅')).toBe('申');
    for (let i = 0; i < 10; i++) {
      const d = addDays('2026-12-01', i);
      const j = at(d, '丑', 'jiaqu', { gz: '甲子' });
      expect(['凶', '大凶']).toContain(j.verdict);
      expect(j.bad.some((x) => x.includes('埋儿'))).toBe(true);
      expect(['凶', '大凶']).toContain(at(d, '申', 'anchuang', { nv: '丙寅' }).verdict);
      expect(at(d, '丑', 'kaiye', { gz: '甲子' }).bad.some((x) => x.includes('埋儿'))).toBe(false);
    }
  });
  it('依据接口：时辰盘已合入你家，xzHours 只给时柱', () => {
    const b = basisOf('2026-12-08', 'banjia', undefined, zhu);
    expect(b.xzHours).toHaveLength(12);
    expect(b.xzHours!.every((h) => !h.why.some((w) => /时冲(月建|太岁)/.test(w)))).toBe(true);
    expect(b.hoursNote).toContain('填了「我家」');
  });
});

describe('H8 参考项只列不计', () => {
  it('时禽与《禽星易见》七元时禽表逐格一致（60 日 × 12 时）', () => {
    const T = JSON.parse(docs('B043-shiqin.json')).table as Record<string, Record<string, Record<string, { xiu: string }>>>;
    for (let i = 0; i < 60; i++) {
      const d = addDays('2026-12-01', i);
      const yao = QIN.xiu28.find((x) => x.xiu === dayFacts(d).xiu)!.yao;
      shichenOf(d).hours.forEach((h) => {
        const want = T[String(qiYuan(d))][h.zhi][yao].xiu;
        expect(h.ref.find((x) => x.startsWith('时禽：'))).toMatch(new RegExp(`^时禽：${want}`));
      });
    }
  });
  it('时家紫白：冬至后子午卯酉日子时一白顺行，夏至后九紫逆行', () => {
    const star = (d: string, z: string) => at(d, z).ref.find((x) => x.startsWith('时家紫白：'))!.slice(5, 7);
    const dz = Array.from({ length: 12 }, (_, i) => addDays('2026-12-23', i)).find((d) => '子午卯酉'.includes(dayFacts(d).zhi))!;
    expect([star(dz, '子'), star(dz, '丑')]).toEqual(['一白', '二黑']);
    const xz = Array.from({ length: 12 }, (_, i) => addDays('2027-06-25', i)).find((d) => '子午卯酉'.includes(dayFacts(d).zhi))!;
    expect([star(xz, '子'), star(xz, '丑')]).toEqual(['九紫', '八白']);
  });
});

it('给用户看的文字不出现内部计算用语', () => {
  for (let i = 0; i < 31; i++) {
    const d = addDays('2026-12-01', i);
    for (const e of [undefined, 'banjia', 'jiaqu'] as const) {
      const s = shichenOf(d, e, e === 'jiaqu' ? { gz: '甲子' } : undefined);
      const text = JSON.stringify([s.hours, s.sections, s.note]);
      for (const w of ['票', '规则集', '版本', '计票']) expect(text).not.toContain(w);
    }
  }
});

it('《选择》原书注不带录文的存疑记号 [?]（六十日都查）', () => {
  for (let i = 0; i < 60; i++) expect(JSON.stringify(shichenOf(addDays('2026-12-01', i)).hours)).not.toContain('[?]');
});
