/**
 * 1.23.0（R-YXJ-1M0-001，D-0020 创始人 2026-12-08「按建议执行」）：第三轮裁决改规则 13 条，逐条正反例。
 */
import { answerMember, basisOf, eventMonth, eventYear } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { shichenOf } from '../server/shichen';
import { coupleChecks, dayFacts, jieInHours, nvShiJi, oldMonthFacts } from '../server/yuxiaji';
import { zongheOf } from '../server/zonghe';
import { judge } from '../server/yuxiaji';
import { TIERS, isGood, tierOf, type AlmanacJudgedData } from '../src/domain/almanacShared';
import { plainXz } from '../src/domain/plain';
import { chongNewlywed, hourSpan } from '../src/domain/pro';
import { compareWith, rankMonth } from '../src/domain/rank';
import { hourSay } from '../src/domain/hourSay';

const H = ['大吉', '吉', '次吉', '平', '凶', '大凶'];
const days = (mo: string) => Array.from({ length: new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5), 0)).getUTCDate() }, (_, i) => `${mo}-${String(i + 1).padStart(2, '0')}`);

describe('B-05 为谁办：按孩子的出生年看', () => {
  it('剃胎头传孩子的生年干支：冲孩子生肖的日子不选，理由说孩子的称呼', () => {
    const kid = { gz: '丙午' }; // 2026 年生
    const ds = eventMonth('2027-01', 'titai', undefined, kid).days;
    const hit = ds.find((d) => dayFacts(d.date).zhi === '子')!; // 子冲午
    expect(hit.zonghe!.xz!.veto.some((v) => v.includes('冲事主本命午'))).toBe(true);
    expect(['凶', '大凶']).toContain(hit.zonghe!.tier);
    expect(plainXz(hit.zonghe!.xz!.veto[0], false, false, { 丙: '小宝', 午: '小宝', 事主: '小宝' })).toContain('小宝');
  });
});

describe('B-07 只有在房子（店、坟）里办的事才按朝向排时辰', () => {
  it('剃胎头、入学不看朝向；搬家、开业、动土、安葬看', () => {
    const zhu = { gz: '庚午', shan: '子' };
    const d = '2026-12-08';
    for (const e of ['titou', 'yanke', 'ruxue', 'qiuyi'] as const) expect(shichenOf(d, e, zhu).hours.some((h) => h.bad.some((x) => x.includes('冲房子坐向'))), e).toBe(false);
    for (const e of ['banjia', 'kaiye', 'dongtu', 'anchuang'] as const) expect(shichenOf(d, e, zhu).hours.find((h) => h.zhi === '午')!.bad.some((x) => x.includes('冲房子坐向')), e).toBe(true);
  });
});

describe('B-29 剃胎头初五、三十不宜；理发剃头不变；剃头理由白话', () => {
  it('初五、三十最多算凶，写明《玉匣记》专讲胎头', () => {
    let n = 0;
    for (const mo of ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06']) {
      const a = eventMonth(mo, 'titai').days;
      const b = eventMonth(mo, 'titou').days;
      a.forEach((d, i) => {
        const ld = dayFacts(d.date).lunarDay;
        if (ld !== 5 && ld !== 30) return expect(tierOf(d)).toBe(tierOf(b[i]));
        n++;
        expect(['凶', '大凶']).toContain(tierOf(d));
        expect(d.level).toBe('忌');
        expect(d.ji[0]).toMatch(/^(初五日剃胎头，主儿黑|三十日剃胎头，主儿夭)/);
        expect(d.zonghe!.why.at(-1)).toContain('不宜剃胎头');
      });
    }
    expect(n).toBeGreaterThan(6);
  });
  it('理由白话：初五「有吃有喝」、十六「进财」', () => {
    const f5 = days('2027-03').find((d) => dayFacts(d).lunarDay === 5)!;
    const f16 = days('2027-03').find((d) => dayFacts(d).lunarDay === 16)!;
    expect(judge('titou', f5).reasons[0]).toBe('农历初五剃头：有吃有喝');
    expect(judge('titou', f16).reasons[0]).toBe('农历十六剃头：进财');
  });
});

describe('C-06、C-08 婚嫁时辰两位新人都看', () => {
  const couple = { bride: '子', groom: '午' };
  it('冲新郎（只填生肖也看）最多算凶；与新人生肖相害降一等', () => {
    let hai = 0;
    for (const d of days('2027-05')) {
      const hs = shichenOf(d, 'jiaqu', undefined, couple).hours;
      const base = shichenOf(d, 'jiaqu').hours;
      const zi = hs.find((h) => h.zhi === '子')!; // 子冲午（新郎）
      expect(['凶', '大凶']).toContain(zi.verdict);
      expect(zi.bad).toContain('你家：子时冲新郎的生肖（属马）');
      const wu = hs.find((h) => h.zhi === '午')!; // 午冲子（新娘）
      expect(wu.bad).toContain('你家：午时冲新娘的生肖（属鼠）');
      // 未与子（新娘）六害、丑与午（新郎）六害：降一等，到凶为止
      for (const z of ['未', '丑']) {
        const k = '子丑寅卯辰巳午未申酉戌亥'.indexOf(z);
        expect(hs[k].bad.some((x) => /^你家：.时与新[郎娘]的生肖相害/.test(x))).toBe(true);
        const b = H.indexOf(base[k].verdict);
        expect(H.indexOf(hs[k].verdict)).toBe(b < 4 ? b + 1 : b);
        hai++;
      }
    }
    expect(hai).toBeGreaterThan(0);
    expect(hourSay(shichenOf('2027-05-10', 'jiaqu', undefined, couple).hours[0])).toContain('和新郎（属马）的生肖相冲');
  });
  it('填了新娘生年：新娘那条冲不重复写', () => {
    const b = basisOf('2027-05-10', 'jiaqu', { ...couple, brideGz: '甲子' });
    const wu = b.hours!.find((h) => h.zhi === '午')!;
    expect(wu.bad.filter((x) => x.includes('冲本命子') || x.includes('冲新娘'))).toHaveLength(1);
  });
});

describe('C-07 六十女「时辰勿取」接进时辰盘', () => {
  it('婚嫁、安床：年月日差一字凑全的那一支时辰最多算凶', () => {
    let n = 0;
    for (const mo of ['2027-03', '2027-04', '2027-05'])
      for (const d of days(mo)) {
        const shi = nvShiJi(dayFacts(d), '甲子');
        if (!shi.length) continue;
        for (const e of ['jiaqu', 'anchuang'] as const) {
          const hs = e === 'jiaqu' ? shichenOf(d, e, { gz: '甲子' }, { bride: '子', groom: '寅', brideGz: '甲子' }).hours : shichenOf(d, e, { nv: '甲子' }).hours;
          for (const s of shi) {
            const h = hs.find((x) => x.zhi === s.zhi)!;
            expect(['凶', '大凶'], `${e} ${d} ${s.zhi}`).toContain(h.verdict);
            expect(h.bad.some((x) => x.includes(`六十女「${s.name}」`))).toBe(true);
            n++;
          }
        }
      }
    expect(n).toBeGreaterThan(0);
    expect(plainXz('女命甲子年生，丑时：六十女「孤辰寡宿」年月日已有两字，时辰勿取丑时（《剋择讲义》）')).toBe('丑时：古书按女方的出生年说，这个时辰不宜（《剋择讲义》），避开即可');
  });
  it('与提醒同一条件：年月日已有两字、差一字', () => {
    const f = { yearZhi: '午', monthZhi: '寅', zhi: '卯' };
    // 甲子女孤辰寡宿「寅戌」：已有寅、差戌
    expect(nvShiJi(f, '甲子')).toContainEqual({ zhi: '戌', name: '孤辰寡宿', have: '寅' }); // 第四轮 C-22：写明已有哪一字
  });
});

describe('C-09 犯时破、五不遇、冲月建、大事冲太岁的时辰，「我家」不再升等', () => {
  it('2026-12 搬家：这类时辰有你家吉项也不升', () => {
    let n = 0;
    for (const d of days('2026-12')) {
      const base = shichenOf(d, 'banjia').hours;
      shichenOf(d, 'banjia', { gz: '庚午' }).hours.forEach((h, k) => {
        const mine = h.good.some((x) => x.startsWith('你家：') && !x.includes('化解不了'));
        const hard = h.bad.some((x) => /^(时破|五不遇|时冲月建|时冲太岁)/.test(x));
        if (!mine || !hard || h.bad.some((x) => x.startsWith('你家：'))) return;
        expect(H.indexOf(h.verdict), `${d} ${h.zhi}`).toBeGreaterThanOrEqual(H.indexOf(base[k].verdict));
        n++;
      });
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe('C-10 命重的事时辰也看另一方', () => {
  it('搬家：冲妻子的时辰最多算凶；单身不看', () => {
    const d = '2027-04-10';
    const two = shichenOf(d, 'banjia', { gz: '庚午', nv: '庚申' }).hours.find((h) => h.zhi === '寅')!; // 寅冲申
    expect(['凶', '大凶']).toContain(two.verdict);
    expect(two.bad).toContain('你家：时支寅冲本命申');
    const one = shichenOf(d, 'banjia', { gz: '庚午' }).hours.find((h) => h.zhi === '寅')!;
    expect(one.bad.some((x) => x.includes('冲本命申'))).toBe(false);
    // 安床以女主人为主，另一方是丈夫：子冲午
    const ac = shichenOf(d, 'anchuang', { gz: '庚午', nv: '庚申' }).hours.find((h) => h.zhi === '子')!;
    expect(ac.bad).toContain('你家：时支子冲本命午');
  });
});

describe('F-06 没有公婆、女方父母在的勾选', () => {
  it('勾了不再因妨翁姑、妨父母降一等；妨夫主、妨本身照旧', () => {
    // 女属鼠：妨翁姑二、八月，妨父母三、九月
    const f2 = dayFacts('2027-03-20'); // 卯月（二月）
    const f3 = dayFacts('2027-04-20'); // 辰月（三月）
    const c = { bride: '子', groom: '寅' };
    expect(coupleChecks(f2, c).minor.some((x) => x.includes('公婆'))).toBe(true);
    expect(coupleChecks(f2, { ...c, noWengGu: true }).minor.some((x) => x.includes('公婆'))).toBe(false);
    expect(coupleChecks(f3, c).minor.some((x) => x.includes('新娘的父母'))).toBe(true);
    expect(coupleChecks(f3, { ...c, noFumu: true }).minor.some((x) => x.includes('新娘的父母'))).toBe(false);
    expect(coupleChecks(f3, { ...c, noWengGu: true }).minor.some((x) => x.includes('新娘的父母'))).toBe(true);
  });
  it('接口只认 true；勾了的整月等级只会变好', () => {
    expect(answerMember({ kind: 'event', month: '2027-03', event: 'jiaqu', couple: { bride: '子', groom: '寅', noWengGu: 'yes' } }).status).toBe(400);
    // 女属鼠、男属龙：2027 年不是婚凶年、太岁不冲；酉月（9/8 起）妨翁姑
    // 1.34.0（D-0031）：原用卯月 2027-03，那几天另有说忌的旧书讲究叠到降一等，勾不勾都落在凶，换同样妨翁姑的酉月（9/11 平→次吉）
    const a = eventMonth('2027-09', 'jiaqu', { bride: '子', groom: '辰' }).days;
    const b = eventMonth('2027-09', 'jiaqu', { bride: '子', groom: '辰', noWengGu: true }).days;
    let better = 0;
    a.forEach((d, i) => {
      expect(TIERS.indexOf(tierOf(b[i]))).toBeLessThanOrEqual(TIERS.indexOf(tierOf(d)));
      if (tierOf(b[i]) !== tierOf(d)) better++;
    });
    expect(better).toBeGreaterThan(0);
  });
  it('全年视图：婚嫁降等参考只列周末，写明犯了哪一条，等级不变', () => {
    const y = eventYear('2027-01', 'jiaqu', { bride: '子', groom: '午' });
    expect(y.downOne?.length).toBeGreaterThan(0);
    for (const d of y.downOne!) {
      expect([0, 6]).toContain(new Date(`${d.date}T12:00:00Z`).getUTCDay());
      expect(isGood({ level: '吉', zonghe: { tier: d.tier } } as AlmanacJudgedData)).toBe(true);
      expect(d.why.length).toBeGreaterThan(0);
      expect(y.days.some((x) => x.date === d.date)).toBe(false);
    }
  });
});

describe('F-34 婚嫁日课纳采、安床避新人生肖', () => {
  it('冲新郎或新娘生肖的日子不列；别的用事不受影响', () => {
    const c = { bride: '酉', groom: '寅' };
    expect(chongNewlywed('nacai', '丁卯', c)).toBe(true); // 卯冲酉（u2 的 2/17）
    expect(chongNewlywed('anchuang', '甲申', c)).toBe(true); // 申冲寅
    expect(chongNewlywed('nacai', '丁丑', c)).toBe(false);
    expect(chongNewlywed('jiaqu', '丁卯', c)).toBe(false); // 嫁娶另由服务器判
    expect(chongNewlywed('nacai', '丁卯', null)).toBe(false);
  });
});

describe('G-28 安葬同一等级里《永吉》本山本月列入的排前', () => {
  const d = (date: string, tier: '上吉' | '次吉', key: number[]) => ({ date, level: '吉', zonghe: { tier, key, yes: [], no: [], dengdi: null, why: [] }, reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '' }) as unknown as AlmanacJudgedData;
  it('同级列入的在前、不跨等级；最吉跟着变', () => {
    const a = d('2027-03-06', '上吉', [0, 5]); // m2：未列，原排第一
    const b = d('2027-03-24', '上吉', [0, 3]); // 列入
    const c = d('2027-03-10', '次吉', [0, 9]); // 列入，但低一级
    const listed = new Set(['2027-03-24', '2027-03-10']);
    const prefer = { of: (x: AlmanacJudgedData) => (listed.has(x.date) ? 1 : 0), loss: '《永吉通书》本山本月没有列入' };
    expect([a, b, c].sort(compareWith(prefer)).map((x) => x.date)).toEqual(['2027-03-24', '2027-03-06', '2027-03-10']);
    expect([a, b, c].sort(compareWith()).map((x) => x.date)).toEqual(['2027-03-06', '2027-03-24', '2027-03-10']);
    const r = rankMonth([a, b, c], true, prefer);
    expect(r.best.map((x) => x.date)).toEqual(['2027-03-24']);
    expect(r.behind[0]).toEqual({ date: '2027-03-06', why: '同为上吉，但《永吉通书》本山本月没有列入' });
  });
});

describe('O-01 交节日交节前的时辰按旧月重判（日子仍全天按新月）', () => {
  it('交节时刻与旧月历法', () => {
    expect(jieInHours('2027-03-06')).toMatchObject({ name: '惊蛰', clock: '北京时间 3:40', min: 220 }); // 03:39:33 按秒四舍五入（第四轮 O-01）
    expect(jieInHours('2027-03-07')).toBeNull();
    const f = dayFacts('2027-03-06');
    const o = oldMonthFacts(f, '惊蛰');
    expect([f.monthZhi, o.monthZhi, o.monthNo, o.jianchu]).toEqual(['卯', '寅', 1, '破']); // 寅月申日为破
    // 立春前还属上一年
    const lc = dayFacts('2027-02-04');
    expect(oldMonthFacts(lc, '立春').yearGanzhi).toBe('丙午');
  });
  it('m2 的例子：2027-03-06 子丑寅时在交惊蛰前，按寅月这天是月破，最多算凶；交节后的不受影响', () => {
    const hs = shichenOf('2027-03-06', 'anzang', { fen: '午' }).hours;
    for (const z of ['子', '丑', '寅']) {
      const h = hs.find((x) => x.zhi === z)!;
      expect(['凶', '大凶']).toContain(h.verdict);
      expect(h.bad.some((x) => x.startsWith('交节前：'))).toBe(true);
    }
    expect(hs.find((x) => x.zhi === '卯')!.bad.some((x) => x.startsWith('交节前'))).toBe(false);
    // 日子等级不变（D-0006），候选卡写一句
    const j = eventMonth('2027-03', 'anzang', undefined, { fen: '午' }).days.find((d) => d.date === '2027-03-06')!;
    expect(isGood(j)).toBe(true);
    expect(j.cautions.some((c) => /^北京时间 3:40 交惊蛰，5–19 点办的都在交节以后，不受影响$/.test(c))).toBe(true);
  });
  it('时冲月建按旧月看：2026-12-07 10:52 交大雪，巳时（9–11 点）一部分在节前，冲亥月', () => {
    const si = shichenOf('2026-12-07').hours.find((h) => h.zhi === '巳')!;
    expect(si.bad.some((x) => x.startsWith('时冲月建（巳时冲亥月'))).toBe(true);
    expect(si.notes.some((x) => x.startsWith('交节注意：巳时有一部分'))).toBe(true);
    // 不是交节日照旧
    expect(shichenOf('2026-12-08').hours.some((h) => h.notes.some((x) => x.startsWith('交节注意')))).toBe(false);
  });
  it('子时写清公历起讫', () => {
    expect(hourSpan('子', '23–01点', '2027-03-06').span).toBe('3月5日 23 点到 3月6日 1 点'); // 2026-12-19 钟点统一：原断言「3月5日23点到3月6日1点」
    expect(hourSpan('子', '23–01点', '2027-01-01').span).toBe('12月31日 23 点到 1月1日 1 点'); // 2026-12-19 钟点统一：原断言「12月31日23点到1月1日1点」
  });
});

describe('H-04① 动土、修造这类以房子为主的事，没填房子不因本人生肖升等', () => {
  it('只填生年：山重类不比不填好；填了坐山的照旧可升', () => {
    let upShan = 0;
    for (const date of ['2027-03', '2027-04', '2027-05', '2027-06'].flatMap(days)) {
      const f = dayFacts(date);
      for (const e of ['dongtu', 'xiuzao'] as const) {
        const lv = judge(e, date).level;
        const none = zongheOf(date, e, lv, f).tier;
        const ming = zongheOf(date, e, lv, f, duizhaoOf(date, e, f), { gz: '庚午' }).tier;
        expect(TIERS.indexOf(ming), `${e} ${date}`).toBeGreaterThanOrEqual(TIERS.indexOf(none));
        for (const shan of '子卯午酉')
          if (TIERS.indexOf(zongheOf(date, e, lv, f, duizhaoOf(date, e, f), { shan }).tier) < TIERS.indexOf(none)) upShan++;
      }
    }
    expect(upShan).toBeGreaterThan(0);
  });
});

describe('G-29 往亡日（维持）：《协纪》那一票已因往亡投忌', () => {
  it('2026-12-26 入宅：协纪凶神有往亡，所忌有移徙，票为忌', () => {
    const xj = duizhaoOf('2026-12-26', 'banjia').books.find((b) => b.id === 'xieji')!;
    expect(xj.xiongshen).toContain('往亡');
    expect(xj.verdict).toBe('忌');
    expect(xj.hits).toContain('移徙');
    expect(eventMonth('2026-12', 'banjia').days.find((d) => d.date === '2026-12-26')!.zonghe!.no).toContain('协纪辨方书');
  });
});
