/** 第二十四批（r09 r11 r12 r18 r33）：要整页或问服务器才看得出的。 */
process.env.TZ = 'Asia/Shanghai';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventId } from '../src/domain/almanacShared';
import { answerMember } from '../server/almanac';
import { see, setup } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T09:00:00+08:00')); });

it('年底存明年的全年图：十二个月都排得出来（r33d-1）', async () => {
  const { yearRows } = await import('../src/ui/YearImage'), { fetchTeaser } = await import('../src/services/api');
  for (const e of ['kaiye', 'chuxing', 'zhuangxiu', 'qiyue'] as EventId[]) {
    const rows = await yearRows('2026-12-23', (m) => fetchTeaser(m, e, '2026-12-23', undefined, undefined, false, undefined, 'month'));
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
  expect(n).toEqual('两三四五六七八九'.split('').map((m, i) => `2027-${String(i + 2).padStart(2, '0')}-10T10:00 哥哥、妹妹满${m}个月了`).concat('2027-10-10T10:00 哥哥、妹妹满十个月了', '2027-11-10T10:00 哥哥、妹妹满十一个月了'));
});

describe('收一批小毛病', () => {
  it('只说签合同的，办完不推搬家、买车；租房的照推搬家（34d-3）', async () => {
    const { stepsOf } = await import('../src/domain/nextThing');
    expect(stepsOf('deal', '2027-01-08', '2027-01-08', { name: '签合同' })).toEqual([]);
    expect(stepsOf('deal', '2027-01-08', '2027-01-08', { name: '签租房合同' }).map((x) => x.name)).toContain('搬家');
  });
  it('初一只在最后三天上桌面倒数（r05-32-2）', async () => {
    const { widgetJson } = await import('../src/services/remind');
    const w = JSON.parse(widgetJson([], '2027-01-04', [{ title: '初一', date: '2027-01-08', from: '2027-01-05' }])) as { picks: { d: string; name: string; f?: string }[] };
    expect(w.picks).toEqual([{ d: '2027-01-08', name: '初一', f: '2027-01-05' }]);
  });
  it('定了辞职，当天晚上不再列「出门前看一眼」（r24d-4）', async () => {
    const { render } = await import('@testing-library/react'), { PrepList } = await import('../src/ui/NextThing');
    vi.setSystemTime(new Date('2027-01-05T09:00:00+08:00'));
    expect(render(<PrepList name="辞职" date="2027-01-05" today="2027-01-05" />).container.textContent).toMatch(/出门前看一眼/);
    vi.setSystemTime(new Date('2027-01-05T21:30:00+08:00'));
    expect(render(<PrepList name="辞职" date="2027-01-05" today="2027-01-05" />).container.textContent).toBe('');
  });
  it('从日历点回来、点了「记回来」，接着能填生日（N29d-2）', async () => {
    const act = async (c: HTMLElement) => { for (let i = 0; i < 40; i++) { const b = [...c.querySelectorAll('button')].find((x) => /记回来/.test(x.textContent ?? '')); if (b) { b.click(); break; } await new Promise((r) => setTimeout(r, 100)); } await new Promise((r) => setTimeout(r, 600)); };
    expect((await see('#/today?d=2027-01-14&n=考试出成绩&from=cal', { tag: 'r24-memo', act })).face.join('\n')).toMatch(/以前填过生日的，也填回来/);
  }, 60000);
});

describe('第六批重走报的（r09 r11）', () => {
  const jia = { engaged: true, birth: '1996-05-05', nvBirth: '1998-05-05' } as never;
  it('订婚当天早上只说几点，不说「都和新人相破」（r11e-1）；定以前先说（r11e-2）', async () => {
    const { hourSay } = await import('../src/services/homePlan'), { hourUse } = await import('../src/domain/decisive'), { teaserOf } = await import('../server/almanac');
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我们俩', ...(jia as object) }] }));
    const couple = { bride: '寅', groom: '子' };
    // 这一年里找出「白天的吉时都和新人不合」的订婚日
    const hit: string[] = [];
    for (let i = 0; i < 300; i++) {
      const date = new Date(Date.parse('2027-01-01T00:00:00Z') + i * 864e5).toISOString().slice(0, 10);
      const b = answerMember({ kind: 'basis', date, event: 'dinghun', couple } as never).body as { hours: never[]; judged?: { cautions: string[] } };
      if (/都和新人/.test(hourUse('dinghun', b.judged, b.hours, couple).say)) hit.push(date);
    }
    expect(hit.length).toBeGreaterThan(0);
    for (const date of hit.slice(0, 3)) expect(await hourSay({ event: 'dinghun', name: '订婚', date })).toMatch(/^(钟点挑.时)?/);
    for (const date of hit.slice(0, 3)) expect(await hourSay({ event: 'dinghun', name: '订婚', date })).not.toMatch(/都和新人|退一步/);
    const best = hit.map((d) => teaserOf(d.slice(0, 7), 'dinghun', couple, d).best).find((x, i) => x?.date === hit[i]);
    if (best) expect((best as { nh?: true }).nh).toBe(true);
  }, 60000);
  it('车提了、过户没定：首页一直留一行，点「不用了」就收（r09e-1）', async () => {
    vi.setSystemTime(new Date('2027-01-06T09:00:00+08:00'));
    const ls = { 'huangli.picked.v1': JSON.stringify({ qiyue: ['2027-01-01'] }), 'huangli.picked.info.v1': JSON.stringify({ 'qiyue|2027-01-01': { n: '提车' } }), 'huangli.after.v1': JSON.stringify({ '2027-01-01|提车': 'ok' }) };
    const t = (await see('#/today', { ls, tag: 'r24-owed' })).face.join('\n');
    expect(t).toMatch(/过户、上牌还没定日子/);
    const act = async (c: HTMLElement) => { for (let i = 0; i < 40; i++) { const p = [...c.querySelectorAll('.today-next')].find((x) => /过户/.test(x.textContent ?? '')); if (p) { p.querySelector('button')!.click(); break; } await new Promise((r) => setTimeout(r, 100)); } await new Promise((r) => setTimeout(r, 200)); };
    expect((await see('#/today', { ls, tag: 'r24-owed2', act })).face.join('\n')).not.toMatch(/过户、上牌还没定日子/);
  }, 90000);
  it('晚上才有好钟点的过大礼，说一句照当地的来（r11e-3）；提车、订婚有单子', async () => {
    const { amLocal } = await import('../src/domain/decisive'), { prepOf } = await import('../src/domain/nextThing');
    expect(amLocal('dinghun', '过大礼', '钟点挑戌时（19–21 点，晚上）')).toMatch(/照当地习惯/);
    expect(amLocal('dinghun', '过大礼', '钟点挑巳时（9–11 点，上午）')).toBe('');
    expect(prepOf('提车', 'qiyue')?.week.join()).toMatch(/过户/); expect(prepOf('订婚', 'dinghun')?.eve.length).toBeGreaterThan(0);
  });
});
