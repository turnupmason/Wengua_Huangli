/**
 * 规则集 1.39.0（D-0034，R-YXJ-2C0-001）：受封授职补算《玉匣记》原文所忌的黑道、受死、休废、灭没；
 * 送亲避三相按新娘出生年（几部书一致）；成服、换燃气灶的说法照原书改。正反例。
 */
import { judge } from '../server/yuxiaji';
import { RULESET } from '../src/domain/almanacShared';
import { searchEvents } from '../src/domain/eventSearch';

const ji = (d: string) => judge('shoufeng', d).ji;

it('规则集版本 1.39.0 起', () => expect(RULESET.version >= '1.39.0').toBe(true));

describe('受封授职：原文「忌破、平、收、闭、黑道、荒芜、伏断、灭没、受死、休废、凶败日」', () => {
  it('名单里的日子、什么都不犯的照旧上吉（反例）', () => {
    const j = judge('shoufeng', '2025-01-09');
    expect(j.level).toBe('上吉');
    expect(j.ji).toEqual([]);
  });
  it('黑道（青龙起例）：名单里的戊寅……逢朱雀黑道，说忌', () => {
    expect(ji('2025-02-03')).toEqual(['黑道日（朱雀，青龙起例）：袭爵受封所忌']);
    expect(judge('shoufeng', '2025-02-03').level).toBe('忌');
  });
  it('黑道（本书建除口诀「建满平收黑」）：建日也算，平收原文已单列', () => {
    expect(ji('2025-03-23')).toEqual(['黑道日（建日，本书建除口诀）：袭爵受封所忌']);
  });
  it('受死、休废（正四废）、灭没（真灭没）', () => {
    expect(ji('2025-04-12')).toEqual(['受死日：袭爵受封所忌']);
    expect(ji('2025-04-21')).toEqual(['正四废日（庚申）：袭爵受封所忌「休废」']);
    expect(ji('2026-09-25')).toEqual(['灭没日（盈日（十五）逢牛宿）：袭爵受封所忌']);
  });
});

describe('送亲避三相按新娘出生年（《玉匣记》注「原是女命本生年」，《诹吉便览》「今凡选择多以女命生年三合论」）', () => {
  it('新娘属龙（申子辰）避蛇、鸡、牛，和办喜事那年无关', () => {
    for (const d of ['2027-01-23', '2028-05-10']) {
      const s = judge('jiaqu', d, { bride: '辰', groom: '午' }).cautions.find((c) => c.startsWith('送亲的人：'))!;
      expect(s).toMatch(/^送亲的人：按新娘的生肖（属龙）算，属蛇、鸡、牛的不去送亲/);
      expect(s).not.toMatch(/按今年/);
    }
  });
});

describe('说法照原书', () => {
  it('成服：《协纪》卷三十五「入殓、成服各有礼制，不问阴阳」，旧时过世后第三天前后；不说「当天或第二天」', () => {
    const r = JSON.stringify(searchEvents('成服'));
    expect(r).toContain('一般是过世后第三天');
    expect(r).not.toContain('当天或第二天');
  });
  it('换燃气灶：《剋择讲义》注解本书页 483「现时瓦斯炉非灶」，写明是注解本', () => {
    const n = judge('anzao', '2027-03-01').cautions;
    expect(n.join('|')).toContain('《剋择讲义》注解本注明「现时瓦斯炉非灶」');
  });
});
