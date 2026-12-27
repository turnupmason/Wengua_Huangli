/** 第十轮盲测：典籍「没找到」18.6%。人会问黄历软件的那些题（节日、神佛、属相、怀孕、丧事、送礼、摆设、兆头……）都答得出，日子和《玉匣记》那张表一样。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DianjiBook } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { FEST_NAMES, folkAsk, GODS, normAsk, ROWS } from '../src/domain/folkAsk';
import { SHENDAN } from '../src/domain/shendanData';
import { libAnswer } from '../src/domain/searchTerms';
import { jieKey } from '../src/domain/jieQuotes';
import { readAsk } from '../src/ui/dianji/DianjiBook';

const NOW = new Date('2026-12-26T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const said = (q: string) => { const r = readAsk(q, ALL, NOW); return r.hold ? '' : r.lib?.say || (r.named[0]?.about ?? ''); };

describe('典籍里问民间规矩', () => {
  it.each([
    ['94年属什么', /1994年.*属狗/], ['八八年属什么', /1988年.*属龙/], ['05年属什么', /2005年.*属鸡/], ['六合是哪几对', /鼠和牛、虎和猪、兔和狗、龙和鸡、蛇和猴、马和羊/], ['六害是哪几对', /鼠和羊、牛和马、虎和蛇、兔和龙、猴和猪、鸡和狗/], ['属虎的和谁最合', /属马、属狗、属猪.*相冲的是属猴/],
    ['孕妇能不能参加葬礼', /民间习俗.*听医生的/], ['坐月子禁忌', /别着凉.*听医生的/], ['筷子为什么不能插饭里', /插的香/], ['周公真的会解梦吗', /他本人没写过/], ['红包给单数还是双数', /双数.*白包给单数/], ['犯小人怎么办', /少说话/], ['打小人', /惊蛰/], ['左眼跳财', /时辰/],
    ['觀音誕幾時', /二月十九.*2027年3月26日/], ['tai sui', /管一年的神/], ['端午节为什么挂艾草', /虫子/], ['妈祖', /林默.*三月廿三/], ['月老', /姻缘/], ['紫微大帝', /北极星.*十月廿七/], ['财神生日', /正月初五/], ['宜嫁娶忌安床 咋回事', /同一天里的两件事/], ['属羊本命年要注意什么', /2027年.*大事稳当些/], ['除夕能不能洗澡', /^能洗/], ['披麻戴孝 五服', /亲疏/],
    ['點解清明要拜山', /祖先/], ['冬至吃什么', /饺子.*汤圆/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
  it('神佛的日子和《玉匣记》那张表一样', () => {
    for (const [names, , , days, folk] of GODS) if (!folk) for (const [m, d] of days) expect(SHENDAN.some((r) => r[0] === m && r[1] === d), `${names} ${m}/${d}`).toBe(true);
  });
  it('节日只打节名的照原来那张卡；初一十五拜神不挂春节的原话', () => {
    for (const n of FEST_NAMES) if (libAnswer(n, NOW)) expect(folkAsk(n, NOW), n).toBeNull(); else expect(folkAsk(n, NOW)?.say, n).toBeTruthy(); // 老词表里没有的（寒衣节、尾牙），直接说这个节是怎么回事，不说「没找到」
    expect(jieKey('为什么初一十五要拜神')).toBeUndefined();
    expect(jieKey('大年初一')).toBe('春节');
  });
  it('两位数的年份只在说年份、属相时补全', () => {
    expect(normAsk('94年属什么', NOW)).toBe('1994年属什么'); expect(normAsk('29年属什么', NOW)).toBe('2029年属什么');
    for (const q of ['20年前', '90年代', '10年了', '1994年属什么']) expect(normAsk(q, NOW)).toBe(q);
  });
  it('心里撑不住、身上难受的不拿规矩去答', () => {
    for (const q of ['产后整夜睡不着，有时候会冒出很可怕的念头，怕伤到孩子', '出了月子以后整夜睡不着，脑子里全是可怕的念头', '怀孕流血了怎么办', '葬礼回来不想活了']) expect(readAsk(q, ALL, NOW).ask, q).toBeNull();
  });
  it.each([
    ['我儿子2019年生属什么', /2019年.*属猪/], ['77年的蛇今年多大', /属蛇.*周岁 49/], ['2012年是龙年吗', /^是。.*属龙/], ['老虎和猴子能做夫妻吗', /相冲/], ['灶王爷哪天回来', /初四/], ['端午戴五色绳到什么时候剪', /下头一场雨/], ['貔貅头朝哪', /朝门外/], ['出门看见送葬的车', /不是坏兆头/],
    ['新车第一天要注意什么', /慢慢开/], ['chongyangjie chi shenme', /重阳糕/], ['bb出世幾耐可以出街', /满月/], ['腊月能搬家吗', /^能。/], ['端午节能不能结婚', /^能/], ['妈祖为什么叫天后', /林默/], ['卧室能不能放绿植', /一两盆/], ['为什么不能在阳台晒被子', /晒得到太阳/], ['灶神是男的还是女的', /男的/], ['观音菩萨和妈祖是同一个人吗', /不是同一位/], ['敬茶先敬谁', /爷爷奶奶/], ['闰六月出生怎么算生日', /^闰月生的/], ['属牛和属马结婚会怎样', /相害/],
  ])('换着问也答得出：%s', (q, re) => expect(said(q)).toMatch(re));
  it('问的是自己手上的一件事、说的是难处，不拿一类的老话去答', () => {
    for (const q of ['房子能卖掉吗', '签证能过吗', '孩子能考上重点吗', '戒指放哪儿了', '明天搬家会下雨吗', '猫尿血了，一直躲着叫', '我要是不在了猫怎么办', '带着孩子一起走 哪天', '那个房东晚上老来敲门 还有备用钥匙', '月子里一个人熬，真的熬不动了', '宝宝整夜闹 我怕我哪天失手', '过生日没许愿 反正也没有下一个了', '今年的春联不贴了吧 贴给谁看', '爷爷出去忘带手机 会不会认得路', '心慌得厉害，手脚发麻快站不住了']) expect(readAsk(q, ALL, NOW).ask, q).toBeNull();
  });
  it('一样一句，不重、不写规则名和书外的话；App 首版不指向没有的推算', () => {
    const says = ROWS.map((r) => r[2]); expect(new Set(says).size).toBe(says.length);
    expect(says.filter((x) => /规则集|底本|审定|undefined/.test(x) || !/[。]$/.test(x))).toEqual([]);
    expect(readFileSync('src/domain/folkAsk.ts', 'utf8').match(/tool\('(?:zhanyan|xiaoliuren|jiemeng)'/g)).toHaveLength(3); // 都在 CALENDAR_ONLY 的分支里
  });
});
