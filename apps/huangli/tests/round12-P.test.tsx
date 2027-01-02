/** 30 天验收「选日子」（D-0042，编号见 liu30 台账）。整页照用户原样打开，只看屏上露出来的字。 */
process.env.TZ = 'Asia/Shanghai';
import { answerFree, eventMonth } from '../server/almanac';
import { movedSay } from '../src/domain/decisive';
import { caFederal, caProvince, holidayLine, holidayOf, holidayShort, isGuessYear } from '../src/domain/holidays';
import { cardRows, rowSay, type CardOpts } from '../src/domain/pickCard';
import { againstPrefer, rankMonth } from '../src/domain/rank';
import { aheadDay } from '../src/services/ahead';
import type { fetchTeaser, Teaser } from '../src/services/api';
import { holidayDefault } from '../src/services/holidayRegion';
import type { Jia } from '../src/services/jia';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
const ME = (birth: string) => ({ single: true, birth, name: '我' }) as Jia;
/** 屏上露出来的字，月历图例不算。 */
const face = async (hash: string, o: Parameters<typeof see>[1] = {}) => (await see(hash, o)).face.join('\n').replace(/^上吉最好.*$/m, '');
const now = (d: string) => new Date(`${d}T02:00:00Z`);
const teaser = (q: Record<string, string>, d = '2026-12-23') => answerFree('/api/almanac/teaser', new URLSearchParams(q), now(d)).body as Teaser;
const cardOf = (e: string, d = '2026-12-23') => { const q = { e, m: d.slice(0, 7), from: d }, t = teaser({ ...q, scope: 'now' }, d); return t.top ? t : { ...t, year: teaser({ ...q, scope: 'year' }, d).year }; };
const opts: CardOpts = { month: '2026-12', today: '2026-12-23', weekend: (d) => new Date(`${d}T12:00:00Z`).getUTCDay() % 6 === 0 };

describe('结论卡', () => {
  it('好日子在 45 天以外，跟着给「等不及的」一天，带钟点（L06-1、L06-3、r16-3）', () => {
    const rows = cardRows(cardOf('kaiye'), opts), w = rows[1];
    expect([rows[0].day.date, w.pre, w.day.date, w.day.tier]).toEqual(['2027-04-05', '等不及的：', '2027-01-11', '平']);
    expect(rowSay(w, opts)).toMatch(/最近能办的，不好不坏/);
    expect(w.day.hour ?? w.day.late).toMatch(/\d+–\d+ 点/);
    // 好日子不远的不加
    expect(cardRows(cardOf('titou'), opts).some((r) => r.pre === '等不及的：')).toBe(false);
  });
  it('搜「回老家」来的，年前那天排第一（r03-7）', () => {
    const rows = cardRows(cardOf('chuxing'), { ...opts, home: true });
    expect(rows[0].day.date < '2027-02-06').toBe(true);
    expect(rows[0].tags[0]).toBe('年前最好的一天');
  });
});

it('填生日后等级变了，只有小不利的写明低一级；看病不写凶（r16-9、r10-6）', () => {
  expect(movedSay('平', '凶', '老书算小不利')).toBe('这天从「平」变成「凶」：老书算小不利，比「平」低一级就是「凶」');
  expect(movedSay('上吉', '凶', '和你的生肖相冲')).toBe('这天从「上吉」变成「凶」：和你的生肖相冲');
  expect(movedSay('平', '凶', '老书算小不利', 'qiuyi')).not.toMatch(/凶/);
});

it('推荐看病的日子，免费和会员同一天（r10-3）', () => {
  for (let i = 0; i < 24; i++) {
    const m = `${2027 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
    for (const gz of [undefined, '癸酉']) {
      const free = teaser({ e: 'qiuyi', m, from: `${m}-01`, scope: 'now', ...(gz ? { gz } : {}) }, `${m}-01`).best;
      expect(rankMonth(eventMonth(m, 'qiuyi', undefined, gz ? { gz } : undefined).days as never, true, againstPrefer).best[0]?.date, m).toBe(free?.date);
    }
  }
});

describe('整页', () => {
  const fixed = (e: string, d: string, n?: string) => ({ 'huangli.picked.v1': { [e]: [d] }, ...(n ? { 'huangli.picked.info.v1': { [`${e}|${d}`]: { n } } } : {}) });
  it('定了的日子：先说已定、几点好，不说凶、不劝换；会员同样（L06-2、r14-1）', async () => {
    for (const member of [false, true]) {
      const t = await face('#/pick?e=kaiye&m=2027-02&d=2027-02-20', { member, ls: fixed('kaiye', '2027-02-20') });
      expect(t).toMatch(/已定\s*2月20日/);
      expect(t).toMatch(/钟点挑/);
      expect(t).not.toMatch(/换到|另挑日子|不宜/);
    }
    const l = await face('#/pick?e=jiaqu&m=2027-02&d=2027-02-14', { ls: { ...fixed('jiaqu', '2027-02-14', '领证'), 'huangli.lingzheng': true } });
    expect(l).toMatch(/领证已定/);
    expect(l).toMatch(/领证是登记手续，照常去/);
    expect(l).not.toMatch(/凶|换到|接亲/);
  }, 60_000);
  it('没定的凶日也能定，给钟点（r16-5）', async () => {
    const t = await face('#/pick?e=banjia&m=2027-01&d=2027-01-03');
    expect(t).toMatch(/日子改不了的，就定这天，钟点挑/);
    expect(t).toMatch(/就定这天/);
  }, 60_000);
  it('看病：点哪天都先说照常去，不出凶、受死，不拿别天的话来放（r10-2、r10-4、r10-11）', async () => {
    for (const [d, jia] of [['2027-01-18', ME('1993-07-19')], ['2027-01-19', ME('1993-07-19')], ['2027-01-20', ME('1993-07-19')], ['2027-01-30', undefined]] as const) {
      const t = await face(`#/pick?e=qiuyi&m=2027-01&d=${d}`, { jia });
      expect(t, d).toMatch(/看病、手术听医院安排，照常去/);
      expect(t, d).not.toMatch(/受死|大凶|这天凶|：凶/);
      expect(t, d).not.toMatch(/1月2日[^\n]*部书/);
    }
  }, 60_000);
  it('推荐看病的那天有书说忌的，不写「最好」（r10-3）', async () => {
    // 1.43.0 换例：1 月 2 日成了凶，换二月（推 26 日，有书说忌的次吉）
    const t = await face('#/pick?e=qiuyi&m=2027-02', { jia: ME('1993-07-19') });
    expect(t).toMatch(/2月26日（周五） 次吉\n这天可以去，[\s\S]*说忌的是/); // 几部宜几部忌收在上面那张卡里，依据里直接说是哪几部
    expect(t).not.toMatch(/最好的一天|所以更好/);
  }, 60_000);
  it('会员的看病、考试：也不比前后几天、不写最好、不出凶字（L01-6、r10-2、r10-4）', async () => {
    const q = await face('#/pick?e=qiuyi&m=2027-01&d=2027-01-19', { jia: ME('1993-07-19'), member: true });
    expect(q).toMatch(/1月19日（周二）：看病、手术听医院安排，照常去/);
    expect(q.replace('选一件，看哪天最好、几点办。', '') /* 选事那一行，收起来以后屏上不见 */).not.toMatch(/更好的是|最好|受死|大凶|「凶」|最该避开/);
    const k = await face('#/pick?e=kaoshi&m=2027-01', { member: true });
    expect(k).not.toMatch(/1月最好|最合适的一天|相对好的是/);
  }, 60_000);
  it('考试：不推哪天，请人记下来；今日页「接着看」也一样（L01-6）', async () => {
    const t = await face('#/pick?e=kaoshi&m=2027-01');
    expect(t).toMatch(/哪天考？[\s\S]*填上就替你倒数，加到日历，前一晚会响/);
    expect(t).not.toMatch(/凶|没吉时/);
    expect(t.match(/日子是定的/g)).toHaveLength(1); // 同一句原来说三到五遍
    expect(t).not.toMatch(/次吉|最近的好日子/);
    expect(await face('#/today', { ls: { 'huangli.last.v1': 'kaoshi' } })).toMatch(/哪天考？记下来/);
  }, 60_000);
  it('正月初八开业：老店和新店分两句（L06-4）', async () => {
    const t = await face('#/pick?e=kaiye&m=2027-02&d=2027-02-13');
    expect(t).toMatch(/老店年后开门，照习俗开工就好/);
    expect(t).toMatch(/新店头一次开张看这里：这天大凶/);
    expect(t).toMatch(/新店挑\d/);
  }, 60_000);
});

it('接着看领证：只推上班日，没过之前不变（r14-2）', async () => {
  localStorage.clear();
  localStorage.setItem('huangli.couple', JSON.stringify({ bride: '巳', groom: '辰' }));
  localStorage.setItem('huangli.lingzheng', 'true');
  localStorage.setItem('huangli.holiday', '"cn"');
  const jia = { birth: '2000-06-18', self: '男', nvBirth: '2001-09-09', engaged: true, name: '我家' } as Jia;
  const got = new Set<string>();
  for (const d of ['2026-12-23', '2026-12-29', '2027-01-05', '2027-01-31', '2027-02-01', '2027-02-20', '2027-02-26']) {
    const ask = (async (m, e, from, c, z, _p, _d, scope, wd) => teaser({ m, e, from, b: c!.bride!, g: c!.groom!, bg: c!.brideGz ?? '', gg: c!.groomGz ?? '', ...(z?.gz ? { gz: z.gz } : {}), ...(z?.nv ? { nv: z.nv } : {}), scope: scope!, wd: wd! }, d)) as typeof fetchTeaser;
    got.add(JSON.stringify(await aheadDay(d, 'jiaqu', jia, d, ask)));
  }
  expect([...got]).toEqual(['{"d":"2027-02-26","t":"次吉"}']);
  localStorage.clear();
});

describe('加拿大安省、卑诗省假日（L06-9）', () => {
  it('卑诗照省政府公布的 2026、2027 年逐日表；安省 9 天', () => {
    expect(caProvince(2026, 'ca-bc').map(([d]) => d.slice(5))).toEqual(['01-01', '02-16', '04-03', '05-18', '07-01', '08-03', '09-07', '09-30', '10-12', '11-11', '12-25']);
    expect(caProvince(2027, 'ca-bc').map(([d]) => d.slice(5))).toEqual(['01-01', '02-15', '03-26', '05-24', '07-01', '08-02', '09-06', '09-30', '10-11', '11-11', '12-25']);
    expect(caProvince(2027, 'ca-on').map(([d]) => d.slice(5))).toEqual(['01-01', '02-15', '03-26', '05-24', '07-01', '09-06', '10-11', '12-25', '12-26']);
    expect(holidayLine(holidayOf('2027-02-15', 'ca-on')!, 'ca-on')).toBe('家庭日，放假');
    expect(holidayOf('2027-02-15', 'ca')).toBeNull();
    expect(caFederal(2027)).toHaveLength(10);
    expect(isGuessYear(2030, 'ca-on')).toBe(false);
    for (const p of ['ca-on', 'ca-bc'] as const) for (const [, n] of caProvince(2027, p)) expect(holidayShort({ name: n }).length).toBeLessThanOrEqual(3);
  });
  it('多伦多默认安省、温哥华默认卑诗；选过「加拿大联邦」的照旧', () => {
    localStorage.clear();
    const real = Intl.DateTimeFormat.prototype.resolvedOptions;
    const zone = (timeZone: string) => vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(function (this: Intl.DateTimeFormat) { return { ...real.call(this), timeZone }; });
    for (const [z, want] of [['America/Toronto', 'ca-on'], ['America/Vancouver', 'ca-bc'], ['America/Edmonton', 'ca']]) { const s = zone(z); expect(holidayDefault()).toBe(want); s.mockRestore(); }
    localStorage.setItem('huangli.holiday', '"ca"');
    const s = zone('America/Toronto'); expect(holidayDefault()).toBe('ca'); s.mockRestore();
    localStorage.clear();
  });
});
