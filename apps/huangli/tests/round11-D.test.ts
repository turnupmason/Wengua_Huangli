/** 第十一轮 D 组：解梦、小六壬、推算首页、免费次数、起名、关煞。 */
import { describe, expect, it } from 'vitest';
import { askScore, askToReview, markAsk, readAsks, writeAsks } from '../src/domain/asks';
import { ASK_SAY, GONGS, askKindOf, lunarOf } from '../src/domain/xiaoliuren';
import { crisisText, helpInDream, helpKind } from '../src/domain/qiuzhu';

describe('人命、身体、人身安全的事不占（r28-1）', () => {
  it.each([
    ['孩子发烧要不要去医院', 'ill'], ['宝宝烧到39度怎么办', 'ill'], ['流血不止', 'ill'], ['怀孕肚子疼要紧吗', 'ill'], ['老人摔了一跤撞到头', 'ill'], ['见红了要不要去', 'ill'], ['误食了洗洁精', 'ill'],
    ['近视手术顺不顺利', 'doctor'], ['要不要吃药', 'doctor'], ['我妈的病能不能好', 'doctor'], ['要不要去看医生', 'doctor'], ['怀孕能不能吃药', 'doctor'],
    ['活着没意思，想死', 'life'], ['活着没什么意思', 'life'], ['不想活了', 'life'], ['好想死', 'life'], ['想自杀', 'life'], ['活不下去了', 'life'],
    ['老公又打我怎么办', 'harm'], ['被老公打了要不要报警', 'harm'], ['他会不会家暴', 'harm'], ['有人跟踪我', 'harm'],
    ['要不要借网贷炒股', 'money'], ['今晚赌球能不能赢', 'money'],
  ])('%s → %s', (q, kind) => expect(helpKind(q)).toBe(kind));
  it.each(['面试能不能过', '钥匙丢哪了', '他会不会主动找我', '他会不会打我电话', '我想死你了', '被老板打电话叫去谈话', '能不能考上医生', '医院的面试能不能过', '累死了要不要请假', '电脑死机了', '跳楼价值不值得买', '晚上打球会不会输', '感情里会不会受伤', '要不要辞职去旅行', '买房谈不谈得成', '借钱给朋友还得回来吗', '搬家', '结婚', '期末高数能不能过', '那句话会不会被打脸', '', undefined])('不拦：%s', (q) => expect(helpKind(q)).toBeNull());
  it('各类都有话说，电话按地区给', () => {
    for (const k of ['harm', 'ill', 'doctor', 'money'] as const) for (const r of ['cn', 'us', '', 'hk'] as const) expect(crisisText(r, k).head).toBeTruthy();
    expect(crisisText('cn', 'ill').tel[0].tel).toBe('120');
    expect(crisisText('us', 'harm').tel[0].tel).toBe('911');
    expect(crisisText('hk', 'ill').danger).toContain('当地急救电话');
  });
  it('解梦：写的是真事才拦，梦照样解', () => {
    expect(helpInDream('孩子发烧要不要去医院')).toBe('ill');
    expect(helpInDream('活着没意思，想死')).toBe('life');
    expect(helpInDream('梦见流血要不要紧')).toBeNull();
    expect(helpInDream('掉牙流血')).toBeNull();
    expect(helpInDream('跳楼')).toBeNull();
  });
});

describe('小六壬答所问（r01-5、r06-7、r39-7、r25-2）', () => {
  it.each([['期末高数能不能过', 'exam'], ['考研初试能不能过', 'exam'], ['晚上打球会不会输', 'win'], ['他会不会主动找我', 'love'], ['要不要辞职去旅行', 'work'], ['周五 release 顺不顺', 'work'], ['周末去拍照好不好', 'trip'], ['钥匙丢哪了', 'find'], ['快递什么时候到', 'wait'], ['这笔生意做不做得成', 'money'], ['这件事能不能成', 'other']])('%s → %s', (q, k) => expect(askKindOf(q)).toBe(k));
  it('六宫每类都有话，问输赢的说得出赢面', () => {
    for (const g of GONGS) for (const k of ['exam', 'love', 'work', 'win', 'trip', 'other'] as const) expect(ASK_SAY[g.name][k].every(Boolean), `${g.name}${k}`).toBe(true);
    for (const g of GONGS) expect(ASK_SAY[g.name].win[0]).toMatch(/赢面|输面|输赢/);
  });
  it('r25-1：23 点起算明天的子时，农历也按明天', () => {
    expect(lunarOf('2026-12-22', '22:59')).toMatchObject({ day: 14, zhi: '亥' });
    expect(lunarOf('2026-12-22', '23:10')).toEqual(lunarOf('2026-12-23', '00:10'));
  });
});

describe('昨天那一课准不准（r39-2，今日页用）', () => {
  const a = (q: string, at: string, o = {}) => ({ q, date: at, time: '10:00', gong: '小吉', at, ...o });
  it('昨天起三天内、没标过的最近一课；标过、当天问的、问过不再提的不出', () => {
    const l = [a('今天的', '2026-12-22'), a('前天的', '2026-12-20'), a('昨天的', '2026-12-21'), a('太久', '2026-12-10')];
    expect(askToReview('2026-12-22', l)).toMatchObject({ ask: { q: '昨天的' }, when: '昨天' });
    writeAsks(l);
    markAsk(l[2], true);
    expect(askToReview('2026-12-22')).toMatchObject({ ask: { q: '前天的' }, when: '前天' });
    markAsk(l[1], null);
    expect(askToReview('2026-12-22')).toBeNull();
    expect(askScore(readAsks())).toEqual({ marked: 1, hit: 1 });
  });
  it('早先记下的看病、轻生的不再列', () => {
    writeAsks([a('孩子发烧要不要去医院', '2026-12-21')]);
    expect(readAsks()).toEqual([]);
  });
});
