/** 2026-12-24：定好的事前一天、当天叮嘱的那半句照这件事来；首页第一句不等半年以后的生日。 */
process.env.TZ = 'Asia/Shanghai';
import { EVENT_LIST, showLabel, type EventId } from '../src/domain/almanacShared';
import { DAY_TIPS } from '../src/domain/errand';
import { homeSay, LITTLE } from '../src/domain/homeSay';
import { early } from '../src/domain/remind';
import { leadLine } from '../src/domain/todayLead';

const on = (event: EventId, name: string, d: string) => homeSay({ days: [{ name, date: '2027-03-27', sang: false, event }] }, d, '今天')!.s;

describe('前一天、当天叮嘱哪句', () => {
  it('在自己家动手的、摆酒上香的，不叫人「带」东西；出门去办的才说要带的', () => {
    const said = (e: EventId, n: string) => `${on(e, n, '2027-03-26')}|${on(e, n, '2027-03-27')}`;
    for (const [e, n] of [['anmen', '装门'], ['anzao', '安灶'], ['banjia', '搬家'], ['dongtu', '动土'], ['kaiye', '开业'], ['manyue', '满月酒'], ['jisi', '祭祀'], ['naquan', '养狗'], ['zaizhong', '栽种']] as [EventId, string][]) expect(said(e, n), n).not.toMatch(/要带的/);
    for (const [e, n] of [['qiyue', '签约'], ['shangren', '入职'], ['chuxing', '出远门'], ['maifang', '买房']] as [EventId, string][]) expect(said(e, n), n).toMatch(/要带的先备齐\|.*要带的再看一眼/);
    expect(on('anmen', '装门', '2027-03-26')).toBe('明天装门，门口先清空，墙角、地面盖好');
  });
  it('每一件都有话，两行放得下；晚上八点以后换成「辛苦了」', () => {
    for (const e of EVENT_LIST.filter((x) => !LITTLE.has(x.id))) for (const d of ['2027-03-26', '2027-03-27']) expect(on(e.id, showLabel(e.label).slice(0, 4), d).length, e.label).toBeLessThanOrEqual(27);
    for (const x of DAY_TIPS) expect(leadLine({ say: `今天是装门的日子，${x}。` }, { date: '2027-03-27', ji: [] }, [], undefined, '今天', { h: 20 })).toContain('装门的日子，辛苦了');
  });
  it('提前两晚说的，不叫人今晚就备好', () => {
    expect(early('后天装门，门口先清空，墙角、地面盖好')).toBe('后天装门，要备的明天抽空办好');
    expect(early('后天签约，日子定好了，要带的先备齐')).toBe('后天签约，日子定好了，要带的、要买的，明天备齐');
  });
});
