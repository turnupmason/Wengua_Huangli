/** 盲审第三轮丧事、上坟、立碑（t09m 阴宅择日师、t10f 婆婆过世、t11m 父亲过世立碑）改过的几处。资料都是虚构的。 */
process.env.TZ = 'Asia/Shanghai';
import { died, searchEvents } from '../src/domain/eventSearch';
import { dedupeLines, noCandWhy, proXz, siZhuClash, type Commission } from '../src/domain/pro';
import { eventMonth, teaserOf, yearCount } from '../server/almanac';
import { xiangSay } from '../src/domain/familyDays';
import { leftSay } from '../src/domain/countdown';
import { comingDates, keepDates, readKept } from '../src/services/picked';
import { homeNow } from '../src/services/digest';
import { keepSheet } from '../src/ui/ProView';
import { farOff, urgentRank } from '../src/ui/common';
import { monthSaid } from '../src/ui/PickView';
import { see, setup } from './one-voice/kit';

beforeAll(async () => { vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); await setup(); });
const at = (d: string) => vi.setSystemTime(new Date(`${d}+08:00`));
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); at('2026-12-30T10:00:00'); });
const now = () => new Date('2026-12-30T10:00:00+08:00');

describe('选日子认口语里的过世（t10f）', () => {
  it.each(['婆婆死了', '老人死了', '我爸死了', '奶奶昨天死了', '爷爷走了', '外公昨晚走了', '姥姥没了', '家里有人走了', '亲人去世', '咽气了'])('%s：带去丧事，不出喜事', (q) => {
    if (q !== '亲人去世') expect(died(q), q).toBe(true); // 正经说法本来就搜得到
    const ids = searchEvents(q, now()).hits.map((h) => h.id);
    expect(ids.some((x) => ['chubin', 'rulian', 'anzang'].includes(x)), ids.join()).toBe(true);
    expect(ids).not.toContain('jiaqu');
  });
  it.each(['累死了', '花死了', '手机没了', '老板走了', '客人走了', '热死了', '妈妈走了亲戚', '老妈累死了', '钱没了', '电脑死机'])('%s：不当丧事', (q) => {
    expect(died(q), q).toBe(false);
    expect(searchEvents(q, now()).hits.map((h) => h.id).filter((x) => ['chubin', 'rulian', 'anzang'].includes(x))).toEqual([]);
  });
});

describe('替客户出的丧事（t09m-H1、H2）', () => {
  const sheet = (id: string, client: string, death: string, home = false) => ({ id, type: 'sangshi', client, death, home, office: '某某堂', master: '某师傅', items: ['anzang'], choices: {}, print: {}, finals: [{ version: 1, at: '2026-12-30T02:00:00Z', client, office: '某某堂', items: [{ itemId: 'anzang', label: '安葬', date: '2027-01-11', hour: '' }], print: {} }] }) as unknown as Commission;
  it('两家的做七各存各的，写明是哪家；取消一家不动另一家', () => {
    keepSheet(sheet('a', '周府', '2026-12-25'), true);
    keepSheet(sheet('b', '张府', '2026-12-28'), true);
    const names = () => comingDates('').map((x) => `${x.name}`);
    expect(names().filter((x) => /头七/.test(x)).sort()).toEqual(['周府：头七', '张府：头七'].sort());
    expect(readKept().zuoqi ?? []).toEqual([]);
    keepDates('pro:a', []);
    expect(names().some((x) => x.startsWith('周府'))).toBe(false);
    expect(names().some((x) => x === '张府：头七')).toBe(true);
  });
  it('客人的不当我家的：不劝先不理发、不叫上香；自家的照旧', () => {
    keepSheet(sheet('a', '周府', '2026-12-25'), true);
    const h = homeNow('2026-12-30');
    expect(!!h.sad?.('2026-12-31')).toBe(false);
    expect(h.days.filter((x) => x.sang)).toEqual([]);
    localStorage.clear();
    keepSheet(sheet('c', '', '2026-12-25', true));
    expect(readKept().zuoqi?.some((x) => x.name === '头七')).toBe(true);
    expect(!!homeNow('2026-12-30').sad?.('2026-12-31')).toBe(true);
  });
});

describe('回翻上个月，最近能用的是同一天（t09m-H3）', () => {
  it.each(['anzang', 'rulian', 'chubin'] as const)('%s', (ev) => {
    for (const today of ['2026-12-30', '2027-02-27']) {
      const m = today.slice(0, 7), near = yearCount(m, ev, undefined, today, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, today).near!;
      const m2 = near.date.slice(0, 7), page = teaserOf(m2, ev, undefined, m2 === m ? today : null, undefined, undefined, false, today);
      expect(page.best?.date, `${ev} ${today}`).toBe(near.date);
    }
  });
});

describe('日课单的几句话（t09m）', () => {
  it('虚宿值日那句降等的原因留在核对单上，歌诀那句让开', () => {
    const got = dedupeLines([['✕', '值日的虚宿，老说法不吉'], ['·', '这天虚宿值日（「太阳」四宿之一），安葬古书说忌，降一等'], ['✕', '值日的牛宿，老说法不吉']]);
    expect(got.map(([, x]) => x)).toEqual(['这天虚宿值日（「太阳」四宿之一），安葬古书说忌，降一等', '值日的牛宿，老说法不吉']);
  });
  it('甲山：换年后犯什么说出来；立春前几天没犯不影响说那一年', () => {
    const day = (date: string, tier = '凶', minor: string[] = []) => ({ date, zonghe: { tier, why: [], xz: { veto: [], minor, good: [], notes: [], cls: '葬事' } } }) as never;
    const o = { type: 'sangshi', grave: true, shan: '甲', later: '2028-04-17', nextDown: { year: 2027, why: ['房子坐向（甲山）今年逢阴府太岁（丁未年）', '房子坐向（甲山）今年逢年克山家（丁未年）'] } } as const;
    const a = noCandWhy([day('2026-12-31'), day('2027-01-02')], '2026-12-30', { ...o, nextDown: { ...o.nextDown, why: [...o.nextDown.why] } });
    expect(a).toContain('2027年（立春起）坟又逢阴府太岁、年克山家');
    expect(a).not.toContain('可以再往后看');
    const yr = ['房子坐向（甲山）今年逢年克山家（丁未年）'];
    const b = noCandWhy([day('2027-02-02'), ...Array.from({ length: 20 }, (_, k) => day(`2027-03-${String(k + 1).padStart(2, '0')}`, '凶', yr))], '2026-12-30', { type: 'sangshi', grave: true, shan: '甲', later: '2028-04-17' });
    expect(b).toContain('丁未年犯年克山家');
    expect(b).not.toContain('诸书合看');
  });
  it('断句：年克、四柱', () => {
    expect(proXz('房子坐向（子山）今年逢年克山家（丁未年）', { type: 'sangshi', grave: true, shan: '子', date: '2027-08-01' })).toContain('丁未年犯年克山家');
    expect('子丑寅卯辰巳午未申酉戌亥'.split('').map((z) => siZhuClash('2027-01-05', `${z}时`)).join()).not.toMatch(/[年月日时][巳申][年月日时][巳申]合中带刑/);
  });
  it('一年半以后的不说「离今天近」', () => {
    expect(farOff('2028-04-17')).toBe(true);
    expect(farOff('2027-01-11')).toBe(false);
    expect(urgentRank.text({ date: '2028-04-17', level: '吉', zonghe: { tier: '平' } } as never)).toMatch(/^这段日子里最早能用的一天/);
  });
});

describe('上坟、立碑（t11m）', () => {
  it('上香的钟点和坟的朝向相冲，两句合成一句说', () => {
    expect(xiangSay('11–13 点')).not.toMatch(/避开/);
  });
  it('立碑和五七撞在一天，不写「今天是立碑」', () => {
    expect(leftSay('立碑、父亲五七', 0, true)).toBe('今天立碑，也是父亲五七');
    expect(leftSay('父亲五七', 0, true)).toBe('今天是父亲五七');
    expect(leftSay('立碑', 1, true)).toBe('明天立碑');
  });
  it('寒食那天的单日提醒不当成整个月的话', () => {
    expect(monthSaid(eventMonth('2027-04', 'saomu').days).join()).not.toMatch(/^这天|，这天/);
  });
  it('清明当天：立碑页给亲戚的那句和图对得上；扫墓的「寅日」不挡', async () => {
    at('2027-04-05T08:30:00');
    const p = await see('#/pick?e=libei&m=2027-04&d=2027-04-05', { member: true, tag: 'sang立碑' });
    expect(p.txt).toMatch(/「立碑」：照习俗立碑、修坟就好；另外择日的算「凶」/);
    expect(p.txt).toMatch(/寅日不宜祭祀[^原]*（清明照习俗祭拜，不论这条）/);
    expect(p.txt).not.toMatch(/暂厝|丧事不能等/);
  }, 60000);
});
