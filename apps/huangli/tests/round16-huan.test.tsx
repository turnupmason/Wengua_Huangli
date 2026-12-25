/** 30 天验收第四批（N32-4）：「换一天」点一下就列好日子；定过别的日子的，月历下那颗写「换成这天」，点了就换。 */
process.env.TZ = 'Asia/Shanghai';
import { readPicked } from '../src/services/picked';
import { see, setup, tap, type Look } from './one-voice/kit';

beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(new Date('2026-12-24T12:15:00+08:00')); });
const face = async (hash: string, o: Look = {}) => (await see(hash, o)).face.join('\n');

it('红框的「换一天」直接列好日子，「换成这天」点了就换', async () => {
  let got: unknown;
  const t = await face('#/pick?e=jiechu&m=2027-02&huan=1', { ls: { 'huangli.picked.v1': { jiechu: ['2027-01-01'] } }, act: async (c) => { await tap(/^换成这天$/)(c); got = readPicked().jiechu; } });
  expect(got).toEqual(['2027-02-20']);
  expect(t).toMatch(/已定这天|已定 2月20日/);
});
it('考试这类会定两天的，不替他换掉头一天', async () => {
  const t = await face('#/pick?e=kaoshi&m=2027-01&d=2027-01-10', { ls: { 'huangli.picked.v1': { kaoshi: ['2027-01-09'] } } });
  expect(t).toMatch(/再加一天/);
});
it('填了生日，「今天日子怎样」照样写理由（N36-4）', async () => {
  vi.setSystemTime(new Date('2026-12-29T09:15:00+08:00'));
  const t = await face('#/today', { tag: '填生日的理由', ls: { 'huangli.jia.v2': { cur: 0, sets: [{ single: true, birth: '1997-04-12', name: '我' }] } }, act: async (c) => { await tap(/^(今天日子怎样|为什么)/)(c); } });
  expect(t).toMatch(/杨公忌，一年十三天，怎么算出来的？[\s\S]*从正月初一[\s\S]*老说法杨公忌不办搬家、结婚、动土这类大事/);
});
it('翻到后面的月份，不把那以后的日子叫「最近的好日子」（N35-4）', async () => {
  const t = await face('#/pick?e=kaiye&m=2027-02', { ls: { 'huangli.jia.v2': { cur: 0, sets: [{ single: true, birth: '1983-04-12', name: '我' }] } } });
  expect(t).toMatch(/2月起最近的好日子/);
});
