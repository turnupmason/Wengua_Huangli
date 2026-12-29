/**
 * 第九轮「补做2」组（LEFTOVER2）：只改说法、摆放和打印排版，不改任何一天的等级、判定、先后。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { basisOf } from '../server/almanac';
import { bjLocal, jieLocalDay } from '../src/domain/almanacShared';
import { leafSummary, meLead, xphLine } from '../src/domain/plain';
import { noCandWhy, swapZhu } from '../src/domain/pro';
import { fewTag } from '../src/domain/rank';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { pickSource } from './pickSource';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const pick = pickSource; // 选日子源码含按需加载的 DayDetail
const pro = src('src/ui/ProView.tsx');
const common = src('src/ui/AlmanacLeaf.tsx');

describe('选日子详情一句只说一次', () => {
  it('k19-B3：几件事同一个原因只说一次', () => {
    expect(common).toMatch(/const whys = \[\.\.\.new Set\(/);
  });
  it('k19-B5：这件事可以办、总评是「冲主事的人」那一句时，改说「别的事」', () => {
    const t = leafSummary('黄道', ['宴客开席', '祭祀拜神'], [], '这天', undefined, [], { me: '表姐' }).text;
    expect(t).toMatch(meLead);
    expect(t.replace(meLead, '$1冲$2，别的大事另挑日子；')).toMatch(/^这天冲表姐，别的大事另挑日子；/);
    expect(common).toMatch(/good && meLead\.test\(s\.text\)/);
  });
  it('x3-T2：单纯的刑、破、害说「不碍大事」；六合又刑的照旧', () => {
    expect(xphLine(['和王姐（属牛）相害'])).toBe('这天和王姐（属牛）相害，不碍大事');
    expect(xphLine(['和小美（属蛇）既六合又相刑（按六合算，相刑只提醒）'])).not.toMatch(/不碍大事/);
  });
  it('k12-R4：既六合又相刑并进「✓ 六合」一行；升了又降回来的不再另说「好坏相抵」', () => {
    expect(pick).toMatch(/const hx = heXing\(xz\.good\.map\(p\), xph\)/);
    expect(pick).toMatch(/!tr\.some\(\(x\) => \/，升一等成\/\.test\(x\)\)/);
  });
  it('x18-B4：结论已说正面相冲的，冲煞这行不再说；依据不再带「最要避开」', () => {
    expect(common).toMatch(/命与日柱`\)\)\) \/\* 补做2（x18-B4）/);
    expect(pick).toMatch(/x\.replace\(\/，古书说最要避开\$\/, ''\)/);
  });
  it('z9-A2：当天神煞（虚宿等）不在配合栏再说', () => {
    expect(pick).toMatch(/宿值日\|是咸池日/);
  });
  it('z8-T2：书上两说收进折叠', () => {
    expect(pick).toMatch(/const LIANG = \(r: string\) => r\.startsWith\('两说：'\)/);
  });
  it('u5-B2：签约这类不用孩子出面的，撕页、冲煞栏也不提孩子', () => {
    expect(common).toMatch(/BIZ_EV\.has\(event\) && \(jia\.kids \?\? \[\]\)\.some/);
  });
  it('n3-R3：列表正冲合伙人和卡头同一说法', () => {
    expect(pick).toMatch(/'，要一起出面的另挑）'/);
  });
  it('v9-T3：「不论办什么事」放在通用说法前头', () => {
    expect(common).toMatch(/`通用说法（不论办什么事，「\$\{ev\}」看上面那句）：`/);
  });
  it('k18-B4：正冲家里人、伏断，推荐框也说（第十轮：「比较两天」并进「我只有这几天能办」）', () => {
    expect(readFileSync('src/domain/rank.ts', 'utf8')).toMatch(/这天是伏断日，有的书说诸事难成/);
    expect(pick).toMatch(/<MyDays /);
  });
});

describe('「最近」那一句', () => {
  it('v3-T1、v4-T2、v11-T3：隔了整月以上说到哪个月都没有；中间有「平」的也给', () => {
    expect(pick).toMatch(/const gapSay = gapTo \? `，到\$\{Number\(gapTo\.slice\(0, 4\)\) === y \? [^:]+: ym\(gapTo\)\}都没有好日子/);
    expect(pick).toMatch(/可考虑的最近一天是/);
    expect(pick).toContain('const flatBtn = flatAlso ? <><br /><span className="alm-nw">可考虑的最近一天是</span>'); // iOS 终版：另起一行，不以「；」开头
  });
});

describe('选日子首屏、横屏', () => {
  it('v4-U1：婚嫁已用「我家」这一对的，生肖框收进「改生肖、送亲、怎么挑……」一个折叠', () => {
    expect(pick).toMatch(/\{coupleSame \? '改生肖、' : ''\}怎么挑、\{songqin\.length \? '送亲、' : ''\}/); // 第三十三批：「怎么挑」提到「送亲」前面；页面上的字见 round40-2
  });
  it('z5-A6：横屏跳到撕页时留出顶栏的高度', () => {
    expect(src('src/redesign.css')).toMatch(/\.app \.alm-side \{ scroll-margin-top: calc\(var\(--app-safe-top\) \+ 64px\); \}/);
  });
});

describe('x17-T2：交节时刻先当地后北京', () => {
  it('bjLocal 写成「当地…（北京时间…）」', () => {
    expect(bjLocal('北京时间 22:10 交小寒', '2027-01-05', 'America/Los_Angeles')).toBe('当地 1月5日 6:10（北京时间 22:10）交小寒');
    expect(bjLocal('前一天北京时间 23:30 交立春', '2027-02-05', 'Europe/London')).toBe('当地 2月4日 15:30（前一天北京时间 23:30）交立春');
  });
  it('jieLocalDay 认新写法', () => {
    expect(jieLocalDay('当地 12月6日 21:53（北京时间 10:53）交大雪：交节以后才按节气算十一月，交节以前的时辰仍属十月', '2026-12-07'))
      .toBe('当地 12月6日 21:53（北京时间 10:53）交大雪：当地这一整天都在交节以后，按节气算十一月');
  });
});

describe('日课单', () => {
  it('x6-B3：婚嫁只剩和新人刑破害的时辰，卡上和推荐时辰同一句', () => {
    expect(fewTag({ few: '＃5–21 点的好时辰都和新人相刑，实在要用这天，可退一步用卯时（5–7 点，清早；也和新人相刑），介意的另挑一天' })).toMatch(/^5–21 点的好时辰都和新人相刑/);
    expect(fewTag({ few: '午时（11–13 点，中午）' })).toBe('白天能用的时辰只有午时（11–13 点，中午）');
    const j = basisOf('2027-01-23', 'jiaqu', { bride: '子', groom: '寅' }).judged as AlmanacJudgedData;
    expect(j.few?.startsWith('＃')).toBe(true);
  });
  it('z12-A2：连「平」都没有的不说「没有一天到次吉」', () => {
    const day = (date: string, tier: string) => ({ date, zonghe: { tier, why: [], yes: [], no: [], xz: { cls: '山重', veto: [], minor: ['房子坐向（子山）今年逢年克山家（丁未年）'], good: [], notes: [] } } }) as never;
    expect(noCandWhy([day('2027-03-01', '凶'), day('2027-03-02', '凶')], '2026-12-08', { type: 'zaozang', shan: '子' })).toMatch(/加上这些天本身的不利，没有一天到「平」以上/);
    expect(noCandWhy([day('2027-03-01', '平')], '2026-12-08', { type: 'zaozang', shan: '子' })).toMatch(/所以没有一天到「次吉」以上/);
  });
  it('以女主人为主：入宅这类项「事主」「女主人」对调（原 shortcut）', () => {
    expect(swapZhu('属马的事主本命日', true)).toBe('属马的女主人本命日');
    expect(swapZhu('按女主人的生肖', true)).toBe('按男主人的生肖');
    expect(swapZhu('属马的事主本命日', false)).toBe('属马的事主本命日');
    expect(pro).not.toMatch(/shortcut: 以女主人为主时服务器的「事主」是女主人/);
  });
  it('J11：开店三项起、别的四项起已定的收起', () => {
    expect(pro).toMatch(/const foldOf = \(it: KeItemDef\) => .+\(settled \|\| \(!stages && activeItems\.length >= \(isShop\(c\.type\) \? 3 : 4\)/);
  });
  it('m2-B2：竖排红单和横排一样叫「入宅」', () => {
    expect(pro).toMatch(/const whatOf = .*it\.label === '入宅（搬家入宅）' \? '入宅' : it\.label/); // 第三十三批 4：预览、竖排、存成的图同一个 whatOf
    expect(pro).toMatch(/<h2>\{whatOf\(it\)/);
  });
  it('v11-T2、v15-T1、v8-B7、k12-T3、m3-T5、m2-B4、x11-B1', () => {
    expect(pro).toMatch(/const ztAdd = /);
    expect(pro).toMatch(/\['书上点名忌这件事的', '提醒', '旧俗、俗例'\]/);
    expect(pro).toMatch(/oneSay\(bad\.map\(tx\), \[\.\.\.\(!yxjMonthOnly\(d\) \?/);
    expect(pro).toMatch(/\.\.\.\(xph\(d\)\.length \? \[xphLine\(xph\(d\)\)\] : \[\]\)/);
    expect(pro).toMatch(/孝子当天留意\(\?:即可\)\?\)\$\//);
    expect(pro).toMatch(/时辰盘上这个时辰标「/);
    expect(pro).toMatch(/只按生肖看这天是「\$\{t0\}」/);
  });
  it('打印：核对单字小一号（只在纸上）', () => {
    const css = src('src/ui/pro.css'); // 第三十三批 4：客户单改成一件一块，没有「农历」这一栏了，原来钉的栏宽 14em 去掉
    expect(css).toMatch(/\.ps-check \.ps-table td \{ font-size: 9pt;/);
  });
});
