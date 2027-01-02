/** 显示的话改了字，别处认这句话的地方也得跟着认（2027-01-01）：两头从源码里取，改了一头没改另一头就不过。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { saidJi } from '../src/domain/shun';
import { GROWN_TIP } from '../src/domain/talk';
import { tipKind } from '../src/domain/almanacShared';

const src = (f: string) => readFileSync(f, 'utf8');
/** 源码里头一条含这几个字的正则。 */
const rx = (f: string, has: string) => new RegExp([...src(f).matchAll(/\/((?:\\.|\[(?:\\.|[^\]\n])*\]|[^/\n\\[])+)\//g)].find((m) => m[1].includes(has))![1]);

it('说了日子吉利的开头，记「顺不顺」时都认得', () => {
  const heads = [...src('src/domain/talk.ts').matchAll(/const JI_(?:HEAD|SMALL) = \[([^\]]+)\]/g)].flatMap((m) => m[1].match(/[^',\s]+，/g)!);
  expect(heads).toHaveLength(6);
  for (const h of heads) expect(saidJi(`${h}宜理发`), h).toBe(true);
});
it('理柜子算大人的活，年轻人不给这条', () => expect(GROWN_TIP.test(/'(适合理[^']*柜[^']*)'/.exec(src('src/domain/dayTip.ts'))![1])).toBe(true));
it('排在后面的缘故：选日子裁掉「所以某天排在前面」那半句', () => {
  const tails = [...src('src/domain/rank.ts').matchAll(/(，[^，`}]+，所以)\$\{md\(best\.date\)\}排在前面/g)].map((m) => m[1]), cut = rx('src/ui/PickView.tsx', '同级排后');
  expect(tails.length).toBeGreaterThan(0);
  for (const t of [...tails, '，同级排后，所以']) expect(`逢月忌日${t}5月9日排在前面`.replace(cut, ''), t).toBe('逢月忌日');
});
it('合婚：冲害不算忌的半句裁得掉', () => {
  const tails = [...src('src/domain/hehun.ts').matchAll(/maleKeFemale \? '(，但[^']+)'/g)].map((m) => m[1]), cut = rx('src/ui/dianji/tools/HehunTool.tsx', '不算忌');
  expect(tails).toHaveLength(2);
  for (const t of tails) expect(t.replace(cut, '')).toBe('');
});
it('起名：繁体字那条，规范字还是单独标出来', () => {
  const say = /`(「\$\{ch\}」是繁体字[^`]+)`/.exec(src('src/domain/qiming.ts'))![1].replace('${ch}', '華').replace('${e.z}', '华');
  expect(say.slice(say.search(/(?<=规范简化字是?)「/))).toBe('「华」');
  expect(src('src/ui/dianji/tools/QimingTool.tsx')).toContain('/规范简化字是?(?=「)/.exec(x)');
});
it('两部书说法不同、不改结论的，仍按「两说」认：不进分享、不当说忌', () => {
  const s = /push\('(两说：《协纪辨方书》说犯月三煞[^']+)'/.exec(src('server/xiangzhu.ts'))![1];
  expect(tipKind(`${s}，只提醒`)).toBe('S');
});
