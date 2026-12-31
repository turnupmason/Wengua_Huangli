/**
 * D-0022（第五轮裁决「按建议执行」）fs 组：撕页说法、室内装修按哪一处、免费试用、分享隐私与签名、二维码与黑道日分享、推算与典籍小改。
 * 等级与规则集不变。
 */
import { describe, expect, it } from 'vitest';
import { eventMonth, handleAlmanacRequest, judgeAs } from '../server/almanac';
import { canonical } from '../server/shareSign';
import { showLabel, tierOf, type EventId } from '../src/domain/almanacShared';
import { blackDay } from '../src/domain/share';
import { markToolTried, toolTried } from '../src/domain/dianji';
import { searchEvents } from '../src/domain/eventSearch';
import { zuoqi } from '../src/domain/zuoqi';
import { defaultPlace, placeAsks, type Jia } from '../src/services/jia';
import { jielingOf, verdictOf } from '../src/ui/common';

const KEY = 'test-key';
const call = (path: string, body: unknown, member = false) =>
  handleAlmanacRequest({ method: 'POST', path, params: new URLSearchParams(), authorization: member ? 'Bearer x' : null, json: async () => body }, { supabaseUrl: '', supabaseAnonKey: '', shareKey: KEY, member: async () => member });

describe('第 7、8 点：撕页结论', () => {
  const xiong = { level: '忌', zonghe: { tier: '凶', no: ['玉匣记'] } } as never;
  it('考试、看病、签约、出行凶日不说「另挑日子」', () => {
    for (const ev of ['qiyue', 'chuxing'] as EventId[]) expect(verdictOf(xiong, ev)).toBe('不宜；日子已定改不了的，挑个好时辰'); expect(verdictOf(xiong, 'kaoshi')).toBe('不宜；日子、钟点都定好的，照常去'); // 几点开考由不得自己挑（盲审六 x55f-Z1）
    // 第七轮 J2：凶日不说「照常去」
    // 第六轮回归 C-11：看病不说挑时辰
    expect(verdictOf(xiong, 'qiuyi')).toBe('不宜，看病听医院安排，急病照常去');
    expect(verdictOf(xiong, 'banjia')).toBe('不宜，另挑日子');
  });
  it('节令当天：会员按逐日结论里的提醒，免费按撕页自己认（清明、冬至、初一十五）', () => {
    expect(jielingOf('saomu', { cautions: ['这天是清明：按节令扫墓、上坟的，照习俗当天办，不必另挑日子；下面的等级是给另外择日办的人看的'] })).toBe('清明');
    expect(jielingOf('jisi', null, { jieqi: '冬至', festival: '', lunarLabel: '十一月初三' })).toBe('冬至');
    expect(jielingOf('qifu', null, { jieqi: '冬至', festival: '', lunarLabel: '十一月初三' })).toBe('');
    expect(jielingOf('qifu', null, { jieqi: '', festival: '', lunarLabel: '十一月十五' })).toBe('农历十五');
    expect(jielingOf('banjia', null, { jieqi: '清明', festival: '', lunarLabel: '三月初一' })).toBe('');
    // 会员的逐日结论没带这句（不是节令），不再按撕页猜
    expect(jielingOf('saomu', { cautions: [] }, { jieqi: '清明', festival: '', lunarLabel: '三月初一' })).toBe('');
  });
});

describe('第 10 点：室内装修可选按哪一处', () => {
  const fam: Jia = { birth: '1985-06-12', shan: '子', places: [{ name: '新房', shan: '午' }] };
  it('有另外的地方就问，默认新房；没有就不问', () => {
    expect(placeAsks(fam, 'zhuangxiu')).toBe(true);
    expect(defaultPlace(fam, 'zhuangxiu')).toBe('新房');
    expect(placeAsks({ ...fam, places: [] }, 'zhuangxiu')).toBe(false);
  });
});

describe('第 30 点：免费试用', () => {
  it('房子朝向配日子走免费试用接口：那一天的依据加那个月最前的五天，不收别的事', async () => {
    const a = await call('/api/almanac/trial', { kind: 'zuoxiang', date: '2027-01-14', event: 'banjia', zhu: { gz: '乙丑', shan: '子' } });
    expect(a.status).toBe(200);
    const b = a.body as { basis: { judged: { date: string } }; month: { days: { date: string }[] } };
    expect(b.basis.judged.date).toBe('2027-01-14');
    expect(b.month.days.length).toBeLessThanOrEqual(5);
    expect((await call('/api/almanac/trial', { kind: 'zuoxiang', date: '2027-01-14', event: 'jiaqu' })).status).toBe(400);
  });
  it('解梦每天免费 3 个（D-0039）：同一个再看不算，三个用完才算用过，记的不是今天就还能用', () => {
    localStorage.clear();
    for (const q of ['梦见蛇', '梦见蛇', '梦见鱼']) markToolTried('jiemeng', q);
    expect(toolTried('jiemeng')).toBe(false);
    markToolTried('jiemeng', '掉牙');
    expect(toolTried('jiemeng')).toBe(true);
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ jiemeng: '2000-01-01' }));
    expect(toolTried('jiemeng')).toBe(false);
    markToolTried('zuoxiang');
    expect(toolTried('zuoxiang')).toBe(false); // D-0038 第 3 条：当天随便改
    localStorage.setItem('huangli.toolTrial', JSON.stringify({ zuoxiang: '2000-01-01' }));
    expect(toolTried('zuoxiang')).toBe(true);
  });
});

describe('第 33 点：分享链接签名', () => {
  const day = eventMonth('2027-01', 'banjia', undefined, { gz: '乙丑', shan: '子' }).days.find((d) => d.date === '2027-01-14')!;
  const link = `e=banjia&m=2027-01&d=2027-01-14&v=${encodeURIComponent(tierOf(day))}&hs=${encodeURIComponent('午')}`;
  it('会员签名，免费核对；改过等级的核对不上', async () => {
    const s = await call('/api/almanac', { kind: 'sign', link, zhu: { gz: '乙丑', shan: '子' } }, true);
    expect(s.status).toBe(200);
    const sig = (s.body as { s: string }).s;
    expect(sig).toMatch(/^[\w-]{22}$/);
    expect(((await call('/api/almanac/verify', { q: `${link}&s=${sig}` })).body as { ok: boolean }).ok).toBe(true);
    // 只是网址里多了不签的参数（m、p）不影响
    expect(((await call('/api/almanac/verify', { q: `${link}&p=x&s=${sig}` })).body as { ok: boolean }).ok).toBe(true);
    const forged = link.replace(/v=[^&]+/, `v=${encodeURIComponent(tierOf(day) === '上吉' ? '凶' : '上吉')}`);
    expect(((await call('/api/almanac/verify', { q: `${forged}&s=${sig}` })).body as { ok: boolean }).ok).toBe(false);
    expect(((await call('/api/almanac/verify', { q: link })).body as { ok: boolean }).ok).toBe(false);
  });
  it('不替人签和服务器判的不一样的等级；不是会员不签；没配密钥不签', async () => {
    const wrong = link.replace(/v=[^&]+/, `v=${encodeURIComponent(tierOf(day) === '上吉' ? '凶' : '上吉')}`);
    expect((await call('/api/almanac', { kind: 'sign', link: wrong, zhu: { gz: '乙丑', shan: '子' } }, true)).status).toBe(409);
    expect((await call('/api/almanac', { kind: 'sign', link }, false)).status).toBe(403);
    const none = await handleAlmanacRequest({ method: 'POST', path: '/api/almanac/verify', params: new URLSearchParams(), authorization: null, json: async () => ({ q: link }) }, { supabaseUrl: '', supabaseAnonKey: '' });
    expect(none.status).toBe(503);
  });
  it('婚嫁：链接里的新人生肖要和算等级用的一致', async () => {
    const couple = { bride: '巳', groom: '辰' };
    const j = judgeAs('jiaqu', '2027-10-17', couple);
    expect(j.date).toBe('2027-10-17');
    const t = tierOf(eventMonth('2027-10', 'jiaqu', couple).days.find((d) => d.date === '2027-10-17')!);
    const l = `e=jiaqu&d=2027-10-17&b=${encodeURIComponent('巳')}&g=${encodeURIComponent('辰')}&v=${encodeURIComponent(t)}`;
    expect((await call('/api/almanac', { kind: 'sign', link: l, couple }, true)).status).toBe(200);
    expect((await call('/api/almanac', { kind: 'sign', link: l.replace(encodeURIComponent('巳'), encodeURIComponent('午')), couple }, true)).status).toBe(409);
    expect(canonical(new URLSearchParams(l))).toContain('b=巳&g=辰');
  });
});

describe('第 34 点：黑道日分享先说宜什么', () => {
  it('有宜说宜，没有宜说平常的事；忌出行时不说出门', () => {
    expect(blackDay(['祭祀拜神', '宴客开席'])).toBe('这天宜祭祀拜神、宴客开席；别的大事最好另挑日子。');
    expect(blackDay([], true)).toBe('这天宜平常干活、买卖；出远门和大事最好另挑日子。');
  });
});

describe('第 39 点：推算、搜索、显示名', () => {
  it('做七加周年、三周年（按农历过世那天）', () => {
    const r = zuoqi('2026-12-08'); // 农历十月廿九
    expect(r.slice(-2).map((x) => x.label)).toEqual(['周年', '三周年']);
    expect(r.at(-2)!.date).toBe('2027-11-27');
    expect(r.at(-2)!.day).toBe(355);
  });
  it('美甲、美容、做脸按「理发剃头」看（《协纪》整容、剃头、整手足甲）', () => {
    for (const q of ['美甲', '美容', '做脸']) {
      const r = searchEvents(q);
      expect(r.hits.map((h) => h.id), q).toEqual(['titou']);
      expect(r.hits[0].note).toContain('整容');
    }
  });
  it('「合寿木开生坟」显示为「做寿材、修生基」，搜新名也找得到', () => {
    expect(showLabel('合寿木开生坟')).toBe('做寿材、修生基');
    // 1.29.0（D-0025 第 17 点）：做寿材、修生基拆成两件
    expect(searchEvents('修生基').hits[0]).toMatchObject({ id: 'shengji', label: '修生基' });
    expect(searchEvents('做寿材').hits[0]).toMatchObject({ id: 'shoumu', label: '做寿材' });
  });
});
