// Q24 厌对、月厌对婚嫁（B014-J910-03、B066-B2）：A 专项把厌对改「忌」；B 有姑才忌（默认未勾「没有公婆在」＝忌），月厌同理有翁才忌
import { diff, show, BRIDES } from '../lib-F1';
const yd = (f: any) => '辰卯寅丑子亥戌酉申未午巳'[f.monthNo - 1] === f.zhi;
const yy = (f: any) => '戌酉申未午巳辰卯寅丑子亥'[f.monthNo - 1] === f.zhi;
show('Q24-A 厌对改忌', diff({ hun: (f: any, _c: any, ji: string[]) => { if (yd(f)) ji.push('厌对'); } } as any, ['jiaqu'], yd, { couples: BRIDES }), '生肖×日');
show('Q24-B 厌对＋月厌（未勾没有公婆在）', diff({ hun: (f: any, c: any, ji: string[]) => { if (!c.noWengGu && (yd(f) || yy(f))) ji.push('厌对或月厌'); } } as any, ['jiaqu'], (f) => yd(f) || yy(f), { couples: BRIDES }), '生肖×日');
