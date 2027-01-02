/** 免费预告（第二轮试用第八节）：天数、旬与最好那一天的日期等级（第三轮 D-03），不给理由；与会员候选同一口径。 */
import { answerFree, eventMonth, handleAlmanacRequest, siteSkip, teaserOf } from '../server/almanac';
import { zhuWire } from '../src/services/api';

const NOW = new Date('2026-12-07T12:00:00Z');
import { isGood, tierOf, type EventId } from '../src/domain/almanacShared';

describe('选日子免费预告', () => {
  it('天数与会员候选一致，最好的一天落在所说的旬', () => {
    const days = eventMonth('2026-12', 'banjia').days.filter(isGood);
    const t = teaserOf('2026-12', 'banjia');
    expect(t.top + t.flat).toBe(days.length);
    expect(t.flat).toBe(days.filter((d) => tierOf(d) === '平').length);
    expect(['上旬', '中旬', '下旬']).toContain(t.part);
  });
  it('from 之前的日子不算', () => {
    const all = teaserOf('2026-12', 'banjia');
    const late = teaserOf('2026-12', 'banjia', undefined, '2026-12-31');
    expect(late.top + late.flat).toBeLessThanOrEqual(all.top + all.flat);
  });
  it('scope=month（介绍页）：当月结论与完整版一致，只是不带往后 12 个月', () => {
    const now = new Date('2026-12-22T12:00:00Z');
    let empty = 0;
    for (const m of ['2026-12', '2027-01', '2027-02']) for (const e of ['banjia', 'kaiye', 'zhuangxiu', 'lifa', 'dongtu']) {
      const q = `m=${m}&e=${e}&from=2026-12-22&tzn=America%2FLos_Angeles`;
      // 介绍页自己让开除夕到初三、装修的假期；完整版由客户端把同样几天交上来（1.43.0 起 2 月搬家的周末会落到初一，才看得出差别）
      const skip = [...siteSkip(e as EventId, m)].filter((d) => d.startsWith(m)).join();
      const { year, ...full } = answerFree('/api/almanac/teaser', new URLSearchParams(`${q}&skip=${skip}`), now).body as { year?: object; best?: { books?: object } };
      if (full.best) delete full.best.books; // D-0038 第 2 条：各书的话只给选日子页，介绍页不带
      if (year) empty++;
      // 第十一轮：按月页另带结论卡第一行那天（lead），「往后最近的好日子」写它
      const { lead, ...month } = answerFree('/api/almanac/teaser', new URLSearchParams(`${q}&scope=month`), now).body as { lead?: { date: string; books?: object }; best?: { say?: string } };
      expect(lead?.books).toBeUndefined();
      // 第三十三批：不带各书的话，换成一句哪几部书说可以（和 App 同一个数，tests/round40-7.test.ts 核）
      if (month.best) { expect(month.best.say).toMatch(/《.+》说|部书/); delete month.best.say; }
      expect(month, `${m} ${e}`).toEqual(full);
    }
    expect(empty).toBeGreaterThan(0); // 确实碰到整月没有好日子的
  });
  it('接口：只给最好那一天的日期、等级（第三轮 D-03）与每部书怎么说（D-0038）；婚嫁缺生肖、参数不对回 400', () => {
    const ok = answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=banjia&from=2026-12-07'), NOW);
    expect(ok.status).toBe(200);
    expect(JSON.stringify(ok.body).match(/2026-12-\d\d/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(Object.keys((ok.body as { best?: object }).best ?? {}).sort()).toEqual(['books', 'date', 'hour', 'tier', 'ties']); // hour：D-0042（L06-3）免费预告也写挑几点；D-0038 第 2 条：最好那一天带每部书怎么说（原只给日期与等级）；别的日期照旧拿不到，见上一行
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu'), NOW).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=jiaqu&b=子&g=寅'), NOW).status).toBe(200);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2100-01&e=banjia'), NOW).status).toBe(400);
    expect(answerFree('/api/almanac/teaser', new URLSearchParams('m=2026-12&e=nope'), NOW).status).toBe(400);
  });
  it('第四轮 D-19：过去的月份、改 from 逐段问都不答；满月可从满月日起', () => {
    const st = (q: string) => answerFree('/api/almanac/teaser', new URLSearchParams(q), NOW).status;
    expect(st('m=2025-01&e=banjia')).toBe(400);
    expect(st('m=2026-12&e=qiyue&from=2026-12-19')).toBe(400);
    expect(st('m=2027-02&e=banjia&from=2027-02-20')).toBe(200); // 装修开工两个月后再搬（N24-A）
    expect(st('m=2026-12&e=banjia&from=2026-12-01')).toBe(400);
    expect(st('m=2026-12&e=banjia&from=2026-12-08')).toBe(200);
    expect(st('m=2027-01&e=manyue&from=2027-01-05')).toBe(200);
    // 第五轮 D-09：满月在一个半月以后（孩子还没出生）也要答，满月日等级免费
    expect(st('m=2027-03&e=manyue&from=2027-03-16')).toBe(200);
    expect(st('m=2027-10&e=manyue&from=2027-10-30')).toBe(200);
    expect(st('m=2027-02&e=titai&from=2027-02-05&gz=丙午')).toBe(200);
    expect((answerFree('/api/almanac/teaser', new URLSearchParams('m=2027-03&e=manyue&from=2027-03-16'), NOW).body as { day?: { date: string } }).day?.date).toBe('2027-03-16');
    expect(st('m=2028-01&e=manyue&from=2028-01-05')).toBe(400);
    expect(st('m=2026-12&e=qiyue&from=2027-03-05')).toBe(400);
  });
  it('第四轮 P-03、P-05：称呼不发出去；预告可用 POST，干支坐山在请求体里', async () => {
    expect(zhuWire({ gz: '甲午', nv: '丙申', shan: '子', who: ['某甲', '某乙'] })).toEqual({ gz: '甲午', nv: '丙申', shan: '子' });
    expect(zhuWire({ who: ['某甲', '某乙'] })).toBeUndefined();
    const today = new Date().toISOString().slice(0, 10);
    const a = await handleAlmanacRequest({ method: 'POST', path: '/api/almanac/teaser', params: new URLSearchParams(), authorization: null, json: async () => ({ m: today.slice(0, 7), e: 'banjia', from: today, gz: '甲午', shan: '子' }) }, { supabaseUrl: '', supabaseAnonKey: '' });
    expect(a.status).toBe(200);
    expect(a.body).toHaveProperty('top');
  });
});
