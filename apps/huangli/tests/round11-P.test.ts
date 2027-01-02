/** 第十一轮 P 组（选日子）：免费最好那天的逐书依据、出行年前年后、往后 12 个月另取。 */
import { answerFree, answerMember, eventYear, handleAlmanacRequest, teaserOf, yearCount, basisOf, eventMonth } from '../server/almanac';
import { bookNos, bookRows, bookShare, bookTally } from '../src/domain/booksSay';
import { searchEvents } from '../src/domain/eventSearch';
import { shareText } from '../src/domain/share';
import { sameDays } from '../src/ui/AlsoEvents';
import { EVENT_LIST, NO_YXJ, isGood, noHourDay, tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';

const NOW = new Date('2026-12-22T12:00:00Z');
const ask = (q: string) => answerFree('/api/almanac/teaser', new URLSearchParams(q), NOW);

describe('D-0038 第 2 条：免费最好的一天，每部书怎么说', () => {
  it('依据只给最好那一天，整份答复里没有第二个日期的依据', () => {
    for (const e of ['banjia', 'kaiye', 'qiyue', 'zhuangxiu', 'yanke'] as EventId[]) for (const m of ['2027-01', '2027-03']) {
      const t = teaserOf(m, e, undefined, '2026-12-22');
      if (!t.best) continue;
      const b = t.best.books!;
      expect(b.duizhao.ganzhi, `${m} ${e}`).toBe(basisOf(t.best.date, e).duizhao!.ganzhi);
      const { best, ...rest } = t;
      expect(JSON.stringify(rest)).not.toMatch(/duizhao|reasons|judged|hits/);
      expect(JSON.stringify(b)).not.toMatch(/\d{4}-\d\d-\d\d|hours|verdictHours|"xz"/);
      expect(best!.date).toMatch(/^\d{4}-\d\d-\d\d$/);
    }
  });
  it('没登录要别的日期的依据：预告不认日期，会员接口不答', async () => {
    const a = ask('m=2027-01&e=banjia&from=2026-12-22');
    const b = ask('m=2027-01&e=banjia&from=2026-12-22&d=2027-01-05&date=2027-01-05');
    expect(b.body).toEqual(a.body);
    expect(ask('m=2027-01&e=qiyue&from=2027-01-05').status).toBe(400); // 搬家放开了：装修开工两个月后再搬（N24-A）
    for (const kind of ['basis', 'event', 'year']) {
      const r = await handleAlmanacRequest({ method: 'POST', path: '/api/almanac', params: new URLSearchParams(), authorization: null, json: async () => ({ kind, date: '2027-01-05', month: '2027-01', event: 'banjia' }) }, { supabaseUrl: 'https://none.test', supabaseAnonKey: 'x' });
      expect([401, 403]).toContain(r.status);
      expect(JSON.stringify(r.body)).not.toMatch(/duizhao|zonghe/);
    }
  });
  it('介绍页、专题页用的 scope=month 不带依据', () => {
    expect(JSON.stringify(ask('m=2027-01&e=banjia&from=2026-12-22&scope=month').body)).not.toMatch(/books|duizhao/);
  });
  it('几部书的数和逐部列的、和判等级的票数对得上；说忌的都写出说了什么', () => {
    for (const { id: e, label } of EVENT_LIST) for (const d of ['2027-03-05', '2027-03-18']) {
      const b = basisOf(d, e, e === 'jiaqu' ? { bride: '寅', groom: '子' } : undefined);
      const rows = bookRows(b.duizhao!, b.judged!, e, label);
      const n = (s: string) => rows.filter((r) => r.says === s).length;
      const say = bookTally(rows);
      expect(rows.length, say).toBe(new Set(rows.map((r) => r.name)).size);
      expect(n('yes') + n('no') + n('mute') + n('same')).toBe(rows.length);
      const kz = rows.find((r) => r.name === '《剋择讲义》')!;
      const z = b.judged!.zonghe!;
      expect(n('yes'), `${e} ${d}`).toBe(z.yes.length);
      expect(n('no') - (kz.says === 'no' ? 1 : 0), `${e} ${d}`).toBe(z.no.length);
      expect(rows.filter((r) => r.says === 'no' && !r.what), `${e} ${d}`).toEqual([]);
      expect(!!bookNos(rows)).toBe(n('no') > 0);
      expect(say + bookNos(rows)).not.toMatch(/最准|undefined|算进(?!去)|卷[一二三四五六七八九十]/);
      if (NO_YXJ.has(e)) expect(rows[0].says).toBe('mute');
    }
  });
});

describe('D-0038 第 4 条（p36-3）：出行含春节的月份', () => {
  it('年前、年后各给一天，和会员列表同一挑法', () => {
    const t = teaserOf('2027-02', 'chuxing', undefined, '2026-12-22');
    expect(t.spring!.after!.date > '2027-02-06').toBe(true);
    const before = eventMonth('2027-02', 'chuxing').days.filter((d) => d.date < '2027-02-06' && isGood(d) && !noHourDay(d));
    if (before.length) expect(before.map((d) => d.date)).toContain(t.spring!.before!.date);
    else expect(t.spring!.before).toBeNull();
    // 春节在一月的年份
    const u = teaserOf('2028-01', 'chuxing', undefined, '2026-12-22');
    expect(u.spring!.before!.date < '2028-01-26').toBe(true);
  });
  it('没有春节的月份、别的事不给', () => {
    expect(teaserOf('2027-03', 'chuxing').spring).toBeUndefined();
    expect(teaserOf('2027-02', 'banjia').spring).toBeUndefined();
  });
});

describe('p35-11：先回本月，往后 12 个月另取', () => {
  it('now ＋ year 合起来和旧的一次给全一样', () => {
    for (const [m, e] of [['2026-12', 'kaoshi'], ['2026-12', 'kaiye'], ['2027-01', 'dongtu'], ['2027-01', 'banjia']]) {
      const q = `m=${m}&e=${e}&from=2026-12-22&tzn=America%2FLos_Angeles`;
      const full = ask(q).body as { year?: object };
      // 第十一轮（D-0039）：没有好日子的原因、相对好的一天、可考虑的几天、结论卡第一行（lead）和更早的次一等（near）只在 now 里另给；每部书怎么说只跟一天
      const { none: _n, least: _l, days: _d, lead, near: _s, ...now } = ask(`${q}&scope=now`).body as { top: number; flat: number; year?: object; none?: string; least?: object; days?: object; lead?: { date: string; books?: object }; near?: object; best?: { date: string; books?: object } };
      if (lead) expect([lead.books, now.best!.books].filter(Boolean)).toHaveLength(1);
      expect(now.year).toBeUndefined();
      expect({ ...now, ...(now.top + now.flat ? {} : { year: ((y) => { const { lead: _y, ...rest } = y; return rest; })((ask(`${q}&scope=year`).body as { year: { lead?: object } }).year) }) }).toEqual(full);
    }
  });
  it('快算的 12 个月和全年列表逐日一致（等级、有没有能用的时辰）', () => {
    const zhu = { gz: '甲午', nv: '丙申', shan: '子' };
    for (const [e, c, z] of [['kaiye'], ['dongtu', undefined, zhu], ['jiaqu', { bride: '寅', groom: '子' }], ['anzang']] as [EventId, { bride: string; groom: string }?, typeof zhu?][]) {
      const yd = eventYear('2026-12', e, c, z).days.filter((d) => d.date >= '2026-12-22' && !noHourDay(d));
      const flat = yd.filter((d) => tierOf(d) === '平');
      expect(yearCount('2026-12', e, c, '2026-12-22', z), e).toMatchObject({ top: yd.length - flat.length, flat: flat.length, first: yd[0]?.date.slice(0, 7) ?? null, firstTop: yd.find((d) => tierOf(d) !== '平')?.date.slice(0, 7) ?? null, near: expect.any(Object) }); // 第十轮复测 p15-N3：另给最近那天，专门在 round10b-P 核
    }
  });
});

describe('p09-8：再加一件', () => {
  const d = (date: string, tier: string, cautions: string[] = []) => ({ date, level: '次吉', cautions, zonghe: { tier } }) as never;
  it('都能办的在前，先比最差的那一件；没有都能办的，给最接近的一天', () => {
    const a = [d('2027-01-01', '上吉'), d('2027-01-02', '次吉'), d('2027-01-03', '上吉')];
    const b = [d('2027-01-01', '平'), d('2027-01-02', '次吉'), d('2027-01-03', '凶')];
    expect(sameDays([a, b]).map((x) => [x.date, x.ok])).toEqual([['2027-01-02', true], ['2027-01-01', true], ['2027-01-03', false]]);
    expect(sameDays([[a[2]], [b[2]]])[0]).toMatchObject({ date: '2027-01-03', ok: false });
    expect(sameDays([a, []])).toEqual([]);
  });
  it('每件的等级和单独看那一件时一样', () => {
    const days = (event: string) => (answerMember({ kind: 'event', month: '2027-01', event }).body as { days: AlmanacJudgedData[] }).days;
    const [x, y] = [days('banjia'), days('anchuang')];
    for (const r of sameDays([x, y])) expect(r.days.map(tierOf)).toEqual([x, y].map((l) => tierOf(l.find((k) => k.date === r.date)!)));
  });
});

describe('D-0038 第五节：坏日子给出路', () => {
  it('分享文字：坏日子带最近的好日子，几部说宜、说忌和页面同一个数', () => {
    const b = answerMember({ kind: 'basis', date: '2027-01-13', event: 'banjia' }).body as { judged: AlmanacJudgedData; duizhao: never };
    const books = bookShare(bookRows(b.duizhao, b.judged, 'banjia', '搬家入宅'));
    const t = shareText({ date: '2027-01-13', eventLabel: '搬家入宅', ev: 'banjia', judged: b.judged, books, out: '本月最好的一天是1月23日（周六），上吉' });
    expect(t).toContain('本月最好的一天是1月23日（周六），上吉。');
    expect(t).toContain('古书里 2 部说宜、4 部说忌、1 部没提');
    expect(t).not.toMatch(/3 部古书说不宜/);
  });
});

describe('D-0038 第 12 条：搜索里指向不放的推算，一处滤掉', () => {
  const H = ['xiaoliuren', 'zhanyan', 'jiemeng'];
  it('滤掉后没有这几项的链接，也不叫人去看不存在的地方；不传名单时不变', () => {
    for (const q of ['梦见蛇', '解梦', '财位', '打麻将', '量子力学', '眼跳', '小六壬', '掐指一算']) {
      const r = searchEvents(q, new Date('2026-12-22T12:00:00'), H);
      expect(JSON.stringify([r.link, r.more])).not.toMatch(/xiaoliuren|zhanyan|jiemeng/);
      if (!r.hits.length) expect(r.link ?? r.none).toBeTruthy();
      expect(r.none ?? '').not.toMatch(/到推算里看|下面两处/);
    }
    expect(searchEvents('梦见蛇').link?.href).toContain('jiemeng');
  });
});
