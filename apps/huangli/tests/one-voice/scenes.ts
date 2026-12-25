/** 同屏规则要看的那些屏：每天的今日页、每件事的某一天、出行看日子，加上试用者照原样走的几步。 */
import { fireEvent } from '@testing-library/react';
import { zeriPage } from '../../server/zeri';
import { htmlPage, see, settle, tap, tick, type Who } from './kit';
import type { Scene } from './rules';
import { JW, chuxingPage, dayPage, dayScenes, dreamPage, monthPage, namePage, proPage, riqiPage, suyaoPage, todayPage, zuoxiangPage, type Plan } from './cross';

const born = (birth: string) => ({ single: true, birth }) as Who;
const dayInput = (d: string) => async (c: HTMLElement) => { await settle(c); fireEvent.change(c.querySelector('input[type=date]')!, { target: { value: d } }); };
export async function scenes({ days }: Plan, full: boolean, first: boolean): Promise<Scene[]> {
  const out: Scene[] = [];
  const push = async (kind: Scene['kind'], jia: Who, member: boolean, p: Promise<Scene['p']>, more: Partial<Scene> = {}) => { out.push({ kind, jia: typeof jia === 'object' ? '只填生日' : String(jia), member, p: await p, ...more }); };
  for (const [k, d] of days.entries()) for (const jia of full ? JW : [JW[(k + 1) % 3]]) await push('today', jia!, jia === '一家人', todayPage(d, jia, jia === '一家人'), { d });
  for (const s of dayScenes(days, full)) await push('day', s.jia, s.member, dayPage(s.d, s.ev, s.jia, s.member), { d: s.d, ev: s.ev });
  if (full) for (const [k, d] of days.entries()) await push('chuxing', JW[k % 3]!, true, chuxingPage(d, JW[k % 3], true), { d });
  if (!first) return out;
  await push('day', '一家人', true, dayPage('2027-01-16', 'banjia', '一家人', true), { d: '2027-01-16', ev: 'banjia' });
  // 试用者照原样走的几步
  for (const [ev, m] of [['banjia', '2026-12'], ['anzang', '2027-01'], ['chuxing', '2027-02']]) await push('month', '没填', false, monthPage(m, ev, '没填', false), { ev });
  await push('month', '没填', true, monthPage('2027-01', 'qiyue', '没填', true), { ev: 'qiyue' });
  await push('month', '没填', false, see('#/pick?e=fuzang&m=2026-12', { ls: { 'huangli.fen': '"子"' } }), { ev: 'anzang' });
  await push('today', born('1998-05-05'), false, todayPage('2026-12-24', born('1998-05-05'), false), { d: '2026-12-24' });
  await push('today', '没填', false, see('#/today?d=2027-01-23', { tag: '其余的事', act: async (c) => { await tap(/^其余/)(c); for (let i = 0; i < 3000 && !/凶\s*\d+\s件/.test(c.textContent ?? ''); i++) await tick(10); } }), { d: '2027-01-23' });
  await push('day', born('1993-05-05'), true, dayPage('2027-02-26', 'qiuyi', born('1993-05-05'), true), { d: '2027-02-26', ev: 'qiuyi' });
  await push('month', born('1993-05-05'), false, monthPage('2027-02', 'qiuyi', born('1993-05-05'), false), { ev: 'qiuyi' });
  await push('month', '没填', false, see('#/pick?e=libei&m=2027-03', { ls: { 'huangli.fen': '"子"', 'huangli.wang': '"1958-03-12"' } }), { ev: 'libei' });
  await push('day', born('1989-04-04'), true, dayPage('2027-04-05', 'kaiye', born('1989-04-04'), true), { d: '2027-04-05', ev: 'kaiye' });
  await push('day', '没填', true, see('#/pick?e=kaoshi&m=2027-01', { member: true, tag: '哪天考：1月18日', act: dayInput('2027-01-18') }), { d: '2027-01-18', ev: 'kaoshi' });
  await push('day', '没填', false, see('#/pick?e=chuxing&m=2027-02', { tag: '哪天出发：2月3日', act: dayInput('2027-02-03') }), { d: '2027-02-03', ev: 'chuxing' });
  await push('day', '没填', true, see('#/pick?e=libei&m=2027-03&d=2027-03-06', { member: true, ls: { 'huangli.fen': '"子"', 'huangli.wang': '"1958-03-12"' } }), { ev: 'libei' });
  await push('month', '一家人', true, see('#/pick?e=chuxing&m=2026-12', { jia: '一家人', member: true, tag: '只有这几天能办', act: async (c) => {
    await tap(/^我只有这几天能办/)(c);
    await settle(c);
    for (const d of ['24', '25', '26']) { fireEvent.click(c.querySelector(`.alm-cell[data-date="2026-12-${d}"]`)!); await tick(30); }
    await tap(/^圈好了/)(c);
  } }), { ev: 'chuxing' });
  for (const [d, time, fang] of [['2027-02-05', '06:00', '往正西'], ['2026-12-26', '10:00', '往东北'], ['2027-01-16', '16:00', '往正北'], ['2027-05-15', '06:00', '往西北']]) await push('chuxing', '没填', true, chuxingPage(d, '没填', true, { fang, time }), { d });
  for (const [b, d] of [['1997-08-14', '2026-12-22'], ['1998-03-25', '2027-01-16']]) await push('suyao', born(b), false, suyaoPage(d, b, false), { d });
  for (const d of ['2027-01-09', '2027-01-23']) await push('riqi', '没填', true, riqiPage(d), { d });
  await push('zuoxiang', '一家人', true, zuoxiangPage('安床', '2026-12-22'));
  await push('zuoxiang', born('1991-06-06'), true, zuoxiangPage('安床', '2026-12-22', { ...(born('1991-06-06') as object), shan: '子' } as Who));
  await push('pro', '没填', true, proPage('marriage', '2027-10'));
  await push('qiming', '没填', true, namePage('林', '知远'));
  await push('jiemeng', '没填', true, dreamPage('掉头发'));
  await push('buy', '没填', false, see('#/pick?e=banjia&m=2027-01', { act: tap(/^(?:开通会员|免费试)/), tag: '开通层' }));
  await push('other', '没填', false, see('#/tixing'));
  await push('other', '没填', false, see('#/tuisuan'));
  for (const u of ['', 'banjia', 'banjia/2027-01', 'tiche/2027-04', 'kaigong', 'chunjie-chuxing', 'anzang']) await push('site', '没填', false, Promise.resolve(htmlPage(`网页 /huangli/zeri/${u}`, zeriPage(`/zeri/${u}`, false, new Date()).html)));
  return out;
}
