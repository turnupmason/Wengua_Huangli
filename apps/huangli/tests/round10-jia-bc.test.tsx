/** 第六轮回归后修复（我家组，r10）：C 区不过的、rB／rC／rL 新发现。都不改等级。 */
import { fireEvent, render, screen } from '@testing-library/react';
import type { ZiliaoHour } from '../src/domain/almanacShared';
import { bestHours, hourWhy, jieSay, usableWhenNone } from '../src/domain/hourSay';
import { searchEvents } from '../src/domain/eventSearch';
import { plainXz, xzOwners } from '../src/domain/plain';
import { RANK_RULE } from '../src/domain/rank';
import { hoursLine } from '../src/domain/share';
import { JiaCard } from '../src/ui/JiaCard';
import { verdictOf } from '../src/ui/common';
import { HourList } from '../src/ui/HourViews';

const H = (zhi: string, verdict: string, x: Partial<ZiliaoHour> = {}): ZiliaoHour =>
  ({ zhi, range: '', verdict, huang: true, dao: '青龙', yi: '', yiBy: [], jiBy: [], good: [], bad: [], notes: [], ref: [], other: [], ...x }) as unknown as ZiliaoHour;
const count = (s: string, w: string) => s.split(w).length - 1;

describe('C-02、C 新发现：按店排时辰也写人名；「介意的可避开」只说一次', () => {
  it('开业按店铺排：属蛇的家人 → 小美（属蛇）', () => {
    const h = H('寅', '大吉', { notes: ['刑破害注意：寅时与属蛇的家人相刑（只提醒，不改等级）', '刑破害注意：寅时与房子坐向（子山）相害（只提醒，不改等级）', '时刑注意：这个时辰与当天相刑，只作提醒，不改等级'] });
    const s = hourWhy(h, undefined, [['小美', '巳']], '美甲店');
    expect(s).not.toContain('家人');
    expect(s).toContain('和小美（属蛇）相刑');
    expect(s).toContain('「美甲店」的坐向');
    expect(count(s, '介意的可避开')).toBe(1);
  });
});

describe('C-15：推荐第一名不再是要人避开的时辰', () => {
  it('同级里没有刑破害提醒的排前', () => {
    const mind = H('未', '大吉', { notes: ['刑破害注意：未时与房子坐向（子山）相害（只提醒，不改等级）'] });
    const clean = H('申', '大吉');
    expect(bestHours([mind, clean], new Set(), '辰巳午未申酉').hours[0].zhi).toBe('申');
  });
});

describe('C-06、C-08、C-20：交节、没有好时辰时的说法和页面同一份', () => {
  const pre = (zhi: string, verdict: string, part = false) => H(zhi, verdict, { notes: [`交节注意：${zhi}时${part ? '有一部分' : ''}在北京时间 22:10 交小寒之前，仍属上个月（子月）`] });
  it('C-20：说明不再说「标的大吉不作数」', () => {
    const s = jieSay([pre('辰', '大吉'), pre('巳', '大吉'), pre('亥', '大吉', true)]);
    const zi = pre('子', '吉', true);
    expect(jieSay([zi])).toContain('交节以前的部分仍属上个月');
    expect(jieSay([{ ...zi, bad: ['本事所忌'] }])).not.toContain('交节以后的那半段');
    expect(s).toContain('仍属上个月，按上个月算的好坏见时辰盘，不推荐'); // 第八轮 F20
    expect(s).not.toMatch(/标的「大吉」|不作数/);
    expect(s).toContain('交节以后的那半段按这个月算是');
  });
  it('C-08：复制文字不把「不推荐（逢旬空）」的辰时当成不凶的', () => {
    const hours = [H('辰', '吉', { bad: ['旬中空亡（本事所忌，《选择》择时断例）'] }), H('午', '凶'), H('丑', '大吉', { range: '01–03点' }), H('亥', '吉', { range: '21–23点' })];
    const s = hoursLine(hours, new Set(), '辰巳午未申酉戌')!;
    expect(s).not.toContain('辰时');
    expect(s).toMatch(/能用的只在时段外：丑时.*亥时/);
  });
  it('C-06：交节后段能用时，不说「时辰盘上也没有不凶的」', () => {
    const u = usableWhenNone([pre('辰', '凶'), pre('亥', '大吉', true)], new Set(), '辰巳午未申酉');
    expect(u.after.map((h) => h.zhi)).toEqual(['亥']);
    expect(hoursLine([pre('辰', '凶'), pre('亥', '大吉', true)], new Set(), '辰巳午未申酉')).toContain('交节以后能用的只有亥时后段（22:10 以后，夜里）'); // 第九轮 RF5：时段词
  });
});

describe('C-04：看依据里白话相同的只列一次，已写明是谁的不冠「你家：」', () => {
  it('六十女两条同句只列一次', () => {
    const raw1 = '你家：女命丁丑年生，戌时：六十女「回头贡杀」年月日已有寅，差戌字就凑全，时辰勿取戌时（《剋择讲义》）';
    const raw2 = '你家：女命丁丑年生，戌时：六十女「河上翁杀」年月日已有寅，差戌字就凑全，时辰勿取戌时（《剋择讲义》）';
    const ow = { 女主人: '新娘（Amy）' };
    render(<HourList hours={[H('戌', '凶', { bad: [raw1, raw2] })]} name={(w) => plainXz(w, false, false, ow)} />);
    const t = document.body.textContent!;
    expect(count(t, '古书按新娘（Amy）的出生年说，这个时辰不宜')).toBe(1);
    expect(t).not.toContain('你家：戌时');
  });
});

describe('C-11：看病不说「挑个好时辰」', () => {
  it('结论一句', () => {
    expect(verdictOf({ level: '忌', zonghe: { tier: '大凶', yes: [], no: ['x'], why: [] } } as never, 'qiuyi')).not.toContain('挑个好时辰');
    expect(verdictOf({ level: '忌', zonghe: { tier: '大凶', yes: [], no: ['x'], why: [] } } as never, 'kaoshi')).toContain('挑个好时辰');
  });
});

describe('C-18：过世的人的生年也写名', () => {
  it('xzOwners 认 wang', () => {
    const ow = xzOwners({ wang: '丙申', who: ['过世的人', '过世的人'] } as never, true);
    expect(plainXz('辰时与本命申三合', true, true, ow)).toBe('和过世的人（属猴）的生肖相合');
  });
});

describe('rL 新发现：图例与搜索', () => {
  it('图例不写「搬家逢忌回家的日子」', () => {
    expect(RANK_RULE.join('')).not.toContain('搬家逢忌回家');
  });
  it('刻图章直接对到刻章刻碑；签证不套面签说法', () => {
    const r = searchEvents('刻图章');
    expect(r.none).toBeUndefined();
    expect(r.hits.map((h) => h.id)).toContain('kezhang');
    const v = searchEvents('签证');
    expect(JSON.stringify(v)).not.toContain('面签、面谈的日子是约好的');
    expect(JSON.stringify(v)).toContain('办签证、递材料不用挑日子');
  });
});

describe('rB 新发现：今日页空表单不算改过', () => {
  beforeEach(() => localStorage.clear());
  it('什么都没填：不显示「改好了」，「保存」不能点', () => {
    render(<JiaCard lite />);
    expect(screen.queryByText(/改好了/)).toBeNull();
    expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(document.querySelector('input[name="birth"]')!, { target: { value: '1990-06-15' } });
    expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
