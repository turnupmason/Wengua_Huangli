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
it('宿曜三句打架：几种「另挑」都抓得到；不打架的不报', () => {
  const r = PAGE.find((x) => x.id === '宿曜三句打架')!, hit = (...lines: string[]) => { const p = { where: '样例', lines, face: lines, txt: lines.join('\n'), el: null as never }; return r.test(p, { ...BAD_SAYS[r.id], p }).length > 0; };
  for (const bad of ['大事小事都另挑日子（逢月忌、破日）。', '大事另挑日子；上班、平常出门照常。', '大事最好另挑日子。', '今天诸事不宜。']) expect(hit('今天对你偏好', bad), bad).toBe(true);
  expect(hit('今天对你偏好', '今天宜签约、搬家；上班、平常出门照常。')).toBe(false);
  expect(hit('这一套里今天平平', '大事小事都另挑日子（逢月忌、破日）。')).toBe(false);
});
