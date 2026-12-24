/** 第三十一批乙组：以前留着没改的，照原步骤复现后改掉的几条（选日子的答案卡、钟点、装修线、家里的日子、分享的字）。 */
process.env.TZ = 'Asia/Shanghai';
import { answerTeaser, oftenOf } from '../server/almanac';
import { cardBase, cardRows, rowSay, warnSay, type CardOpts } from '../src/domain/pickCard';
import { bigAvoid } from '../src/domain/familyDays';
import { openDays } from '../src/domain/forMe';
import { plainCaution } from '../src/domain/plain';
import { bestIn, onlyBest, sujiLead } from '../src/domain/rank';
import { jiBody } from '../src/domain/todayShare';
import { aheadDay } from '../src/services/ahead';
import type { Teaser, TeaserDay } from '../src/services/api';
import { forMeDays } from '../src/services/forMe';
import { clockAt, nextCut } from '../src/services/goodDays';
import type { Jia } from '../src/services/jia';
import { cn, see, setup } from './one-voice/kit';

beforeAll(setup);
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
beforeEach(() => { localStorage.clear(); });
const HOME = { birth: '1992-05-20', self: '男', nvBirth: '1994-09-03', lead: '丈夫', shan: '子', where: 'local', name: '我家' } as Jia;
const teaser = (e: string, m: string, from: string, scope = 'now') => answerTeaser((k) => ({ m, e, from, scope } as Record<string, string>)[k] ?? null, new Date(`${from}T04:00:00Z`)).body as Teaser;
const weekend = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay() % 6 === 0;

describe('钟点一个说法（N09f-5、N37g-3）', () => {
  it('整段和最好的一段一起说：「只有 15–19 点能用，15–17 点最好」；就那一段、不在里面的不加', () => {
    expect(onlyBest('只有 15–19 点能用', '15–17 点')).toBe('只有 15–19 点能用，15–17 点最好');
    expect(onlyBest('只有 7–9 点、17–19 点能用', '17–19 点')).toBe('只有 7–9 点、17–19 点能用，17–19 点最好');
    expect(onlyBest('只有 7–9 点能用', '7–9 点')).toBe('只有 7–9 点能用');
    expect(bestIn('只有 7–9 点能用', '15–17 点')).toBeUndefined();
    expect(bestIn('巳时（9:10–11 点）以后才能用', '9–11 点')).toBeUndefined();
  });
  it('1月21日理发：常看那份、预告那份都带最好的一段；卡上连着说，不另写「挑 15–17 点」；下回哪天剪说的也是这一段', async () => {
    expect(oftenOf('2027-01-21', 1, [{ e: 'titou' }]).days[0].tiers[0]).toMatchObject({ only: '只有 15–19 点能用', best: '15–17 点' });
    const t = teaser('titou', '2027-01', '2027-01-18'), d = [t.lead, t.best, t.near].find((x) => x?.date === '2027-01-21')!;
    expect(d).toMatchObject({ late: '只有 15–19 点能用', hour: '15–17 点' });
    const say = rowSay({ day: d, tags: ['最近的好日子'] }, { month: '2027-01', today: '2027-01-18', weekend }, warnSay(d, { ev: 'titou' }));
    expect(say).toBe('最近的好日子，但只有 15–19 点能用，15–17 点最好，还有\u00a03 天');
    at('2027-01-18T10:00');
    expect(await clockAt('titou', '2027-01-21')).toBe('15–17 点');
    const cut = (await nextCut('2027-01-18'))!.say, [, mm, dd, h] = /^(\d+)月(\d+)日（周.） (.+)$/.exec(cut)!;
    expect(h, cut).toBe(await clockAt('titou', `2027-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`));
  });
  it('「但只有几点能用」紧跟头一句，不接在「调休上班」后面（N02g-3）', () => {
    expect(warnSay({ date: '2027-02-14', tier: '上吉', late: '只有 7–9 点能用' } as TeaserDay, { ev: 'chuxing', work: true })).toEqual(['但只有 7–9 点能用', '这天调休上班']);
  });
});

describe('答案卡', () => {
  it('排在头一行的不叫「更好的一天」：上面没有可比的（16g-C）', () => {
    let seen = 0;
    for (const e of ['yanke', 'banjia', 'qiyue', 'zhuangxiu', 'jiaqu'] as const) for (const from of ['2026-12-23', '2027-01-05', '2027-02-10', '2027-03-20', '2027-05-02']) {
      const m = from.slice(0, 7), t = { ...teaser(e, m, from), year: teaser(e, m, from, 'year').year };
      const o: CardOpts = { month: m, today: from, weekend, ...cardBase(e, from) };
      const head = cardRows(t, o)[0];
      if (head) { seen++; expect(head.tags.length > 1 && head.tags[0] === '更好的一天', `${e} ${from} ${head.tags.join()}`).toBe(false); }
    }
    expect(seen).toBeGreaterThan(15);
  });
  it('首页「接着看装修」和选日子那张卡同一天，都不拿逢杨公忌的那天打头（N24g-4）', async () => {
    at('2026-12-25T13:20');
    expect(bigAvoid('2026-12-29')).toMatch(/杨公忌/);
    const a = (await aheadDay('2026-12-25', 'zhuangxiu', HOME))!;
    expect(a.d).not.toBe('2026-12-29');
    const page = (await see('#/pick?e=zhuangxiu', { jia: HOME, tag: 'zx' })).face.join('\n');
    for (const d of [a.d, a.best?.d]) if (d) expect(page).toContain(cn(d));
    expect(cardBase('titou', '2026-12-25').avoid).toBeUndefined(); // 理发这类小事不避
  }, 90000);
  it('只有闽台通书才避的俗忌，页顶那句说「别处照用」；处处都讲究的照原话（14g-D）', () => {
    expect(sujiLead('5月3日、5月24日逢披麻日（闽台通书列为嫁娶忌）')).toBe('这个月能办的日子，只有闽南、台湾一带讲究避开（5月3日、5月24日逢披麻日），别处照用。');
    expect(sujiLead('8月3日逢农历七月（鬼月）')).toBe('这个月能办的日子都碰上俗忌：8月3日逢农历七月（鬼月）。');
  });
  it('「勾绞日」「当梁日」头一回出现带一句白话，照算法说', () => {
    expect(plainCaution('女命勾绞日（属虎忌亥日）')).toBe('按女方生肖（属虎），这天（亥日）是「勾绞日」（从女方属相起数建除十二位，数到「收」的那一位），古书说不宜嫁娶');
    expect(plainCaution('女命当梁日（属虎忌巳日）')).toContain('数到「平」的那一位');
  });
});

describe('装修那条线、约人、分享的字', () => {
  it('装门赶不上的，「换一天」点进去直接列好日子（带 huan=1）', async () => {
    at('2027-01-06T12:20');
    const ls = { 'huangli.picked.v1': { zhuangxiu: '2026-12-25', anmen: '2027-02-17', banjia: '2027-04-02' }, 'huangli.after.v1': { '装修|2026-12-25': 'ok' }, 'huangli.picked.info.v1': { 'anmen|2027-02-17': { n: '装门', a: '2026-12-29', t: '次吉', j: '我家' } }, 'huangli.follow.v1': { '水电验收|2026-12-25': '2027-01-13' } };
    const a = (await see('#/wode', { jia: HOME, ls, tag: 'reno' })).el.querySelector('a[aria-label="换一天装门"]');
    expect(a?.getAttribute('href')).toMatch(/e=anmen.*&huan=1$/);
  }, 90000);
  it('黄历说宜请客、自己那格又不是「缓一缓」的周六，约人算得上（N37-7）', async () => {
    at('2026-12-25T20:30');
    const days = await forMeDays('1991-08-16', '2026-12-26', 5);
    expect(days[0].tiers.yanke).toBe('上吉');
    expect(days[0].items.find((x) => x.kind === 'ren')!.word).not.toBe('缓一缓');
    expect(openDays(days, 'ren')).toContain('2026-12-26');
  });
  it('平常日子图上写「大事另挑日子」，复制的字也是这一句', () => {
    const t = { ji: [], jiMore: false, jiNote: '逢月忌日' };
    expect(jiBody({ ...t, yi: [], summary: '总的来说：上班、出门照常，大事另挑日子。' })).toBe('大事另挑日子（逢月忌日）');
    expect(jiBody({ ...t, yi: ['祭祀'], summary: '总的来说：宜祭祀；上班、出门照常，别的大事另挑日子。' })).toBe('大事都不宜（逢月忌日）');
    expect(jiBody(t)).toBe('大事都不宜（逢月忌日）');
  });
});
