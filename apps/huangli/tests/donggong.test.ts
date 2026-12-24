/**
 * 「哪年哪月适合动工」：八节三奇按书中推法与原表逐格核对；年、月两层的忌与选日子竖造逐日判定一致（docs/sources/tools/donggong.md）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { GUA_TABLE, donggongOf, sanqi } from '../server/donggong';
import { dayFacts } from '../server/yuxiaji';
import { xiangzhuOf } from '../server/xiangzhu';
import { b050Of } from '../server/b050';
import { answerMember, answerTrial, donggongDays } from '../server/almanac';

const data = (p: string) => JSON.parse(readFileSync(path.resolve('../../docs/sources/data', p), 'utf8'));
const addDay = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

describe('哪年哪月适合动工', () => {
  it('八节三奇：书中例子（壬申年冬至三奇到震巽中，夏至到兑乾中）', () => {
    expect(sanqi('壬申', '冬至')).toEqual({ 乙: '震', 丙: '巽', 丁: '中' });
    expect(sanqi('壬申', '夏至')).toEqual({ 乙: '兑', 丙: '乾', 丁: '中' });
  });
  it('八节三奇：与《永吉通书》卷四原表逐格相同（原表三处误印、缺丁丑壬戌两年）', () => {
    const t = (data('B078-j04-05.json').tables as { id: string; rows: string[][] }[]).find((x) => x.id === 'j04-bajie-sanqi')!;
    const JIE = ['冬至', '立春', '春分', '立夏', '夏至', '立秋', '秋分', '立冬'];
    const misprint = new Set(['乙丑|乙|立冬', '己亥|丙|冬至', '乙亥|丁|立夏']);
    let n = 0;
    for (const [, , years, qi, ...cells] of t.rows)
      for (const y of years.split(' '))
        JIE.forEach((j, i) => {
          if (misprint.has(`${years.split(' ')[0]}|${qi}|${j}`)) return expect(sanqi(y, j)[qi as '乙']).not.toBe(cells[i]);
          n++;
          expect(sanqi(y, j)[qi as '乙'], `${y}${j}${qi}`).toBe(cells[i]);
        });
    expect(n).toBe(58 * 24 - 12); // 58 年在表；误印三格所在组共 12 年各一格不比
  });
  it('《永吉通书》卷八月家定局：七卦都读进来，没有震卦；坎卦甲年尊星到坐山在三、十一月', () => {
    expect(Object.keys(GUA_TABLE).sort()).toEqual(['乾', '兑', '坎', '坤', '巽', '离', '艮'].sort());
    expect(GUA_TABLE.坎['尊星山'].甲).toEqual([3, 11]);
    expect(GUA_TABLE.坎['大月建山'].甲).toEqual([8]);
    expect(donggongOf('卯', '', undefined, 2027, 1).noGua).toBe(true);
  });
  it('坐子山 2026 丙午年：岁破、三煞，整年十二个月都不宜；年、月两层的忌每一天选日子竖造都有', () => {
    const a = donggongOf('子', '', '甲子', 2026);
    expect(a.years.map((y) => y.yearGz)).toEqual(['丙午', '丁未', '戊申']);
    const y = a.years[0];
    expect(y.bad.some((x) => x.includes('岁破')) && y.bad.some((x) => x.includes('三煞'))).toBe(true);
    expect(y.months.every((m) => m.verdict === '不宜')).toBe(true);
    expect(y.yongji.grade).toBe('不利');
    for (const yr of a.years)
      for (const m of yr.months)
        for (let d = m.from; d <= m.to; d = addDay(d, 1)) {
          const f = dayFacts(d);
          const x = xiangzhuOf(d, 'xiuzao', f, { shan: '子', gz: '甲子' });
          const b = b050Of('xiuzao', f, {});
          const veto = [...x.veto, ...b.veto.map((v) => `《剋择讲义》：${v}`)];
          const minor = [...x.minor, ...b.down.map((v) => `《剋择讲义》：${v}`)];
          for (const v of [...yr.bad, ...m.bad]) expect(veto, `${d} ${v}`).toContain(v);
          for (const v of [...yr.minor, ...m.minor]) expect(minor, `${d} ${v}`).toContain(v);
          if (m.verdict === '不宜') expect(veto.length, d).toBeGreaterThan(0);
        }
  });
  it('坐乾山：冬至起年克换用，子月按冬至前后分两段', () => {
    const a = donggongOf('乾', '兼亥巳', '辛酉', 2027);
    const zi = a.years[2].months.filter((m) => m.monthNo === 11);
    expect(zi.map((m) => m.part)).toEqual(['冬至前', '冬至起']);
    expect(zi[1].minor.some((x) => x.includes('年克山家'))).toBe(true);
    expect(zi[0].minor.some((x) => x.includes('年克山家'))).toBe(false);
  });
  it('二十四山一年：每段日子首尾相接；页面文字不漏程序字样；三奇在分、至交接的月份分前后', () => {
    let split = 0;
    for (const s of '壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥') {
      const a = donggongOf(s, '', '丙寅', 2030, 1);
      const ms = a.years[0].months;
      expect(ms[0].from).toBe(a.years[0].from);
      ms.slice(1).forEach((m, i) => expect(m.from).toBe(addDay(ms[i].to, 1)));
      expect(JSON.stringify(a)).not.toMatch(/undefined|NaN|\[object|\$/);
      split += ms.flatMap((m) => m.good).filter((g) => /^(春分|夏至|秋分|冬至)(前|起)：/.test(g)).length;
    }
    expect(split).toBeGreaterThan(0);
  });
  it('接口：会员与免费试用同一校验；坐山、兼向、生年、年份不对回 400', () => {
    expect(answerMember({ kind: 'donggong', shan: '子', year: 2027 }).status).toBe(200);
    expect(answerTrial({ kind: 'donggong', shan: '艮', jian: '兼丑未', gz: '甲子', year: 2027 }).status).toBe(200);
    for (const bad of [{ shan: '震', year: 2027 }, { shan: '子', jian: '兼丑未', year: 2027 }, { shan: '子', gz: '甲丑', year: 2027 }, { shan: '子', year: 2097 }, { shan: '子', year: '2027' }])
      expect(answerTrial({ kind: 'donggong', ...bad }).status).toBe(400);
  });
});

describe('哪年哪月动工页面', () => {
  it('选朝向、生日后列出三年逐月，带去选日子的链接，不漏程序字样', async () => {
    const { vi } = await import('vitest');
    vi.resetModules();
    vi.doMock('../src/services/api', async (orig) => ({ ...(await orig<object>()), fetchDonggong: async (q: { shan: string; jian?: string; gz?: string; year: number }) => donggongDays(donggongOf(q.shan, q.jian ?? '', q.gz, q.year), { shan: q.shan, ...(q.jian ? { jian: q.jian } : {}), ...(q.gz ? { gz: q.gz } : {}) }) })); // 第八轮 F33：和服务器一样带逐日等级
    const { createElement } = await import('react');
    const { fireEvent, render, screen, findByText } = await import('@testing-library/react');
    const { default: DonggongTool } = await import('../src/ui/dianji/tools/DonggongTool');
    HTMLElement.prototype.scrollIntoView = vi.fn(); // jsdom 没有，结果出来时工具会滚到结果
    render(createElement(DonggongTool));
    fireEvent.change(screen.getByLabelText('大门朝向（24 个方向）'), { target: { value: '子' } });
    expect(screen.queryByLabelText(/兼向/)).toBeNull(); // 设计复审 g5：正朝向不问兼向，不摆灰框
    fireEvent.change(screen.getByLabelText('大门朝向（24 个方向）'), { target: { value: '乾' } });
    fireEvent.change(screen.getByLabelText(/兼向/), { target: { value: '兼亥巳' } });
    fireEvent.change(screen.getByLabelText(/当家人的生日/), { target: { value: '1981-06-01' } });
    fireEvent.change(screen.getByLabelText(/从哪一年看起/), { target: { value: '2096' } });
    fireEvent.click(screen.getByRole('button', { name: '看年月' }));
    const box = document.querySelector('.dj-result') as HTMLElement;
    await findByText(box, /^去挑修造起房的日子$/); // 第八轮 F33：说明里也提到「修造起房」，只认链接；设计复审 g5-19：链接文字改说去做什么
    const text = box.textContent!;
    expect(text).toContain('2098年');
    expect(text).toMatch(/月(到[^（]+月)?（[^）]*）：(好|平|稍差|不宜)。/); // 2026-12-17：同一原因连着的月份合成「正月到三月（…）」一行
    expect(text).toMatch(/最近只有.+能动工起房（稍差）；最好等|有 \d+ 天能动工起房（稍差）；最好等|能动工起房(（稍差）)?：\d{4}年\d+月\d+日|都不宜动工/); // 设计复审 g5-45：大字写整段「最近能动工：某日至某日」 // 第八轮 D-0035 F33：大字给最早能动工的那一天（原断言「最近可以动工／现在」按裁决改）
    expect((screen.getByLabelText(/兼向/) as HTMLSelectElement).disabled).toBe(false);
    expect(text).not.toMatch(/undefined|NaN|null|\[object|\$|[{}]/);
    vi.doUnmock('../src/services/api');
  });
});
