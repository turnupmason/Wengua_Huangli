/** 第十轮 F2：选日子、日详情、搜索。 */
import { Lunar, Solar } from 'lunar-javascript';
import { describe, expect, it, vi } from 'vitest';
import { basisOf, leafOf, calCells } from '../server/almanac';
import { TIERS, tierOf } from '../src/domain/almanacShared';
import { say } from '../src/domain/say';
import { dayReason, leadReason, orderMine, rowWhy } from '../src/domain/decisive';
import { holidayDefault } from '../src/services/holidayRegion';
import { notThisYear } from '../src/ui/PickView';
import { nearBest } from '../src/domain/decisive';
import { searchEvents } from '../src/domain/eventSearch';
import { caiFang } from '../src/domain/ganzhi';
import { taishenDayHit } from '../src/domain/taishen';
import { dayGz } from '../src/domain/ganzhi';
import { taishenRoom } from '../src/ui/TaishenDays';
import { taishenPlace } from '../server/today-extra';
import TAISHEN from '../server/data/B050-taishen.json';
import { readFileSync } from 'node:fs';
import { whoSay } from '../src/domain/say';

const NOW = new Date(2026, 11, 21, 10);
const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

describe('搜索接得住日常说法', () => {
  it.each([
    ['路考', 'kaoshi'], ['科目二', 'kaoshi'], ['驾考', 'kaoshi'], ['提车', 'qiyue'], ['爷爷过世', 'chubin'], ['奶奶去世了', 'chubin'],
    ['还神', 'qifu'], ['打桩', 'dongtu'], ['基坑', 'dongtu'], ['动土', 'dongtu'], ['拆除', 'chaiwu'], ['钢梁', 'shangliang'], ['竣工', 'xietu'], ['安神位', 'chuhuo'], ['安香', 'chuhuo'],
  ])('%s 第一项是 %s', (q, id) => {
    const r = searchEvents(q, NOW);
    expect(r.hits[0]?.id).toBe(id);
    expect(r.none).toBeUndefined();
    expect(r.hits.map((h) => h.note).join('')).not.toMatch(/古书里没有/);
  });
  it('过世另给做七；安神位按钮就叫安神位', () => {
    expect(searchEvents('爷爷过世', NOW).link?.href).toBe('#/tuisuan/zuoqi');
    expect(searchEvents('安神位', NOW).hits[0].label).toMatch(/^安神位/);
  });
  it('财位、手气直接写出今天财神在哪边，并给小六壬', () => {
    for (const q of ['财位', '财神', '打麻将', '买彩票', '手气']) {
      const bet = !/财/.test(q); // 第十一轮 r28-6：买彩票、打牌不推占问
      const r = searchEvents(q, NOW);
      expect(r.none).toContain(`今天财神在${caiFang('2026-12-21')}`);
      expect(r.more?.[0]?.href).toBe(bet ? undefined : q === '财位' ? '#/tuisuan/wenchang' : '#/tuisuan/xiaoliuren'); // r17h-1：「财位」多半问家里哪个角，不推占问
    }
    for (const d of days(60)) expect(caiFang(d)).toBe(Solar.fromYmd(+d.slice(0, 4), +d.slice(5, 7), +d.slice(8)).getLunar().getDayPositionCaiDesc());
  });
  it('表白给合婚入口；没对上的不说「不硬猜」，给两三个去处', () => {
    expect(searchEvents('表白', NOW).more?.[0].href).toBe('#/tuisuan/hehun');
    for (const q of ['种植园', '纹身']) {
      const r = searchEvents(q, NOW);
      expect(r.none).not.toMatch(/不硬/);
      expect([r.link, ...(r.more ?? [])]).not.toHaveLength(0); // 总有去处
    }
  });
  it('钻孔同打孔，列往后 14 天胎神', () => {
    for (const q of ['打孔', '钻孔', '装挂钩']) expect(searchEvents(q, NOW).taishen).toBe(true);
  });
});

describe('胎神 14 天表', () => {
  it('占床与选日子同一口径，地点写法同今日页', () => {
    for (const d of days(60)) {
      const gz = dayGz(d);
      expect(gz).toBe(Lunar.fromDate(new Date(`${d}T12:00:00`)).getDayInGanZhi());
      expect(taishenRoom(d).bed).toBe(taishenDayHit(gz, '安床'));
      const has = (p: string) => (/石/.test(p) ? '石' : p.slice(0, 2));
      const server = taishenPlace((TAISHEN.day as Record<string, { zhan: string }>)[gz].zhan).split('、').map(has);
      expect(taishenRoom(d).place.split('、').filter((p) => !p.startsWith('屋里')).map(has).every((p) => server.includes(p))).toBe(true);
    }
  });
});

describe('一天为什么是这个等级（decisive）', () => {
  const evs = ['banjia', 'qiyue', 'kaiye', 'jiaqu', 'anchuang', 'manyue', 'chubin', 'anzang', 'kaoshi', 'chuxing', 'dongtu', 'titai'] as const;
  const judged = (ev: (typeof evs)[number], n: number) => days(n).map((d) => basisOf(d, ev, ev === 'jiaqu' ? { bride: '子', groom: '戌' } as never : undefined).judged!);
  it('每件事、每一天都说得出话，不露术语、不留半截标点', () => {
    for (const ev of evs) for (const j of judged(ev, 40)) {
      const texts = [leadReason(j), rowWhy(j), dayReason(j)];
      expect(dayReason(j), `${ev} ${j.date}`).not.toBe('');
      for (const t of texts) expect(t, `${ev} ${j.date}`).not.toMatch(/undefined|^[，。；：]|。。|，，|降一等|节气月|妨夫月|妨翁|规则集/);
    }
  });
  it('说「只算「凶」」的那天，等级就是凶（只换说法，不另算）', () => {
    for (const ev of evs) for (const j of judged(ev, 40)) {
      const m = /只算「([^」]+)」$/.exec(leadReason(j));
      if (m) expect(m[1], `${ev} ${j.date}`).toBe(tierOf(j));
      if (/凶/.test(tierOf(j))) expect(say(leadReason(j)), `${ev} ${j.date}`).not.toContain('更好'); // 说法整理时把「，所以算「凶」」改成「所以更好」
    }
  });
  it('圈的几天：等级好的在前，同一份数据只排不改', () => {
    const js = judged('banjia', 40), out = orderMine(js);
    expect(out).toHaveLength(js.length);
    for (let i = 1; i < out.length; i++) expect(TIERS.indexOf(tierOf(out[i]))).toBeGreaterThanOrEqual(TIERS.indexOf(tierOf(out[i - 1])));
  });
  it('传了工作日条件时先挑工作日（考试面试用）', () => {
    const js = judged('kaoshi', 14).filter((j) => /吉|平/.test(tierOf(j)));
    const wd = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay() % 6 !== 0;
    if (js.some((j) => wd(j.date))) expect(wd(nearBest(js, wd)!.date)).toBe(true);
  });
});

describe('假日默认地区', () => {
  const at = (tz: string, langs: string[]) => {
    localStorage.clear();
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone: tz } as Intl.ResolvedDateTimeFormatOptions);
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(langs);
    const r = holidayDefault();
    vi.restoreAllMocks();
    return r;
  };
  it('先看时区：人在美国用中文手机，标美国假日；选过的照旧', () => {
    expect(at('America/Los_Angeles', ['zh-CN'])).toBe('us');
    expect(at('America/Indiana/Indianapolis', ['zh-Hans-US'])).toBe('us');
    expect(at('Asia/Shanghai', ['zh-CN'])).toBe('cn');
    localStorage.setItem('huangli.holiday', '"cn"');
    expect(holidayDefault()).toBe('cn');
    localStorage.clear();
  });
});

describe('月历圆点', () => {
  it('撕页写「诸事不宜」的，月历不标黄道绿点（p29-3）', () => {
    const c = calCells('2026-12').find((x) => x.date === '2026-12-28')!;
    expect(c.baishi).toBe(true);
    for (const x of calCells('2027-01').filter((y) => y.date.startsWith('2027-01'))) if (leafOf(x.date).ji.includes('诸事不宜')) expect(x.baishi, x.date).toBe(true);
  });
});

describe('接 F3 的两处', () => {
  it('搜「梦见蛇」去解梦把字带过去；只搜「解梦」不带（p21-7）', () => {
    expect(searchEvents('梦见蛇', NOW).link?.href).toBe(`#/tuisuan/jiemeng?q=${encodeURIComponent('梦见蛇')}`);
    expect(searchEvents('解梦', NOW).link?.href).toBe('#/tuisuan/jiemeng');
  });
});

describe('接 F5 的四处', () => {
  it('闽台通书那条，新娘有名字的写名字（y3-T3）', () => {
    expect(whoSay('按闽台通书，属虎的新娘这天不太好', { 男: '阿强', 女: '表妹', named: true })).toBe('按闽台通书，属虎的表妹这天不太好');
    expect(readFileSync('src/ui/PickView.tsx', 'utf8')).toMatch(/: sayPage\(n\.replace/);
  });
  it('分享链接打开后不先说要开通会员；出殡有「把后面几天也排好」（p38-7）', () => {
    const s = readFileSync('src/ui/PickView.tsx', 'utf8');
    expect(s).not.toContain('再看一遍，要开通会员');
    expect(s).toContain('把后面几天也排好');
  });
});

describe('看的是明年的月份（p11-10）', () => {
  it('太岁、年克写那一年，不写今年；同一年照旧', () => {
    expect(notThisYear('今年太岁冲新娘（属牛）的生肖，整年多留意就好', 2027)).toBe('2027年太岁冲新娘（属牛）的生肖，整年多留意就好');
    expect(notThisYear('房子坐的那一方（大门背后）今年「五黄」到了这里', 2027)).toContain('2027年「五黄」');
    expect(notThisYear('今年（未年）有一条老讲究', 2027)).toBe('2027年（未年）有一条老讲究'); // 第十轮复测 p11-10
    expect(notThisYear('今年（午年）有一条老讲究', 2027)).toBe('2026年（午年）有一条老讲究');
    expect(notThisYear('今年剩下的日子', 2027)).toBe('今年剩下的日子');
    expect(notThisYear('今年太岁冲新娘', 0)).toBe('今年太岁冲新娘');
  });
});
