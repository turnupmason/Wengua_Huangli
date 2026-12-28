/** 第十一轮：黄历最基本的词，「是什么、怎么回事、啥意思、能不能××」四种问法都答得出；除夕那几句照当年是廿九还是三十说。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOOKS } from '../src/domain/dianjiBooks';
import type { DianjiBook } from '../src/domain/dianji';
import { CHONG, JIAZI, SHU_HAI, SHU_PO, SHU_XING, ZHI } from '../src/domain/ganzhi';
import { GLOSS } from '../src/domain/plain';
import { askSearch } from '../src/domain/searchAsk';
import { eveSay, TERMS } from '../src/domain/searchDays';
import { TERM_WORDS } from '../src/domain/searchTerms';
import { SHEN_NAMES } from '../src/domain/shenPlain';
import { heChong } from '../src/domain/termCan';
import { readAsk } from '../src/ui/dianji/DianjiBook';

const NOW = new Date('2026-12-27T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const said = (q: string, now = NOW) => { const r = readAsk(q, ALL, now); return r.hold ? '' : r.lib?.say || (r.named[0]?.about ?? ''); };

const JIAN = '建除满平定执破危成收开闭'.split('').map((x) => `${x}日`), XIU = '角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'.split('').map((x) => `${x}宿`);
const HE = '六冲六合 三合局 三合六合 六合局 三会局 三会 半合 六害 相刑 三刑 自刑 六破 六冲 三合 六合 子午冲 丑未冲 寅申冲 卯酉冲 辰戌冲 巳亥冲 子丑合 寅亥合 卯戌合 辰酉合 巳申合 午未合 申子辰 亥卯未 寅午戌 巳酉丑 子午相冲 子丑相合 刑冲合害 冲合刑害 甲己合 乙庚合 丙辛合 丁壬合 戊癸合'.split(' ');
const DAYS = '黄道日 黑道日 月破 岁破 破日 杨公忌 四离四绝 月忌日 三娘煞 十恶大败日 往亡 归忌 受死日 重丧日 天赦日 天德 月德 冲煞 日冲 犯冲 本命年 犯太岁 闰月 黄道吉日 赤口日'.split(' ');
/** 平常话里另有意思的两个名字，不当神名答 */
const SHEN = [...new Set([...SHEN_NAMES, ...Object.keys(GLOSS)])].filter((w) => !['天后', '小时', '天喜'].includes(w));
const WORDS = [...new Set([...TERM_WORDS().filter((w) => w.length > 1), ...JIAN, ...XIU, ...HE, ...DAYS, ...SHEN, ...TERMS, ...JIAZI])];

describe('基本的词，四种问法', () => {
  it.each([['是什么'], ['是怎么回事'], ['啥意思']])('%s', (f) => expect(WORDS.filter((w) => !said(`${w}${f}`))).toEqual([]), 600000);
  it.each([['能不能结婚'], ['能搬家吗'], ['可以出门吗']])('%s：说得出能不能', (f) => {
    const day = [...JIAN, ...XIU, ...HE, ...DAYS, ...SHEN, ...TERMS, ...JIAZI.map((g) => `${g}日`)];
    expect(day.filter((w) => !/能|不合适|换一天|另挑|避开|照常|不宜|不忌|不用管|不办|挑开|合起来的结论|不必当真/.test(said(`${w}${f}`)))).toEqual([]);
  }, 600000);
  it('冲合刑害和干支表逐对一样', () => {
    for (const a of ZHI) {
      expect(heChong(`${a}${CHONG(a)}冲`)!.say).toMatch(/相冲/);
      expect(heChong(`${a}${SHU_HAI[a]}害`)!.say).toMatch(/相害/);
      expect(heChong(`${a}${SHU_PO[a]}破`)!.say).toMatch(/相破/);
      if (SHU_XING[a]) expect(heChong(`${a}${SHU_XING[a][0]}刑`)!.say).toMatch(/相刑/);
    }
    expect(heChong('子丑冲')!.say).toMatch(/不是相冲，是六合/);
    expect(heChong('子女合')).toBeNull();
  });
  it.each([
    ['破日可以拆房子吗', /^能.*破日/], ['破日能搬家吗', /^不合适，搬家换一天/], ['成日能开业吗', /^能，老书说合适/], ['收日能开业吗', /^不合适/], ['建日能出门吗', /^能，平常/], ['除日能剪头发吗', /^能/],
    ['今日冲鼠 属鼠的能出门吗', /^能，平常出门/], ['黑道日能搬家吗', /单看这一样定不了/], ['寅午戌三合局怎么回事', /属火/], ['子卯刑是啥', /相刑/], ['巳申合还是刑', /六合，也算相刑/], ['六冲六合是怎么回事', /鼠和马.*鼠和牛/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
});

describe('答到问的那一点', () => {
  it.each([
    ['晚上能不能照镜子', /^能照/], ['送人钟表为什么不好', /座钟.*送终.*手表/], ['鬼节是几月几号', /^每年农历七月十五，下一次是2027年8月16日/], ['新房入住要带什么东西', /米、水、盐/], ['初二回娘家的由来', /所以初二/], ['新娘子脚能不能着地', /自己走也行/],
    ['胎神在厨房要注意什么', /不修灶/], ['关公點解係財神', /讲义气/], ['喜鹊登门', /好兆头/], ['本命年能搬家吗', /^能/], ['生肖相冲能结婚吗', /^能/],
  ])('%s', (q, re) => expect(said(q)).toMatch(re));
});

describe('除夕照当年说', () => {
  const Y30 = new Date('2029-12-20T12:00:00'); // 2025–2029 连着五年没有三十，2030 年 2 月 2 日才又是腊月三十
  it('廿九还是三十', () => { expect(eveSay(NOW)).toEqual({ say: '2027年2月5日（周五），腊月廿九', short: true }); expect(eveSay(Y30)).toEqual({ say: '2030年2月2日（周六），腊月三十', short: false }); });
  it.each(['春联什么时候贴', '除夕是哪天', '除夕是什么'])('%s', (q) => { expect(said(q)).toMatch(/2月5日（周五），腊月廿九/); expect(said(q, Y30)).toMatch(/2月2日（周六），腊月三十/); expect(said(q)).not.toMatch(/[{}]/); });
  it('选日子搜贴春联', () => { expect(askSearch('贴春联', NOW)!.say).toMatch(/腊月廿九；早一两天/); expect(askSearch('贴春联', Y30)!.say).toMatch(/腊月三十/); });
  it('忙年歌谣：没有三十的那年说一声', () => { expect(said('忙年')).toMatch(/这个腊月没有三十/); expect(said('忙年', Y30)).not.toMatch(/没有三十|[{}]/); });
  it('句子里不写死「廿八、廿九」', () => { for (const f of ['searchAsk', 'folkAsk', 'searchCommon', 'season', 'abroadYear', 'guonian', 'commonAsk']) expect(readFileSync(`src/domain/${f}.ts`, 'utf8'), f).not.toMatch(/廿八、廿九|(?:今年|明年)除夕是[^`$]*\d月/); });
});
