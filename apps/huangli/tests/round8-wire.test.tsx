/**
 * 第八轮收尾接线组（wire）：规则组 A 在服务器与 src/domain 新加的函数、字段，前端接上。
 * 汇总 docs/feedback/2026-12-18-第八轮-汇总.md：F10（R5-2）、F19（R13-4）、T4.3、R8、R14、R4、F16、X8-2、R10、R7-3、D15-7。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { eventMonth, leafOf, handleAlmanacRequest } from '../server/almanac';
import { shichenOf } from '../server/shichen';
import { guiyueDay, isGood, type AlmanacJudgedData, type Couple } from '../src/domain/almanacShared';
import { noRec } from '../src/domain/hourSay';
import { bestWhy, partnerPrefer, rankMonth } from '../src/domain/rank';
import { taishenPrefer, youshenPreg } from '../src/domain/taishen';
import { chongNamedLine, famFor, joinParen, nearOrder, newCommission } from '../src/domain/pro';
import { expecting, jiaDue, type Jia } from '../src/services/jia';
import { RankCard, mineWhysFor } from '../src/ui/common';
import { sortCautions } from '../src/ui/ProView';
import { PickView } from '../src/ui/PickView';

const days = (m: string, ev: Parameters<typeof eventMonth>[1], ...a: unknown[]) => (eventMonth as (...x: unknown[]) => { days: AlmanacJudgedData[] })(m, ev, ...a).days;

describe('1. F10（n3-B3）：合伙人正冲同级排后，排后的理由点名是哪位', () => {
  it('rankMonth 带 partnerPrefer：开业 2027-01 的 1/29（戊申，正冲甲寅年生的老陈）排后，理由写「正冲合伙人老陈（属虎）」', () => {
    const r = rankMonth(days('2027-01', 'kaiye'), true, partnerPrefer('老陈', '甲寅'));
    expect(r.best[0].date).not.toBe('2027-01-29');
    expect(r.behind.find((b) => b.date === '2027-01-29')?.why).toBe('同为平，但这天正冲合伙人老陈（属虎），同级排在后面');
  });
  it('合伙人没起称呼的不写成「合伙人合伙人」', () => {
    expect(String(partnerPrefer('合伙人', '甲寅').loss)).toMatch(/^这天正冲合伙人（属虎）/);
  });
  describe('选日子页接上', () => {
    beforeEach(() => {
      localStorage.clear();
      localStorage.setItem('huangli.holiday', '');
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', places: [{ name: '阿峰的店', shan: '子', shop: true, partner: { name: '老陈', year: 1974 } }] }] }));
      history.replaceState(null, '', '#/pick?e=kaiye&m=2027-01');
    });
    afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
    it('开业 2027-01：「另外几天」里 1/29 写明正冲合伙人老陈（原来只写「正冲合伙人」不点名）', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-12-18T00:00:00Z'));
      vi.stubGlobal('fetch', async (u: string, init?: RequestInit) => {
        const url = new URL(u, 'http://test');
        const res = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
        return new Response(JSON.stringify(res.body), { status: res.status });
      });
      const r = render(<PickView initial={{ event: 'kaiye', month: '2027-01', date: null, bride: '', groom: '' }} entitlement="member" onRetryEntitlement={() => {}} onRoute={() => {}} />);
      await waitFor(() => expect([...r.container.querySelectorAll('.alm-rank-behind')].map((x) => x.textContent).join()).toContain('正冲合伙人老陈（属虎）'), { timeout: 20000 });
      expect(r.container.querySelector('.alm-rank .is-best button b')?.textContent).not.toContain('1月29日');
    }, 40000);
  });
});

describe('2. F19（z15-B1）：日课单推荐时辰和选日子同一个判法 noRec（刑、破、害新人都不推荐）', () => {
  it('男丙子女戊寅 2028-02-21 嫁娶：和新郎相破的酉时也不推荐（原来 ProView 只认相刑、相害）', () => {
    const c: Couple = { bride: '寅', groom: '子', brideGz: '戊寅', groomGz: '丙子' };
    const hs = shichenOf('2028-02-21', 'jiaqu', undefined, c).hours;
    const you = hs.find((h) => h.zhi === '酉')!;
    const oldHurt = [...(you.bad ?? []), ...(you.notes ?? [])].some((x) => /时与新[郎娘](?:的生肖)?相[刑害]/.test(x));
    expect(oldHurt).toBe(false);
    expect(noRec(you)).toBe(true);
  });
  it('日课单的时辰只在 proHours 分，那里用 noRec（源码）：不再自带只认刑、害的正则', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    expect(pro).toContain('hourKinds(data?.hours ?? [], data?.judged?.cautions, event)');
    expect(readFileSync(resolve('src/domain/proHours.ts'), 'utf8')).toContain('=> noRec(h) ||'); // 第九轮 J8（z15-B2）：婚嫁日课纳采、安床另把刑破害新人的不推荐
    expect(pro).not.toMatch(/时与新\[郎娘\]\(\?:的生肖\)\?相\[刑害\]/);
  });
});

describe('3. T4.3（z3-T1）：竖造一条理由不再连说四次升降', () => {
  it('我家庚午、坐巽，竖造 2027-06-03：好的一句、不好的一句，结果只在卡头说一次', () => {
    const d = days('2027-06', 'xiuzao', undefined, { gz: '庚午', shan: '巽' }).find((x) => x.date === '2027-06-03')!;
    const s = bestWhy(d);
    expect(s).toMatch(/^「平」：/);
    expect(s).toMatch(/虽然和我家很合/); // 第十轮 z7-N1：好的、不好的合成一句结论
    expect(s).not.toMatch(/好的：/);
    expect(s).not.toMatch(/所以[升降]了一等|^.*[升降]一等：/);
    expect(s).not.toContain('最后是');
  });
  it('只有一升一降的照旧分步写（第八轮 R13-2 k14 的写法不动）', () => {
    for (const d of days('2027-03', 'dinghun', undefined, { gz: '乙亥', nv: '丁丑' }).filter(isGood)) {
      const s = bestWhy(d);
      if ((s.match(/[升降]一等：/g) ?? []).length) expect(s).not.toContain('好的：');
    }
  });
});

describe('4. R8（n2、w10、x8）：鬼月的日子不叫「最吉」「本月最好」', () => {
  it('搬家 2027-08 排第一的是农历七月的一天：卡头写「可考虑」，不写「最吉」「最好」', () => {
    const rank = rankMonth(days('2027-08', 'banjia'));
    expect(guiyueDay(rank.best[0].cautions)).toBe(true);
    const r = render(<RankCard rank={rank} label="搬家入宅" scope="本月" onPick={() => {}} />);
    const head = r.container.querySelector('.is-best .alm-rank-head')!.textContent!;
    expect(head).toMatch(/^可考虑/);
    expect(head).toContain('正逢农历七月');
    expect(head).not.toMatch(/最吉|本月最好/);
  });
  it('不是鬼月的照旧', () => {
    const rank = rankMonth(days('2027-09', 'banjia'));
    const r = render(<RankCard rank={rank} label="搬家入宅" scope="本月" onPick={() => {}} />);
    expect(r.container.querySelector('.is-best .alm-rank-head i')!.textContent).toMatch(/^(最吉|本月最好|相对好一点)：$/); // 第九轮 J5：冒号并进标签
  });
});

describe('5. R14（k23-B2）：今日页「按你家」不太合适的原因按事取', () => {
  it('庚午 2026-12-18：出行远行取不到寿木、生坟的理由；合寿木自己的理由照取', () => {
    const l = leafOf('2026-12-18', { gz: '庚午', nv: '庚午' });
    expect(mineWhysFor(l, ['出行远行'])).toEqual([]);
    expect(mineWhysFor(l, ['合寿木']).join('')).toMatch(/寿命建破/);
  });
});

describe('6. R4（u2、x13、w8）：家有孕妇、预产期', () => {
  const jia = (due: string): Jia => ({ pregnant: true, kids: [{ name: '', birth: due }] }) as Jia;
  it('过了预产期的日子不按孕妇算；预产期以前照算；没填预产期照勾选算', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-18T04:00:00Z'));
    try {
      expect(jiaDue(jia('2027-05-20'))).toBe('2027-05-20');
      expect(expecting(jia('2027-05-20'), '2027-10-18')).toBe(false);
      expect(expecting(jia('2027-05-20'), '2027-05-20')).toBe(true);
      expect(expecting({ pregnant: true } as Jia, '2027-10-18')).toBe(true);
      expect(expecting({} as Jia, '2027-01-01')).toBe(false);
    } finally { vi.useRealTimers(); }
  });
  it('胎神排序：过了预产期的日子不再排后', () => {
    const p = taishenPrefer('anchuang', '2027-05-20');
    const d = { lunarLabel: '腊月初一', ganzhi: '癸巳' };
    expect(p.of({ ...d, date: '2027-01-08' })).toBeLessThan(2);
    expect(p.of({ ...d, date: '2027-12-29' })).toBe(2);
  });
  it('安床日游神一句：服务器不再给，页面只在日游神在屋里的日子补（癸巳到戊申）', () => {
    expect(days('2027-01', 'anchuang').some((d) => d.cautions.some((c) => c.startsWith('家有孕妇的留意')))).toBe(false);
    expect(youshenPreg('癸巳', 'anchuang')).toMatch(/^家有孕妇的留意：这天日游神在屋里/);
    expect(youshenPreg('壬辰', 'anchuang')).toBe('');
    expect(youshenPreg('癸巳', 'anzao')).toBe('');
  });
});

describe('7. F16：日课单挑丧事日子把当天传给 nearFirst', () => {
  const mk = (date: string, suji: boolean) => ({ date, level: '吉' as AlmanacJudgedData['level'], zonghe: { tier: '次吉', key: [] } as unknown as AlmanacJudgedData['zonghe'], cautions: suji ? ['寅日：彭祖百忌说「寅不祭祀」，留意（只提醒，等级不变）'] : [], soon: 3 });
  it('入殓：三天以内的俗忌日不让（今天 12-18 是寅日照排第一）；三天以外的让开', () => {
    expect(nearOrder([mk('2026-12-18', true), mk('2026-12-23', false)], true, true, '2026-12-18')[0].date).toBe('2026-12-18');
    expect(nearOrder([mk('2026-12-18', true), mk('2026-12-23', false)], true, true, '2026-12-14')[0].date).toBe('2026-12-23');
  });
});

describe('8. 日课单遗留', () => {
  it('X8-2（z2-T5）：两个括号连着的合成一个', () => {
    expect(joinParen('和新娘的生肖六合（也算相破）', '（好上加好，算高一等）')).toBe('和新娘的生肖六合（也算相破，好上加好，算高一等）');
    expect(joinParen('和新娘的生肖六合', '（好上加好，算高一等）')).toBe('和新娘的生肖六合（好上加好，算高一等）');
    expect(joinParen('甲', '')).toBe('甲');
  });
  it('R10（u2-B5、w6-B1）：丧事日课的出殡填了过世的人，假设句去掉', () => {
    const c = ['这天冲属虎的人：过世的人属虎的，出殡差一些（填了过世的人的生日会自动算进去）；属虎的孝子当天留意即可'];
    expect(sortCautions(c, true).main.join('')).not.toMatch(/过世的人属虎的|填了过世的人/);
    expect(sortCautions(c, false).main.join('')).toMatch(/过世的人属虎的/);
    // 候选卡、两日比较按 zhu.wang 认（丧事日课的出殡也有 wang），不再只认安葬（源码）
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    expect(pro).not.toContain("grave && !!zhu?.wang,");
    expect(pro).not.toContain("event === 'anzang' && !!zhu?.wang,");
  });
  it('D15-7（u5-R7）：开店日课签约、开业不提从「我家」带入的孩子；装修开工照提', () => {
    const c = { ...newCommission('kaidian', '2027-01'), home: true, family: [{ name: '小宝', gz: '丙午', kid: true }, { name: '奶奶', gz: '丙午' }] };
    expect(famFor(c, 'qiyue').family).toEqual([{ name: '奶奶', gz: '丙午' }]);
    expect(famFor(c, 'zhuangxiu').family).toHaveLength(2);
    // 2027-01-07 是子日，冲属马的
    expect(chongNamedLine(c, 'qiyue', '2027-01-07', '庚子', true)).not.toContain('小宝');
    expect(chongNamedLine(c, 'qiyue', '2027-01-07', '庚子', true)).toContain('奶奶');
  });
});
