/** 第二十三批：第四次重走报的，两处说法不一的、收到底的小条。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { see, setup, tap } from './one-voice/kit';
import { searchEvents } from '../src/domain/eventSearch';
import { helpKind, isUnsure } from '../src/domain/qiuzhu';
import { awayDays, homeSay, homeTip } from '../src/domain/homeSay';
import { hush } from '../src/domain/secret';
import { hitText, parseMarkdown, sectionEnds } from '../src/ui/dianji/Markdown';
import { lineItems, waiting } from '../src/services/homeLine';
import { pickedIcs } from '../src/services/pickedIcs';
import { outOn } from '../src/services/meet';

beforeAll(setup);
const at = (s: string) => vi.setSystemTime(new Date(`${s}+08:00`));
const picked = (o: Record<string, Record<string, unknown>>) => ({ 'huangli.picked.v1': JSON.stringify(Object.keys(o).reduce((m, k) => { const [e, d] = k.split('|'); (m[e] ??= []).push(d); return m; }, {} as Record<string, string[]>)), 'huangli.picked.info.v1': JSON.stringify(o) });
const page = async (h: string, ls: Record<string, string> = {}) => (await see(h, { ls } as never)).face.join('\n');
const put = (ls: Record<string, string>) => { localStorage.clear(); Object.entries(ls).forEach(([k, v]) => localStorage.setItem(k, v)); };
const TRIP = picked({ 'chuxing|2027-01-15': {}, 'chuxing|2027-01-23': { n: '返程' } });

describe('第二十三批', () => {
  it('没带「死」字的难受话也拦下来，平常的话不误拦（r28d-1）', () => {
    for (const q of ['累了，不想醒过来', '没有我大家会更好', '我是家里的负担', '再也不要醒了']) expect(helpKind(q), q).toBe('life');
    for (const q of ['不想存在银行', '不想醒太早', '面试能过吗', '没有我的同意能签吗']) { expect(helpKind(q), q).toBeNull(); expect(isUnsure(q), q).toBe(false); }
  });
  it('去和返程当中：小事说路上的，不叫人约见面（r07d-1、r25d-1）', () => {
    const own = [{ name: '出远门', date: '2027-01-15', event: 'chuxing' }, { name: '返程', date: '2027-01-23', event: 'chuxing' }];
    expect(awayDays(own)).toEqual([['2027-01-15', '2027-01-23']]);
    expect(awayDays(own.slice(0, 1))).toEqual([]);
    const tip = { d: '2027-01-18', t: '适合买日用品', s: '列个单子' };
    expect(homeTip({ days: [], away: (d) => d > '2027-01-15' && d < '2027-01-23' }, '2027-01-18', '建', tip).t).not.toBe(tip.t);
    put(TRIP);
    expect(['2027-01-14', '2027-01-15', '2027-01-18', '2027-01-23', '2027-01-24'].map(outOn)).toEqual([false, true, true, true, false]);
  });
  it('没填几点的返程，日历里是全天，不写时辰（r08-32-1）', async () => {
    at('2027-01-10T21:50:00');
    put(TRIP);
    const [d] = await pickedIcs([{ name: '返程', date: '2027-01-23', event: 'chuxing', hash: '' }], {});
    expect(d.at).toBeUndefined();
    expect(d.hours).toBeUndefined();
  });
  it('五年后到期的合同不占着首页头一行（r26d-2）', () => {
    const kept = (date: string) => put({ 'huangli.kept.v1': JSON.stringify({ next: [{ name: '合同到期', date, hash: '#/today' }] }) });
    kept('2031-12-29');
    expect(lineItems('2027-01-06').some((x) => x.name === '合同到期')).toBe(false);
    kept('2027-02-01');
    expect(lineItems('2027-01-06').some((x) => x.name === '合同到期')).toBe(true);
  });
  it('答过「还不知道」的，到那天以前都看得到（r06-32-1）', async () => {
    at('2026-12-29T10:00:00');
    const ls = { ...picked({ 'kaoshi|2026-12-27': { n: '考研初试' } }), 'huangli.nextask.v1': '{"考研初试|2026-12-27":"wait|2027-02-22"}' };
    put(ls);
    expect(waiting({ name: '考研初试', date: '2026-12-27' }, '2026-12-29')).toBe(true);
    expect(waiting({ name: '考研初试', date: '2026-12-27' }, '2027-02-22')).toBe(false);
    expect(await page('#/wode', ls)).toContain('2月22日');
  }, 60_000);
  it('勾了锁屏不写：App 里照常说领证，锁屏上「新郎」换掉（r15-N6、N8）', () => {
    put({ 'huangli.hush.v1': '["领证"]' });
    expect(homeSay({ days: [{ name: '领证', date: '2027-01-11', sang: false, event: 'jiaqu' }] }, '2027-01-11', '今天')?.s).toContain('领证');
    expect(hush('明天冲新郎，领证另挑', ['领证'])).toBe('明天冲家里人，你记下的事另挑');
    expect(hush('明天冲新郎', ['看病'])).toBe('明天冲新郎');
  });
  it('搜到的那一条连条目名一起抄（r26d-1）', () => {
    const b = parseMarkdown('## 六畜\n\n**牽羊**　大吉\n\n占曰：夢此爲一陽來復之瑞徵。\n\n**騎羊**　貞吉\n');
    const [to, x] = [...sectionEnds(b)][0];
    expect(hitText(b, x.from, to, b.find((v) => 'text' in v && v.text.startsWith('占曰'))!.line)).toBe('牽羊　大吉\n占曰：夢此爲一陽來復之瑞徵。');
  });
  it('搜接财神给正月初五，梦见他给「想梦」，床头说清只讲婚床', () => {
    const s = (q: string) => searchEvents(q, new Date('2027-01-21T09:00:00+08:00'));
    expect(s('接财神').none).toContain('2月10日');
    expect(s('又梦见他了').none).toContain('想梦');
    expect(s('床头朝哪').none).toContain('新婚的床');
  });
  it('签约：大字和小格同一天；拜财神的方位在头一屏（34d-1、p04-2）', async () => {
    at('2027-01-05T09:00:00');
    expect(await page('#/pick?e=qiyue')).toContain('1月11日（周一）');
    expect(await page('#/today', { 'huangli.often': '["qiyue","titou"]' })).toMatch(/签约\s*11日/);
    expect(await page('#/today', { 'huangli.remind.v1': JSON.stringify({ gods: ['财神'] }) })).toMatch(/财神在./);
  }, 90_000);
  it('剪完两周以后写「快该剪了」；日历点回来认得是谁的生日（r01d-1、32d-2）', async () => {
    at('2027-01-21T09:00:00');
    expect(await page('#/today', picked({ 'titou|2027-01-05': {} }))).toContain('快该剪了');
    expect(await page(`#/today?d=2027-01-22&n=${encodeURIComponent('妈妈的农历生日')}&from=cal`)).toContain('妈妈的农历生日');
  }, 90_000);
});

describe('第二十三批：小条', () => {
  it('考试前一晚，四格说考前的话；放假日不叫人去汇报', async () => {
    const { forMe } = await import('../src/domain/forMe');
    const f = (d: string, h = {}) => forMe('1995-06-15', d, {}, h)!.items.map((x) => x.say).join('|');
    expect(f('2027-01-09', { fix: { name: '考试', event: 'kaoshi', eve: true } })).toContain('怎么去再查一眼');
    for (let i = 0; i < 27; i++) expect(f(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), { rest: true })).not.toMatch(/找领导|汇报/);
  });
  it('又梦见他了，直接答；梦见他打我还是按打架说', async () => {
    const { dreamThemes } = await import('../src/domain/dreamPlain');
    expect(dreamThemes('又梦见他了')[0]?.t.head).toBe('多半是还惦记着');
    expect(dreamThemes('梦见他打了我')[0]?.t.head).not.toBe('多半是还惦记着');
  });
  it('出差回来也问一句', async () => { expect((await import('../src/domain/after')).asks('出差')).toBe(true); });
});

describe('第二十三批：提醒和首页对得上', () => {
  it('首页推哪天签约，那天早上的提醒也说一声（N36-G）；晚一天的不说', async () => {
    const { notices } = await import('../src/domain/remind');
    const { digestOf } = await import('../server/digest');
    const days = digestOf('2027-01-10', 4);
    const xs = notices({ daily: '08:00' }, '2027-01-10T07:00', { days, picked: [], fit: { '2027-01-11': '签约' } });
    expect(xs.find((x) => x.at === '2027-01-11T08:00')?.body).toContain('今天签约也合适');
    expect(xs.find((x) => x.at === '2027-01-12T08:00')?.body).not.toContain('签约也合适');
  });
  it('腊月廿八看签约，不推除夕', async () => {
    at('2027-02-04T09:00:00');
    expect(await page('#/today', { 'huangli.often': '["qiyue"]' })).not.toMatch(/签约\s*5日/);
  }, 60_000);
});

describe('第二十三批：又几处', () => {
  it('周末那几条放过日历的，不天天占一颗大按钮；五周以后再提（r04-32-4）', async () => {
    at('2027-01-05T09:00:00');
    const ls = { 'huangli.jia.v2': '{"cur":0,"sets":[{"me":"1995-06-15","birth":"1995-06-15"}]}', 'huangli.ta.v1': '{"name":"小林","birth":"1996-03-02"}' };
    // 约 TA 平常只占一行，点开才有放日历那颗（第三十三批第 1 组：首屏让给好时辰和宜）
    const page = async (h: string, ls: Record<string, string>) => (await see(h, { ls, act: async (c: HTMLElement) => { await tap(/^今天.*小林/)(c); await vi.waitFor(() => expect(c.textContent).toMatch(/放进手机日历/)); } } as never)).face.join('\n');
    expect(await page('#/today', ls)).toContain('周末哪天见，放进手机日历');
    const put1 = await page('#/today', { ...ls, 'huangli.nextask.v1': '{"周末|小林":"2027-01-01"}' });
    expect(put1).toContain('往后几个周末已放进手机日历');
    expect(put1).not.toContain('周末哪天见，放进手机日历');
    expect(await page('#/today', { ...ls, 'huangli.nextask.v1': '{"周末|小林":"2026-11-20"}' })).toContain('周末哪天见，放进手机日历');
  }, 90_000);
  it('明天挪床，说扫床底，不说「要带的先备齐」（r17-N6）', () => {
    expect(homeSay({ days: [{ name: '挪床', date: '2027-01-12', sang: false, event: 'anchuang' }] }, '2027-01-11', '今天')?.s).toContain('床底先扫干净');
  });
});

describe('第二十三批：小鹿、小庄报的', () => {
  it('租房搬家的单子没有定做柜子、过户；买房搬家照旧（p16d-2）', async () => {
    const { prepOf } = await import('../src/domain/nextThing');
    const all = (n: string) => Object.values(prepOf(n, 'banjia')!).flat().join('|');
    expect(all('租房搬家')).not.toMatch(/定做|新房还差|过户/);
    expect(all('租房搬家')).toContain('约搬家公司');
    expect(all('搬家')).toMatch(/定做/);
  });
  it('一句话里「大事」不说两遍（p16d-1）', async () => {
    const { talkOf } = await import('../src/domain/talk');
    const { digestOf } = await import('../server/digest');
    const cells = [{ k: 'shi', name: '办事', small: true, word: '缓一缓', say: '大事不赶今天' }, { k: 'ren', name: '和人', small: true, word: '照常', say: '该见谁见谁' }] as never;
    for (const t of digestOf('2027-01-05', 40).map((x) => talkOf(x, cells))) expect((t.say.match(/大事不赶/g) ?? []).length, `${t.d} ${t.say}`).toBeLessThan(2);
  });
  it('领完证，七天内不推办婚礼（p13d-4）', async () => {
    at('2027-01-21T09:00:00');
    expect(await page('#/today', picked({ 'jiaqu|2027-05-24': { n: '领证' } }))).not.toMatch(/最近的好日子：[^\n]*婚礼/);
  }, 60_000);
});
