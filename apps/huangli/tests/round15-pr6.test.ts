/** 第七轮试用中途修（fix15 pr6）：日课单、宝宝、丧事、竖排单。资料一律虚构。 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CHONG_DOWN_RE, chongHead, coupleText } from '../src/domain/pro';

describe('R2（k22 m5）：冲宅主（主事人）一张卡一种说法', () => {
  it('服务器已降一等（山重类主事人被冲）时卡头说「已降一等」，不说「只作提醒，不降等」', () => {
    expect(CHONG_DOWN_RE.test('日支未冲事主本命丑')).toBe(true);
    expect(CHONG_DOWN_RE.test('日支戌冲亡命本命辰')).toBe(true);
    expect(CHONG_DOWN_RE.test('只提醒：日支未冲祭主本命丑')).toBe(false);
    expect(CHONG_DOWN_RE.test('本命羊刃日（甲命刃在卯）')).toBe(false);
    expect(chongHead(['宅主（属牛）'], 'zaozang', true, true, true)).toBe('这天冲宅主（属牛），已降一等');
    expect(chongHead(['女主人（属龙）'], 'zhuangxiu', false, true, true)).toBe('这天冲女主人（属龙）：只作提醒，不降等');
  });
});

describe('R3（k21）：婚嫁日课新人栏位、单子与选日子同一顺序（男方在前）', () => {
  it('单子上男方在前；只知一方照写', () => {
    expect(coupleText({ bride: '卯', groom: '辰' })).toBe('男方属龙，女方属兔');
    expect(coupleText({ bride: '卯', groom: '辰', brideGz: '己卯', groomGz: '庚辰' })).toBe('男方属龙（庚辰年生），女方属兔（己卯年生）');
    expect(coupleText({ bride: '', groom: '辰' })).toBe('男方属龙（只按男方算）');
  });
  it('委托资料栏位男方在前（选日子是「男方生肖、女方生肖」）；定稿前摆出新人生肖供核对', () => {
    const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
    const pick = readFileSync(resolve('src/ui/PickView.tsx'), 'utf8');
    expect(pro).toContain("(['groom', 'bride'] as const).map((k) => {");
    expect(pick.indexOf('aria-label="男方生肖"')).toBeLessThan(pick.indexOf('aria-label="女方生肖"'));
    expect(pro).toContain('新郎、新娘请别填反');
  });
});

describe('R5（n1）：满月前的日子不说满月酒、剃胎头「可以办」', () => {
  it('日历「未满月」与详情同一认法；详情只给通用宜忌、不出这件事的等级与依据，先说从哪天起挑', () => {
    const pick = readFileSync(resolve('src/ui/PickView.tsx'), 'utf8');
    expect(pick).toContain('const early = !!kidFrom && c.date >= todayStr && c.date < kidFrom;');
    expect(pick).toContain('const selEarly = !!kidFrom && !!selected && selected >= todayStr && selected < kidFrom;');
    expect(pick).toContain("judged={selEarly ? null : selJudged}");
    expect(pick).toContain("event={selEarly ? 'all' : event}");
    expect(pick).toContain('{!selEarly && <DayDetail');
    expect(pick).toContain('还没满月（满月是');
  });
});
