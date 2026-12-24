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
import { baziOf, hehun, type HehunTables } from '../src/domain/hehun';
import { bzOf, counts, guansha } from '../src/domain/guansha';
import { KX_SAY } from '../src/ui/dianji/tools/QimingTool';
import { MONTH_SAY } from '../src/ui/dianji/tools/HehunTool';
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
    expect(by(r, '吕才九宫合婚').text).toMatch(/男方命宫是 ?5 ?宫.*女方是 ?3 ?宫.*「五鬼」，属于下等婚/); // 这一批：正文和下面「下等婚」同一个说法，不一处「下婚」一处「下等婚」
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
  it('百日关（「俗忌百日……或云忌过周岁，或云止忌百日」）：过了周岁不计入，满百日没到周岁两说、照算并写明，两书同表同样处理', () => {
    const r = (days: number | null) => row('2026-07-10', '06:00', '百日关', days); // 未月卯时
    expect([r(50).a!.hit, r(50).a!.off, r(50).a!.freeSay]).toEqual([true, undefined, undefined]);
    expect(r(200).a).toMatchObject({ off: false, freeSay: '书里说只忌出生后一百天，也有说忌到周岁；满了百日的可以不算' });
    expect([counts(r(400).a), counts(r(400).q)]).toEqual([false, false]);
    expect(r(400).q!.freeSay).toContain('已经过了');
  });
  it('李广箭（「弓：八字有相冲则凶」）：地支有冲照算并写明哪两支；四柱没有相冲不计入', () => {
    const hit = row('2026-06-01', '23:30', '李广箭').a!; // 午、子相冲
    expect([hit.off, hit.freeSay]).toEqual([false, '书里说八字里有相冲才算；这个生辰午、子相冲']);
    let found = ''; // 找一个落在格里、四柱地支天干都不冲的生辰
    for (let day = 1; day <= 28 && !found; day++) for (const t of ['06:00', '14:00', '00:30']) { const h = row(`2026-06-${String(day).padStart(2, '0')}`, t, '李广箭').a!; if (h.hit && h.off) { found = `${day} ${t}`; expect(h.freeSay).toBe('书里说八字里有相冲才算（有箭无弓不算），这个生辰四柱没有相冲'); break; } }
    expect(found).not.toBe('');
  });
  it('条件说不准的（日干旺、天月德）：照算，把书上那句写在旁边', () => {
    const lei = row('2026-06-01', '23:30', '雷公关').a!;
    expect([lei.hit, lei.off]).toEqual([true, false]);
    expect(lei.freeSay).toContain('「天德」「月德」');
    const yan = row('2024-03-15', '14:30', '阎王关');
    expect([counts(yan.a), yan.a!.freeSay, yan.q!.freeSay]).toEqual([true, '书里说出生那天的天干旺就不妨；旺不旺要看整个八字，请懂行的先生看', undefined]);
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
    expect(t).toContain('对上了 5 个');
    expect(t).toContain('对上的关5 个');
    expect(t).toContain('书里说可以不算的');
    expect(t).toContain('鸡飞关：按生日有这一关，书里说夜里出生的无妨，不算在内。');
    expect(t).toContain('《鳌头通书》「鸡飞关」生时逢子时（23–1 点，半夜）。书里还说，夜里出生的无妨。所以不算在内。'); // 原文照旧点得开
    expect([...document.querySelectorAll('.dj-result table tr')].find((r) => r.textContent!.startsWith('鸡飞关'))!.textContent).toBe('鸡飞关不算在内不犯');
    expect(t).toContain('借汉朝名将李广射箭作比；三、六、九、十二岁这几年多留心磕碰。出自《鳌头通书》；书里说八字里有相冲才算；这个生辰午、子相冲');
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
    expect([...document.querySelectorAll('.dj-result table tr')].find((r) => r.textContent!.startsWith('鸡飞关'))!.textContent).toBe('鸡飞关不算在内犯');
    expect(t).toContain('「不算在内」是落在那一格、书里又说可以不算的');
  });
  it('关煞：过了周岁的百日关不计入，另列一行；满了百日没到周岁的照算并写明', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-24T10:00:00+08:00'));
    const old = look('2025-07-10', '06:00');
    expect(old).toContain('百日关：按生日有这一关，书里说的是出生后一百天里别出大门（也有说到周岁），已经过了，不算在内。');
    expect(old).toContain('李广将军箭：按生日有这一关，书里说八字里有相冲才算（有箭无弓不算），这个生辰四柱没有相冲，不算在内。');
    expect(old).toContain('对上了 5 个');
    cleanup();
    const mid = look('2026-07-10', '06:00');
    expect(mid).toContain('两部老书都有；书里说只忌出生后一百天，也有说忌到周岁；满了百日的可以不算');
    expect(mid).not.toContain('百日关：按生日有这一关');
    vi.useRealTimers();
  });
  it('关煞：没填时辰的，在「书里怎么说」里写「填了出生时辰再看」', () => {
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
    fireEvent.click(screen.getByRole('button', { name: '测算' }));
    await waitFor(() => expect(document.querySelector('.dj-result')!.textContent).toContain('2027年1月23日'), { timeout: 15000 });
    const t = document.querySelector('.dj-result')!.textContent!;
    expect(t).toMatch(/2026\s*年有老讲究说新人宜缓/);
    expect(t).toMatch(/2027年1月23日女方生肖的大利月；还没到立春，算\s*2026\s*年/);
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
    expect(s).toContain('jieYear(d.date) !== Number(d.date.slice(0, 4)) && `还没到立春，算 ${jieYear(d.date)} 年`');
    expect(s).toMatch(/noClash = list\.find\(\(d\) => !d\.hour && !monthHeed\(d\) && !d\.heed && !guiyueOf\(d\.date\)\)/);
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
    expect(src('src/ui/dianji/toolKit.tsx')).toMatch(/<div className="pro-form"><label>怎么称呼（选填）<input /);
  });
  it('折行的按钮、拼音有行距；「可以这样用」里的行内按钮放不下能折行', () => {
    expect(src('src/ui/dianji/toolResults.css')).toContain('.app .dj-tool .dj-share > button { line-height: 1.3; }');
    expect(src('src/ui/dianji/tools/Qiming.css')).toContain('.app .qm-zis .qm-py { line-height: 1.3; }');
    expect(src('src/ui/dianji/tuisuan.css')).toContain('.app .dj-todo li > button.dj-inline { white-space: normal; text-align: start; }');
  });
});
