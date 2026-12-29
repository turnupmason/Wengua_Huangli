import { describe, expect, it } from 'vitest';
import { searchEvents, sure } from '../src/domain/eventSearch';
import { sayOf } from '../src/domain/xiaoliuren';
import { askKindOf } from '../src/domain/askKind';

const NOW = new Date('2026-12-28T12:00:00'), first = (q: string) => searchEvents(q, NOW).hits[0]?.id;
describe('换着说的也进得对', () => {
  it.each([['直播首播哪天好', 'kaiye'], ['租个铺面签约', 'qiyue'], ['老房子拆掉', 'chaiwu'], ['跟朋友合伙开公司 哪天签协议', 'qiyue'], ['新厂房奠基', 'dongtu'], ['想在二月底之前拿证', 'jiaqu'], ['暑假带孩子出去玩', 'chuxing'], ['床想换个方向摆', 'anchuang'], ['安个新空调', 'anji'], ['想去把钱要回来', 'shoucai'], ['家里神龛要重新请', 'chuhuo'], ['把房子推倒重建', 'xiuzao'], ['避开我生理期 1月10到15号 去旅游', 'chuxing']])('%s', (q, id) => { expect(first(q)).toBe(id); expect(sure(q), q).toBe(true); });
  it('长词先认、跨着两个词切出来的不算', () => {
    expect(searchEvents('租个铺面签约', NOW).hits.map((h) => h.id)).not.toContain('kaoshi');
    expect(first('约了面签')).toBe('kaoshi');
    expect(searchEvents('装修方位', NOW).hits.map((h) => h.id)).toEqual(['zhuangxiu']);
  });
  it('说了期限的「搬走」「搬完」是搬家；没说期限、多说了别的照旧先问', () => {
    for (const q of ['月底前搬走', '三月之前必须搬完']) { expect(first(q), q).toBe('banjia'); expect(sure(q), q).toBe(true); }
    for (const q of ['我哪天搬走才来得及', '他出差几天 我哪天搬走才来得及', '月底前搬走别让他知道', '月底前偷偷搬走', '月底前带孩子搬走']) expect(sure(q), q).toBe(false);
  });
  it('换手机号是小事；被骗的钱不往收账上配', () => {
    expect(searchEvents('换个手机号', NOW)).toMatchObject({ hits: [], none: expect.stringContaining('不用挑日子') });
    expect(sure('被骗的钱能要回来吗')).toBe(false);
  });
});
describe('小六壬看整句问的是什么', () => {
  const say = (q: string) => { const a = sayOf('空亡', q, askKindOf(q)); return a ? `${a.head}${a.todo}` : ''; };
  it.each([['我爸会答应我出国吗', /松口|答应/, /路上/], ['论文查重能过吗', /改|格式|查/, /复习|考场/], ['快递丢了能找回来吗', /单号/, /西南|往/], ['公司会不会倒闭', /简历|后路/, /生意/], ['新房东好说话吗', /客气|了解/, /办不成/], ['猫跑了还能找回来吗', /附近叫/, /办不成/]])('%s', (q, yes, no) => { expect(say(q)).toMatch(yes); expect(say(q)).not.toMatch(no); });
  it('沾到半个字的不硬套', () => { expect(sayOf('留连', '儿子不肯写作业', askKindOf('儿子不肯写作业'))?.topic).not.toBe('consent'); expect(sayOf('留连', '她会答应做我女朋友吗', askKindOf('她会答应做我女朋友吗'))?.topic).not.toBe('consent'); });
});
