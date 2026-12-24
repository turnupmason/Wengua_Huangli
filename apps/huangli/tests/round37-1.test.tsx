/**
 * 第三十批第 1 组：起名、八字合婚、迎亲方位、小儿关煞。
 * 每样功能留三组亲手照书推过的结果（书在 docs/sources、docs/knowledge），再加这一批改的几处。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { LATE_ZI } from '../src/ui/dianji/toolKit';
import { baziOf, hehun, type HehunTables } from '../src/domain/hehun';
import { bzOf, guansha } from '../src/domain/guansha';
import { yingqin } from '../src/domain/yingqin';
import { baziCount, wuge, wxOfNum } from '../src/domain/qiming';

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
    expect(hits('2026-06-01', '23:30')).toEqual(['鸡飞关A', '李广箭A', '雷公关A', '急脚煞A', '锁铁蛇关A', '胸关Q']);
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

describe('这一批改的', () => {
  beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = () => {}; });
  afterEach(() => { cleanup(); location.hash = ''; });
  const box = (t: 'date' | 'time') => document.querySelector<HTMLInputElement>(`input[type=${t}]`)!;
  const look = (d: string, t: string) => {
    render(<Tools id="guansha" />);
    fireEvent.change(box('date'), { target: { value: d } });
    fireEvent.change(box('time'), { target: { value: t } });
    fireEvent.click(screen.getByRole('button', { name: '查关煞' }));
    return document.querySelector('.dj-result')!.textContent!;
  };
  it('关煞：夜里生的对上《鳌头》鸡飞关，结论旁就说书里「夜生无妨」；23 点后生的写明日子按当天', () => {
    const t = look('2026-06-01', '23:30');
    expect(t).toContain('出自《鳌头通书》；书里说夜里出生的无妨');
    expect(t).toContain(LATE_ZI);
  });
  it('关煞：白天生的对上鸡飞关，不说「夜生无妨」，也不出 23 点那句', () => {
    const t = look('2024-06-10', '10:00'); // 甲辰年巳时：甲己见巳酉丑
    expect(guansha(bzOf('2024-06-10', '10:00')).find((r) => r.key === '鸡飞关')!.a!.hit).toBe(true);
    expect(t).not.toContain('；书里说夜里出生的无妨');
    expect(t).not.toContain(LATE_ZI);
  });
  it('夜里 23 点后出生归哪天：合婚、起名、关煞三处用同一句', () => {
    for (const f of ['HehunTool', 'QimingTool', 'GuanshaTool']) expect(src(`src/ui/dianji/tools/${f}.tsx`), f).toMatch(/LATE_ZI[^']/);
    expect(src('src/ui/dianji/tools/HehunTool.tsx')).not.toContain('也有老先生算作第二天');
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
