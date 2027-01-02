/** 第十轮复测 P 组（选日子）：同一个结论只从一处算，扫整年核。 */
import { readFileSync } from 'node:fs';
import { answerTeaser, calCells, eventMonth, leafAnswer, leafOf, yearCount } from '../server/almanac';
import { commonYi, isJiDay } from '../src/domain/digest';
import { todayShare } from '../src/domain/todayShare';
import { kzRow } from '../src/domain/booksSay';
import { dayReason, leadReason, nearGood, orderMine, rowWhy, sujiSkip, whichDay } from '../src/domain/decisive';
import { bookHref } from '../src/domain/dianji';
import { searchEvents } from '../src/domain/eventSearch';
import { holidayOf, isOfficeDay, type HolidayRegion } from '../src/domain/holidays';
import { icsCalendar } from '../src/domain/ics';
import { bestWhy, fewSay, hourAltDay } from '../src/domain/rank';
import { goodYi, leafTags, plainBooks, plainLead, plainVotes } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { chongWang, EVENT_LIST, isGood, jumpDay, noHourDay, showLabel, tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';

const YEAR = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`);
const scan = (e: EventId, couple?: object, zhu?: object): AlmanacJudgedData[] => YEAR.flatMap((m) => (eventMonth as (...a: unknown[]) => { days: AlmanacJudgedData[] })(m, e, couple, zhu).days);
const txt = (x: unknown): string => (typeof x === 'string' ? x : JSON.stringify(x) ?? '');

describe('z7-N2：《剋择讲义》说忌的那天，不说「古书都说可以」', () => {
  it('全部事项、一整年', () => {
    let hit = 0;
    for (const { id } of EVENT_LIST) for (const j of scan(id, id === 'jiaqu' ? { bride: '丑', groom: '亥' } : undefined)) {
      if (!j.zonghe || kzRow(j).says !== 'no') continue;
      hit++;
      for (const s of [plainVotes(j.zonghe), plainLead(j.zonghe, tierOf(j)), plainBooks(j.zonghe, tierOf(j)), leadReason(j), rowWhy(j), dayReason(j), bestWhy(j)].map(txt)) expect(s, `${id} ${j.date}`).not.toMatch(/都说可以|没有反对|都赞成/);
    }
    expect(hit).toBeGreaterThan(50);
  }, 240000);
});

describe('z7-N3：「正冲天嗣」这类行话不直接写给备孕、怀孕的人', () => {
  it('婚嫁、安床带出生年扫一整年', () => {
    let hit = 0;
    for (const couple of [{ bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' }, { bride: '卯', groom: '寅', brideGz: '己卯', groomGz: '戊寅' }]) for (const j of scan('jiaqu', couple)) {
      if ((j.zonghe?.why ?? []).some((w) => /冲天嗣/.test(w))) hit++;
      for (const s of [leadReason(j), rowWhy(j), dayReason(j), bestWhy(j)].map(txt)) expect(say(s), j.date).not.toMatch(/冲(天嗣|天官|妻星|夫星)/);
    }
    expect(hit).toBeGreaterThan(0);
  }, 120000);
});

describe('p13-N6、p04-N3：只是去领证，推荐的都是工作日', () => {
  const WHO: [string, Record<string, string>][] = [['只填生肖', { b: '辰', g: '寅' }], ['带两人出生年', { b: '辰', g: '寅', bg: '庚辰', gg: '戊寅' }]];
  for (const wd of ['us', 'cn'] as HolidayRegion[]) for (const [name, who] of WHO) {
    it(`${wd}，${name}：全年每个月`, () => {
      let n = 0;
      for (const m of YEAR) {
        const q = new Map(Object.entries({ m, e: 'jiaqu', from: '2026-12-22', wd, scope: 'full', ...who }));
        const { status, body } = answerTeaser((k) => q.get(k) ?? null, new Date('2026-12-22T15:00:00Z'));
        expect(status).toBe(200);
        const t = body as unknown as { best?: { date: string; near?: { date: string } }; year?: { near?: { date: string } } };
        for (const d of [t.best?.date, t.best?.near?.date, t.year?.near?.date]) if (d) { n++; expect(isOfficeDay(d, holidayOf(d, wd)), `${m} ${d}`).toBe(true); }
      }
      expect(n).toBeGreaterThanOrEqual(12);
    }, 240000);
  }
  it('不填资料：先问生肖，一天也不推', () => {
    const q = new Map(Object.entries({ m: '2027-01', e: 'jiaqu', from: '2026-12-22', wd: 'us', scope: 'full' }));
    expect(answerTeaser((x) => q.get(x) ?? null, new Date('2026-12-22T15:00:00Z')).body).toEqual({ error: 'couple' });
  });
});

describe('p10-N1、p07-N1：「前后三天没有更好的」和圈几天排先后同一处', () => {
  it('签约、考试、出行，一年里每一天都问一遍', () => {
    for (const e of ['qiyue', 'kaoshi', 'chuxing'] as EventId[]) {
      const all = scan(e);
      for (let i = 3; i < all.length - 3; i++) {
        const near = all.slice(i - 3, i + 4), first = orderMine(near)[0], r = whichDay(all, all[i], '2027-01-01')!;
        // 说「没有更好的」的，圈这七天时它就排第一（同等级同理由的除外）；说有的，指的就是排第一的那天
        if (r.kind === 'none') expect(orderMine([first, all[i]].reverse())[0].date === all[i].date || tierOf(first) === tierOf(all[i]) || /凶/.test(tierOf(first)) /* 第十一轮 r08-3：最好的也是凶，不劝人改过去 */, `${e} ${all[i].date}`).toBe(true);
        else expect(r.show.date, `${e} ${all[i].date}`).toBe(first.date);
      }
    }
  }, 240000);
  it('p12-N1：同几天换个顺序圈，先后不变；第一名不是没有能用时辰的（有得选时）', () => {
    for (const zhu of [undefined, { gz: '庚午' }]) {
      const all = scan('banjia', undefined, zhu);
      for (let i = 0; i + 5 <= all.length; i += 5) {
        const ds = all.slice(i, i + 5), a = orderMine(ds), b = orderMine([...ds].reverse());
        expect(a.map((d) => d.date)).toEqual(b.map((d) => d.date));
        if (noHourDay(a[0])) expect(ds.filter((d) => tierOf(d) === tierOf(a[0])).every(noHourDay), a[0].date).toBe(true);
      }
    }
  }, 120000);
});

describe('p15-N3：最近的好日子，免费预告和会员页是同一天', () => {
  it('几件常办的事，一年里每个月从头看', () => {
    for (const e of ['banjia', 'kaiye', 'jiaqu'] as EventId[]) {
      const couple = e === 'jiaqu' ? { bride: '辰', groom: '寅' } : undefined;
      const days = scan(e, couple).filter((d) => isGood(d) && !noHourDay(d));
      for (const m of YEAR.slice(0, 6)) {
        const got = yearCount(m, e, couple, `${m}-01`).near;
        const mine = nearGood(days.filter((d) => d.date >= `${m}-01`), (d) => ({ tier: tierOf(d), sj: sujiSkip(d.cautions) || chongWang(d), jump: jumpDay(d) > 0 }));
        if (mine) expect(got?.date, `${e} ${m}`).toBe(mine.date);
      }
    }
  }, 240000);
});

describe('p24-N2：日子好、时辰都和新人不合的，先说日子好，再给看哪天', () => {
  it('六对新人扫一整年', () => { // 1.43.0 换例：补乙亥、丁丑一对（原五对只剩 3 天有别的日子可看）
    let hit = 0, alt = 0;
    for (const [g, b] of [['丁丑', '乙亥'], ['甲戌', '丙子'], ['壬申', '癸酉'], ['己卯', '庚辰'], ['丙子', '丁丑'], ['乙亥', '丁丑']]) {
      const all = scan('jiaqu', { groom: g[1], bride: b[1], groomGz: g, brideGz: b }) as (AlmanacJudgedData & { few?: string })[];
      for (const d of all) {
        if (!d.few?.startsWith('＃') || !isGood(d) || tierOf(d) === '平') continue;
        hit++;
        const t = fewSay(d, all, (x) => `${Number(x.slice(5, 7))}月${Number(x.slice(8))}日（周）`), x = hourAltDay(d, all);
        expect(t).toMatch(/^日子好，只是/);
        if (!x) continue;
        alt++;
        expect(t).toMatch(/时辰介意的看\d+月\d+日（周，(上吉|次吉)）$/);
        expect(x.few?.startsWith('＃')).toBeFalsy();
      }
    }
    expect(hit).toBeGreaterThan(3);
    expect(alt).toBeGreaterThan(3);
  }, 240000);
});

describe('p26-6：每部书怎么说，书名落到讲这件事的那一节', () => {
  it('《玉匣记》婚嫁、《鳌头》出行、《董公》四月；没给事项的到封面', () => {
    const s = (h: string | null) => decodeURIComponent(h ?? '');
    expect(s(bookHref('《玉匣记》', 'jiaqu', '巳'))).toMatch(/s=十五、婚嫁$/);
    expect(s(bookHref('《鳌头通书》', 'chuxing', '巳'))).toMatch(/s=出行与行船$/);
    expect(s(bookHref('《董公选择日要览》', 'jiaqu', '巳'))).toMatch(/s=四月（巳月/);
    expect(s(bookHref('《玉匣记》'))).not.toContain('s=');
  });
});

describe('搜索：过世、打地基', () => {
  it('p19-1：说家里人没了的给丧事，丢了东西的不给', () => {
    for (const q of ['外婆没了', '爷爷走了', '外公老了']) expect(searchEvents(q).hits.map((h) => h.id), q).toContain('chubin');
    for (const q of ['钱没了', '手机没了', '货没了']) expect(searchEvents(q).hits.some((h) => ['anzang', 'chubin', 'chuling', 'chengfu', 'rulian'].includes(h.id)), q).toBe(false);
  });
  it('p29-N1：打地基只归到破土动工', () => {
    for (const q of ['打地基', '今天打地基', '奠基']) expect(searchEvents(q).hits.map((h) => h.id), q).toEqual(['dongtu']);
  });
});

describe('p37-N3：加到日历带钟点', () => {
  it('有推荐时辰的放在那个钟点，前一晚 8 点提醒；没有的全天', () => {
    const at = icsCalendar([{ title: '搬家', date: '2027-01-08', at: [9, 11] }]);
    expect(at).toContain('DTSTART:20270108T090000');
    expect(at).toContain('DTEND:20270108T110000');
    expect(at).toContain('TRIGGER:-PT13H');
    const day = icsCalendar([{ title: '搬家', date: '2027-01-08' }]);
    expect(day).toContain('DTSTART;VALUE=DATE:20270108');
    expect(day).toContain('TRIGGER:-PT4H');
  });
});

describe('p03-N2：月历空心点和当天那句「黄道日，但」同一个认法', () => {
  it('一整年每一天', () => {
    let soft = 0;
    for (const m of YEAR) for (const c of calCells(m)) {
      expect(isJiDay(todayShare(leafAnswer(c.date) as never)), `${c.date} 绿点和「吉利的一天」要一样`).toBe(c.huangdao && !c.baishi && !c.soft);
      if (!c.huangdao || c.baishi) { expect(c.soft, c.date).toBeFalsy(); continue; }
      const l = leafOf(c.date);
      expect(!!c.soft, c.date).toBe(!commonYi(goodYi(l.yi, l.tiers).map(showLabel)).length || /^黄道日，但/.test(leafTags(l)[0].text)); // 2027-01-02：没有一件常办的大事，也不标绿
      if (c.soft) soft++;
    }
    expect(soft).toBeGreaterThan(5);
  }, 240000);
});

describe('v12-N6：括号里再带生肖的不拆成两半', () => {
  it('冲宅主', () => {
    const t = say('最好是6月8日（6月5日更早，但冲宅主（属鸡），不推荐）');
    expect(t).toContain('冲属鸡的宅主');
    expect(t).not.toMatch(/宅主；属鸡/);
  });
});

describe('p11-N2：「吞胎」不吓人，看今年、看明年都一样说', () => {
  it('写明叫什么，接着说不碍结婚', () => {
    for (const y of ['今年', '2027年']) expect(say(`${y}（未年）属牛的新娘犯白虎吞胎：旧俗说宜取太阳、麒麟星到宫、三合六合拱照或贵人登天时制化（整年只提醒）`)).toBe(`${y}（未年）属牛的新娘逢「白虎吞胎」，是条老讲究，不碍结婚，照常办就行`);
  });
});

describe('p14-5：选日子的胎神和今日页、分享同一套白话', () => {
  it('详情不再照念「一带、屋外正南方」；落地页不叫人回头找那段文字', () => {
    const pick = readFileSync(`${__dirname}/../src/ui/PickView.tsx`, 'utf8');
    expect(pick).toContain('taishenPlain(now');
    expect(pick).not.toContain('taishenOnly');
    expect(pick).not.toContain('看分享给你的那段文字'); // p38-N6
  });
});

describe('p24-N2：推荐框「要留意」也指到同一天', () => {
  it('推荐框、列表、详情都从 hourAltDay 拿', () => {
    const pick = readFileSync(`${__dirname}/../src/ui/PickView.tsx`, 'utf8');
    expect(pick).toContain('bjLocal(altIn(t, d), d)');
    expect(pick.match(/hourAltDay\(/g)!.length).toBe(2); // 推荐框、详情；列表走 fewSay（里面同一个函数）
  });
});
