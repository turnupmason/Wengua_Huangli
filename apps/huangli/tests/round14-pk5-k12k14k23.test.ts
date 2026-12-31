/**
 * fix14 pk5：K12（头七、冬至这类日子定了的祭拜不说「另挑」；做七分享图素色）、K14（满月酒、宴客分享带开席一行；搬家等分享带好时辰）、
 * K23（分享图印章只按等级，提醒放正文）。只改说法，不改等级。
 */
import { folkElse, folkGo } from '../src/domain/calendarShare';
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { basisOf, eventMonth } from '../server/almanac';
import { COUPLE_EVENTS, FOR_WHO, pickArgs } from '../src/services/pickArgs';
import { shareFam, type Jia } from '../src/services/jia';
import { EVENT_LIST, isGood, tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { xzOwners } from '../src/domain/plain';
import { lateHead } from '../src/domain/rank';
import { BANQUET_LINE, babyDayHours, banquetLine, dayShareLines, fixedDay, heedItems, hourHeed, jieLingOf, shareText, type DayShareOpts } from '../src/domain/share';
import { hourWhy, mindOf } from '../src/domain/hourSay';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { sealOf, shareImageContent } from '../src/domain/shareImage';
import { ZUOQI_LABELS, zuoqi, zuoqiCaution } from '../src/domain/zuoqi';
import { jielingOf } from '../src/ui/common';
import { cardInk } from '../src/ui/dianji/toolShare';
import { toolsSrc } from './toolsSrc';

const TODAY = '2026-12-11';
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');

/** 照 PickView 的拼法组一份分享选项（同 round12-fx3 的 build，精简）。 */
function build(ev: EventId, date: string, jia: Jia, fix?: string, x: { fen?: string; wang?: string } = {}): DayShareOpts & { judged: AlmanacJudgedData; eventLabel: string } {
  const a = pickArgs({ event: ev, jia, today: TODAY, bride: '', groom: '', whoSel: null, fen: x.fen, wangBirth: x.wang });
  let j = (eventMonth(date.slice(0, 7), ev, a.couple, a.zhu).days as AlmanacJudgedData[]).find((d) => d.date === date)!;
  // PickView：从做七排期点进来的那一天加「照常办」一句（selJudged）
  if (fix) j = { ...j, cautions: [zuoqiCaution(fix), ...j.cautions] };
  const owners = xzOwners(a.zhu, !!jia.single || FOR_WHO.has(ev));
  return {
    date, eventLabel: ev, judged: j, hours: basisOf(date, ev, a.couple, a.zhu).hours, ev, shan: a.zhu?.shan, owners, single: jia.single, grave: a.zang, couple: a.couple,
    jiaWord: a.kidGz ? '孩子' : COUPLE_EVENTS.has(ev) ? '新人' : jia.single ? '我' : shareFam(jia),
    // 照 PickView 的 share.fam
    fam: jia.single ? (jia.nanName ?? '我') : a.kidGz ? '孩子' : a.zang ? (a.wangGz ? '过世的人' : '主祭的人') : '家里人',
  };
}
const imgText = (o: ReturnType<typeof build>) => {
  const img = shareImageContent(o);
  const seal = sealOf(img.tier, img.flatDown, img.late, img);
  return { seal, all: [seal.text, seal.sub, ...img.lines].join('\n'), img };
};

const NONE: Jia = {};
// x9：给外婆做七的我家（老公属羊、佳佳属猴、大门朝南）
const X9: Jia = { nanName: '老公', nvName: '佳佳', birth: '1991-09-20', nvBirth: '1992-06-18', lead: '丈夫', shan: '子', elders: [{ name: '妈妈', year: 1966 }], name: '我们家' } as Jia;
// 一个人
const ONE: Jia = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15' } as Jia;
// 夫妻以妻子为主
const WIFE: Jia = { name: '妻子为主', birth: '1990-02-10', nvBirth: '1992-06-18', lead: '妻子', shan: '子' } as Jia;
// x19：糯米（2026-11-14 生）
const X19: Jia = { birth: '1990-06-18', nvBirth: '1992-09-03', lead: '妻子', nanName: '老公', nvName: '晓晴', shan: '子', kids: [{ name: '糯米', birth: '2026-11-14', sex: '女', time: '08:30' }], elders: [{ name: '婆婆', year: 1963 }, { name: '公公', year: 1961 }], name: '我们家' } as Jia;
// k13：张哥家（坐子山，以张哥为主）
const K13: Jia = { name: '张哥家', nanName: '张哥', nvName: '张嫂', birth: '1982-05-10', nvBirth: '1984-08-20', lead: '丈夫', shan: '子' } as Jia;

describe('K12 头七、冬至：日子定了的祭拜，照常办，不说「另挑」', () => {
  it('做七排期点进来的每一次都带上叫法；只认这几个名字', () => {
    expect(toolsSrc()).toContain('&zq=${encodeURIComponent(x.label)}');
    expect(zuoqi('2026-12-08').map((x) => x.label).every((l) => ZUOQI_LABELS.includes(l))).toBe(true);
    expect(pickSource).toMatch(/\[\.\.\.ZUOQI_LABELS, '忌日'\]\.includes\(z\) && initial\.date && initial\.event === 'jisi'/);
  });
  it('撕页、详情、分享认同一句（头七与冬至、清明同一口径）', () => {
    const c = zuoqiCaution('头七');
    expect(jieLingOf([c])).toBe(c);
    expect(jielingOf('jisi', { cautions: [c] })).toBe('头七');
    expect(fixedDay([c])).toBe('这天是头七');
    expect(c).not.toMatch(/另挑日子[^，；]*$/);
    // 详情不再另写一遍（只在撕页第一句说）
    expect(pickSource).not.toContain('alm-why-note alm-jieling');
    // 撕页那两行：先照习俗祭拜，等级放后（原来找源码里的字样，写法一改就红）
    expect([folkGo('jisi', '头七'), folkElse('jisi', '凶')]).toEqual(['照习俗祭拜就好', '想另外择日的看这里：这天凶']);
  });
  for (const [name, jia] of [['x9 我们家', X9], ['不填', NONE], ['一个人', ONE], ['以妻子为主', WIFE]] as const) {
    it(`头七 2026-12-14（${name}）：分享第一句照常办，图上印「照常办」，不说另挑、不盖「不宜」，帮着挑时辰`, () => {
      const o = build('jisi', '2026-12-14', jia, '头七');
      const t = shareText(o);
      expect(t.split('\n')[0]).toMatch(/日，这天是头七，照常办（另外择日办的：(上吉|次吉|平|凶|大凶)）$/);
      expect(t).not.toContain('另挑日子');
      expect(t.split('照常办').length - 1).toBe(1); // 同一句只说一次
      expect(dayShareLines(o).hours).toBeTruthy();
      const { seal, all } = imgText(o);
      expect(seal.text).toBe('照常办');
      expect(seal.sub).toBe(`这天是头七；另外择日办的：${tierOf(o.judged)}`);
      expect(all).not.toContain('另挑日子');
      expect(heedItems(o.judged, []).map((x) => x.text).join()).not.toContain('头七');
    });
    it(`冬至 2026-12-22（${name}）：分享与图同样照常办，等级写明是给另外择日的`, () => {
      const o = build('jisi', '2026-12-22', jia);
      expect(jieLingOf(o.judged.cautions)).toMatch(/^这天是冬至：按节令/);
      const t = shareText(o);
      expect(t.split('\n')[0]).toContain(`这天是冬至，照常办（另外择日办的：${tierOf(o.judged)}）`);
      expect(t.split('照常').length - 1).toBe(1);
      expect(imgText(o).seal.text).toBe('照常办');
    });
  }
  it('普通日子（不从做七进来、不是节令）照旧按等级', () => {
    const o = build('jisi', '2026-12-14', X9);
    expect(fixedDay(o.judged.cautions)).toBe('');
    expect(shareText(o).split('\n')[0]).toMatch(/日，(凶（不宜）|平（可考虑）|大凶（很不宜）|上吉（可以办，很好）|次吉（可以办）)$/);
  });
  it('做七分享图素色：灰墨框字、白底，不用红', () => {
    expect(cardInk({ sang: true })).toEqual({ ink: '#4a4a46', bg: '#fafaf8' });
    expect(cardInk({}).ink).toBe('#1d2c28'); // 合婚、解梦、起名：墨色，和今日、选日子分享图一致（2026-12-17 改版）；白事仍是灰
    expect(toolsSrc()).toContain("file: '做七排期', sang: true");
  });
});

describe('K14 分享带时辰：满月酒、宴客带开席一行，和详情页同一句', () => {
  for (const [name, jia] of [['x19 糯米', X19], ['不填', NONE], ['以妻子为主', WIFE]] as const) {
    it(`满月酒 2026-12-14（${name}）`, () => {
      const o = build('manyue', '2026-12-14', jia);
      if (!isGood(o.judged)) return;
      const all = banquetLine(o.hours), line = `${/午宴.*晚宴/.test(all) ? all : BANQUET_LINE}${babyDayHours(o.hours, new Set(), o.win)}`; // 详情页 PickView：开席一行；第八轮 X7-2（x19）：满月酒另带白天拜神的好时辰；盲审四 v18m-3：图是发给客人的，只有一顿逢凶时不写「都标凶、另挑一天」
      expect(dayShareLines(o).hours).toBe(line);
      expect(shareText(o)).toContain(line);
      expect(imgText(o).img.lines).toContain(line);
    });
  }
  it('PickView 分享不再把满月酒、宴客的时辰去掉', () => {
    expect(pickSource).toContain('coupleLine, hours: cert ? undefined : data?.hours, win,') /* 第十轮复测 p13-2：只是去领证的不带时辰 */;
  });
  for (const [name, jia] of [['k13 张哥家', K13], ['不填', NONE], ['一个人', ONE]] as const) {
    it(`搬家 2027-01 好日子的分享都带好时辰（${name}）`, () => {
      const a = pickArgs({ event: 'banjia', jia, today: TODAY, bride: '', groom: '', whoSel: null });
      const good = (eventMonth('2027-01', 'banjia', a.couple, a.zhu).days as AlmanacJudgedData[]).filter(isGood).slice(0, 4);
      expect(good.length).toBeGreaterThan(0);
      for (const d of good) expect(shareText(build('banjia', d.date, jia))).toMatch(/\n(好时辰：|\d+–\d+ 点没有|\d+–\d+ 点里最好的是次吉)/); // 第八轮第二轮 z2：次吉时辰一句改「…的时辰都一般，挑次吉的」。原断言：/\n(好时辰：|\d+–\d+ 点没有)/
    });
  }
});

describe('K23 分享图印章只按等级', () => {
  for (const [name, jia] of [['k13 张哥家', K13], ['不填', NONE], ['以妻子为主', WIFE]] as const) {
    it(`破土动工 2027-03-06（${name}）：交节以后才能用的写在正文，印章按等级`, () => {
      const o = build('dongtu', '2027-03-06', jia);
      const { seal, img } = imgText(o);
      const late = lateHead(o.judged.cautions);
      const t = tierOf(o.judged);
      if (t === '上吉' || t === '次吉') expect(seal).toEqual({ text: '好日子', color: '#276a3f', sub: t === '上吉' ? '可以办，很好（上吉）' : '可以办（次吉）', hollow: t === '次吉' }); // 第十一轮 r38-6：先说白话
      expect(seal.text).not.toBe('留意');
      if (late && isGood(o.judged)) expect(img.lines.join('\n')).toMatch(/3:40|只有[^；\n]+能用/); // fix16 B3-23：凌晨交节、时段整段在交节以后的，正文说时段里能用的是哪几个
    });
  }
  it('全事项：上吉、次吉一律印「好日子」（丧事「可以办」），交节提醒都在正文；不再有「留意」章', () => {
    let lateN = 0;
    for (const { id } of EVENT_LIST) {
      if (id === 'jiaqu') continue; // 婚嫁要生肖，见下
      for (const m of ['2027-03', '2027-04']) {
        for (const d of eventMonth(m, id).days as AlmanacJudgedData[]) {
          const t = tierOf(d);
          if (!(t === '上吉' || t === '次吉') || !lateHead(d.cautions)) continue;
          const img = shareImageContent({ date: d.date, eventLabel: id, judged: d, ev: id });
          const seal = sealOf(img.tier, img.flatDown, img.late, img);
          expect(['好日子', '可以办', '照常办']).toContain(seal.text);
          if (/^(kaoshi|qiuyi|shangren)$/.test(id)) { expect(img.lines[0]).toMatch(/照定好的时间去$/); continue; } // 第三十三批第 11 组：钟点是别人定的，不说几点能用（D-0042）
          expect(img.lines.join('\n')).toMatch(/以后能用|交节|没有能用的时辰|只有[^；\n]+能用/);
          lateN++;
        }
      }
    }
    expect(lateN).toBeGreaterThan(0);
  });
});

// k23 蔡小姐（一个人，属马；父亲 1956-03-10 丙申属猴过世）
const K23: Jia = { name: '我', single: true, sex: '女', nanName: '蔡小姐', birth: '1990-07-15', elders: [{ name: '妈妈', year: 1960 }] } as Jia;

describe('K12 补（k23）：清明、冬至扫墓——节令当天照常办，日历不盖凶章、不画 ✕', () => {
  for (const [date, jl] of [['2027-04-05', '清明'], ['2026-12-22', '冬至']] as const) {
    for (const [name, jia] of [['k23 一个人', K23], ['不填', NONE], ['x9 我们家', X9]] as const) {
      it(`扫墓 ${date}（${name}）：月历这天认得出是节令；分享第一行、图章都说照常办`, () => {
        const a = pickArgs({ event: 'saomu', jia, today: TODAY, bride: '', groom: '', whoSel: null, fen: '午' });
        const d = (eventMonth(date.slice(0, 7), 'saomu', a.couple, a.zhu).days as AlmanacJudgedData[]).find((x) => x.date === date)!;
        expect(fixedDay(d.cautions)).toBe(`这天是${jl}`); // 日历格子按这一句印「节令」
        expect(jielingOf('saomu', d)).toBe(jl); // 撕页第一句
        const o = build('saomu', date, jia, undefined, { fen: '午' });
        expect(shareText(o).split('\n')[0]).toContain(`这天是${jl}，照常办（另外择日办的：${tierOf(d)}）`);
        expect(imgText(o).seal.text).toBe('照常办');
      });
    }
  }
  it('日历格、图例、撕页、详情的颜色：节令当天不用凶色', () => {
    const pv = pickSource;
    expect(pv).toContain('const jie = !!lv && !ok && !past && !!c.judged && !!fixedDay(c.judged.cautions);');
    expect(pv).toContain(`jie ? <em className="seal is-jie" data-lv="平" aria-hidden="true">节令</em> : <em className="seal-x"`);
    expect(pv).toContain("ok ? 'lv-yi' : jie ? '' :");
    expect(pv).toContain('按节令照习俗当天办');
    expect(pv).toContain("isGood(j) ? 'is-yi' : jieLing || go ? '' : 'is-ji'"); // 第十一轮 D-0039：考试等照常去的也不用红底
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/good \? 'is-yi' : jl \|\| goGo\(event[^)]*\) \? '' : 'is-ji'/);
  });
});

describe('K26（k23）：时辰的刑破害按各人认人；同一个人已说相合的不再说相刑', () => {
  const H = (zhi: string, notes: string[], good: string[] = []): ZiliaoHour => ({ zhi, range: '', dao: '', huang: true, verdict: '大吉', yiBy: [], jiBy: [], yi: '', good, bad: [], notes, ref: [], other: [] }) as unknown as ZiliaoHour;
  it('安葬 2027-01-17 坐午山、过世的人 1956（k23 原复现）：分享不再写「巳时和蔡小姐相刑」；页面、分享巳时都不又合又刑', () => {
    const o = build('anzang', '2027-01-17', K23, undefined, { fen: '午', wang: '1956-03-10' });
    const t = shareText(o);
    expect(t).not.toContain('蔡小姐相刑');
    expect(t).not.toMatch(/巳时和\S+相刑/);
    const si = o.hours!.find((h) => h.zhi === '巳')!;
    expect(si.good).toContain('你家：巳时与本命申六合');
    const why = hourWhy(si, undefined, undefined, undefined, true);
    expect(why).not.toContain('相刑');
    expect(mindOf(si)).toEqual([]);
    // 1.30.0：《剋择讲义》只提醒、等级不变的几句在分享「要留意」里排最后，原先被挤掉的「和蔡小姐的配合有一处小不合」露出来（本来就在链接里）；这里只管不把过世的人的刑安到她头上
    expect(imgText(o).all).not.toMatch(/蔡小姐相刑|\S时和蔡小姐/);
  });
  it('一个人用时：和过世的人相刑写「过世的人」，和本人相刑才写本人', () => {
    const hs = [H('寅', ['刑破害注意：寅时与过世的人（属猴）相刑（只提醒，不改等级）'])];
    expect(hourHeed(hs, undefined, '寅', { fam: '蔡小姐', grave: true })).toBe('寅时和过世的人相刑');
    expect(hourHeed([H('寅', ['刑破害注意：寅时与蔡小姐（属蛇）相刑（只提醒，不改等级）'])], undefined, '寅', { fam: '蔡小姐', grave: true })).toBe('寅时和蔡小姐相刑');
  });
  it('夫妻（以过世的人算）：别的家里人相刑写「家里人」，不写成过世的人', () => {
    expect(hourHeed([H('寅', ['刑破害注意：寅时与老公（属蛇）相刑（只提醒，不改等级）'])], undefined, '寅', { fam: '过世的人', grave: true })).toBe('寅时和家里人相刑');
    expect(hourHeed([H('寅', ['刑破害注意：寅时与属蛇的家人相刑（只提醒，不改等级）'])], undefined, '寅', { fam: '家里人' })).toBe('寅时和家里人相刑');
  });
  it('已说相合的那个人，选日子逐时说明（hourWhy／mindOf）与分享（hourHeed）同样不再说相刑；别人照说', () => {
    const h = H('巳', ['刑破害注意：巳时与过世的人（属猴）相刑（只提醒，不改等级）', '刑破害注意：巳时与属虎的家人相刑（只提醒，不改等级）'], ['你家：巳时与本命申六合']);
    expect(mindOf(h)).toEqual(['和属虎的家人相刑']);
    expect(hourHeed([h], undefined, '巳', { fam: '家里人', grave: true })).toBe('巳时和家里人相刑');
  });
  for (const [name, jia] of [['x9 我们家', X9], ['不填', NONE]] as const) {
    it(`换资料（${name}）安葬 2027-01-17 坐午山：分享里不出现把过世的人的刑安到别人头上`, () => {
      const o = build('anzang', '2027-01-17', jia, undefined, { fen: '午', wang: '1956-03-10' });
      expect(shareText(o)).not.toMatch(/巳时和\S+相刑/);
      expect(shareText(o)).not.toMatch(/和(老公|佳佳|我)相刑/);
    });
  }
});
