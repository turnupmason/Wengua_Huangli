/** 早产、要生了：求助那边也要认，单独一份，不带进重的（round40-8-slim）。 */
import { toJian } from './jianti';

export const bare = (q: string) => toJian(q).replace(/[\s，。！？!?,.~～…、]+/g, '');
export const MOM = '(?:我们家?|我家|我|俺|咱|家里|老婆|媳妇|儿媳妇?|太太|爱人|女儿|闺女|妹妹|姐姐|嫂子|弟妹|弟媳|孕妇|产妇|的)*', BABY = '(?:我们家?|我家|我|家里|早产|宝宝|孩子|娃|小孩|宝贝|双胞胎|龙凤胎|孙子|孙女|外孙女?|大宝|二宝|二胎|老二|的)*';
export const LATELY = '(?:已经|刚|刚才|今天|昨天|昨晚|今早|早上|凌晨|前天|这周|上周|终于|都|也|就|平安|顺利)*', BEAR = '(?:生(?:产|孩子|宝宝|娃|小孩|下来)?|出生|分娩|临盆|临产|落地|降生)';
const EARLY = new RegExp(`^${MOM}${BABY}${LATELY}(?:可能|好像|是不是|会|要|快)*(?:提前|提早|早早|(?:没|不|未)到?(?:预产期|日子|足?月|时候)|没足月|不足月|[23二三]十?[0-9一二三四五六]周)[就要会快]*(?:${BEAR}|发动)(?:了|的|啦)*(?:怎么办|咋办|吗)?$`);
const LABOR = new RegExp(`^${MOM}${BABY}(?:可能|好像|是不是|今天|今晚|现在|这)*(?:(?:快|要|马上|即将|就|准备)+${BEAR}|(?:已经|开始|有点|刚)*(?:发动|临产|临盆|阵痛|宫缩|破水|进产房))(?:了|啦)(?:怎么办|咋办|吗)?$`);
/** 早产、要生了：一样叫人去医院 */
export const birthNow = (q0: string): boolean => { const q = bare(q0); return EARLY.test(q) || LABOR.test(q); };
export const isBirth = (q: string): boolean => /早产/.test(q) || birthNow(q);
