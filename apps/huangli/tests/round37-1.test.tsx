/**
 * 第三十批第 1 组：起名、八字合婚、迎亲方位、小儿关煞。
 * 每样功能留三组亲手照书推过的结果（书在 docs/sources、docs/knowledge），再加这一批改的几处。
 */
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { LATE_ZI } from '../src/ui/dianji/toolKit';
import { CARD_NOTE, drawToolCard } from '../src/ui/dianji/toolShare';
import { baziOf, hehun, type HehunTables } from '../src/domain/hehun';
import { bzOf, counts, deSay, guansha } from '../src/domain/guansha';
import { TIANDE, YUEDE } from '../src/domain/ganzhi';
import { deShen } from '../server/yuxiaji';
import { KX_SAY } from '../src/ui/dianji/tools/QimingTool';
import { MONTH_SAY, hehunHead, hehunTone } from '../src/ui/dianji/tools/HehunTool';
import { yingqin } from '../src/domain/yingqin';
import { baziCount, wuge, wxOfNum } from '../src/domain/qiming';

// 合婚要取的几张表从仓库里读；「选日子 › 婚嫁」一年的等级用下面这几天顶替（会员接口）
const YEAR: { date: string; level: string; zonghe: { tier: string }; cautions: string[]; few?: string }[] = [];
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));
vi.mock('../src/services/api', async (orig) => ({ ...(await orig<typeof import('../src/services/api')>()), fetchYear: async () => ({ days: YEAR }) }));

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const json = (f: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
const P = (d: string, t?: string) => { const [y, m, dd] = d.split('-').map(Number); return { y, m, d: dd, ...(t ? { hh: Number(t.slice(0, 2)), mm: Number(t.slice(3)) } : {}) }; };

describe('八字合婚：三组手推（《八字合婚》纳音配法、吕才九宫、属相、日干五合）', () => {
  const by = (r: ReturnType<typeof hehun>, m: string) => r.items.find((i) => i.method === m)!;
  it('男 1995-08-20、女 1997-11-02：火配水「中」，5 宫寄坤配 3 宫「五鬼」下等婚，日干癸戊五合', () => {
    const r = hehun(P('1995-08-20'), P('1997-11-02'), tables);
    expect([r.male.year, r.male.month, r.male.day]).toEqual(['乙亥', '甲申', '癸未']);
    expect([r.female.year, r.female.month, r.female.day]).toEqual(['丁丑', '庚戌', '戊申']);
    expect(by(r, '纳音合婚').verdict).toBe('中');
    expect(by(r, '吕才九宫合婚').text).toMatch(/男方命宫是\s?5\s?宫.*女方是\s?3\s?宫.*「五鬼」，属于下等婚/); // 这一批：正文和下面「下等婚」同一个说法，不一处「下婚」一处「下等婚」
    expect(by(r, '吕才九宫合婚').verdict).toBe('凶');
    expect(by(r, '属相合婚').verdict).toBe('中');
    expect(by(r, '八字对看').text).toMatch(/日干 ?癸、戊 ?正好「五合」/);
  });
  it('男 1990-07-01、女 1996-10-10：子午相冲，土配水凶，1 宫配 2 宫「绝命」', () => {
    const r = hehun(P('1990-07-01'), P('1996-10-10'), tables);
    expect([r.male.year, r.male.day, r.female.year, r.female.day]).toEqual(['庚午', '丁卯', '丙子', '庚辰']);
    expect(by(r, '属相合婚').verdict).toBe('凶');
    expect(by(r, '纳音合婚').verdict).toBe('凶');
    expect(by(r, '吕才九宫合婚').text).toContain('「绝命」，属于下等婚');
  });
  it('男 1998-05-06 08:30（立夏当天已过交节）、女 1999-09-12 23:40（夜里子时，日子按当天）：土配土吉，2 宫配 5 宫寄艮「生气」上等婚', () => {
    const m = baziOf(P('1998-05-06', '08:30')), f = baziOf(P('1999-09-12', '23:40'));
    expect([m.year, m.month, m.day, m.time]).toEqual(['戊寅', '丁巳', '癸丑', '丙辰']);
    expect([f.year, f.month, f.day, f.time]).toEqual(['己卯', '癸酉', '丁卯', '壬子']);
    const r = hehun(P('1998-05-06', '08:30'), P('1999-09-12', '23:40'), tables);
    expect(by(r, '纳音合婚').verdict).toBe('吉');
    expect(by(r, '吕才九宫合婚').text).toContain('「生气」，属于上等婚');
  });
});

describe('小儿关煞：三组手推（《鳌头通书》《臞仙肘后神枢》两张表逐格查）', () => {
  const hits = (d: string, t?: string) => guansha(bzOf(d, t)).filter((r) => r.a?.hit || r.q?.hit).map((r) => `${r.key}${r.a?.hit ? 'A' : ''}${r.q?.hit ? 'Q' : ''}`);
  it('2024-03-15 14:30（甲辰年卯月戊寅日未时，纳音火）：铁蛇关两书、阎王关两书、汤火煞', () => {
    expect(hits('2024-03-15', '14:30')).toEqual(['铁蛇关AQ', '阎王关AQ', '汤火煞A']);
  });
  it('2025-11-02 没填时刻（乙巳年戌月乙亥日）：只有按出生日看的四季关（秋亥未）', () => {
    expect(hits('2025-11-02')).toEqual(['四季关A']);
  });
  it('2026-06-01 23:30（丙午年巳月丙午日子时，日子按当天）：鸡飞关、李广箭、雷公关、急脚煞、锁铁蛇关落辰、胸关', () => {
    const b = bzOf('2026-06-01', '23:30');
    expect([b.yGan + b.yZhi, b.mZhi, b.dGan + b.dZhi, b.tZhi]).toEqual(['丙午', '巳', '丙午', '子']);
    expect(hits('2026-06-01', '23:30')).toEqual(['鸡飞关A', '李广箭A', '雷公关A', '急脚煞A', '锁铁蛇关A', '胸关Q']); // 落在格里的六个；算数的五个见下面 D-0047
  });
});

describe('迎亲方位：三组手推（《诹吉便览》上下轿、安床、天狗、太白，喜神按日干）', () => {
  it('属鼠、2027-05-20（四月十五己亥日，夏）：面南、床坐甲向庚、喜神东北、太白正西、天狗头南尾北', () => {
    const r = yingqin('子', '2027-05-20');
    expect([r.jiao, r.chuang.zuo + r.chuang.xiang, r.xishen, r.taibai.a, r.season, r.dayGz]).toEqual(['正南', '甲庚', '东北', '正西', '夏', '己亥']);
    expect(r.tiangou.slice(0, 2).map((x) => x.zhi)).toEqual(['午', '子']);
  });
  it('属马、2027-01-17（腊月初十丙申日，冬）：面北、床坐庚向甲、喜神西南、太白在天（《星历考原》说在地）', () => {
    const r = yingqin('午', '2027-01-17');
    expect([r.jiao, r.chuang.zuo + r.chuang.xiang, r.xishen, r.season]).toEqual(['正北', '庚甲', '西南', '冬']);
    expect(r.taibai).toEqual({ a: '在天', b: '在地' });
  });
  it('属鼠、2028-07-01（闰五月初九丁亥日）：闰月照农历日数，太白在中央（《星历考原》说在天），喜神正南和面朝同一边', () => {
    const r = yingqin('子', '2028-07-01');
    expect(r.lunarText).toContain('闰五月初九');
    expect(r.taibai).toEqual({ a: '中央', b: '在天' });
    expect([r.jiao, r.xishen]).toEqual(['正南', '正南']);
  });
});

describe('起名：三组手推（五格算法三本书一致；笔画按康熙、偏旁还原）', () => {
  it('李浩然 7、11、12 画：天 8、人 18、地 23、外 13、总 30；三才金金火', () => {
    const w = wuge([7], [11, 12])!;
    expect(w).toEqual({ tian: 8, ren: 18, di: 23, wai: 13, zong: 30 });
    expect([w.tian, w.ren, w.di].map(wxOfNum).join('')).toBe('金金火');
  });
  it('复姓单名 欧阳娜 15、17、10 画：天 32、人 27、地 11、外 16、总 42；三才木金木', () => {
    const w = wuge([15, 17], [10])!;
    expect(w).toEqual({ tian: 32, ren: 27, di: 11, wai: 16, zong: 42 });
    expect([w.tian, w.ren, w.di].map(wxOfNum).join('')).toBe('木金木');
  });
  it('2026-10-08 09:20（寒露 14:29 才交，还是酉月）：丙午 丁酉 乙卯 辛巳，缺水、土', () => {
    const b = baziOf(P('2026-10-08', '09:20'));
    expect([b.year, b.month, b.day, b.time]).toEqual(['丙午', '丁酉', '乙卯', '辛巳']);
    const c = baziCount([b.year, b.month, b.day, b.time!]);
    expect(c).toMatchObject({ 火: 4, 金: 2, 木: 2, 水: 0, 土: 0 });
  });
});

describe('关煞：书上自带的免除条件（D-0047）', () => {
  const row = (d: string, t: string | undefined, key: string, days: number | null = null) => guansha(bzOf(d, t), days).find((r) => r.key === key)!;
  it('鸡飞关（《鳌头》「夜生无妨」）：戌亥子丑寅时不计入，酉卯时照算并写明，白天照算；《臞仙》鸡飞落井关没有这句，照算', () => {
    const night = row('2026-06-01', '23:30', '鸡飞关').a!; // 丙午年子时
    expect([night.hit, night.off, night.freeSay, counts(night)]).toEqual([true, true, '书里说夜里出生的无妨', false]);
    const dusk = row('2024-06-10', '18:00', '鸡飞关'); // 甲辰年酉时：两书都落格
    expect([dusk.a!.hit, dusk.a!.off, counts(dusk.a)]).toEqual([true, false, true]);
    expect(dusk.a!.freeSay).toBe('书里说夜里出生的无妨；天黑以后、天亮以前出生的可以不算');
    expect([dusk.q!.hit, dusk.q!.off, dusk.q!.freeSay]).toEqual([true, undefined, undefined]); // 《臞仙》不带条件
    expect(row('2024-06-10', '10:00', '鸡飞关').a!.freeSay).toBeUndefined(); // 白天
    const none = row('2026-06-01', undefined, '鸡飞关').a!;
    expect([none.hit, none.freeSay]).toEqual([null, '书里说夜里出生的无妨，填了出生时辰再看']);
    const both = row('2024-06-10', '02:00', '鸡飞关'); // 甲年丑时：《鳌头》夜生不算，《臞仙》照算，这一关还算
    expect([counts(both.a), counts(both.q)]).toEqual([false, true]);
  });
  it('浴盆关（「一月外不忌」）：满三十天不计入，没满的照算并写明', () => {
    const r = (days: number | null) => row('2026-07-10', '14:00', '浴盆关', days).a!; // 未月（夏）未时
    expect(r(10)).toMatchObject({ hit: true, off: false, freeSay: '书里说满月以后就不忌' });
    expect(r(30)).toMatchObject({ hit: true, off: true, freeSay: '书里说满月以后不忌，已经满月' });
    expect(r(null).off).toBeUndefined(); // 不知道多大：不看期限
  });
  it('百日关（「俗忌百日……或云忌过周岁，或云止忌百日」）：过了周岁不计入，满百日没到周岁两说，也不计入，两书同表同样处理', () => {
    const r = (days: number | null) => row('2026-07-10', '06:00', '百日关', days); // 未月卯时
    expect([r(50).a!.hit, r(50).a!.off, r(50).a!.freeSay]).toEqual([true, undefined, undefined]);
    expect(r(200).a).toMatchObject({ off: true, freeSay: '书里说只忌出生后一百天，也有说忌到周岁；已经满了百日，可以放下' });
    expect([counts(r(400).a), counts(r(400).q)]).toEqual([false, false]);
    expect(r(400).q!.freeSay).toContain('已经过了');
  });
  it('李广箭（「弓：八字有相冲则凶」）：地支有冲照算并写明哪两支；四柱没有相冲不计入', () => {
    const hit = row('2026-06-01', '23:30', '李广箭').a!; // 午、子相冲
    expect([hit.off, hit.freeSay]).toEqual([false, '书里说八字里有相冲才算；这个生辰午子相冲']);
    let found = ''; // 找一个落在格里、四柱地支天干都不冲的生辰
    for (let day = 1; day <= 28 && !found; day++) for (const t of ['06:00', '14:00', '00:30']) { const h = row(`2026-06-${String(day).padStart(2, '0')}`, t, '李广箭').a!; if (h.hit && h.off) { found = `${day} ${t}`; expect(h.freeSay).toBe('书里说八字里有相冲才算（有箭无弓不算），这个生辰四柱没有相冲'); break; } }
    expect(found).not.toBe('');
  });
  it('天德、月德按月的表（选日子和关煞同用一份）：十二个月逐月对', () => {
    const M = '寅卯辰巳午未申酉戌亥子丑'; // 正月到十二月
    // 《协纪辨方书》卷五引《堪舆经》：正月丁，二月坤（申），三月壬，四月辛，五月乾（亥），六月甲，七月癸，八月艮（寅），九月丙，十月乙，十一月巽（巳），十二月庚
    expect([...M].map((z) => TIANDE[z]).join('')).toBe('丁申壬辛亥甲癸寅丙乙巳庚');
    // 月德：寅午戌月丙，亥卯未月甲，申子辰月壬，巳酉丑月庚（《协纪》卷五引《历例》）
    expect([...M].map((z) => YUEDE[z]).join('')).toBe('丙甲壬庚丙甲壬庚丙甲壬庚');
    expect(Object.keys(TIANDE).length + Object.keys(YUEDE).length).toBe(24);
    // 选日子用的就是这一份（没有另抄），判法不变：寅月丁日值天德、丙日值月德，卯月申日值天德
    const s = src('server/yuxiaji.ts');
    expect(s).toContain("import { TIANDE, YUEDE } from '../src/domain/ganzhi';");
    expect(s).not.toMatch(/const (TIANDE|YUEDE)\b/);
    const f = (monthZhi: string, gan: string, zhi: string) => deShen({ monthZhi, gan, zhi } as never);
    expect([f('寅', '丁', '未'), f('寅', '丙', '午'), f('卯', '甲', '申'), f('寅', '戊', '子')]).toEqual([['天德'], ['月德'], ['天德', '月德'], []]);
  });
  it('雷公打脑关「解：天月二德」：不自动免，列出天德、月德是哪个字、哪一柱带了；没带照实说没有', () => {
    const say = (d: string, t?: string) => deSay(bzOf(d, t));
    const tail = '；算不算化解，各家看哪几柱说法不一，这里只列出来';
    // 正例：乙巳年戊寅月丁未日庚子时，寅月天德丁、月德丙，日干丁
    expect(say('2025-02-07', '00:30')).toBe(`书里说带「天德」「月德」的可以化解；按出生月，天德是丁、月德是丙，四柱里日柱带天德${tail}`);
    // 正例：乙巳年辛巳月丁丑日庚子时，巳月天德辛、月德庚
    expect(say('2025-05-08', '00:30')).toContain('天德是辛、月德是庚，四柱里月柱带天德，时柱带月德');
    // 天德落在地支的月份（卯月申）：乙巳年己卯月甲申日
    expect(say('2025-03-16', '02:30')).toContain('天德是申、月德是甲，四柱里日柱带天德，日柱带月德');
    // 天德、月德同一个字的月份（丑月庚）
    expect(say('2025-01-11', '04:30')).toContain('天德、月德都是庚，四柱里日柱带这个字');
    // 反例：甲辰年丙子月庚午日戊寅时，子月天德巳、月德壬，四柱都没有
    expect(say('2025-01-01', '04:30')).toContain('天德是巳、月德是壬，四柱里没有这两个字');
    // 没填时辰：只看三柱并写明
    expect(say('2025-02-07')).toContain('没填出生时辰，只看年、月、日三柱：日柱带天德');
    // 犯关个数不变：这几例雷公关都照算
    for (const [d, t] of [['2025-02-07', '00:30'], ['2025-05-08', '00:30'], ['2025-01-01', '04:30']]) { const h = row(d, t, '雷公关').a!; expect([h.hit, h.off, counts(h), h.freeSay]).toEqual([true, false, true, say(d, t)]); }
    expect(row('2025-02-07', undefined, '雷公关').a).toMatchObject({ hit: null, freeSay: say('2025-02-07') });
  });
  it('条件说不准的（日干旺、天月德）：照算，把书上那句写在旁边', () => {
    const lei = row('2026-06-01', '23:30', '雷公关').a!;
    expect([lei.hit, lei.off]).toEqual([true, false]);
    expect(lei.freeSay).toContain('「天德」「月德」');
    const yan = row('2024-03-15', '14:30', '阎王关');
    expect([counts(yan.a), yan.a!.freeSay, yan.q!.freeSay]).toEqual([true, '书里说出生那天的天干旺就不妨；旺不旺要看整个八字，这里看不出，当个参考就好', undefined]);
  });
});

describe('这一批改的', () => {
  beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = () => {}; });
  afterEach(() => { cleanup(); location.hash = ''; vi.useRealTimers(); });
  const box = (t: 'date' | 'time') => document.querySelector<HTMLInputElement>(`input[type=${t}]`)!;
  const look = (d: string, t: string) => {
    render(<Tools id="guansha" />);
    fireEvent.change(box('date'), { target: { value: d } });
    fireEvent.change(box('time'), { target: { value: t } });
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    return document.querySelector('.dj-result')!.textContent!;
  };
  it('关煞（D-0047）：夜里生的鸡飞关不计入个数，另列一行；头一句、对照表同一个数；23 点后生的写明日子按当天', () => {
    const t = look('2026-06-01', '23:30'); // 丙午年子时：落在格里六个，鸡飞关夜生无妨
    expect(t).toMatch(/对上了\s5\s个/);
    expect(t).toContain('书里说可以不算的');
    expect(t).toContain('鸡飞关：按生日有这一关，书里说夜里出生的无妨，不算在内。');
    expect(t).toContain('《鳌头通书》「鸡飞关」生时逢子时（23–1 点，半夜）。书里还说，夜里出生的无妨。所以不算在内。'); // 原文照旧点得开
    expect([...document.querySelectorAll('.dj-result table tr')].find((r) => r.textContent!.startsWith('鸡飞关'))!.textContent).toBe('鸡飞关（臞仙作鸡飞落井关）不算在内不犯');
    expect(t).toContain('借汉朝名将李广射箭作比；三、六、九、十二岁这几年多留心磕碰书里叫「李广将军箭」；出自《鳌头通书》；书里说八字里有相冲才算；这个生辰午子相冲');
    expect(t).toContain(LATE_ZI);
  });
  it('关煞：日落前后（酉时）生的鸡飞关照算，旁边写明；白天生的照算、不提夜生', () => {
    const dusk = look('2024-06-10', '18:00'); // 甲辰年酉时：甲己见巳酉丑
    expect(dusk).toContain('书里说夜里出生的无妨；天黑以后、天亮以前出生的可以不算');
    expect(dusk).not.toContain('鸡飞关：按生日有这一关');
    cleanup();
    const day = look('2024-06-10', '10:00'); // 巳时
    expect(counts(guansha(bzOf('2024-06-10', '10:00')).find((r) => r.key === '鸡飞关')!.a)).toBe(true);
    expect(day).not.toContain('书里说夜里出生的无妨；');
    expect(day).not.toContain(LATE_ZI);
  });
  it('关煞：一部书说不算、另一部照算的，这一关还算，旁边写明，对照表说明「不算在内」', () => {
    const t = look('2024-06-10', '02:00'); // 甲辰年丑时：《鳌头》鸡飞关夜生无妨，《臞仙》鸡飞落井关照算
    expect(t).toContain('出自《臞仙肘后神枢》；《鳌头通书》也有这一关，书里说夜里出生的无妨，那一部不算');
    expect(t).not.toContain('鸡飞关：按生日有这一关');
    expect([...document.querySelectorAll('.dj-result table tr')].find((r) => r.textContent!.startsWith('鸡飞关'))!.textContent).toBe('鸡飞关（臞仙作鸡飞落井关）不算在内犯');
    expect(t).toContain('「不算在内」是落在那一格、书里又说可以不算的');
  });
  it('关煞：过了周岁的百日关不计入，另列一行；满了百日没到周岁的也不计入', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-24T10:00:00+08:00'));
    const old = look('2025-07-10', '06:00');
    expect(old).toContain('百日关：按生日有这一关，书里说的是出生后一百天里别出大门（也有说到周岁），已经过了，不算在内。');
    expect(old).toContain('李广将军箭：按生日有这一关，书里说八字里有相冲才算（有箭无弓不算），这个生辰四柱没有相冲，不算在内。');
    expect(old).toMatch(/对上了\s5\s个/);
    cleanup();
    const mid = look('2026-07-10', '06:00');
    expect(mid).toContain('百日关：按生日有这一关，书里说只忌出生后一百天，也有说忌到周岁；已经满了百日，可以放下，不算在内。');
    expect(mid).toMatch(new RegExp(`对上了\\s${document.querySelectorAll('.dj-result .dj-tt li').length}\\s个`));
    vi.useRealTimers();
  });
  it('关煞、迎亲能「复制文字」「分享图片」（共用的那一条）：发出去的有结论那一句、要紧的两三句，没有生日', async () => {
    const got: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => void got.push(t) } });
    look('2026-06-01', '23:30');
    expect(screen.getByRole('button', { name: '分享图片' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
    await waitFor(() => expect(document.querySelector('.dj-share [role=status]')!.textContent).toBe('已复制，可以粘贴了'));
    const head = document.querySelector('.dj-ans-head')!.textContent!;
    expect(head).toBe('老书的意思：小时候多照看些就好');
    expect(got[0].split('\n').slice(0, -1)).toEqual([
      '小儿关煞（问卦•黄历）', head,
      '老书把「小时候哪样多留心」叫作「关」，孩子对上了 5 个；过了童年就不再论', // 一条只有一句的不带句号（共用壳 cardLine）
      '对上的：磕碰、大响声、学走路、戴的东西、胸口着凉',
      '鸡飞关：按生日有这一关，书里说夜里出生的无妨，不算在内',
      '（旧时民俗，和孩子的健康无关）', // 关煞末句另写（D-0047），图底同一句
    ]);
    expect(got[0].split('\n').at(-1)).toMatch(/#\/tuisuan\/guansha$/); // 地址里不带生日
    expect(got[0]).not.toMatch(/2026|6月1日|06-01|子时|23[:：]30|出生：/); // 家里人的生日不发出去
    expect(got[0]).not.toMatch(/鳌头|臞仙/); // 页面头几句不提书名，复制的也不提
    for (const tag of ['磕碰', '大响声', '学走路', '戴的东西', '胸口着凉']) expect([...document.querySelectorAll('.dj-tt .dj-t2')].map((x) => x.textContent)).toContain(tag); // 名目就是页面上那几个
    cleanup();
    render(<Tools id="yingqin" />);
    fireEvent.change(screen.getByLabelText('新娘属相'), { target: { value: '子' } });
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2027-05-20' } });
    fireEvent.click(screen.getByRole('button', { name: '看方位' }));
    expect(screen.getByRole('button', { name: '分享图片' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '复制文字' }));
    await waitFor(() => expect(got.length).toBe(2));
    const yq = document.querySelector('.dj-result')!.textContent!;
    const yqHead = document.querySelector('.dj-ans-head')!.textContent!;
    const lines = got[1].split('\n');
    expect(lines.slice(0, 3)).toEqual(['迎亲方位（问卦•黄历）', yqHead, '婚期 2027年5月20日，新娘属鼠']);
    expect(yqHead).toBe('新娘上下车面朝正南');
    expect(lines.slice(3, 6).map((x) => x.split('：')[0])).toEqual(['婚床', '拜堂避开', '迎亲路上']);
    for (const line of lines.slice(3, 6)) { const [k, v] = line.split('：'); expect(yq).toContain(k + v); } // 都是页面上的原话
    expect(lines.slice(6)).toEqual([`（${CARD_NOTE}）`, expect.stringMatching(/#\/tuisuan\/yingqin$/)]); // 没另写末句的用各处同一句
  });
  it('结论卡左边那条的颜色跟着大字走：合婚全是平常的不用吉色；有相合的才用；要留意的不少于相合的用提醒色', () => {
    for (let n = 0; n <= 6; n++) for (let g = 0; g <= n; g++) for (let b = 0; g + b <= n; b++) for (const noWed of [true, false]) {
      const head = hehunHead(g, n, b, noWed); const tone = hehunTone(g, b);
      expect(tone, head).toBe(/平常，没有不合的/.test(head) ? undefined : /处得来最要紧$/.test(head) ? 'ping' : 'ji');
      if (tone === 'ji') expect(head).toMatch(/相合|还不错/);
    }
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).toContain("tone={hehunTone(n('吉'), n('凶'))}");
  });
  it('合婚（渲染）：两人八字平常的那一对，结论卡不带吉色、也不带提醒色', async () => {
    render(<Tools id="hehun" />);
    // 男 1994-06-15（属狗）、女 1996-03-03（属鼠）：五样都是平常
    const r = hehun(P('1994-06-15'), P('1996-03-03'), tables);
    expect(r.items.filter((i) => ['属相合婚', '纳音合婚', '吕才九宫合婚', '八字对看', '配婚年表'].includes(i.method)).map((i) => i.verdict)).toEqual(['中', '中', '中', '中', '中']);
    fireEvent.change(screen.getByLabelText('男方出生日期'), { target: { value: '1994-06-15' } });
    fireEvent.change(screen.getByLabelText('女方出生日期'), { target: { value: '1996-03-03' } });
    fireEvent.click(screen.getByRole('button', { name: '已结婚' }));
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(document.querySelector('.dj-ans-head')!.textContent).toBe('两人八字平常，没有不合的'), { timeout: 15000 });
    expect(document.querySelector('.dj-ans')!.className).toBe('dj-ans');
  }, 30000);
  it('关煞：要多照看的用提醒色；大人的生日（长大了不论）、没填时刻看不全的不分好坏；一个都没对上的用吉色', () => {
    const cls = () => document.querySelector('.dj-ans')!.className;
    look('2026-06-01', '23:30');
    expect([document.querySelector('.dj-ans-head')!.textContent, cls()]).toEqual(['老书的意思：小时候多照看些就好', 'dj-ans is-ping']);
    expect(document.querySelector('.dj-result')!.textContent).toContain('这些和孩子的健康无关；身体不舒服，去看医生。');
    cleanup();
    look('1990-07-10', '06:00');
    expect(document.querySelector('.dj-ans-head')!.textContent).toMatch(/长大了就不论$/);
    expect(cls()).toBe('dj-ans');
    expect(document.querySelector('.dj-result')!.textContent).not.toContain('身体上有什么事'); // 大人的生日不说带孩子的话
    // 一个都没对上的：往回逐天找一个（带时刻的），不写死日期
    const none = (() => { for (let i = 1; i < 700; i++) { const d = new Date(Date.UTC(2026, 11, 24) - i * 864e5).toISOString().slice(0, 10); for (const t of ['10:30', '14:30', '08:30']) { const rows = guansha(bzOf(d, t), i); if (!rows.some((r) => counts(r.a) || counts(r.q))) return [d, t, rows.some((r) => r.a?.off || r.q?.off)] as const; } } return null; })();
    if (none) { // 两部书六十来条，逐天都对上一两条的也有；找得到才验
      cleanup(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T10:00:00+08:00'));
      look(none[0], none[1]);
      expect(document.querySelector('.dj-ans-head')!.textContent).toMatch(none[2] ? /没有要算的关$/ : /没有关煞$/);
      expect(cls()).toBe('dj-ans is-ji');
    }
    const s = src('src/ui/dianji/tools/GuanshaTool.tsx');
    expect(s).toContain("const tone = hits.length ? (grown ? undefined : 'ping') : res?.bz.tZhi ? 'ji' : undefined;");
  });
  it('起名：大字说「读着顺口、用字没问题」的（笔画有凶、读音用字都没毛病），条不用提醒色；大字和颜色同一个条件', () => {
    const s = src('src/ui/dianji/tools/QimingTool.tsx');
    expect(s).toContain("bad || sancaiBad ? (plainOk ? '读着顺口、用字没问题'");
    expect(s).toContain("tone={!w ? 'ping' : plainOk ? undefined : bad || sancaiBad ? 'ping' : 'ji'}");
    // 读音、用字「可斟酌」和合婚「要留意」同一个提醒色
    expect(s.match(/<span className="dj-heed">可斟酌<\/span>/g)!.length).toBe(2);
  });
  it('合婚「两人现在（刚认识的选「恋爱中」）」走 tidy：引号里的短词不拆在两行（D-0047 第 40 条）', () => {
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).toContain("<span>{tidy('两人现在（刚认识的选「恋爱中」，不选也按它说）')");
    render(<Tools id="hehun" />);
    const nw = [...document.querySelectorAll('.sd-pick > span .alm-nw')].map((x) => x.textContent);
    expect(nw.some((x) => x!.includes('「恋爱中」'))).toBe(true);
  });
  it('起名小标题：窄屏超大字只在顿号后面折行，不拆「笔画」', () => {
    expect(src('src/ui/dianji/tools/QimingTool.tsx')).toContain("{['每个字的读音、', '笔画、', '五行和字义'].map((x) => <span key={x} className=\"alm-nw\">{x}</span>)}");
  });
  it('关煞：没填时辰的，在「两部古书怎么说」里写「填了出生时辰再看」', () => {
    render(<Tools id="guansha" />);
    fireEvent.change(box('date'), { target: { value: '2026-06-01' } });
    fireEvent.change(box('time'), { target: { value: '' } }); // 上一条填过的时刻记在内存里，会带过来
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    expect(document.querySelector('.dj-result')!.textContent).toContain('《鳌头通书》「鸡飞关」生在子时才算；书里说夜里出生的无妨，填了出生时辰再看。');
  });
  it('夜里 23 点后出生归哪天：合婚、起名、关煞三处用同一句', () => {
    for (const f of ['HehunTool', 'QimingTool', 'GuanshaTool']) expect(src(`src/ui/dianji/tools/${f}.tsx`), f).toMatch(/LATE_ZI[^']/);
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).not.toContain('也有老先生算作第二天');
  });
  it('合婚（渲染）：2027 年 1 月的日子还没到立春，行里写明算 2026 年；月份那句写明按节气、和选日子同一口径', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-24T10:00:00+08:00'));
    YEAR.splice(0, YEAR.length, ...[['2027-01-23', '上吉'], ['2027-05-09', '次吉'], ['2027-06-16', '次吉']].map(([date, t]) => ({ date, level: t, zonghe: { tier: t }, cautions: [] })));
    render(<Tools id="hehun" />);
    fireEvent.change(screen.getByLabelText('男方出生日期'), { target: { value: '1990-07-01' } });
    fireEvent.change(screen.getByLabelText('女方出生日期'), { target: { value: '1996-10-10' } }); // 属鼠：2026 马年太岁冲
    fireEvent.click(screen.getByRole('button', { name: '准备结婚' }));
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    await waitFor(() => expect(document.querySelector('.dj-result')!.textContent).toContain('2027年1月23日'), { timeout: 15000 });
    const t = document.querySelector('.dj-result')!.textContent!;
    expect(t).toMatch(/2026\s*年有老讲究说新人宜缓/);
    expect(t).toMatch(/2027年1月23日（周六）女方生肖的大利月；还没到立春，算\s*2026\s*年/);
    expect(t).not.toMatch(/2027年5月9日[^上次]*还没到立春/);
    expect(t).toContain(MONTH_SAY);
    vi.useRealTimers();
  }, 30000);
  it('起名：笔画第一次出现的地方说明是康熙字典笔画', () => {
    expect(KX_SAY).toMatch(/康熙字典.*和平时手写的笔画数不一样是正常的/);
    const s = src('src/ui/dianji/tools/QimingTool.tsx');
    expect(s).toContain('<p className="dj-lead">{tidy(KX_SAY)}</p>');
    expect(s).toContain('按康熙字典的繁体字来数，偏旁还原成本字，和平时手写的笔画数不一样是正常的');
  });
  it('日期、时刻框里刚打了认不出的字：第一下不出结果、回到那一格；不改再点才按没填算', () => {
    vi.spyOn(HTMLInputElement.prototype, 'type', 'get').mockReturnValue('text'); // 没有选择器的浏览器
    render(<Tools id="guansha" />);
    const [d, tm] = [...document.querySelectorAll<HTMLInputElement>('.zh-in > input')];
    for (const v of ['2026-06-0', '2026-06-01']) fireEvent.change(d, { target: { value: v } });
    fireEvent.blur(d);
    fireEvent.change(tm, { target: { value: '' } }); // 带过来的时刻先清掉
    fireEvent.change(tm, { target: { value: '25:99' } });
    fireEvent.blur(tm);
    expect(document.querySelector('.zh-in-bad')!.textContent).toMatch(/没认出来/);
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    expect(document.querySelector('.dj-result')!.textContent).toBe('');
    expect(document.activeElement).toBe(tm);
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    expect(document.querySelector('.dj-result')!.textContent).toContain('出生时刻没填');
    vi.restoreAllMocks();
  });
  it('合婚宜婚的日子：还没到立春的日子行里写明算上一年；「介意的看」先找一点讲究都没有的那天', () => {
    const s = src('src/ui/dianji/tools/HehunTool.tsx');
    expect(s).toContain('jieYear(d.date) !== Number(d.date.slice(0, 4)) && `还没到立春，算${jieYear(d.date)}年`');
    expect(s).toMatch(/!x\.hour && !x\.heed && hunDay\(x\) && !guiyueOf\(x\.date\)/); // 盲审二 s23m-M1：白天还得接得了亲
  });
  it('合婚：「新人宜缓的年份」只留一个小标题，书上怎么定的并在年份单子下面', () => {
    const s = src('src/ui/dianji/tools/HehunTool.tsx');
    expect(s).toContain('{slowRule && <p>{tidy(slowRule.text)}</p>}');
    expect(s).toContain("i.method !== '适合出嫁的月份' && i !== slowRule");
  });
  it('存进「我家」那一块：按钮不再缩成 14 号字，超大字号一颗一行；「怎么称呼」用表单的输入框样子', () => {
    const css = src('src/ui/dianji/toolResults.css');
    expect(/\.dj-save \.dj-share > button \{[^}]*\}/.exec(css)![0]).not.toContain('font-size');
    expect(css).toMatch(/data-fs='3'\]\) \.app \.dj-tool \.dj-save \.dj-share:is\([^{]+\{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(src('src/ui/dianji/SaveTa.tsx')).toMatch(/<div className="pro-form"><label>怎么称呼（选填）<input /);
  });
  it('折行的按钮、拼音有行距；「可以这样用」里的行内按钮放不下能折行', () => {
    expect(src('src/ui/dianji/toolResults.css')).toContain('.app .dj-tool .dj-share > button { line-height: 1.3; }');
    expect(src('src/ui/dianji/tools/Qiming.css')).toContain('.app .qm-zis .qm-py { line-height: 1.3; }');
    expect(src('src/ui/dianji/tuisuan.css')).toContain('.app .dj-todo li > button.dj-inline { white-space: normal; text-align: start; }');
  });
  it('320 宽超大字（第三轮逐页看出来的）：合婚折叠里独占一段的链接能折行；起名每个字那一格跟着字号变宽；「再看」按钮括号里的不拆', () => {
    expect(src('src/ui/dianji/tuisuan.css')).toContain('.app .dj-more2-body p > a.dj-inline:only-child { white-space: normal; }');
    // 第四轮：这两处折两行时行距落回 normal（result-audit 320 宽超大字报的）
    expect(src('src/ui/dianji/tuisuan.css')).toContain('.app .dj-tool .alm-elders > summary { line-height: 1.5; }');
    // 第三十三批：合婚底下那两颗「读《八字合婚》」「挑结婚的日子」和页脚的出处、「可以这样用」重复，收掉了
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).not.toContain('dj-related');
    expect(src('src/ui/dianji/tools/Qiming.css')).toContain('@media (max-width: 680px) { .app .qm-zis { grid-template-columns: repeat(auto-fit, minmax(max(88px, 4.7rem), 1fr)); } }');
    const qm = src('src/ui/dianji/tools/QimingTool.tsx');
    expect(qm).toContain('个<span className="alm-nw">（还有 {left} 个）</span>');
    expect(qm).toMatch(/再看几对<span className="alm-nw">（还有 /);
  });
  it('发出去的地址不照当前页面拼（iPhone 版在 capacitor://localhost 里）：四样都走 shareBase()', () => {
    for (const f of ['HehunTool', 'QimingTool', 'GuanshaTool', 'YingqinTool']) expect(src(`src/ui/dianji/tools/${f}.tsx`), f).not.toMatch(/location\.(origin|host|pathname)/);
  });
});

describe('第四轮：分享图', () => {
  /** 只记下画了什么字、画在哪的假画布：一个字按字号算宽。 */
  const pen = () => {
    const texts: { t: string; x: number }[] = [];
    const base: Record<string, unknown> = { font: '10px x', fillText: (t: string, x: number) => texts.push({ t, x }) };
    base.measureText = (t: string) => ({ width: [...t].length * parseInt(/(\d+)px/.exec(String(base.font))![1], 10) });
    const ctx = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => undefined), set: (t, k: string, v) => { t[k] = v; return true; } });
    return { texts, canvas: { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement };
  };
  it('条目里折到行首的开括号顶到左边线（合婚「（次吉）」原来缩进半个字），别的行不动', () => {
    const { texts, canvas } = pen();
    drawToolCard(canvas, { tool: '八字合婚', big: '两人八字还不错', lines: ['宜婚的日子里最近一天是二〇二七年五月九日（次吉）、二〇二七年五月十五日（次吉）', ...['生肖', '年命'].map((k) => `${k}：${'两个人平常过日子就好'.repeat(5)}`)] /* 三块话占满：正文照 44 号，不放大 */, file: 'a' });
    // 一行按「次吉」切开几段画：行首那段的 x 最小
    const at = (re: RegExp) => texts.filter((x) => re.test(x.t)).map((x) => x.x);
    // 第 33 批第 11 组：几块话的左边线就是二维码的左边线（100），话 44 号，不画圆点
    expect(at(/^宜婚/)).toEqual([100]);
    expect(Math.min(...at(/^（/))).toBe(100 - 22); // 折到行首的那个
    expect(at(/^（/).filter((x) => x < 100)).toHaveLength(1); // 行中间的不动
    expect(Math.min(...texts.filter((x) => /二〇二七|次吉|、/.test(x.t)).map((x) => x.x))).toBeGreaterThanOrEqual(100);
  });
  it('话少的一张：正文放大，不留一大片空；话多的照 44 号', () => {
    const size = (lines: string[]) => { const p = pen(), ctx = p.canvas.getContext('2d')!; let px = 0; const fill = ctx.fillText; ctx.fillText = ((t: string, x: number, y: number) => { if (t.includes('平常')) px = parseInt(/(\d+)px/.exec(ctx.font)![1], 10); fill(t, x, y); }) as typeof ctx.fillText; drawToolCard(p.canvas, { tool: '小六壬', big: '大安：平稳', lines, file: 'a' }); return px; };
    expect(size(['平常过日子就好'])).toBe(60);
    expect(size(['甲', '乙', '丙'].map((k) => `${k}：${'两个人平常过日子就好'.repeat(5)}`))).toBe(44);
  });
  it('图底那句：给了 note 用给的，没给是各处同一句', () => {
    const a = pen(), b = pen();
    drawToolCard(a.canvas, { tool: '小儿关煞', big: '按老书，孩子没有关煞', lines: ['照常带孩子就好'], file: 'a', note: '旧时民俗，和孩子的健康无关' });
    drawToolCard(b.canvas, { tool: '迎亲方位', big: '新娘上下车面朝正西', lines: ['婚床：床头靠南偏东'], file: 'b' });
    expect(a.texts.map((x) => x.t)).toContain('旧时民俗，和孩子的健康无关');
    expect(a.texts.map((x) => x.t)).not.toContain(CARD_NOTE);
    expect(b.texts.map((x) => x.t)).toContain(CARD_NOTE);
  });
});
