/** 第十一轮 D 组：解梦、小六壬、推算首页、免费次数、起名、关煞。 */
import { describe, expect, it } from 'vitest';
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
