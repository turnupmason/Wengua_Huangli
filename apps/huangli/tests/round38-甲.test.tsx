/**
 * 第三十一批甲组：以前留着没改的几条，照原步骤复现后改的，每条一句屏上看得见的话。
 * N02f-3、g29（问话写两遍、手术前一晚、忌日和做七同一天、40 天以外的忌日、宜栏引子）、N03f-3、10-L／r14-7、r14-J、r03g-2、N12f-8、N12-I、N12-J、N12g-5 复查。
 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cellSay, forMe, saidOf, shortSay } from '../src/domain/forMe';
import { homeSay, type Home } from '../src/domain/homeSay';
import { HOURS_SAID, hoursSay } from '../src/domain/remind';
import { driveRuns, putDrive, readDrive } from '../src/services/drive';
import type { Jia } from '../src/services/jia';
import { see, setup, tap } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const me = (birth: string) => ({ single: true, birth }) as Jia;
const Z = (s?: string | null) => (s ?? '').replace(/[\u200b\u2060]/g, '');
const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const CAR = { on: true, wd: '25', t: '06:00' };
const HOME = encodeURIComponent('回老家');

describe('提新车当天（N02f-3、g29 问话写两遍）', () => {
  const ls = { 'huangli.picked.v1': { qiyue: ['2026-12-25'], chuxing: ['2027-02-05'] }, 'huangli.picked.info.v1': { 'qiyue|2026-12-25': { n: '提新车', a: '2026-12-23', t: '大凶' } } };
  it('傍晚首句说提到了；点「已经提到了」，问话只在上面那行写一遍', async () => {
    at('2026-12-25T17:10');
    expect((await see('#/today', { ls, tag: '17' })).txt).toContain('今天是提新车的日子，提到了，路上慢点开');
    at('2026-12-25T15:10'); // 第 14 组：傍晚起问话自己摊开，早一点还能自己点「已经提到了」
    const { el } = await see('#/today', { ls, tag: 'ask', act: async (c) => { await tap(/^今天提新车/)(c); await tap(/已经提到了/)(c); } });
    expect(Z(el.querySelector('.today-picked b')?.textContent)).toBe('今天提新车，顺利吗？');
    const h = el.querySelector('.next-more li h3');
    expect(Z(h?.textContent)).toBe('今天提新车，顺利吗？'); // 读屏还听得到
    expect(h?.className).toBe('sr'); // 眼睛看到的只有上面那一行
    expect([...el.querySelectorAll('.next-more li:first-child button')].map((b) => b.textContent)).toEqual(['顺利', '有点小插曲', '改期了', '点错了，还没办']);
  }, 90000);
});

describe('首句引了哪一格，那一格换一句（N03f-3）', () => {
  it('备的那句和原句不同；首句一字不差引了才换，别的时候照旧', () => {
    let n = 0;
    for (const birth of ['1996-08-17', '1997-08-14', '2001-08-14', '1988-02-20']) for (let i = 0; i < 60; i++) {
      const d = plus('2026-12-24', i), f = forMe(birth, d, {})!;
      for (const x of f.items) {
        if (x.word === '照常') { expect(x.alt, `${birth} ${d} ${x.name}`).toBeUndefined(); continue; }
        if (!x.alt) continue;
        n++;
        expect(shortSay(x.alt), `${birth} ${d}`).not.toBe(shortSay(x.say));
        expect(f.items.map((v) => shortSay(v.say)), `${birth} ${d}`).not.toContain(shortSay(x.alt));
        expect(cellSay(x, `今天平常${x.name}${x.word}：${shortSay(x.say)}。也适合泡壶茶。`)).toBe(x.alt);
        expect(cellSay(x, `明天周五，${x.name}${x.word}：${shortSay(x.say).replace(/今天/g, '明天')}`)).toBe(x.alt);
        expect(cellSay(x, `今天宜理发，${x.name}${x.word}`)).toBe(x.say);
        expect(cellSay(x)).toBe(x.say);
      }
    }
    expect(n).toBeGreaterThan(200);
  });
  it('两位同一天：四格的话连备的那句都不撞（N04-9）', () => {
    const B = ['1996-08-17', '1997-08-14', '2001-08-14', '1988-02-20', '1990-07-15'], hit: string[] = [];
    let alts = 0;
    for (const a of B) for (const b of B) if (a !== b) for (let i = 0; i < 60; i++) {
      const d = plus('2026-12-24', i), x = forMe(a, d, {})!, y = forMe(b, d, {}, { not: saidOf(x) })!, mine = saidOf(x);
      alts += y.items.filter((v) => v.alt).length;
      for (const s of saidOf(y)) if (mine.includes(s)) hit.push(`${a} ${b} ${d} ${s}`);
    }
    expect(hit).toEqual([]);
    expect(alts).toBeGreaterThan(500);
  });
  it('晚上顶上那行说了「花钱顺：……」，下面四格那一格不再是同一句', async () => {
    at('2027-01-21T21:20');
    const { el } = await see('#/today', { jia: me('1996-08-17'), tag: 'n03' });
    const top = Z(el.querySelector('.today-tm button')?.textContent), m = /(?:见面|办事|花钱)(?:顺|缓一缓)：([^›。；]+)/.exec(top);
    expect(m, top).toBeTruthy();
    const cells = Z(el.querySelector('.today-tm .fm-four')?.textContent);
    expect(cells).toMatch(/和人.+办事.+花钱.+出门/);
    expect(cells).not.toContain(m![1]);
  }, 90000);
  it('白天首句引了的那格也一样', async () => {
    at('2027-01-19T10:10');
    const { el } = await see('#/today', { jia: me('1997-08-14'), tag: 'day' });
    const m = /(?:见面|办事|花钱)(?:顺|缓一缓)：([^。；]+)/.exec(Z(el.querySelector('.leaf-sum')?.textContent));
    expect(m).toBeTruthy();
    expect(Z(el.querySelector('.fm-four')?.textContent)).not.toContain(m![1]);
  }, 90000);
});

describe('交小寒那天（10-L、r14-7）', () => {
  it('傍晚说「才到小寒，今天不用挑钟点」；白天只说结论，几点交节在点开的说明里（第三十三批 H4）', async () => {
    at('2027-01-05T19:30'); expect(Z((await see('#/today', { tag: 'e' })).el.querySelector('.leaf-hours')?.textContent)).toMatch(/今晚 ?22:10 ?才到小寒，今天不用挑钟点/);
    at('2027-01-05T10:10'); expect(Z((await see('#/today', { tag: 'd' })).el.querySelector('.leaf-hours')?.textContent)).toMatch(/^今天白天没有推荐的时辰（22:10 ?才交小寒），照原来的时间就行/);
  }, 90000);
});

describe('每晚那条的尾巴（r14-J）', () => {
  it('好时辰那半句七天七个说法，连着两天不一样，钟点都认得回来', () => {
    const days = Array.from({ length: 35 }, (_, i) => plus('2026-12-24', i)), all = days.map((d) => hoursSay('7–9、11–15 点', d));
    expect(new Set(all).size).toBe(7);
    for (const [i, s] of all.entries()) { expect(HOURS_SAID.exec(s)?.[1], s).toBe('7–9、11–15 点'); if (i) expect(s).not.toBe(all[i - 1]); expect(s).toMatch(/办事|平常/); }
    expect(all.filter((s) => s.startsWith('平常办事好时辰')).length).toBe(5);
    expect(HOURS_SAID.exec(hoursSay('22:10–23 点', '2027-01-05'))?.[1]).toBe('22:10–23 点'); // 交节以后那段带分钟
  });
});

describe('回老家点到归忌那天（r03g-2）', () => {
  const ls = { 'huangli.said': { e: 'chuxing', w: '回老家' } };
  it.each([[false, '免费'], [true, '会员']])('%s：那天的卡上写着归忌，隔一天不写', async (member) => {
    at('2026-12-24T13:12');
    const a = (await see(`#/pick?e=chuxing&n=${HOME}&m=2027-02&d=2027-02-02`, { jia: me('1992-08-12'), member, ls })).lines.map(Z);
    const i = a.findIndex((l) => /^这天不算好，行程定了的，照常走/.test(l));
    expect(i, a.join('\n')).toBeGreaterThan(-1);
    expect(a.slice(i, i + 3).join('')).toContain('这天是归忌，老说法不宜回家。还能挑日子的，另挑一天更好。');
    const b = (await see(`#/pick?e=chuxing&n=${HOME}&m=2027-02&d=2027-02-03`, { jia: me('1992-08-12'), member, ls })).txt;
    expect(Z(b)).not.toContain('这天是归忌');
  }, 120000);
});

describe('常跑车的（N12f-8、N12-I、N12-J、N12g-5 复查）', () => {
  it('搜「出车」：选每周哪几天那一行在答案卡上面', async () => {
    at('2026-12-24T06:18');
    const { el } = await see(`#/pick?e=chuxing&n=${encodeURIComponent('出车')}`, { jia: me('1997-08-14'), ls: { 'huangli.said': { e: 'chuxing', w: '出车' } }, tag: 'car' });
    const row = [...el.querySelectorAll('button')].filter((b) => /常跑车的，选每周哪几天出车/.test(Z(b.textContent))), card = el.querySelector('.pick-sum'); // 原来排在卡、会员那行后头，大字号出了第一屏
    expect(row).toHaveLength(1);
    expect(card).toBeTruthy();
    expect(row[0].compareDocumentPosition(card!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 90000);
  it('明天出车的前一晚 8 点起先给明天；明天没事的照旧 9 点', async () => {
    const o = { jia: me('1997-08-14'), ls: { 'huangli.drive.v1': CAR } };
    at('2027-01-21T20:05'); const a = (await see('#/today', { ...o, tag: 'a' })).el;
    expect(Z(a.querySelector('.today-picked b')?.textContent)).toBe('明天出车');
    expect(Z(a.querySelector('.today-tm button')?.textContent)).toMatch(/^明天周五/);
    expect(Z(a.querySelector('.today-tm .fm-head')?.textContent)).toMatch(/^明天对你/);
    at('2027-01-20T20:05'); expect((await see('#/today', { ...o, tag: 'b' })).el.querySelector('.today-tm')).toBeNull();
    at('2027-01-21T19:55'); expect((await see('#/today', { ...o, tag: 'c' })).el.querySelector('.today-tm')).toBeNull();
    at('2027-01-20T21:05'); expect((await see('#/today', { ...o, tag: 'd' })).el.querySelector('.today-tm')).toBeTruthy();
  }, 120000);
  it('晚上先给明天的，下面今天那句也不拿「冲」打头（r08-N3：原来 21 点以后会说）', async () => {
    const ls = { 'huangli.picked.v1': { chuxing: '2026-12-28' }, 'huangli.picked.info.v1': { 'chuxing|2026-12-28': { a: '2026-12-22' } }, 'huangli.drive.v1': { go: { '2026-12-28': '21:30' } } };
    for (const h of ['20:05', '21:05']) {
      at(`2026-12-27T${h}`); const p = await see('#/today', { jia: me('2001-06-10'), ls, tag: h });
      expect(p.el.querySelector('.today-tm'), h).toBeTruthy();
      expect(Z(p.el.querySelector('.leaf-sum')?.textContent), h).not.toMatch(/冲/); expect(Z(p.txt), h).not.toMatch(/都相冲/);
      expect(Z(p.el.querySelector('.leaf-chong-top')?.textContent), h).toMatch(/^今天冲你（属.），平常过日子没影响。/); // 中午那句晚上也在（r24j-5）
    }
  }, 120000);
  it('每周那几天过了就算办完：换了周几、不跑了，以前的都还数着', () => {
    localStorage.clear();
    at('2026-12-24T06:18'); putDrive({ on: true }); putDrive({ wd: '25' });
    expect(readDrive().from).toBe('2026-12-24');
    at('2027-01-22T05:35'); expect(driveRuns('2027-01-22')).toMatchObject({ n: 8, last: '2027-01-19' });
    at('2027-01-22T17:30'); expect(driveRuns('2027-01-22')).toMatchObject({ n: 9, last: '2027-01-22' }); // 傍晚车开回来了，今天这趟也算
    at('2027-01-23T09:00'); putDrive({ wd: '3' });
    expect(readDrive()).toMatchObject({ ran: 9, last: '2027-01-22', from: '2027-01-23' });
    at('2027-02-05T09:00'); expect(driveRuns('2027-02-05')).toMatchObject({ n: 11, last: '2027-02-03' });
    putDrive({ on: false, wd: '' });
    expect(driveRuns('2027-03-01')).toEqual({ n: 11, last: '2027-02-03', from: '2027-02-05' });
    localStorage.clear();
  });
  it('还没跑完头一趟的（连没有起点的旧存档）：写明从哪天记起，不写 0 趟、不空着', async () => {
    at('2027-01-20T10:00'); // 周三，不是出车日
    const { el } = await see('#/wode', { jia: me('1997-08-14'), ls: { 'huangli.drive.v1': CAR }, tag: 'old' });
    const card = [...el.querySelectorAll('.remind-card')].find((s) => s.querySelector('h2')?.textContent === '办过的事');
    expect(Z(card?.textContent).replace(/\s/g, '')).toContain('出车从1月20日（周三）记起，跑完一趟记一趟');
    expect(Z(card?.textContent)).not.toMatch(/0 ?趟/);
    expect(card?.querySelector('a')?.getAttribute('href')).toBe('#/tixing?to=drive');
    expect(readDrive().from).toBe('2027-01-20'); // 起点补上了，往后数得出
    at('2027-01-23T10:00'); expect(driveRuns('2027-01-23')).toMatchObject({ n: 1, last: '2027-01-22' });
  }, 90000);
  it('「办过的事」里有一行出车几趟，那几天单独登记的出远门不另列', async () => {
    at('2027-01-22T20:05');
    const ls = { 'huangli.drive.v1': CAR, 'huangli.picked.v1': { chuxing: ['2026-12-25', '2026-12-29'] } };
    const { el } = await see('#/wode', { jia: me('1997-08-14'), ls, tag: 'done' });
    const card = [...el.querySelectorAll('.remind-card')].find((s) => s.querySelector('h2')?.textContent === '办过的事');
    expect(Z(card?.textContent)).toMatch(/出车一共 9 趟，最近1月22日/);
    expect(Z(card?.textContent)).not.toContain('出远门');
  }, 90000);
  it('说了不跑车：每天打头那句「跑长途」跟着停，回话里写明', async () => {
    at('2026-12-29T05:40');
    const r = await see('#/today', { jia: me('1997-08-14'), ls: { 'huangli.drive.v1': { ...CAR, far: true } }, tag: 'quit', act: async (c) => { await tap(/^今天出车/)(c); await tap(/^不跑车了/)(c); await tap(/^对，不跑了/)(c); } });
    expect(Z(r.txt)).toContain('好，不再提醒出车。每天那句也不带跑长途了。');
    expect(readDrive()).toEqual({ on: false, t: '06:00', from: '2026-12-29' }); // far、wd 都清了
    expect(Z(r.el.querySelector('.leaf-sum')?.textContent)).not.toContain('跑长途');
  }, 90000);
});

describe('家里的日子（g29）', () => {
  it('手术前一晚不叫人「吃顿好的」', async () => {
    at('2026-12-26T21:30');
    const ls = { 'huangli.ta.v1': { name: '老公', birth: '1995-03-21' }, 'huangli.picked.v1': { qiuyi: ['2026-12-27'] }, 'huangli.picked.info.v1': { 'qiuyi|2026-12-27': { n: '手术', a: '2026-12-23', t: '平' } } };
    const t = Z((await see('#/today', { jia: me('1997-08-12'), member: true, ls, tag: 'op' })).el.querySelector('.ta-line')?.textContent);
    expect(t).toContain('明天先忙你记下的那件事，别的不急');
    expect(t).not.toContain('吃顿好的');
  }, 90000);
  it('同一天两位的忌日、做七：首句、小组件那行两件都说到', () => {
    const d = '2027-01-14', h = { days: [{ name: '外婆三七', date: d, sang: true }, { name: '外公的忌日', date: d, sang: true }] } as Home;
    expect(homeSay(h, d, '今天')).toEqual({ t: '外婆三七、外公的忌日', s: '今天是外婆三七、外公的忌日，供一碗生前爱吃的，说说近况' });
    expect(homeSay(h, '2027-01-13', '今天')).toEqual({ t: '1月14日外婆三七、外公的忌日', s: '明天是外婆三七、外公的忌日，生前爱吃的那样先备好' });
    expect(homeSay({ days: [h.days[1]] } as Home, d, '今天')?.s).toBe('今天是外公的忌日，上炷香，或者和家里人说说话');
  });
  it('翻到一个多月以后的忌日那天，首句、上香钟点那行照样说', async () => {
    at('2026-12-24T10:10');
    const ls = { 'huangli.family.v1': [{ id: 'b', kind: 'ji', name: '外公', m: 1, d: 15 }] };
    const a = (await see('#/today?d=2027-02-20', { jia: me('1996-08-17'), member: true, ls, tag: 'far' })).el;
    expect(Z(a.querySelector('.leaf-sum')?.textContent)).toContain('这天是外公的忌日，上炷香，或者和家里人说说话。');
    expect(Z(a.querySelector('.leaf-hours')?.textContent)).toMatch(/^上香、上坟挑/);
    const b = (await see('#/today?d=2027-02-21', { jia: me('1996-08-17'), member: true, ls, tag: 'far2' })).el;
    expect(Z(b.querySelector('.leaf-sum')?.textContent)).not.toContain('忌日');
  }, 120000);
  it('大事都不宜的那天，宜栏引子只占一行字，和「宜」字块并排（D-0047 第 71 条）', async () => {
    at('2027-01-12T10:00');
    const t = Z((await see('#/today', { jia: me('1998-05-16'), member: true, tag: 'yi' })).el.querySelector('.leaf-yiji .is-yi')?.textContent);
    expect(t).toMatch(/这几?件可以办：/); // 只有一件的写「这件」
    expect(t).not.toContain('下面这几件');
  }, 90000);
  it('首句已说「今天冲你」、你不是正冲的：下面那块只说另外几位，不写两遍；你正冲的照旧写明（D-0047 第 71 条）', async () => {
    const jia = { name: '我们家', birth: '1988-02-20', nvBirth: '1990-07-15', lead: '丈夫', self: '女', kids: [{ name: '老大', birth: '2014-06-01' }, { name: '老二', birth: '2018-03-09' }] } as Jia;
    at('2027-01-21T10:00'); // 庚子日：正冲甲午年的老大，你（庚午年）只是同属相
    const a = (await see('#/today', { jia, member: true, tag: 'chong1' })).el;
    expect(Z(a.querySelector('.leaf-sum')?.textContent)).toContain('今天冲你');
    const t = Z(a.querySelector('.leaf-chong-top')?.textContent);
    expect(t).toContain('今天正冲老大（属马，甲午年生的，跟庚子日正好顶着）：当天留意即可');
    expect(t).not.toContain('冲你');
    at('2027-02-14T10:00'); // 甲子日：正冲庚午年的你，老大只是同属相
    const u = Z((await see('#/today', { jia, member: true, tag: 'chong2' })).el.querySelector('.leaf-chong-top')?.textContent);
    expect(u).toMatch(/正冲你（属马，庚午年生的，跟甲子日正好顶着）/);
    expect(u).toContain('老大');
  }, 120000);
});
