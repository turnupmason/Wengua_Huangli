/**
 * 第六轮回归后（regress6 rG、rA）日课组修复：G-01、G-40、G-41、G-42、新发现 1–5、A-02、A-05、A-26。资料一律虚构。
 */
import { dedupeLines, heidaoOk, mergeNotes, newCommission, orderWarnings, siZhu, cnNums, topicOf, type Commission } from '../src/domain/pro';
import { ownersOf } from '../src/ui/ProView';
import { hourWhy } from '../src/domain/hourSay';
import type { ZiliaoHour } from '../src/domain/almanacShared';

const at = (m: Record<string, string>) => (id: string) => m[id];

describe('G-01 家用版不说「由师傅定」', () => {
  it('入宅、安床先后提醒：家用版「按当地习惯自己定」，职业版照旧', () => {
    const w = (home: boolean) => orderWarnings('ruzhai', at({ banjia: '2027-01-14', anchuang: '2027-01-09' }), home).map((x) => x.text).join();
    expect(w(true)).toContain('按当地习惯自己定');
    expect(w(true)).not.toContain('师傅');
    expect(w(false)).toContain('由师傅定');
  });
});

describe('G-42 安床、安灶不带「要装修请另挑室内装修」（核对单与页面同一个函数）', () => {
  it('合并后的、没合并的都去掉；入宅照留', () => {
    const notes = ['只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）：丁未年「五黄」到了房子坐子山（大门朝南）', '房子坐子山（大门朝南），丙午年逢岁破（背后正冲着丙午年的太岁）、犯三煞：只搬进去、不动工就不受影响（要装修请另挑「室内装修」的日子）'];
    for (const id of ['anchuang', 'anzao']) expect(mergeNotes(notes, id).join()).not.toContain('室内装修');
    expect(mergeNotes(notes, 'banjia').join()).toContain('室内装修');
  });
});

describe('G-40、新发现 2：核对单同一件事只留一条', () => {
  it('冲新郎两条、刑新娘两条、太岁冲新娘两条，各留最重的；不同的人不合并', () => {
    const lines: [string, string][] = [
      ['✕', '这天冲新郎（属龙）'],
      ['·', '这天刑新娘的生肖（属牛），不宜'],
      ['·', '2027 年（未年）太岁冲新娘的生肖（属牛），降一等'],
      ['✕', '这天（戌日）和男方的生肖（属龙）相冲'],
      ['·', '这天（戌日）和女方的生肖（属牛）相刑；《剋择讲义》说如果另有三合、六合或贵人可以化解'],
      ['✕', '这天和新娘的生肖（属牛）相刑，订婚和婚嫁一样不选（不宜）'],
      ['·', '这天冲家里的妈妈（属龙），只作提醒（不改等级）'],
      ['', '✓ 已查新人的生肖、生年：当天没有冲、刑'],
    ];
    const out = dedupeLines(lines).map(([m, x]) => `${m} ${x}`);
    expect(out.filter((x) => topicOf(x.slice(2)) === '冲:新郎:龙')).toEqual(['✕ 这天冲新郎（属龙）']);
    expect(out.filter((x) => topicOf(x.slice(2)) === '刑:新娘:牛')).toEqual(['✕ 这天和新娘的生肖（属牛）相刑，订婚和婚嫁一样不选（不宜）']);
    expect(out).toContain('· 这天冲家里的妈妈（属龙），只作提醒（不改等级）');
    expect(out).toContain(' ✓ 已查新人的生肖、生年：当天没有冲、刑');
    expect(out).toHaveLength(5);
  });
});

describe('A-02 吉日的黑道日不算不利', () => {
  it('说成「对××不碍事」，和选日子一样', () => {
    expect(heidaoOk('这天是黑道日（不太吉利）', '开业开张')).toBe('这天按通用说法是黑道日（对开业开张不碍事）');
    expect(heidaoOk('值日的氐宿古书说不吉', '开业开张')).toBe('值日的氐宿古书说不吉');
  });
});

describe('G-41 婚嫁时辰里的新娘不叫「女主人」', () => {
  it('婚嫁日课的称呼表：女主人这一格是新娘；时辰「和属牛的家人相害」写成「和新娘（属牛）相害」', () => {
    const c: Commission = { ...newCommission('marriage', '2027-03'), couple: { bride: '丑', groom: '戌', brideGz: '丁丑', groomGz: '甲戌' } };
    const o = ownersOf(c, 'anchuang');
    expect(o.女主人).toBe('新娘');
    const h = { zhi: '午', range: '11–13', verdict: '吉', huang: true, dao: '金匮', good: ['你家：时与本命六合'], bad: [], notes: ['刑破害注意：午时与属牛的家人相害（只提醒，不改等级）'] } as unknown as ZiliaoHour;
    const s = hourWhy(h, undefined, [['新郎', '戌'], [o.女主人 ?? '女主人', '丑']]);
    expect(s).toContain('新娘（属牛）相害');
    expect(s).not.toContain('女主人');
  });
});

describe('新发现 3：竖排红单「年月日」一行的钟点转汉字', () => {
  it('交节日没定时辰的月柱说明也是汉字', () => {
    const t = cnNums(siZhu('2027-01-05'));
    expect(t).toContain('二十二点十分'); // 第九轮 RF5：交节时刻改「22:10」，竖排转汉字
    expect(t).not.toMatch(/\d/);
  });
});
