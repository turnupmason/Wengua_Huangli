/** 典籍表格里的干支，哪些说的是「日子」、点得开（第六轮 x36m：月份、时辰、方位的干支点到了同名的那一天，逐日的表反而点不开）。 */
const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
export const GZ_CELL = /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?:[\s、，,]+[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])*$/;
/** 「甲子日」「甲子海中金义建日」（干支、纳音、宝义制专伐、建除）：一格就是一天。［干支，纳音，后面的］ */
const DAY = /^([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])(?:([\u4e00-\u9fff]{3})([宝寶义義制专專伐][建除满滿平定执執破危成收开開闭閉]))?日$/;
/** 六十甲子里有的（阳干配阳支、阴干配阴支）；「乙辰」「丁午」是方位。 */
const real = (c: string) => c.split(/[\s、，,]+/).every((x) => GAN.indexOf(x[0]) % 2 === ZHI.indexOf(x[1]) % 2);
export function dayName(c: string): [string, string, string] | null {
  const m = DAY.exec(c);
  return m && real(m[1]) ? [m[1], m[2] ?? '', m[2] ? `${m[3]}日` : '日'] : null;
}
const NOT = /[年时時命山方位向卦宫宮局柱爻坐甲乙丙丁戊己庚辛壬癸]|月干支|月[子丑寅卯辰巳午未申酉戌亥]|^月|正月起|^[子丑寅卯辰巳午未申酉戌亥]$/;
const IS = /日|吉|凶|忌|宜|不将|不將|^[春夏秋冬]季?$/;
/** 表头、行名、表名合着看：说的是日子才给点；表名里有月份（「月表·十一月」）的给那个月。 */
export function dayCells(head: string[], rows: string[][], title: string): (col: number, row: string[]) => boolean {
  const all = rows.flat().filter((c) => GZ_CELL.test(c));
  // 四柱例课（年、月、日、时各一栏）；对不成六十甲子的多了，是方位表
  if ((head.includes('年') && head.some((h) => /^[时時]$/.test(h))) || all.filter((c) => !real(c)).length * 5 > all.length) return () => false;
  const say = (s: string) => (/[^甲乙丙丁戊己庚辛壬癸]日$/.test(s) ? true : NOT.test(s) ? false : IS.test(s) ? true : null);
  // 一月一行、一格列着好几个的（「开张店肆：正月｜主｜外」）：是日子
  const list = head.map((_, j) => rows.some((r) => MONTH_ROW.test(r[0] ?? '') && GZ_CELL.test(r[j] ?? '') && r[j].split(/[\s、，,]+/).length > 2));
  return (col, row) => real(row[col]) && (say(head[col] ?? '') ?? (list[col] || null) ?? (col ? say(row[0] ?? '') : null) ?? (/日/.test(title) && !/[时時]/.test(title)));
}
const MONTH_ROW = /^(?:十[一二]|[正二三四五六七八九十冬腊臘])月?$/;
const MONTH = /(?:^|[·：\s])((?:十[一二]|[正二三四五六七八九十冬腊])月)(?=（|逐日|$)/;
export const titleMonth = (title: string) => MONTH.exec(title)?.[1];
