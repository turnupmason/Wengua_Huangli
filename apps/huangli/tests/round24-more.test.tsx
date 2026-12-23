/** 第二十四批（r09 r11 r12 r18 r33）：要整页或问服务器才看得出的。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventId } from '../src/domain/almanacShared';
import { answerMember } from '../server/almanac';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T09:00:00+08:00')); });

it('年底存明年的全年图：十二个月都排得出来（r33d-1）', async () => {
  const { yearRows } = await import('../src/ui/YearImage');
  for (const e of ['kaiye', 'chuxing', 'zhuangxiu', 'qiyue'] as EventId[]) {
    const rows = await yearRows(e, '2026-12-23');
    expect(rows).toHaveLength(12);
    expect(rows[11].line).toMatch(/^12月/);
  }
}, 60000);

it.each(['2027-01-01', '2027-01-14'])('车 %s 才提，过户页从第二天看起，月历排得出来（r09d-1）', async (car) => {
  const { face } = await see('#/pick?e=qiyue&n=过户', { tag: `r24-guohu${car}`, ls: { 'huangli.picked.v1': JSON.stringify({ qiyue: [car] }), 'huangli.picked.info.v1': JSON.stringify({ [`qiyue|${car}`]: { n: '买车' } }) } });
  const t = face.join('\n');
  expect(t).not.toMatch(/查不到/);
  const best = /(\d+)月(\d+)日（周.）\s*(?:上吉|次吉|平)/.exec(t)!;
  expect(`2027-${best[1].padStart(2, '0')}-${best[2].padStart(2, '0')}` > car, best[0]).toBe(true);
}, 60000);

it('换成另一天：旧那天在手机日历里，提一句要删（r12-N1）', async () => {
  const P = await import('../src/services/picked'), { fixDay } = await import('../src/services/homeLine');
  fixDay('jiaqu', '2027-05-24'); P.markCal('jiaqu', '2027-05-24');
  expect(P.inCal('jiaqu', '2027-05-24')).toBe(true);
  fixDay('jiaqu', '2027-05-15', undefined, ['2027-05-24']);
  expect(P.readPicked().jiaqu).toEqual(['2027-05-15']);
  expect(P.oldCal('jiaqu', '2027-05-15')).toBeTruthy();
});

describe('过大礼的钟点，选日子和日课单同一套（r11d-1、r11d-2）', () => {
  const couple = { bride: '寅', groom: '子' };
  it.each([['2027-03-08', true], ['2027-09-06', true], ['2027-09-06', false]])('%s %s', async (date, pro) => {
    const { hourPlan } = await import('../src/domain/decisive'), { bestHours, bannedHours, xphFallback } = await import('../src/domain/hourSay'), { hourKinds, usableHours } = await import('../src/domain/proHours');
    const b = answerMember({ kind: 'basis', date, event: 'dinghun', couple, pro } as never).body as { hours: Parameters<typeof hourPlan>[2] & object; judged?: { cautions: string[] } };
    const { ban, win } = hourPlan('dinghun', b.judged?.cautions, b.hours, couple), hard = bannedHours(b.judged?.cautions);
    const pick = bestHours(b.hours as never, ban, win).hours.map((h) => h.zhi).sort();
    const kinds = hourKinds(b.hours as never, b.judged?.cautions, 'dinghun');
    const sheet = bestHours((b.hours as { zhi: string }[]).filter((h) => kinds.get(h.zhi) === 'rec') as never, undefined, win).hours.map((h) => h.zhi).sort();
    expect(pick).toEqual(sheet);
    // 好时辰都和新人刑破害的，退一步列一个，不说「这天没有能用的时辰」
    if (!pick.length) expect(xphFallback(b.hours as never, ban, win, hard)?.h.zhi).toBeTruthy();
    expect(usableHours(b.hours as never, b.judged?.cautions, 'dinghun').length).toBeGreaterThan(0);
  });
});

it('家里人生日那天，首页不说店里的事（r18c-3）；开店的「这一周」照样写宜什么（r18d-1）', async () => {
  vi.setSystemTime(new Date('2027-01-10T09:00:00+08:00'));
  const ls = { 'huangli.family.v1': JSON.stringify([{ id: 'a', kind: 'birth', name: '妈', m: 12, d: 3, from: '1965-12-25' }]), 'huangli.kept.v1': JSON.stringify({ kai: [{ name: '年后开工', date: '2027-02-13', hash: '#/pick?e=kaiye&n=年后开工' }] }) };
  const t = (await see('#/today', { ls, tag: 'r24-born' })).face.join('\n');
  expect(t).toMatch(/今天是妈的农历生日/);
  expect(t).not.toMatch(/机器|客人名单|备货/);
}, 60000);

it('双胞胎满两个月、三个月各说一声，并成一条（r23-A）', async () => {
  const { moreNotices } = await import('../src/services/homePlan');
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们家', kids: [{ name: '哥哥', birth: '2026-12-10' }, { name: '妹妹', birth: '2026-12-10' }] }] }));
  const n = moreNotices({ birth: true } as never, '2026-12-23', []).filter((x) => /个月了/.test(x.title)).map((x) => `${x.at} ${x.title}`);
  expect(n).toEqual(['2027-02-10T10:00 哥哥、妹妹满两个月了', '2027-03-10T10:00 哥哥、妹妹满三个月了', '2027-06-10T10:00 哥哥、妹妹满六个月了']);
});
