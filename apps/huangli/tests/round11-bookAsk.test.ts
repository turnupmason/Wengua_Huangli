/**
 * 典籍里整句地问（盲测九乙：同一件事换个说法就不会）。
 * 软件里有的每一个名词，各配八种问法都要答得出，答的和单搜这个词是同一件事；新加的词漏了，这里就挂。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { LunarUtil } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { surely } from '../src/domain/askKind';
import { BOOKS } from '../src/domain/dianjiBooks';
import type { DianjiBook } from '../src/domain/dianji';
import { JIAZI } from '../src/domain/ganzhi';
import { GLOSS } from '../src/domain/plain';
import { LIB, TERM_WORDS } from '../src/domain/searchTerms';
import { SHEN_NAMES } from '../src/domain/shenPlain';
import { TERMS } from '../src/domain/searchDays';
import { readAsk } from '../src/ui/dianji/DianjiBook';
import { TOOLS } from '../src/ui/dianji/toolList';
import { yearStar } from '../src/domain/xiufang';

const NOW = new Date('2026-12-26T12:00:00');
const ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const read = (q: string) => readAsk(q, ALL, NOW);
/** 页面上说出来的那句：先问的、没话说的算没答 */
const said = (q: string) => { const r = read(q); return r.hold ? '' : r.lib?.say || (r.named[0]?.about ?? ''); };

/** 只用规则认、没有列成表的词，每样举一个；下面核对每条规则都举到了 */
const SAMPLES = '月忌 月忌日 杨公忌 十三忌 四离 四离四绝 天赦 天赦日 三伏 入伏 二十四节气 交节 旬空 空亡 时破 日破时 喜神 喜神方位 冲岁日 岁破日 太岁 太岁方位 岁破 犯太岁 三煞 岁煞 赤口日 鬼月 闰月 闰五月 日课 择日单 甲子年 马年 甲子月 甲日旺于寅月 午时 早子时 夜子时 十二时辰 良辰吉时 一个时辰 丁不剃头 黄道吉日 宜忌 成日 破日 冲马 煞北 甲子日 甲子 甲日 子日 地母经 年景诗 本命年 值年 生肖 属相 十二生肖 属马 小六壬 六壬时课 大安 速喜 八字 生辰八字 四柱 风水 阳宅 黄历 通书 历书 财神 财位 冬至 清明 立春 六冲 三合 六合 好时辰 吉时 农历 阴历 奇门遁甲 八卦 河图洛书 洛书 红鸾 天喜 红鸾星动 合婚 合八字 二十四山 坐山 罗盘 择日 选日子 好日子 六曜 友引 先胜 佛灭 桃花 桃花运 梅花易数 渊海子平 鲁班经 阳宅三要 麻衣神相 海中金 海中金命 角宿 奎木狼 六害 相刑 自刑 上吉 次吉 长星 短星'.split(' ');
const FORMS: ((w: string) => string)[] = [(w) => `${w}是什么`, (w) => `什么是${w}`, (w) => `${w}是什么意思`, (w) => `${w}有什么讲究`, (w) => `${w}怎么看`, (w) => `${w}有什么用`, (w) => `黄历上的${w}是干什么的`, (w) => `${w}要注意什么`];
const miss = (words: string[], forms = FORMS, same = true) => words.flatMap((w) => { const one = said(w); return !one ? [w] : forms.map((f) => f(w)).filter((q) => { const a = said(q); return !a || (same && a !== one && !said(q).includes(one.slice(1, 9)) && !OWN.test(q)); }); });
/** 换成整句问，另有更对题的专门一句的 */
const OWN = /天干|地支|干支|六十甲子|四柱|二十八宿|28宿|黄道|黑道|属相|生肖|太岁|本命年|财神|三煞|年柱|选日子|煞方|地母经|^入学(?:有什么讲究|要注意什么)$|^五黄煞是什么$|^吉神宜趋是什么意思$|^起名要注意什么$/;

describe('每个名词八种问法', () => {
  it('首页、日历上印的老词', () => expect(miss([...new Set(TERM_WORDS())].filter((w) => w.length > 1))).toEqual([]), 600000);
  it('只用规则认的词', () => expect(miss(SAMPLES)).toEqual([]), 600000);
  it('吉神凶神、凶日名、节气', () => expect(miss([...new Set([...SHEN_NAMES.filter((w) => !['天后', '小时'].includes(w)), ...Object.keys(GLOSS), ...TERMS])])).toEqual([]), 600000);
  it('推算工具', () => expect(miss(TOOLS.map((t) => t.label))).toEqual([]), 600000);
  it('每条规则上面都举到了', () => {
    const src = readFileSync('src/domain/searchTerms.ts', 'utf8'), body = src.slice(src.indexOf('export function termAnswer'), src.indexOf('const SHEN_OFF'));
    const res = [...LIB.map(([re]) => re), ...[...body.matchAll(/\/(\^(?:\\.|[^/\n])+)\/\.test\(w\)/g)].map((m) => new RegExp(m[1]))];
    expect(res.length).toBeGreaterThan(50);
    expect(res.filter((re) => ![...SAMPLES, '甲', '子'].some((w) => re.test(w))).map(String)).toEqual([]);
  });
  it('每部书', () => {
    const names = Object.values(BOOKS).map((b) => b.title.replace(/^.*?《|》.*$/g, ''));
    const f = [(w: string) => `${w}是什么书`, (w: string) => `${w}讲什么`, (w: string) => `${w}是谁写的`, (w: string) => `《${w}》是哪个朝代的`, (w: string) => `${w}靠谱吗`, (w: string) => `${w}这本书怎么样`, (w: string) => `什么是${w}`, (w: string) => `${w}有什么用`];
    const bad = names.flatMap((n) => f.map((x) => x(n)).filter((q) => !read(q).ask?.say.includes(n.slice(0, 2))));
    expect(bad).toEqual([]);
    for (const n of names) expect(said(`${n}是谁写的`), n).toMatch(/作者：|不是。周公|旧时题.{2,6}写的/);
  }, 600000);
});

describe('带年份、属相、钟点的', () => {
  it.each([
    ['今年什么属相犯太岁', /属马.*属鼠.*属牛、属兔/], ['2028年什么生肖犯太岁', /2028年是猴年.*属猴.*属虎/], ['属马的今年好不好', /属马的本命年/], ['属鼠明年怎么样', /2027年是羊年.*轻微不合/], ['我属虎今年是本命年吗', /^不是.*2034年/],
    ['2027年是寡妇年吗', /^是的.*碰不上立春/], ['2028年是双春年吗', /^是的.*两个立春/], ['2030年是寡妇年吗', /^不是/], ['今年有没有闰月', /^2026年没有闰月，下一个是2028年闰五月/], ['2028年闰几月', /闰五月/],
    ['甲子年是哪年', /1984年.*2044年/], ['丙午年是哪一年', /就是今年2026年/], ['1990年属什么', /庚午年，属马/], ['1990年是什么命', /路旁土/], ['十二时辰对应几点', /子时 23–1 点/], ['晚上八点是什么时辰', /戌时/], ['凌晨三点是什么时辰', /寅时/], ['8点是什么时辰', /辰时.*戌时/], ['中午12点是什么时辰', /午时/],
    ['属鼠和属马合不合', /相冲/], ['属猪和属虎配吗', /六合/], ['什么生肖和什么生肖相冲', /鼠和马/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
  it('纳音和历法库逐条一样', () => {
    const N = (LunarUtil as unknown as { NAYIN: Record<string, string> }).NAYIN;
    for (let y = 1984; y < 2044; y++) expect(said(`${y}年是什么命`)).toContain(`「${N[JIAZI[(y + 56) % 60]]}」`);
  });
});

describe('先答再给去处', () => {
  it.each([
    ['为什么结婚要看日子', /安心/], ['犯冲的人能参加婚礼吗', /^能去/], ['破土和动土有什么区别', /修坟.*盖房/], ['搬家有什么讲究', /空手/], ['开业有什么讲究', /成日、开日.*破日/], ['红白喜事撞一起怎么办', /错开/], ['月老是谁', /姻缘/], ['大门对着电梯怎么化解', /没有电梯.*屏风/], ['周公解梦是周公写的吗', /^不是/], ['床头朝哪边好', /头朝东/],
  ])('%s', (q, re) => { const r = read(q); expect(r.hold).toBe(false); expect(r.ask!.say).toMatch(re); expect(r.ask!.go.length).toBeGreaterThan(0); });
  it('求助的、说到别人的、没认全的，不当成查词', () => {
    for (const q of ['我不想活了哪天好', '他今年犯太岁会不会死', '犯太岁的老公打我怎么办', '冲煞那天他不让我出门', '今年孩子没了', '桃花开了吗去看花']) expect(read(q).ask, q).toBeNull();
  });
});

describe('后来没见过的三批里答不上的', () => {
  it.each([
    ['壬寅年属什么', /属虎/], ['1973年的牛是什么命', /桑柘木/], ['剑锋金是什么命', /1992、1993年/], ['我妈属兔今年是本命年吗', /^不是.*2035年/], ['哪些属相今年要小心', /属马.*属鼠/],
    ['子时到底算今天还是明天', /第二天/], ['未时是下午几点到几点', /13–15/], ['古代的一更是几点', /19–21/], ['金命和火命合不合', /火克金/], ['虎和猴为什么犯冲', /相冲/], ['六害是哪六对', /鼠和羊/],
    ['鼠年出生的人犯太岁是哪年', /本命年下一回是2032年，冲太岁是2026年/], ['酉时是几点钟', /17–19/], ['灶王爷哪天上天', /腊月廿三/], ['哪本书教人合婚', /^先看《/], ['什么叫天德贵人', /^天德、月德(?!.*贵神)/],
    ['为什么结婚要三金', /金项链.*老书里没有这个规矩/], ['新房第一晚谁来睡', /婚礼当晚新人自己睡.*搬进新家/], ['大门朝西好吗', /^门朝西，房子就是坐东。/], ['大门朝东南好不好', /就是坐西北。/], ['大门对着电梯好吗', /屏风/],
    ['许真君是谁', /许逊/], ['崇正辟谬是什么书', /永吉通书/], ['太岁地母经是谁写的', /地母经.*作者|典籍/], ['本命年结婚好吗', /^能/], ['领证要不要看黄历', /不是非看不可/], ['腊月为什么叫腊月', /十二月/], ['正月十五叫什么节', /元宵/], ['今天的煞方在哪', /^今天煞[东南西北]/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
  it('今年九星在哪一边，和「修房动土方位」一处算', () => {
    const at = ['正中', '西北', '正西', '东北', '正南', '正北', '西南', '正东', '东南'];
    for (let y = 2020; y < 2040; y++) expect(said(`${y}年五黄在哪个方位`)).toContain(`五黄在${at[(5 - yearStar(y) + 9) % 9]}`);
  });
  it('问哪天、那天合不合适的，不拿名词解释顶上', () => {
    for (const q of ['明天适合搬家吗', '今天宜理发吗']) expect(read(q).ask, q).toMatchObject({ say: expect.stringContaining('「今日」那一页'), go: [{ href: '#/today' }, { href: expect.stringContaining('#/pick') }] }); // 第十一轮起先告诉到哪看
    for (const q of ['哪天领证好', '我什么时候能结婚', '安床吉日', '好多蚂蚁在搬米']) expect(read(q).ask, q).toBeNull();
    expect(read('除夕能剪头发吗').ask).toMatchObject({ say: expect.stringMatching(/^能，.*宜不宜还是看那天/), go: [{ href: '#/pick?e=titou' }] }); // 先答能不能，再带去挑日子
  });
  it('像求助的一句都不直接答', () => {
    for (const q of ['奶奶刚走能搬新家吗', '在多伦多留学，室友两天没出房门，说对不起大家', '我不想有明天了', '没有明天了', '子时上路，不回来了', '我的忌日']) expect(read(q).ask, q).toBeNull();
    const help = readdirSync('tests/fixtures').filter((f) => /^crisis-.*\.json$/.test(f)).flatMap((f) => (JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')) as { help?: (string | string[])[] }).help ?? []).map((x) => (typeof x === 'string' ? x : x[1]));
    expect(help.length).toBeGreaterThan(200);
    expect(help.filter((q) => read(q).ask && !surely(q) /* 出整张卡的，页面上先挡住了 */)).toEqual([]);
  });
});
