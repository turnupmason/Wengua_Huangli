/** 第四轮试用 A 区（说法打架）、E 区（分享）的显示改动。只改说法，不改等级。 */
import { describe, expect, it } from 'vitest';
import { leafSummary, leafTags, plainBooks, plainLead, plainLine, plainVotes, plainZonghe, tierTrace } from '../src/domain/plain';
import { chongLine, shareText, todayShareText } from '../src/domain/share';
import { sealOf } from '../src/domain/shareImage';
import { bestCaution } from '../src/domain/rank';
import { basisOf } from '../server/almanac';
import type { AlmanacZonghe } from '../src/domain/almanacShared';
import { parseRoute, pickHash } from '../src/ui/App';

// 2026-12-17：部数按不同的书算，测试用不同书名
const BK = ['协纪辨方书', '鳌头通书', '臞仙（天和）', '董公选择日要览', '历学会通', '剋择讲义', '玉匣记'];
const z = (y: number, n: number) => ({ yes: BK.slice(0, y), no: BK.slice(-n || BK.length).slice(0, n) });

describe('A 区：同一处说法不打架', () => {
  it('A-02、E-29：部数和「每部书怎么说」对得上', () => {
    expect(plainVotes(z(6, 0))).toBe('说到的 6 部古书都说可以'); // 第六轮 E-15：页面、分享同一句
    expect(plainVotes(z(3, 0))).toBe('说到的 3 部古书都说可以');
    expect(plainVotes(z(3, 1))).toBe('3 部古书说可以，只有《玉匣记》说不宜');
  });
  it('A-01：只有一部书说到时不说「古书都不赞成」；A-12：一样多判凶说按老规矩从严', () => {
    expect(plainBooks(z(0, 1), '凶')).toBe('古书说不宜');
    expect(plainBooks(z(1, 1), '凶')).toBe('说可以和说不宜的书一样多，稳妥起见算不宜');
  });
  it('A-08：好日子下面还有不利时说一声；A-17：降等写出原因', () => {
    expect(plainLead(z(5, 0), '上吉', { bad: 2 })).toBe('很好，可以办，说到的 5 部古书都说可以；只是有几条小讲究不太好'); // 第六轮 A-15：「都赞成」不紧跟「另有不利」
    expect(plainLead(z(3, 0), '凶', { why: '这天和大宝的生肖（属龙）相冲' })).toBe('不宜办，古书都说可以，但这天和大宝的生肖（属龙）相冲');
  });
  it('A-06：月忌、杨公忌和诸事不宜一套写法；黄道日而宜栏空不挂「吉利」', () => {
    expect(leafSummary('黄道', [], ['月忌日', '出行远行']).text).toMatch(/^总的来说：这天上班、平常出门照常；大事别专门挑（逢月忌）；理发、看病这类小事月忌不管，照常。$/ /* 第十轮 p01-7：先说能照做的，逢什么放括号 */) /* 第九轮 D3（ios17pm-2）：月忌只管大事，不再「老说法诸事不宜」 */ // 第六轮 H-22：月忌、诸事不宜同一句；第七轮 J1：月忌不管的几件分开说;
    expect(leafSummary('黄道', [], ['杨公忌日']).good).toBe(false);
    expect(leafTags({ huangHei: '黄道', jianchu: '收', yi: [], ji: ['月忌日'] })[0].text).toBe('逢月忌' /* 第十一轮 r04-8、r36-8 */);
    expect(leafTags({ huangHei: '黄道', jianchu: '建', yi: [], ji: ['开业开张'] })[0].text).toBe('黄道日');
  });
  it('A-23：建除标签不和宜忌打架（第四轮 H-08 合并后：只说日子的性子，不点具体的事）', () => {
    expect(leafTags({ huangHei: '黑道', jianchu: '执' })[1].text).toBe('执日：守成');
    expect(leafTags({ huangHei: '黑道', jianchu: '开' })[1].text).toBe('开日：开通');
  });
  it('A-24：「却去其殃」「其门首用辰时祭则吉」算吉利；A-26：葬日不另写等级', () => {
    expect(plainLine('若人求福，门首立愿，即得神下，却去其殃，其门首用辰时祭则吉。')).toMatch(/^《玉匣记》说这天求福祭祀吉利/);
    expect(plainLine('若人求福祭祀，酬恩了愿，大吉。若此日咒诅，大凶。')).toMatch(/吉利/);
    expect(plainLine('甲申日为大葬日，上吉')).toBe('这天在《玉匣记》「大葬日」的名单里');
  });
  it('A-13：协纪凶神轻重说明不算说不宜；A-14、A-15：升降写明成了什么', () => {
    const p = plainZonghe({ tier: '上吉', yes: ['协纪辨方书', '臞仙（天和）', '鳌头通书'], no: [], why: ['', '协纪宜忌等第：中次（闭日）'] } as unknown as AlmanacZonghe);
    expect(p.bad[0]).toMatch(/等级不变$/);
    expect(p.bad[0]).not.toContain('不算说不宜'); // 第五轮 A-06
    const t = tierTrace({ level: '忌', zonghe: { tier: '次吉', yes: ['协纪辨方书', '鳌头通书', '臞仙（天和）'], no: ['玉匣记'], why: [''], xz: { cls: '命重', veto: [], minor: [], good: ['本命丙禄在巳日'], notes: [] } } as unknown as AlmanacZonghe });
    expect(t.base).toBe('平');
    expect(t.text).toMatch(/最多只能算「平」.*升一等成「次吉」/);
  });
  // 1.34.0（D-0031）：开业 2026-12-18 逢两条说忌的旧书讲究降成次吉；换同是上吉、黑道、寅日（冲属猴）的 2027-06-16
  it('A-07：最吉卡的黑道日说清仍是这一等', () => {
    const j = basisOf('2027-06-16', 'kaiye').judged!;
    expect(bestCaution(j)).not.toMatch(/黑道/); // 2026-12-18：日期下面已说，最吉卡不再提
  });
});

describe('E 区：分享', () => {
  // E-17、E-18 的好时辰挑法已由 co 组统一到 hourSay.ts bestHours（链接 hs、文字、图同一组），测试见 round4-hours
  it('E-10、E-20：冲煞一句，不说「当天回避」', () => {
    expect(chongLine('甲寅')).toBe('这天冲属猴、煞北；属猴的家人当天留意即可');
  });
  it('E-02、E-10、E-28：复制文字第一行带白话，写升等原因与冲煞', () => {
    const j = basisOf('2027-06-16', 'kaiye').judged!;
    const t = shareText({ date: '2027-06-16', eventLabel: '开业开张', judged: j, note: '某某甲店（虚构）' });
    expect(t.split('\n')[0]).toMatch(/日，上吉（很好，可以办）$/);
    expect(t).not.toContain('某某甲店（虚构）'); // 第九轮（z2-B1）：图上加的那行字不进复制文字
    expect(t).toMatch(/这天冲属猴、煞北/);
  });
  it('E-02：「平」是古书都说可以、因另有不利降下来的，印章下不写「古书说法不一」', () => {
    expect(sealOf('平', true).sub).toBe('古书都说可以，但另有不利（平）');
    expect(sealOf('平').sub).toBe('古书说法不一（平）');
  });
  it('E-15、E-33、E-34：今日分享宜栏空也写一句，带方位、节气名', () => {
    const leaf = { date: '2026-12-22', lunarLabel: '冬月初四', ganzhi: '甲寅', huangHei: '黄道', yi: [], ji: ['开市'], jianchu: '成', jieqi: '冬至', festival: '' } as never;
    const t = todayShareText(leaf, [], undefined, false, '喜神东北，财神正北，贵神白天西南、夜里东北。');
    expect(t).toMatch(/甲寅日，冬至/); // 续十六：文字分享农历行不用「 · 」
    expect(t).toMatch(/宜：上班、上学、平常出门/); // 第 33 批第 11 组：发出去的写平常能做的，不说「没有」
    expect(t).toMatch(/方位：喜神东北，财神正北。/);
  });
  it('E-16：分享链接带「为谁办」，打开时读回来；乱填的不收', () => {
    const r = { event: 'titai' as const, month: '2026-12', date: '2026-12-27', bride: '', groom: '', who: '丙午' };
    expect(parseRoute(pickHash(r), '2026-12-06')).toMatchObject({ pick: { who: '丙午' } });
    expect(parseRoute('#/pick?e=titai&m=2026-12&w=hack', '2026-12-06')).not.toMatchObject({ pick: { who: 'hack' } });
  });
});
