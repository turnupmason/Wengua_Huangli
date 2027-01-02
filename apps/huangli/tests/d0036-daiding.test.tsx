/**
 * D-0036（创始人 2026-12-19）第八轮待定 15 条里要改的 6 条：3 单身安床、7 免费孕妇按天、8 开店第一件让开假日、
 * 10 安床除夕比冲夫妻一方更靠后、11 月忌小事说出是哪部书、15 免费合婚最近能办的月份。只用虚构资料。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { setImmediate as yieldToRunner } from 'node:timers/promises';
import { resolve } from 'node:path';
import { answerFree, eventMonth, leafAnswer, smallWhyOf, teaserOf } from '../server/almanac';
import { dayFacts } from '../server/yuxiaji';
import { compareZonghe, isGood, noHourDay, tierOf, zhuKey, type Couple, type Zhu } from '../src/domain/almanacShared';
import { leafSummary, smallSay } from '../src/domain/plain';
import { todayShare } from '../src/domain/share';
import { zhuWire } from '../src/services/api';
import { zhuOf, type Jia } from '../src/services/jia';
import { rankMonth } from '../src/domain/rank';
import { nearOrder, sinkSame } from '../src/domain/pro';
import { holidayOf } from '../src/domain/holidays';
import { hehunWhen, hunNearMonth } from '../src/ui/dianji/tools/HehunTool';
import type { HehunResult } from '../src/domain/hehun';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8');
const LIU = /六十女/;

describe('第 3 条：单身按「我家」那一套认，不再拿 gz 等于 nv 认', () => {
  const her: Jia = { name: '某女士', single: true, sex: '女', birth: '1995-05-01' };
  const couple: Jia = { name: '甲先生家', birth: '1995-03-01', nvBirth: '1995-09-01' };
  it('我家：一个人的那一套带 one，夫妻同年同干支不带；随请求发出，缓存键分得开', () => {
    const a = zhuOf(her)!, b = zhuOf(couple)!;
    expect(a).toMatchObject({ gz: '乙亥', nv: '乙亥', one: '1' });
    expect(b.gz).toBe('乙亥');
    expect(b.nv).toBe('乙亥');
    expect(b.one).toBeUndefined();
    expect(zhuWire(a)).toEqual({ gz: '乙亥', nv: '乙亥', one: '1' });
    expect(zhuKey(a)).not.toBe(zhuKey(b));
  });
  it('安床：夫妻同年同干支照看六十女，一个人（女）不看', () => {
    const days = (z: Zhu) => eventMonth('2027-03', 'anchuang', undefined, z).days;
    const two = days({ gz: '乙亥', nv: '乙亥' }), one = days({ gz: '乙亥', nv: '乙亥', one: '1' });
    const hit = (xs: typeof two) => xs.filter((d) => [...d.cautions, ...(d.zonghe?.xz?.notes ?? [])].some((c) => LIU.test(c))).length;
    expect(hit(two)).toBeGreaterThan(0);
    expect(hit(one)).toBe(0);
    // 等级逐日不变（六十女只提醒）
    expect(two.map(tierOf)).toEqual(one.map(tierOf));
  });
  it('服务器只收 one=1，别的值算资料不对', () => {
    const q = (one: string) => answerFree('/api/almanac/teaser', new URLSearchParams({ m: '2026-12', e: 'anchuang', from: '2026-12-19', gz: '乙亥', nv: '乙亥', one }), new Date('2026-12-19T04:00:00Z'));
    expect(q('1').status).toBe(200);
    expect(q('2').status).toBe(400);
  });
  it('页面不再用 gz 等于 nv 认一个人', () => {
    const pv = pickSource;
    expect(pv).not.toMatch(/nv !== (adultZhu\?|zhu)\.gz|nv === zhu\.gz/);
    expect(readFileSync(resolve(__dirname, '../server/xiangzhu.ts'), 'utf8')).toMatch(/event === 'anchuang' && zhu\.nv && gzOk\(zhu\.nv\) && !zhu\.one/);
  });
});

describe('第 7 条：免费孕妇提醒按天判预产期，和会员一致', () => {
  it('预产期以后的日子不按孕妇排、不带胎神那一句；预产期以前照旧', () => {
    // 2027-09：不勾孕妇最好是 9/17，勾了孕妇是 9/4（9/17 胎神在床，同级排后）
    const plain = teaserOf('2027-09', 'anchuang', undefined, null);
    const preg = teaserOf('2027-09', 'anchuang', undefined, null, undefined, undefined, true);
    expect([plain.best!.date, preg.best!.date]).toEqual(['2027-09-17', '2027-09-04']);
    // 预产期 9/10：9/17 已过预产期，不再按孕妇排后，和会员 taishenPrefer（pregnantOn）一样
    expect(teaserOf('2027-09', 'anchuang', undefined, null, undefined, undefined, true, undefined, '2027-09-10').best!.date).toBe('2027-09-17');
    // 预产期在月底：和整月按孕妇一样
    expect(teaserOf('2027-09', 'anchuang', undefined, null, undefined, undefined, true, undefined, '2027-09-30').best).toEqual(preg.best);
    // 2027-03：3/27 胎神正在床——D-0037 Q2 B 起跨档排后，有别的好日子时不当最好；预产期 3/20 以后照常算 3/27、不带胎神那一句
    const m3 = teaserOf('2027-03', 'anchuang', undefined, null, undefined, undefined, true).best!;
    expect(m3.date).not.toBe('2027-03-27');
    expect(m3.ts ?? '').not.toMatch(/胎神正在床/);
    expect(teaserOf('2027-03', 'anchuang', undefined, null, undefined, undefined, true, undefined, '2027-03-20').best!.date).toBe('2027-03-27');
    expect(teaserOf('2027-03', 'anchuang', undefined, null, undefined, undefined, true, undefined, '2027-03-20').best!.ts).toBeUndefined();
  });
  it('接口收 pd（只收日期），不合法的不收', () => {
    const q = (pd: string) => answerFree('/api/almanac/teaser', new URLSearchParams({ m: '2027-01', e: 'anchuang', from: '2026-12-19', p: '1', pd }), new Date('2026-12-19T04:00:00Z'));
    expect(q('2027-01-01').status).toBe(200);
    expect(q('明天').status).toBe(400);
  });
  it('页面发预产期，去掉 shortcut 注释', () => {
    const pv = pickSource;
    expect(pv).toMatch(/fetchTeaser\(month, event(?: as EventId)?, from0, couple, zhu, preg, pDue, (?:'now'|when), certWd, offWo[,)]/ /* 第十一轮：要上班日办的事另带假日地区 */);
    expect(pv).not.toMatch(/shortcut：预产期所在那个月仍整月按孕妇预告/);
  });
});

describe('第 8 条：开店日课第一件逢法定假日同级排后、不当第一张', () => {
  it('同级里假日沉到后面（元旦）', () => {
    const d = (date: string) => ({ date, ganzhi: '甲子', level: '吉', cautions: [], ji: [], reasons: [], zonghe: { tier: '次吉', why: [], yes: [], no: [], key: [] } }) as never;
    const hol = (x: { date: string }) => !!holidayOf(x.date, 'cn') && !holidayOf(x.date, 'cn')!.work;
    const out = sinkSame(nearOrder([d('2027-01-01'), d('2027-01-04'), d('2027-01-09')]), () => '0', hol);
    expect(out.map((x: { date: string }) => x.date)).toEqual(['2027-01-04', '2027-01-09', '2027-01-01']);
  });
  it('接线：只管第一件、算进排后与让开的理由', () => {
    const pv = src('ui/ProView.tsx');
    expect(pv).toMatch(/const holLate = \(d: Pick<Judged, 'date'>\) => firstNear && !!holOf\(d\.date\) && !holOf\(d\.date\)!\.work;/);
    expect(pv).toMatch(/wedClash\(d\) \|\| holLate\(d\) \|\|/);
    expect(pv).toMatch(/放假，多数单位不办公，签约、办手续不便/);
  });
});

describe('第 10 条：安床同级都排后时，除夕排在冲夫妻一方那天后面', () => {
  const zhu = { gz: '丙午', nv: '乙亥', shan: '子' };
  it('2027-02：冲丈夫的 2/26 当首选，除夕 2/5 在后（等级不变），排后说明白', () => {
    const days = eventMonth('2027-02', 'anchuang', undefined, zhu).days;
    const cx = days.find((d) => d.date === '2027-02-05')!, ch = days.find((d) => d.date === '2027-02-26')!;
    expect(tierOf(cx)).toBe(tierOf(ch));
    expect(ch.zonghe!.back).toContain('冲夫妻里另一位的生肖');
    expect(compareZonghe(ch, cx)).toBeLessThan(0);
    const r = rankMonth(days.filter((d) => isGood(d) && tierOf(d) === tierOf(cx) && ['2027-02-05', '2027-02-26'].includes(d.date)));
    expect(r.best[0].date).toBe('2027-02-26');
    expect(r.behind[0]).toMatchObject({ date: '2027-02-05' });
    expect(r.behind[0].why).toMatch(/比2月26日要避开的更多，同级排在后面/);
  });
});

describe('第 11 条：点不出凶日名的，说出是哪部书的逐日表说不宜', () => {
  it('2027-04-29 月忌（1.43.0 换例，原 4-20 洗澡变平）：洗澡是《玉匣记》说不宜，记着出处，总评、分享不说（D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说）', () => {
    expect(smallWhyOf('2027-04-29', leafAnswer('2027-04-29').tiers ?? {}, dayFacts('2027-04-29'))).toMatchObject({ muyu: ['《玉匣记》'] });
    const l = leafAnswer('2027-04-29');
    const sum = leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: l.smallWhy }).text;
    expect(sum).not.toMatch(/洗澡|另有老书说/);
    expect(todayShare(l).summary).not.toMatch(/洗澡/);
    // 免费接口同一份
    expect(answerFree('/api/almanac/day', new URLSearchParams('d=2027-04-29')).body).toEqual(l);
  });
  it('不限《玉匣记》《鳌头》：只因《剋择讲义》俗忌降等的也说书名（2031-12-27 理发逢天瘟日；1.43.0 换例，原 2027-07-08 看病也变凶），会员、免费、分享同一句', () => {
    const l = leafAnswer('2031-12-27');
    expect(l.smallWhy?.titou).toEqual(['天瘟']); // 回归 rg3 z8-B2：《剋择讲义》俗忌压到凶的点出凶日名，和选日子结论同一主因
    const sum = leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: l.smallWhy }).text;
    expect(sum).toMatch(/理发逢「天瘟」凶日，老书说不宜（不是月忌）/);
    expect(todayShare(l).summary).toMatch(/理发[^；。]*这天不宜/); // 发出去的不写凶神名字（N13g-1）
    expect(todayShare(l).summary).not.toContain('天瘟');
    expect(answerFree('/api/almanac/day', new URLSearchParams('d=2031-12-27')).body).toEqual(l);
  });
  // 2025–2028 逐日核过一遍（四年 1461 天，交付记录）；这里只核 2027 一年，免得全量跑时超时
  it('2027 撕页总评里不再有「另有老书说」（每一天都说得出是哪部书或哪个凶日）', async () => {
    for (let i = 0; i < 365; i += 1) {
      // 全年计算可能超过一分钟，分批让测试进程上报进度，仍逐日核对。
      if (i % 14 === 0) await yieldToRunner();
      const d = new Date(Date.UTC(2027, 0, 1) + i * 864e5).toISOString().slice(0, 10);
      const l = leafAnswer(d);
      expect(leafSummary(l.huangHei, l.yi, l.ji, '这天', l.tiers, [], { smallWhy: l.smallWhy }).text, d).not.toMatch(/另有老书说/);
    }
  }, 300_000);
  it('协纪等别的书说忌的也说书名', () => {
    expect(smallSay({ titou: '凶', muyu: '平', qiuyi: '平', kaoshi: '平' }, { yueji: true, smallWhy: { titou: ['《协纪辨方书》'] } })).toMatch(/^看病照常；《协纪辨方书》逐日表说这天不宜理发（不是月忌）/);
  });
  // D-0042 第二节第 3 条（30 天验收 L02-6）：洗澡天天洗，不当一件忌说
  it('没有书、没有凶日名的照旧；洗澡不说', () => {
    expect(smallSay({ titou: '凶', muyu: '凶', qiuyi: '平', kaoshi: '平' }, { yueji: true, smallWhy: { titou: ['《鳌头通书》'], muyu: ['《玉匣记》'] } })).toBe('看病照常；《鳌头通书》逐日表说这天不宜理发（不是月忌），不急的改天');
    expect(smallSay({ titou: '凶', muyu: '次吉', qiuyi: '次吉', kaoshi: '凶' }, { yueji: true })).toBe('看病照常；理发另有老书说这天不宜（不是月忌），不急的改天；考试照常去'); // 第十一轮 D-0039：看病、考试日子改不了，不说「不宜」，写照常去
    // 杨公忌：考试日子改不了，不说不宜（第十一轮 D-0039）
    expect(smallSay({ titou: '平', muyu: '凶', qiuyi: '平', kaoshi: '凶' }, { yang: true, smallWhy: { muyu: ['《玉匣记》'] } })).toBe('小事、日常出门照常；考试照常去');
  });
  it('凶日名照旧优先（只是说明，等级不变）', () => {
    expect(leafAnswer('2027-01-21').smallWhy?.qiuyi).toEqual(['天吏']);
  });
});

describe('第 15 条：免费合婚「最近能办」按一天天核对过的月份（只说月份）', () => {
  const couple: Couple = { bride: '卯', groom: '子' };
  const real = (m: string, e: string, from: string, c?: Couple, z?: Zhu) => Promise.resolve(teaserOf(m, e as never, c, from, z, undefined, false, '2026-12-19') as never);
  it('和免费选日子预告、会员逐日最近的次吉以上同一个月', async () => {
    const m = await hunNearMonth(couple, undefined, '2026-12-19', real);
    // 会员：逐月看第一个次吉以上（不算没有能用时辰的）
    let first: string | undefined;
    for (let i = 0; i < 36 && !first; i++) {
      const mm = new Date(Date.UTC(2026, 11 + i, 1)).toISOString().slice(0, 7);
      first = eventMonth(mm, 'jiaqu', couple).days.find((d) => d.date >= '2026-12-19' && isGood(d) && tierOf(d) !== '平' && !noHourDay(d))?.date;
    }
    expect(m).toBe(first!.slice(0, 7));
  });
  it('这个月没有、只有「平」的跳到下个月；一年都没有的往后一年找', async () => {
    const seq: Record<string, object> = { '2026-12': { top: 0, flat: 2 }, '2027-01': { top: 0, flat: 0, year: { top: 0, flat: 3, first: '2027-03', firstTop: null } }, '2028-01': { top: 0, flat: 0, year: { top: 4, flat: 1, first: '2028-02', firstTop: '2028-05' } } };
    const asked: string[] = [];
    const fake = (m: string) => (asked.push(m), Promise.resolve((seq[m] ?? { top: 0, flat: 0, year: { top: 0, flat: 0, first: null, firstTop: null } }) as never));
    expect(await hunNearMonth(couple, undefined, '2026-12-19', fake)).toBe('2028-05');
    expect(asked).toEqual(['2026-12', '2027-01', '2028-01']);
  });
  it('分享、复制文字只说月份，不说哪天', () => {
    const plan = { soon: ['2027年5月5日至6月5日（节气四月，巳月）'], best: [], soonAt: ['2027-05'] } as unknown as HehunResult['plan'];
    expect(hehunWhen(plan, undefined, '2027-02')).toEqual(['最近能办的月份：2027年2月']);
    expect(hehunWhen(plan, undefined, null)).toEqual([]);
    expect(hehunWhen(plan)).toEqual(['最近能办的月份：2027年5月5日至6月5日'] /* r14h-7：发给新娘的图上不写节气月名和「未一天天核对」 */);
  });
});

describe('独立回归 reg9 四处', () => {
  it('N1：婚期没定时安床卡说「安床在婚期之前办」，不写死「纳采」', () => {
    const pv = src('ui/ProView.tsx');
    expect(pv).not.toMatch(/天不列（纳采在婚期之前办）/);
    expect(pv).toMatch(/天不列（\$\{it\.label\.replace\(\/（\.\*\?）\/g, ''\)\}在婚期之前办）/);
  });
  it('N2：安床冲的是主事的丈夫时，直接说「这天冲丈夫（属马）」，不说「冲夫妻里另一位」', async () => {
    const { xzOwners } = await import('../src/domain/plain');
    const zhu = { gz: '丙午', nv: '乙亥', shan: '子', who: ['丈夫', '妻子'] as [string, string] };
    const days = eventMonth('2027-02', 'anchuang', undefined, { gz: '丙午', nv: '乙亥', shan: '子' }).days.filter((d) => isGood(d) && !noHourDay(d));
    const r = rankMonth(days, true, undefined, { owners: xzOwners(zhu) });
    const b = [...r.behind, ...rankMonth(days.filter((d) => d.date !== r.best[0].date), true, undefined, { owners: xzOwners(zhu) }).behind].find((x) => x.date === '2027-02-26');
    expect(b?.why).toMatch(/这天冲丈夫（属马）/);
    expect(b?.why).not.toMatch(/另一位/);
    // 服务器分类字样不动
    expect(days.find((d) => d.date === '2027-02-26')!.zonghe!.back).toContain('冲夫妻里另一位的生肖');
  });
  it('S1：折叠外的说法不带卷数（土符、土王用事、月忌）', async () => {
    const { say } = await import('../src/domain/say');
    const { plainYxj } = await import('../src/domain/plain');
    expect(say('这天是土符日（古书说忌动土）：土神所在，忌破土、兴造动土（推法据《协纪辨方书》卷六）')).toBe('这天是土符日，古书说不宜破土、动土、盖房');
    expect(plainYxj('土王用事后（至四立前一日）：忌兴造动土（《协纪辨方书》卷十）')).not.toMatch(/卷[一二三四五六七八九十]/);
    expect(src('domain/plain.ts')).not.toMatch(/《协纪辨方书》卷十说月忌不忌/);
  });
});
