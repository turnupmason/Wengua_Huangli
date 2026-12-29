/**
 * 第七轮 fix14 pk5：K10 起名台湾给注音与台湾护照拼法；K17 合婚八字对看写出日干相冲、日支半合；K19 时刻框填看不懂的字不让页面报错。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { twPassport, wgSpell, zhuyin } from '../src/domain/qiming';
import { BadTime, okTime, spanOf } from '../src/ui/dianji/Tools';

const json = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const tables: HehunTables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') };
const P = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
};

describe('K10 起名：台湾给注音与台湾护照（威妥玛）拼法（x20）', () => {
  it('注音：声母、介音、韵母、声调与轻声', () => {
    expect(['lin2', 'zhi4', 'ming2', 'xue2', 'lü3', 'yong3', 'yue4', 'jun1', 'shi4', 'zi3', 'guo2', 'de0', 'er2'].map(zhuyin)).toEqual(
      ['ㄌㄧㄣˊ', 'ㄓˋ', 'ㄇㄧㄥˊ', 'ㄒㄩㄝˊ', 'ㄌㄩˇ', 'ㄩㄥˇ', 'ㄩㄝˋ', 'ㄐㄩㄣ', 'ㄕˋ', 'ㄗˇ', 'ㄍㄨㄛˊ', '˙ㄉㄜ', 'ㄦˊ'],
    );
    expect(zhuyin('lǚ')).toBe('ㄌㄩˇ'); // 带声调号的也认
  });
  it('威妥玛（护照写法，去撇号与两点）', () => {
    const want: Record<string, string> = {
      lin2: 'LIN', zhi4: 'CHIH', xue2: 'HSUEH', qu4: 'CHU', xiong2: 'HSIUNG', zhang1: 'CHANG', chen2: 'CHEN', zi3: 'TZU', ci2: 'TZU', si4: 'SSU',
      ri4: 'JIH', rong2: 'JUNG', zong1: 'TSUNG', guo2: 'KUO', duo1: 'TO', shuo1: 'SHUO', gui4: 'KUEI', hui4: 'HUI', he2: 'HO', de2: 'TE', jie2: 'CHIEH',
      lian2: 'LIEN', yi2: 'I', you3: 'YU', yan4: 'YEN', yong3: 'YUNG', yue4: 'YUEH', e4: 'O', er2: 'ERH', jun1: 'CHUN', 'lü3': 'LU',
    };
    for (const [py, wg] of Object.entries(want)) expect(wgSpell(py)).toBe(wg);
    expect(twPassport(['lín'], ['zhì', 'míng'])).toBe('LIN CHIH-MING');
    expect(twPassport(['ōu', 'yáng'], ['xiū'])).toBe('OUYANG HSIU');
  });
  it('起名页台湾不再给粤拼、香港证件拼法（按时区或浏览器语言判台湾）', () => {
    const src = readFileSync(resolve('src/ui/dianji/tools/QimingTool.tsx'), 'utf8');
    expect(src).toMatch(/const tw = localRegion\(\) === 'TW';/);
    expect(src).toMatch(/if \(tw\) return marks\.length === cs\.length \? twLine\(marks\) : '';/);
  });
});

describe('K17 合婚八字对看：日干相冲、日支半合写出来，等级照旧（x8，第六轮 I-45）', () => {
  // 男 1990-06-04 日柱庚子、女 1990-08-07 日柱甲辰：甲庚相冲、子辰半合；月支巳、未不冲
  const r = hehun(P('1990-06-04'), P('1990-08-07'), tables, 2026, '2026-12-11');
  const it8 = r.items.find((i) => i.method === '八字对看')!;
  it('说出甲庚相冲与子辰半合，不再说「没有相合相冲」', () => {
    expect(r.male.day).toBe('庚子');
    expect(r.female.day).toBe('甲辰');
    expect(it8.text).toContain('天干相冲（金与木相克）');
    expect(it8.text).toContain('「半合」（合水）');
    expect(it8.short).toBe('生日里一处小的相合、一处小的相冲，平常');
    expect(it8.short).not.toContain('没有相合相冲');
  });
  it('这一项的吉凶仍按日干五合、日支与生月六合六冲定（只作说明）', () => {
    expect(it8.verdict).toBe('中');
  });
  it('没有这些关系的照旧说平常', () => {
    const q = hehun(P('1990-06-04'), P('1990-06-06'), tables, 2026, '2026-12-11'); // 庚子 对 壬寅
    const b = q.items.find((i) => i.method === '八字对看')!;
    expect(q.female.day).toBe('壬寅');
    expect(b.short).toBe('两人的生日没有相合相冲，平常');
  });
});

describe('K19 时刻框填了看不懂的字（k8：「9点」整页挂掉）', () => {
  it('okTime 只认 24 小时制时刻', () => {
    for (const t of ['09:30', '9:30', '23:59', '00:00', '12:00:00']) expect(okTime(t)).toBe(true);
    for (const t of ['', '9点', '上午 9:30', '24:00', '9', 'abc', undefined]) expect(okTime(t)).toBe(false);
  });
  it('房子朝向配日子按「9点」排时辰不再报错，按没填时刻算', () => {
    expect(() => spanOf('2027-01-14', '9点')).not.toThrow();
    expect(spanOf('2027-01-14', '9点').时).toBe('时辰');
    expect(spanOf('2027-01-14', '09:30').时).toContain('巳时');
  });
  it('框下提示一句', () => {
    render(<BadTime t="9点" />);
    expect(screen.getByRole('alert').textContent).toBe('时刻「9点」看不懂，按没填时刻算；请按 24 小时制填，如 09:30。');
  });
  it('填对了、没填都不提示', () => {
    const { container } = render(<><BadTime t="09:30" /><BadTime t="" /></>);
    expect(container.textContent).toBe('');
  });
});
