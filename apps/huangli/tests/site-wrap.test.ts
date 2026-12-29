/**
 * 官网介绍页的「词不从中间断」（第三轮）：页面里算「哪几截不拆」的那段脚本（词 keepRanges、清单一项 keepItems），拿第三轮点出的几处和各条规矩核一遍。
 * 整页各个宽度逐个折行点的核对在 docs/site/intro-audit.cjs 的「词从中间断」（要浏览器）；这里不开浏览器，只核这段算得对不对。
 * 另核全页小标签只有两种样子（免费、省钱的一种，要会员的一种）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/\r/g, '');
const code = /<script>(\/\* 词不从中间断[\s\S]*?)<\/script>/.exec(html)![1];
type Ranges = [number, number][];
const load = (lang: string, segmenter = true) => {
  const win: { Intl?: unknown; keepRanges?: (s: string, before?: string, after?: string) => Ranges; keepItems?: (s: string, list: boolean, before?: string, after?: string) => Ranges; keepItemsWrap: () => void } = { ...(segmenter ? { Intl } : {}), keepItemsWrap: () => undefined };
  // 那段脚本末尾会就地包一遍整页（keepItemsWrap），这里没有页面：换成空的，只取算的那两个
  new Function('window', 'document', 'toFan', code.replace('window.keepItemsWrap();\n})();', '})();'))(win, { documentElement: { lang } }, (s: string) => s.replace(/黄历/g, '黃曆'));
  return { items: win.keepItems!, words: win.keepRanges! };
};
const page = load('zh-CN');
/** 这段文字里哪些地方还能折行：用「｜」标出来，好对着看。开括号后面、收尾标点前面浏览器本来就不折，不标。 */
const cuts = (s: string, list: boolean, fn = page) => {
  const inside = new Set<number>();
  for (const [a, b] of [...fn.items(s, list), ...fn.words(s)]) for (let i = a + 1; i < b; i++) inside.add(i);
  return [...s].map((c, i) => (i && !inside.has(i) && !/[（「《]/.test(s[i - 1]) && !/[，。、；：！？）」》]/.test(c) ? '｜' : '') + c).join('');
};

describe('词不从中间断', () => {
  it('第三轮点出的四处：推荐时辰、全文检索、修房动土方位、大门与水路方位，清单里整项不拆', () => {
    expect(cuts('按「我家」生年、房子朝向加判，推荐时辰', true)).toBe('按「我家」生年、｜房子朝向加判，｜推荐时辰');
    expect(cuts('典籍其余篇目（各书第二篇起）与全文检索', true)).toBe('典籍其余篇目｜（各书第二篇起）｜与全文检索');
    expect(cuts('宿曜本命宿、修房动土方位、哪年哪月动工、大门与水路方位等', true)).toBe('宿曜本命宿、｜修房动土方位、｜哪年哪月动工、｜大门与水路方位等');
  });
  it('正文里：分词认得的词、词表里的行话和书名、「不」连着后面的词、数字连着量词，都不拆；标点跟着前面的词', () => {
    const one = (s: string, word: string) => expect(cuts(s, false).replace(/｜/g, '|'), s).toContain(word);
    one('先填付款方式，当天不扣钱。试完自动续费', '自动');
    one('两书说法不同时以《协纪》为准', '不同');
    one('两书说法不同时以《协纪》为准', '《协纪》');
    one('今天的黄历、一个梦、一课小六壬', '黄历、');
    one('今天的黄历、一个梦、一课小六壬', '小六壬');
    one('到「典籍」读《玉匣记》', '《玉匣记》');
    one('和主事那位出生年正冲的日子', '正冲');
    one('推算 21 项都能先用', '21 项');
    one('每年 29.99 美元；不想续', '29.99 美元；');
    // 钟点的起止是一块（首屏答案卡「只有 9–｜11 点能用」）
    one('只有 9–11 点能用。还有 2 天', '9–11 点');
    one('当地下午 13–15 点；那时北京已是第二天', '13–15 点；');
    one('这天是丙寅日，逢天贼等小忌', '丙寅日');
    // 分词不认得、词表里也没有的：挨着的两个实字当一个词（神名）；虚字不并（按、查）
    expect(cuts('也能按神名查今年的日子', false)).toContain('按｜神名｜查');
    one('看两人合不合得来、某一天对自己好不好', '某一天');
    one('这天出门好不好、往哪个方向走', '好不好、');
    one('看老辈人的《周公解梦》说是好是坏，再看', '是好是坏，');
    // 一句最后一个字不单独甩到下一行
    one('记一次，往后不用再翻。不用登录', '再翻。');
    one('核实后原路退，不用等', '原路退，');
    // 头一个字也不单独留在上一行末
    one('一课小六壬，点「分享图片」就是一张图', '点「分享图片」');
    one('填了生日，会避开和你家相冲的日子', '会避开');
    // 那个标点在前一个、后一个节点里（清单一项包成了整块，链接后面跟着字）也一样
    expect(page.words('用白话说清。', '，').map(([a, b]) => '用白话说清。'.slice(a, b))[0]).toMatch(/^用白/);
    expect(page.words('核对单', '', '，')).toEqual([[0, 3]]);
    expect(cuts('上吉', false)).toBe('上吉');
    // 一项后面的标点在别的节点里（<b>…核对单</b>，A4 纸）：包成整块的话逗号会落到行首，这一项不包
    expect(page.items('有安葬的为白底）、核对单', true, '', '，').map(([a, b]) => '有安葬的为白底）、核对单'.slice(a, b))).toEqual(['有安葬的为白底）、']);
    expect(page.items('核对单', true, '（', '').length).toBe(0);
    // 正文里顿号并列的几项，各自不拆；逗号分开的长句照词拆
    expect(cuts('现在先用网页版，挑日子、看宜忌、推算、典籍都在；', false)).toContain('｜挑日子、｜看宜忌、｜推算、｜典籍都在；');
  });
  it('算出来的词、项各自都在这段文字里，从前到后排好，互不搭着，一截不超过十几个字', () => {
    const body = html.slice(html.indexOf('<body>'), html.indexOf('<script>\n// 试过一次的账号')).replace(/&nbsp;/g, '\u00a0');
    const texts = body.replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()).filter((x) => x.length > 1);
    expect(texts.length).toBeGreaterThan(300);
    for (const s of texts) for (const ranges of [page.words(s), page.items(s, true), page.items(s, false)]) {
      let at = 0;
      for (const [a, b] of ranges) { expect(a, s).toBeGreaterThanOrEqual(at); expect(b, s).toBeGreaterThan(a); expect(b, s).toBeLessThanOrEqual(s.length); expect(b - a, s.slice(a, b)).toBeLessThanOrEqual(14); at = b; }
    }
  });
  it('繁体：词表跟着换字；没有分词的旧浏览器只按词表，不报错', () => {
    expect(cuts('今天的黃曆怎么看', false, load('zh-Hant', false))).toContain('黃曆');
    expect(cuts('今天的黄历怎么看', false, load('zh-CN', false))).toBe('｜今｜天｜的｜黄历｜怎｜么｜看'.slice(1));
  });
});

describe('小标签', () => {
  it('全页只有两种：不花钱就用得到的、省钱的用 chip free；要会员的用 chip', () => {
    const chips = [...html.matchAll(/<i class="chip( free)?">([^<]*)<\/i>/g)].map((m) => [m[2].replace(/&nbsp;/g, ' '), !!m[1]] as const);
    expect(chips.length).toBe(html.split('class="chip').length - 1);
    expect(chips.length).toBeGreaterThanOrEqual(13);
    for (const [label, free] of chips) expect(free, label).toBe(/免费|省/.test(label));
    expect(chips.filter(([, free]) => !free).map(([label]) => label)).toEqual(['会员', '会员']);
  });
});
