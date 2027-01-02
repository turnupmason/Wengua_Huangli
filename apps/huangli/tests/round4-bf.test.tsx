/** 第四轮 B 区（「我家」、为谁办、按哪一处）与 F 区（选日子说法）可直接改的部分。都不改等级。 */
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { aotouTitou, plainLine, plainXz } from '../src/domain/plain';
import { bestCaution, bestWhy } from '../src/domain/rank';
import { defaultKid, defaultPlace, isLichunDay, placeAsks, putJia, setWho, usePlace, type Jia } from '../src/services/jia';
import { JiaCard } from '../src/ui/JiaCard';
import { leastBad } from '../src/ui/PickView';

const fam: Jia = { name: '我们家', birth: '1990-06-15', shan: '子', places: [{ name: '二店', shan: '酉' }, { name: '新房', shan: '午' }] };

describe('按哪一处挑（B-01、B-06、B-48）', () => {
  beforeEach(() => localStorage.clear());
  it('搬家、装修默认名字带「新」的一处；开业、签约只问店铺、默认第一家店铺（D-0021 第 20 点）；只看人的事不问', () => {
    expect(defaultPlace(fam, 'banjia')).toBe('新房');
    expect(defaultPlace(fam, 'dongtu')).toBe('新房');
    // 没标店铺：开业、签约不问、不按朝向（不拿住家顶）
    expect(defaultPlace(fam, 'kaiye')).toBe('');
    expect(placeAsks(fam, 'kaiye')).toBe(false);
    const shop: Jia = { ...fam, places: [{ name: '二店', shan: '酉', shop: true }, { name: '新房', shan: '午' }] };
    expect(placeAsks(shop, 'kaiye')).toBe(true);
    expect(placeAsks(shop, 'qiyue')).toBe(true);
    expect(defaultPlace(shop, 'kaiye')).toBe('二店');
    // 第五轮 C-33：签约默认不按店门
    expect(defaultPlace(shop, 'qiyue')).toBe('');
    expect(placeAsks(fam, 'jisi')).toBe(false);
    expect(placeAsks({ ...fam, places: [] }, 'banjia')).toBe(false);
  });
  it('按事、按套各记各的：搬家选了二店，开业不跟着变；另一套同名的店不跟着亮', () => {
    const mv = renderHook(() => usePlace(fam, 'banjia'));
    expect(mv.result.current[0]).toBe('新房');
    act(() => mv.result.current[1]('二店'));
    expect(mv.result.current[0]).toBe('二店');
    expect(renderHook(() => usePlace(fam, 'kaiye')).result.current[0]).toBe('');
    expect(renderHook(() => usePlace(fam)).result.current[0]).toBe('二店'); // 坐向工具、摘要：这一套最近选的
    expect(renderHook(() => usePlace({ ...fam, name: '爸妈家' }, 'banjia')).result.current[0]).toBe('新房');
    expect(renderHook(() => usePlace(fam, 'jisi')).result.current[0]).toBe('');
  });
  it('旧版存的一个名称照旧认', () => {
    localStorage.setItem('huangli.place', JSON.stringify('二店'));
    expect(renderHook(() => usePlace(fam)).result.current[0]).toBe('二店');
  });
});

describe('为谁办、一个人、立春（B-02、B-15、B-56）', () => {
  it('默认满月还没过的孩子，没有就最小的', () => {
    const kids = [{ birth: '2020-03-01' }, { birth: '2026-11-20' }, { birth: '2023-05-05' }];
    expect(defaultKid(kids, '2026-12-08')).toBe(1);
    expect(defaultKid(kids, '2027-01-30')).toBe(1); // 都满月了：最小的
    expect(defaultKid([{ birth: '2020-03-01' }, { birth: '2023-05-05' }], '2026-12-08')).toBe(1);
    expect(defaultKid([], '2026-12-08')).toBe(-1);
  });
  it('一个人没起名叫「我」，页面说「你」；起了名照名字', () => {
    const s = putJia({ cur: 0, sets: [] }, { single: true, birth: '1990-06-15', name: '我们家' });
    expect(s.sets[0].name).toBe('我');
    expect(setWho(s.sets[0])).toBe('你');
    expect(putJia({ cur: 0, sets: [] }, { birth: '1990-06-15' }).sets[0].name).toBe('我家');
    expect(setWho({ name: '爸妈家' })).toBe('爸妈家'); // 第九轮 D5：套名不带引号进句子
  });
  it('生日正好是立春那天才提醒填时刻', () => {
    expect(isLichunDay('2027-02-04')).toBe(true);
    expect(isLichunDay('2027-02-05')).toBe(false);
  });
  it('只办孩子的事：填了孩子的生日就能保存，不要大人的生日', () => {
    localStorage.clear();
    render(<JiaCard need="kid" />);
    fireEvent.click(screen.getByRole('button', { name: /加一个孩子/ }));
    fireEvent.change(screen.getByLabelText('宝宝的生日'), { target: { value: '2026-11-20' } });
    expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('选日子的说法（F 区）', () => {
  const day = (over: Partial<AlmanacJudgedData> & { zonghe?: unknown }): AlmanacJudgedData =>
    ({ date: '2026-12-26', level: '吉', reasons: [], cautions: [], ji: [], lunarLabel: '', ganzhi: '甲子', jianchu: '建', ...over }) as unknown as AlmanacJudgedData;
  it('F-08：往亡、归忌放在最吉卡「要留意」第一句', () => {
    const d = day({ cautions: ['往亡日：《协纪》《永吉通书》《剋择讲义》均忌入宅、移徙；专项按《玉匣记》，只作提醒'], zonghe: { tier: '平', key: [], yes: ['协纪辨方书'], no: ['玉匣记'], dengdi: null, why: ['平'] } });
    expect(bestCaution(d)).toMatch(/^这天是往亡日/);
  });
  it('F-39：靠「我家」升了一等的，最吉卡写出来', () => {
    const d = day({ level: '吉', zonghe: { tier: '上吉', key: [], yes: ['协纪辨方书', '鳌头通书'], no: [], dengdi: null, why: ['次吉'], xz: { cls: '命重', veto: [], minor: [], good: ['本命庚天乙贵人在丑日'], notes: [] } } });
    expect(bestWhy(d)).toContain('所以升了一等');
  });
  it('F-63：同一个煞只说一次，整年的单列', () => {
    const d = day({ level: '忌', zonghe: { tier: '凶', key: [0], yes: [], no: [], dengdi: null, why: ['凶'], xz: { cls: '山重', veto: ['房子坐向（子山）今年逢坐三煞（亥子丑）'], minor: [], good: [], notes: [] } } });
    const r = leastBad([d], { year: ['三煞'] })!;
    expect(r.year).toBe('三煞');
    expect(r.why).not.toMatch(/三煞/);
  });
  it('F-14：岁破、三煞说房子坐的那一方；丧葬说坟的坐山', () => {
    expect(plainXz('房子坐向（子山）今年逢坐三煞（亥子丑）')).toBe('房子坐的那一方（大门背后）今年犯三煞（三煞落在背后这一方，老说法是三煞可以面朝、不可以背靠）');
    expect(plainXz('房子坐向（午山）今年逢阴府太岁', false, true)).toBe('坟背靠的方向（坐山）今年逢阴府太岁：这一条整年都在，这一年在这处坟地安葬、修坟的事都降一等');
    expect(plainXz('子时冲房子坐向', false, true)).toBe('和坟背靠的方向（坐山）相冲');
  });
  it('F-81：交节前「只到大凶」改「会落到」', () => {
    expect(plainLine('北京时间 22:10 交小寒：交节前（时辰在这之前）办的，仍属上个月，按上个月算这天只到「大凶」；交节后的时辰按这个月')).toContain('按上个月算这天会落到「大凶」');
  });
  it('F-16：《鳌头》剃头篇的提醒只说这天犯的那一条', () => {
    expect(aotouTitou('《鳌头通书》卷三剃头篇忌丙丁、建破、十五', { ganzhi: '丙寅', jianchu: '满', lunarLabel: '冬月初十' })).toBe('这天是丙日，《鳌头通书》剃头篇说不宜剃头') // 第八轮三 H2：不写卷数;
    expect(aotouTitou('《鳌头通书》卷三剃头篇忌丙丁、建破、十五', { ganzhi: '甲子', jianchu: '破', lunarLabel: '腊月十五' })).toBe('这天是「破」日、农历十五，《鳌头通书》剃头篇说不宜剃头');
  });
});
