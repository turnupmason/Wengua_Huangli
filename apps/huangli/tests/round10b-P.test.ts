/** 第十轮复测 P 组（选日子）：同一个结论只从一处算，扫整年核。 */
import { eventMonth } from '../server/almanac';
import { kzRow } from '../src/domain/booksSay';
import { dayReason, leadReason, rowWhy } from '../src/domain/decisive';
import { bestWhy } from '../src/domain/rank';
import { plainBooks, plainLead, plainVotes } from '../src/domain/plain';
import { say } from '../src/domain/say';
import { EVENT_LIST, tierOf, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';

const YEAR = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, '0')}`);
const scan = (e: EventId, couple?: object, zhu?: object): AlmanacJudgedData[] => YEAR.flatMap((m) => (eventMonth as (...a: unknown[]) => { days: AlmanacJudgedData[] })(m, e, couple, zhu).days);
const txt = (x: unknown): string => (typeof x === 'string' ? x : JSON.stringify(x) ?? '');

describe('z7-N2：《剋择讲义》说忌的那天，不说「古书都说可以」', () => {
  it('全部事项、一整年', () => {
    let hit = 0;
    for (const { id } of EVENT_LIST) for (const j of scan(id, id === 'jiaqu' ? { bride: '丑', groom: '亥' } : undefined)) {
      if (!j.zonghe || kzRow(j).says !== 'no') continue;
      hit++;
      for (const s of [plainVotes(j.zonghe), plainLead(j.zonghe, tierOf(j)), plainBooks(j.zonghe, tierOf(j)), leadReason(j), rowWhy(j), dayReason(j), bestWhy(j)].map(txt)) expect(s, `${id} ${j.date}`).not.toMatch(/都说可以|没有反对|都赞成/);
    }
    expect(hit).toBeGreaterThan(50);
  }, 240000);
});

describe('z7-N3：「正冲天嗣」这类行话不直接写给备孕、怀孕的人', () => {
  it('婚嫁、安床带出生年扫一整年', () => {
    let hit = 0;
    for (const couple of [{ bride: '丑', groom: '亥', brideGz: '丁丑', groomGz: '乙亥' }, { bride: '卯', groom: '寅', brideGz: '己卯', groomGz: '戊寅' }]) for (const j of scan('jiaqu', couple)) {
      if ((j.zonghe?.why ?? []).some((w) => /冲天嗣/.test(w))) hit++;
      for (const s of [leadReason(j), rowWhy(j), dayReason(j), bestWhy(j)].map(txt)) expect(say(s), j.date).not.toMatch(/冲(天嗣|天官|妻星|夫星)/);
    }
    expect(hit).toBeGreaterThan(0);
  }, 120000);
});
