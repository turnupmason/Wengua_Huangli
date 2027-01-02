/**
 * 第三轮试用（docs/feedback/2026-12-08-第三轮-问题清单.md）选日子、分享、预告的展示修正。只改展示，不改等级。
 */
import { basisOf, eventMonth, eventYear, leafOf, teaserOf, unYearOf } from '../server/almanac';
import { dayFacts, dayHuangHei } from '../server/yuxiaji';
import { isGood, noHourDay, tierOf, type Couple, type EventId, type Zhu } from '../src/domain/almanacShared';
import { bookVote, dayScope, leafTags, plainCaution, plainYxj, plainZonghe, plainXz, tierTrace, titaiNoteShown, xzOwners } from '../src/domain/plain';
import { hoursLine } from '../src/domain/share';
import { wrapRows } from '../src/domain/shareImage';

const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => { const d = new Date(`${from}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });

describe('A-01 黄黑道四处同一个说法（青龙起例）', () => {
  it('撕页、理由、「这一天本身怎么样」、展开列表逐日一致，《玉匣记》口诀不写成黄道吉日／黑道日', () => {
    for (const date of days('2026-12-01', 120)) {
      const dao = dayHuangHei(dayFacts(date)).label;
      // 撕页
      expect(leafOf(date).huangHei, date).toBe(dao);
      const b = basisOf(date, 'banjia');
      // 展开列表：黄黑道一行；建除一行只说《玉匣记》口诀
      const row = b.rows.find((r) => r.k === '黄黑道')!;
      expect(row.tag?.[0], date).toBe(dao);
      expect(b.rows.find((r) => r.k === '建除')!.tag?.[0]).toMatch(/^《玉匣记》建除口诀：/);
      // 「这一天本身怎么样」
      const scope = dayScope(row.tag![0], dayFacts(date).jianchu, []);
      expect(scope, date).toContain(dao === '黄道' ? '是黄道日' : '是黑道日');
      // 理由：综合依据里的黄黑道与撕页同；《玉匣记》判语里的黄黑都标明是口诀
      const j = b.judged!;
      const lines = plainZonghe(j.zonghe!).lines.join('\n');
      // 第六轮回归新发现 7：从源头说「黄道日」；A-02（第五轮）：合看不凶的黑道日说「对这件事不碍事」
      expect(lines, date).toContain(dao === '黄道' ? '这天是黄道日' : /凶/.test(j.zonghe!.base ?? j.zonghe!.tier) ? '这天是黑道日' /* fix16 B3-08：按几部书合看的等级 */ : '虽是黑道日，办这件事不碍事');
      expect(lines).not.toContain(dao === '黄道' ? '黑道日' : '黄道日');
      for (const r of [...j.reasons, ...j.cautions, ...j.ji].map(plainYxj)) {
        expect(r, `${date} ${r}`).not.toMatch(/黄道吉日|是黑道日|又是黄道日/);
        if (/黄道|黑道/.test(r)) expect(r).toContain('《玉匣记》建除口诀');
      }
    }
  });
  it('婚嫁的黑道提醒标明口诀、给出化解办法', () => {
    expect(plainCaution('黑道日：命新人穿黄鞋，解之大吉')).toMatch(/^按《玉匣记》建除口诀，这天算「黑道」.*穿黄鞋/);
  });
});

describe('A-06 标题部数＝「每部书怎么说」列表里说可以、说不宜的部数', () => {
  it('逐日：列表的票（加《玉匣记》）与综合等级用的票相同；同一部书不在两边', () => {
    for (const ev of ['banjia', 'kaiye', 'jiaqu', 'titou', 'dongtu'] as EventId[])
      for (const date of days('2026-12-01', 45)) {
        const b = basisOf(date, ev, ev === 'jiaqu' ? { bride: '卯', groom: '寅' } : undefined);
        const z = b.judged!.zonghe!;
        const votes = b.duizhao!.books.map((x) => bookVote(x, b.duizhao!.books));
        // 1.25.0（F-38）：婚嫁《玉匣记》只因冲害新人、妨夫主月说不宜的，那几条按新人各算，这一票不算说不宜（页面同）
        const yxj = b.judged!.level === '忌' && !z.yes.includes('玉匣记') ? 'no' : 'yes';
        expect(votes.filter((v) => v === 'yes').length + (yxj === 'yes' ? 1 : 0), `${ev} ${date}`).toBe(z.yes.length);
        expect(votes.filter((v) => v === 'no').length + (yxj === 'no' ? 1 : 0), `${ev} ${date}`).toBe(z.no.length);
        expect(z.yes.filter((x) => z.no.includes(x))).toEqual([]);
      }
  });
});

describe('A-05、B-04 等级怎么来的：逐条写降了几等', () => {
  it('能从各书票数加降等、升等推回实际等级（各书有对应名目的事）', () => {
    const zhu: Zhu = { gz: '庚午', nv: '己卯', shan: '子' };
    let n = 0;
    for (const [ev, c] of [['banjia', undefined], ['dongtu', undefined], ['kaiye', undefined], ['jiaqu', { bride: '丑', groom: '寅' }]] as [EventId, Couple | undefined][])
      for (const d of eventMonth('2027-03', ev, c, zhu).days) {
        const t = tierTrace(d);
        expect(t.text.startsWith(`为什么是「${tierOf(d)}」：`)).toBe(true);
        if (t.exact) n++;
      }
    expect(n).toBeGreaterThan(110); // 124 天里绝大多数能逐条推回
  });
  it('「稍有不利」降了等要写出来', () => {
    const d = eventMonth('2027-03', 'banjia', undefined, { gz: '庚午', nv: '乙未' }).days.find((x) => x.zonghe?.xz?.minor.length && isGood(x) === false);
    if (d) expect(tierTrace(d, { owners: xzOwners({ gz: '庚午', nv: '乙未' }) }).text).toMatch(/降一等|最凶|诸事不宜|不宜/);
  });
  // 1.34.0（D-0031）：12-20 本有一条说忌的旧书讲究，冲妻子那句又算一条，两条叠起来降一等；换同样「丈夫三合、妻子被冲」而没有别的讲究的 2027-08-17 戊辰
  it('有相合又有冲妻子：相合照升；1.27.0（D-0023 第 5 点）冲妻子只提醒、不再降（签约 2027-08-17 戊辰：丈夫甲子三合，妻子庚戌被冲）', () => {
    const one = eventMonth('2027-08', 'qiyue', undefined, { gz: '甲子' }).days.find((x) => x.date === '2027-08-17')!;
    const two = eventMonth('2027-08', 'qiyue', undefined, { gz: '甲子', nv: '庚戌' }).days.find((x) => x.date === '2027-08-17')!;
    expect([tierOf(one), tierOf(two)]).toEqual(['次吉', '次吉']); // 各书定「平」；只填丈夫升一等；冲妻子只提醒
    const t = tierTrace(two, { owners: xzOwners({ gz: '甲子', nv: '庚戌' }) });
    expect(t.exact).toBe(true);
    expect(t.text).toMatch(/最多只能算「平」.*升一等成「次吉」/);
    expect(t.text).not.toMatch(/降一等/);
  });
});

describe('B-03 相合、相冲写明是谁', () => {
  it('丈夫、妻子、单身的你', () => {
    const o = xzOwners({ gz: '庚午', nv: '乙丑' });
    expect(plainXz('日支寅与本命午三合', false, false, o)).toBe('这天和丈夫（属马）的生肖三合（三个生肖相配成一组）');
    expect(plainXz('太岁未冲本命丑', false, false, o)).toMatch(/^今年太岁冲妻子（属牛）的生肖/);
    expect(plainXz('本命羊刃日（庚命刃在酉）', false, false, o)).toMatch(/^这天是丈夫出生年的「羊刃」日/);
    expect(plainXz('日支寅与本命午三合', true, false, xzOwners({ gz: '庚午' }, true))).toBe('这天和你（属马）的生肖三合（三个生肖相配成一组）');
  });
});

describe('A-02 撕页标签服从总评', () => {
  it('诸事不宜的黄道日不挂绿色「吉利」；黑道日仍有宜办的事不说「不太吉利」', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '定', ji: ['诸事不宜'], yi: [] })[0]).toEqual({ text: '大事都不宜', good: null } /* 第十一轮 r04-8、r36-8：不宜的日子不再写「黄道日」 */);
    expect(leafTags({ huangHei: '黄道', jianchu: '破', ji: [], yi: [] })[0].good).toBe(false); // 第三十三批：两枚并成「逢破日：大事不宜」一枚
    expect(leafTags({ huangHei: '黑道', jianchu: '定', ji: [], yi: ['搬家入宅'] })[0].good).toBe(null);
    expect(leafTags({ huangHei: '黑道', jianchu: '平' })[0].text).toBe('黑道日：不太吉利');
  });
});

describe('B-24、B-28 剃胎头两句提醒只在相关的日子', () => {
  it('逢丁、逢十五', () => {
    const [ding, shiwu] = ['《选择》说剃胎头「满月即剃」：x', '农历十五两说：x'];
    expect(titaiNoteShown(ding, { ganzhi: '丁卯', lunarLabel: '冬月十一' })).toBe(true);
    expect(titaiNoteShown(ding, { ganzhi: '丙寅', lunarLabel: '冬月十五' })).toBe(false);
    expect(titaiNoteShown(shiwu, { ganzhi: '丙寅', lunarLabel: '冬月十五' })).toBe(true);
    expect(titaiNoteShown(shiwu, { ganzhi: '丙寅', lunarLabel: '冬月十六' })).toBe(false);
  });
});

describe('D-01、D-02 免费预告与会员同一套', () => {
  it('带上「我家」后天数与会员一致', () => {
    const zhu: Zhu = { gz: '甲午', shan: '子' };
    for (const ev of ['banjia', 'dongtu', 'kaiye', 'ruxue'] as EventId[]) {
      // 第二次回归新发现 4（1.27.0 第 14 条）：会员列表不算时段里没有能用时辰的日子，免费天数同一口径
      const good = eventMonth('2027-01', ev, undefined, zhu).days.filter((d) => isGood(d) && !noHourDay(d));
      const t = teaserOf('2027-01', ev, undefined, null, zhu);
      expect(t.top + t.flat, ev).toBe(good.length);
    }
  });
  it('本月 0 天时给出 12 个月里的天数与最近的月份（不给日期）', () => {
    const t = teaserOf('2027-01', 'dongtu', undefined, null, { gz: '甲午', shan: '午' });
    if (t.top + t.flat === 0) {
      expect(t.year).toBeDefined();
      expect(JSON.stringify(t)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    }
  });
});

describe('F-10 整年降级：未降级时的日子只作参考', () => {
  it('年克山家：给出原因与未降级时的等级；实际等级不变', () => {
    // 找一个今年逢年克山家的坐山
    const shan = [...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'].find((s) => eventMonth('2027-03', 'dongtu', undefined, { shan: s }).days.some((d) => d.zonghe?.xz?.minor.some((m) => /今年逢年克/.test(m))));
    expect(shan).toBeDefined();
    const y = eventYear('2027-03', 'dongtu', undefined, { shan });
    expect(y.relief?.why.some((w) => /年克/.test(w))).toBe(true);
    const plain = eventYear('2027-03', 'dongtu');
    for (const r of y.relief!.days.slice(0, 5)) {
      // 实际仍不可办，参考等级只在「不算这一条」时成立
      expect(y.days.some((d) => d.date === r.date)).toBe(false);
      expect(['上吉', '次吉', '平']).toContain(r.tier);
      void plain;
    }
  });
  it('婚嫁：太岁冲新娘那一年（1.40.0 D-0035 F01 起只提醒、不降等，没有「不算这一条」）', () => {
    const c = { bride: '丑', groom: '寅' };
    const ds = eventMonth('2027-03', 'jiaqu', c).days;
    expect(ds.some((x) => x.zonghe!.why.some((w) => /太岁冲新娘/.test(w)))).toBe(false);
    const d = ds.find((x) => x.cautions.some((w) => /太岁冲新娘/.test(w)))!;
    expect(unYearOf(d, 'jiaqu', undefined, c)?.why.some((w) => /太岁冲新娘/.test(w)) ?? false).toBe(false);
  });
});

describe('C、E 分享与时辰', () => {
  const h = (zhi: string, verdict: string, range = '') => ({ zhi, verdict, range: range || zhi }) as never;
  it('分享只放白天时辰；白天没有吉时就直说', () => {
    expect(hoursLine([h('丑', '大吉', '01–03点'), h('巳', '吉', '09–11点'), h('申', '大吉', '15–17点')])).toBe('好时辰：巳时（09–11点，上午）、申时（15–17点，下午）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词
    expect(hoursLine([h('丑', '大吉'), h('卯', '次吉', '05–07点'), h('辰', '次吉', '07–09点')])).toBe('7–21 点的时辰都一般，挑次吉的：辰时（07–09点，早上）'); // 第九轮 RF5（D-0037 追加）：时辰一律带时段词 // 第四轮 C-07：「次吉」也是吉，不说「没有吉时」 // 第八轮第二轮 z2：说法改成「…的时辰都一般，挑次吉的：」。原断言：'7–21 点没有大吉、吉的时辰；也可以：…'
    expect(hoursLine([h('丑', '大吉'), h('辰', '凶')])).toMatch(/^7–21 点没有好时辰；能用的只在时段外：丑时/); // 第六轮 C-08
    // 第六轮 F-62：时段里有不凶的先给；什么都没有直说另挑一天
    expect(hoursLine([h('丑', '大吉'), h('辰', '凶'), h('未', '平', '13–15点')])).toBe('7–21 点没有好时辰；不凶的有未时（13–15点，下午，平）'); // 第九轮 RF5：时段词
    expect(hoursLine([h('丑', '凶'), h('辰', '凶')])).toBe('7–21 点没有好时辰；这段时间的时辰都不太好，日子定了的挑凶得轻的，能改的另挑一天');
  });
  it('分享图折行：标点不落行首，引号书名号不留在行尾', () => {
    const measure = (s: string) => s.length * 10;
    for (const rows of [wrapRows(measure, '名字里有「煞」字，其实是吉星，能化解不吉', 60), wrapRows(measure, '只有《协纪辨方书》说不宜，其余几部没有提到', 70)]) {
      for (const r of rows.slice(1)) expect(r, rows.join('|')).not.toMatch(/^[，。、；：）」》！？]/);
      for (const r of rows.slice(0, -1)) expect(r).not.toMatch(/[「《（]$/);
    }
  });
});
