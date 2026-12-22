/** 第九轮二遍回归后修复 RF4（rg4 的仍未好、新问题）。资料一律虚构。 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { oneParen, sayLite } from '../src/domain/say';
import { orderWarnings } from '../src/domain/pro';
import { mlFit, mlPlain, type MenglinData } from '../src/domain/menglin';
import { taisuiDup } from '../src/ui/PickView';

const src = (f: string) => readFileSync(resolve(f), 'utf8');
const pro = src('src/ui/ProView.tsx');
const detail = src('src/ui/DayDetail.tsx');
const pick = src('src/ui/PickView.tsx');
const common = src('src/ui/AlmanacLeaf.tsx');

describe('N11、N-C：括号连括号、括号套括号合成一个括号，用「；」分隔', () => {
  it('括号连括号', () => {
    expect(oneParen('不推荐：卯时（5–7 点，清早）（和新人的生肖相害）；')).toBe('不推荐：卯时（5–7 点，清早；和新人的生肖相害）；');
    expect(oneParen('这天时辰不要选寅时（乙女士本命的孤辰）（按《剋择讲义》看乙女士的出生年）')).toBe('这天时辰不要选寅时（乙女士本命的孤辰；按《剋择讲义》看乙女士的出生年）');
    expect(oneParen('整年多留意就好（不因此变差；民间习惯年初拜太岁）（1月1日至2月2日的候选）')).toBe('整年多留意就好（不因此变差；民间习惯年初拜太岁；1月1日至2月2日的候选）');
  });
  it('括号套括号：在句读处的合；复制文字（v14 出行）那句连着又套着的也合成一个', () => {
    expect(oneParen('好时辰：巳时（9–11 点）、酉时（17–19 点，傍晚）（坐车、开车出远门的挑卯时（清早 5–7 点））')).toBe('好时辰：巳时（9–11 点）、酉时（17–19 点，傍晚；坐车、开车出远门的挑卯时；清早 5–7 点）');
    expect(oneParen('（8月3日更早，但都在农历七月（鬼月，民间多不办喜事），有别的日子时不排第一）；')).toBe('（8月3日更早，但都在农历七月；鬼月，民间多不办喜事；有别的日子时不排第一）；');
    expect(oneParen('店门朝东南（坐乾山（正向））')).toBe('店门朝东南（坐乾山；正向）');
  });
  it('「」里的名字、列了几项的、不配对的半句不动', () => {
    for (const s of ['从「入宅（入伙）」（7月31日）前 7 天', '（见「入宅（入伙）」）', '（有1月8日（次吉）、1月1日（次吉），提前）', '半句（甲', '乙）半句', '没有括号']) expect(oneParen(s)).toBe(s);
  });
  it('页面、复制文字共用的 sayLite 也走这一道；放进括号里的整句先改说法', () => {
    expect(sayLite('卯时（5–7 点，清早）（和新人的生肖相害）')).toBe('卯时（5–7 点，清早；和新人的生肖相害）');
    expect(sayLite('（这天（丁卯日）不在《玉匣记》「安葬吉日」的名单里）')).toBe('（这天是丁卯日，不在《玉匣记》「安葬吉日」的名单里）');
    expect(sayLite('这之前按上个月算这天很不宜（月破（破日）、碰上凶星）')).toBe('这之前按上个月算这天很不宜（月破、碰上凶星）');
  });
  it('出句处不再括号套括号：日课单退一步、选日子俗忌那句、婚嫁「这个月（节气月×月）」', () => {
    expect(pro).toContain("`；退一步：${lowName}之前能用的有");
    expect(pick).toContain("</button>{sujiMid.length > 0 && `更早的${"); // 审图 2026-12-21：按钮单占一行，前面冒号引出，下一行不以「；」「。」开头
    expect(detail).toContain(".replace(/^这个月（节气月\\S+?月）/, '这个月')");
    expect(detail).toContain("s.split(/[ （]/)[0]");
    expect(pro).toContain("oneParen(`（${pushedSay(pushed)}，有别的日子时不排第一；不讲究的可以直接用更早的）`)"); // 第十轮 p18-6
    expect(pro).toContain("oneParen(`${door}朝${menXiang(v.shan.shan).dir}（${shanText(v.shan)}）`)");
    expect(pick).toContain("ngMd(flatAlso).replace(/）$/, '，平）')"); // iOS 终版：括号里用逗号
    expect(pick).toContain("。每天的等级和理由开通会员看。"); // 「子时（23–1、丑时（1–3」这种拆坏的半截括号
  });
});

describe('k19-B1、m3-B1、n4-B3（N-B）：两件之间 0 候选，不说「这个月没有一天到次吉」', () => {
  it('说的是纳采和嫁娶之间这几天', () => {
    expect(pro).toContain("const spanWhy = (who: string) => noCandWhy(between, today, place).replace(/^这(?:个|两个|几个)月/, who);");
    expect(pro).toContain('spanWhy(`${lowName}和${shortLabel(cap!.label)}之间这几天`)');
    expect(pro).toContain('spanWhy(`${lowName}之后这几天`)');
  });
});

describe('z6-B4：入宅后安床隔得久，定稿区说原因（鬼月）', () => {
  const at = (d: Record<string, string>) => (id: string) => d[id];
  it('入宅后头几天进了农历七月：说到哪天为止都在鬼月', () => {
    const w = orderWarnings('zhuangxiu', at({ dongtu: '2027-03-09', anmen: '2027-06-16', anzao: '2027-06-24', banjia: '2027-07-31', anchuang: '2027-09-06' }), true, 60);
    expect(w.find((x) => x.ids.includes('anchuang'))?.text).toBe('安床定在入宅（7月31日）之后 37 天（9月6日）：入宅后到8月31日都在农历七月（鬼月，民间多不办喜事），这些天的好日子排在后面，所以隔得久；一般入宅当天或之后几天安床，中间这些天睡哪里，家里先商量好。');
  });
  it('不是鬼月的照旧，不编原因', () => {
    const w = orderWarnings('zhuangxiu', at({ banjia: '2027-03-01', anchuang: '2027-04-01' }), true, 60);
    expect(w.find((x) => x.ids.includes('anchuang'))?.text).toBe('安床定在入宅（3月1日）之后 31 天（4月1日）：一般入宅当天或之后几天安床，中间这些天睡哪里，家里先商量好。');
  });
});

describe('m3-T5、n3-RT3、N-A：没填过世的人不出假设句；同一人轻重一种说法', () => {
  it('日课单卡：卡头已点名冲主祭，假设句、「冲主祭的人…不碍事」都不再另说；没填过世的人先去掉假设句', () => {
    expect(pro).toContain("(grave && x.startsWith(`这天冲属${/属(.)/.exec(w)?.[1]}的人：`))");
    expect(pro).toContain(".map((x) => ((grave || c.type === 'sangshi') && !zhu?.wang ? deadKnownSay(x) : x))"); // 出殡卡同样
    expect(pro).toContain("x.replace(/^这天冲(\\S+?)的人（/, '这天冲$1（').startsWith(`这天冲${w}`)");
  });
  it('核对单：没填过世的人不印假设句；上面已说冲主祭、孝子的，孝子那半句不再说', () => {
    expect(pro).toContain("&& v.wangRole !== '主祭' && !!v.wangGz) ? deadKnownSay(x) : x))");
    expect(pro).toContain("/^这天冲属.的人：属.的孝子当天留意(?:即可)?$/.test(x)");
  });
  it('选日子「其他依据」：没填过世的人，「日冲属×：过世的人属×的差一些，」去掉', () => {
    expect(detail).toContain("origLine(r).replace(/^日冲属(.)：过世的人属\\1的(?:差一些|降一等)，/, '日冲属$1：')");
  });
  it('N-A：最上面那张卡的「要留意」和列表同一判法（天克地冲说「介意的可以另挑」）', () => {
    expect(pro).toContain('chongHeed(d, chongWho(c, it.id, d.ganzhi), chongFamilyOf(famFor(c, it.ruleEvent), d.ganzhi))');
    expect(pro).toContain('const { zhengAll, famZheng } = zhengOf2(d, who, fam);');
    expect(pro).not.toContain('[...chongWho(c, it.id, d.ganzhi), ...chongFamilyOf(famFor(c, it.ruleEvent), d.ganzhi)].map((w) => `这天冲${w}，留意即可`)');
  });
});

describe('x3-B6：家用版四维山默认不兼（正向）', () => {
  it('家用版兼向不留「请选择」空项；存着空兼向的补成正向', () => {
    expect(pro).toContain("value={value.jian || (c.home ? ZHENG_XIANG : '')}");
    expect(pro).toContain('{!c.home && <option value="">请选择（不知道就选「不兼（正向）」）</option>}');
    expect(pro).toContain('const fix = (s?: Shan | null) => (s?.shan && SHAN_JIAN[s.shan] && !s.jian ? { ...s, jian: ZHENG_XIANG } : null);');
  });
});

describe('k14-RT3：太岁冲同一人页顶已说，「先看这几句」不再说', () => {
  it('同一个生肖才去掉', () => {
    const notes = ['太岁未冲本命丑：今年太岁冲新娘的生肖'];
    expect(taisuiDup('今年（未年）太岁冲新娘的生肖（属牛），只提醒（等级不变）', notes)).toBe(true);
    expect(taisuiDup('今年（未年）太岁冲新郎的生肖（属猪），只提醒（等级不变）', notes)).toBe(false);
    expect(taisuiDup('今年（未年）太岁冲新娘的生肖（属牛），只提醒（等级不变）', [])).toBe(false);
    expect(pick).toContain('shuoShow.filter((r) => !taisuiDup(r, taisui))');
  });
});

describe('rg3-N2、N-D：《梦林玄解》白话与大字', () => {
  const d = JSON.parse(readFileSync(resolve('../../docs/sources/data/B102-menglin-jiemeng.json'), 'utf8')) as MenglinData;
  it('车辇：不夹未闭合的原文残句，不说「舟埒是什么地方不明」', () => {
    const e = d.entries.find((x) => x.t === '车辇')!;
    const b = mlPlain(e.bh);
    expect(b).not.toMatch(/不明|于为出行/);
    expect((b.match(/「/g) ?? []).length).toBe((b.match(/」/g) ?? []).length);
    expect(b).toContain('梦在「舟埒」推车，必定文成武就');
  });
  it('整本白话：引号都配对，「意思也不明」这类整理话都去掉，没有整条去光的', () => {
    const all = [...d.entries.flatMap((x) => [x.bh, ...x.li.map((l) => l.bh)]), ...d.zheng.map((x) => x.bh), ...d.rang.map((x) => x.bh), ...d.zhun.map((x) => x.bh)].filter(Boolean);
    for (const b of all) {
      const o = mlPlain(b);
      expect(o).not.toBe('');
      expect((o.match(/「/g) ?? []).length, o).toBe((o.match(/」/g) ?? []).length);
      expect(o, o).not.toMatch(/意思(?:也|都)?不明|地方不明|是什么不明/);
    }
  });
  it('「下雨天去新加坡吃汤圆」不拿「天雨粥」上大字（「天」「雨」在梦里是下雨的天，次序倒着）；「天上下粥」照样对得上', () => {
    const e = d.entries.find((x) => x.t === '天雨粥')!;
    expect(mlFit(e, '梦见下雨天去新加坡吃汤圆')).toBe(false);
    expect(mlFit(e, '梦见天上下粥')).toBe(true);
    const ya = d.entries.find((x) => x.t === '牙落无血')!;
    expect(mlFit(ya, '梦见掉牙')).toBe(true); // 「掉牙」和书里「牙落」次序反，靠对上的检索词，照算
  });
});

describe('N-E：免费落地页已说「凶，不宜」的，往亡那句不说「差一些」', () => {
  it('凶的说「也是原因之一」', () => {
    expect(common).toContain("/凶/.test(tier) ? wgFreeLine(freeWg, event).replace('，所以差一些', '，也是原因之一')");
  });
});

describe('U1：iPhone 17 特大、常看五项、春节那天「宜」第一行回到底栏上方', () => {
  it('特大、超大手机上撕页头几行收紧', () => {
    const css = src('src/app.css');
    expect(css).toContain("html:is([data-fs='2'], [data-fs='3']) .app .today-page .leaf-week { line-height: 1.2; }");
    expect(css).toContain("html:is([data-fs='2'], [data-fs='3']) .app .today-page :is(.leaf-tags, .leaf-chong-top) { margin-top: 0; }");
    expect(css).toContain("html:is([data-fs='2'], [data-fs='3']) .app .today-page .leaf-yiji .is-yi { padding-top: 0; }");
  });
});
