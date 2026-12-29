/**
 * 推算各项里怎么叫一本书（第三十批）：页脚「出处」、结果里的出处行、折叠标题、正文，同一屏上一本书只有一个叫法。
 * 用典籍书目（dianjiBooks.ts）里的书名，用户拿它到「典籍」里按书名搜得到；书名带「钦定」「御定」这类冠词或太长的，
 * 用这里登记的简称——须是书名里连着的一段、三个字以上（典籍按书名搜要三个字），也是今日、选日子、判语里一直用的叫法。
 * 《铅弹子》只在正文里要说好几遍的那一屏用（大门与水路方位）；别处写全名。两种叫法不在同一屏上混用。
 * 推算页脚的书目在 ui/dianji/DianjiView.tsx 的 TOOLS；测试 tests/round37-5.test.ts 逐项核对页脚、出处行和正文里的书名都出自这里。
 */
import { BOOKS } from './dianjiBooks';

/** 台账编号 → 登记的简称。 */
export const BOOK_SHORT: Record<string, string> = {
  B007: '《协纪辨方书》',
  B008: '《星历考原》',
  B013: '《鳌头通书》',
  B014: '《选择求真》',
  B078: '《永吉通书》',
  B091: '《铅弹子》',
};
/** 书目里的书名（只取书名号里那一段：「《备急千金要方》时日篇」→「《备急千金要方》」）。 */
export const bookTitle = (id: string) => BOOKS[id].title.replace(/》.*$/, '》');
/** 这本书在推算页上可以用的叫法：书名和登记的简称；B091 之外登记了简称的只用简称。 */
export const bookSays = (id: string) => (id === 'B091' ? [bookTitle(id), BOOK_SHORT[id]] : [BOOK_SHORT[id] ?? bookTitle(id)]);
