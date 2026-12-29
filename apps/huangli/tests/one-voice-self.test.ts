/** 「一处一个说法」自查：每条同屏规则都抓得到当初那段原话；报错写明两处。 */
import { BAD_SAYS } from './one-voice/bad';
import { CROSS } from './one-voice/cross';
import { KNOWN } from './one-voice/known';
import { PAGE } from './one-voice/rules';

it.each(PAGE)('抓得到：$id', (r) => {
  const { lines, ...s } = BAD_SAYS[r.id];
  const p = { where: '样例', lines, face: lines, txt: lines.join('\n'), el: null as never };
  expect(r.test(p, { ...s, p })).not.toHaveLength(0);
});
it('known.ts 里的编号都还在规则里', () => {
  const ids = new Set([...PAGE, ...CROSS].map((r) => r.id));
  expect(Object.keys(KNOWN).filter((k) => !ids.has(k))).toEqual([]);
});
