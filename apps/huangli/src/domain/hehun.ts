/**
 * 八字合婚：各法逐项结论，并列不合并（两书口径不同处不替作者统一）。
 * 依据：B080《八字合婚》第二章查表类合婚法（纳音、属相、吕才九宫）、第九章婚凶年与嫁娶月、配婚年表、神煞起法；
 * B050《剋择讲义》嫁娶六十女；B079 臞仙吕才游年类名。知识稿 docs/knowledge/bazi/B080-八字合婚.md。
 * 表格数据从 docs/sources/data/B080-hehun.json、B080-peihun.json、B050-60nv.json 读入（与知识库同源，不另抄一份）。
 * AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { CHONG, GAN, ZHI, ke, xing, zhiAt, zi } from './ganzhi';
import { birthGz } from './lichun';
import { WX5, baziCount } from './qiming';

export interface HehunPerson { y: number; m: number; d: number; /** 出生时（0–23），不知可省 */ hh?: number | null; /** 出生时的分钟：交节那个时辰里生的，差一分钟就差一年、一个月 */ mm?: number }
export interface Bazi { year: string; month: string; day: string; time: string | null; nayin: string; yearSolar: number }
export interface HehunTables {
  hehun: { nayin_hehun: { grade: Record<string, string> }; shengxiao: { he: string[]; hai: string[]; chong: string[] }; lvcai_jiugong: { hehun_tu: Record<string, string>; lvcai_youan: Record<string, string> } };
  peihun: { hun_xiong_nian: { male: Record<string, string>; female: Record<string, string> }; jiaqu_yue: { groups: Record<string, Record<string, number[]>> }; pei_hun_nian: { male: Record<string, { pei: string[] }>; female: Record<string, { pei: string[] }> } };
  nv60: { women: { nv: string; pages: string; months: Record<string, number[]>; chanji: string; fuxing: string; ji: Record<string, string>; pei: string[] }[] };
  /** 《鳌头通书》三元合婚（docs/sources/data/B013-v3-jiaqu.json 的「三元合婚」，字照原书繁体）；有就在九宫一项并列（D-0019 第 9 条）。 */
  aotou?: { 合卦: Record<string, string[]>; 等級: Record<string, string[]> };
}
export type Verdict = '吉' | '中' | '凶' | '参考';
/**
 * 每一项：method 方法名；about 这是什么方法（写给不懂的人看）；text 你们的结果（白话）；short 一句话结果（总览用）；verdict 结论；src 出自哪本书。
 * jie：凶项后「书里另有说法」（第四轮 I-03 k1：凶项后要接怎么看、书上怎么说可成婚）；more：可折起来的细节（I-14：九宫两书对照）。
 */
export interface HehunItem { method: string; src: string; verdict: Verdict; about: string; text: string; short: string; jie?: string; more?: string; /** 只看一方自己生日的个人提示，不算进两人合不合（D-0021 第 30 条，第四轮 I-33） */ personal?: boolean }
/** 合婚的选项：engaged 已在办婚事（「我家」选了准备结婚，I-03 u3）；noWengGu／noFumu 男方父母、女方父母已不在（与选日子同一说法，I-32）。 */
/** married：用的是「我家」里已婚夫妻的生日（第五轮 I-05、I-36：总评不写「中下」这类等级字眼）。 */
export interface HehunOpts { engaged?: boolean; married?: boolean; noWengGu?: boolean; noFumu?: boolean }
/**
 * 婚期建议：近几年里不降等的年份、宜用与降等的农历月；best／ok 是换成公历起止日的具体月份（最好的、也可以的）。
 * down：这几年里合婚书说不宜的年份与原因（婚凶年、太岁冲新人；与选日子同一套，第三轮 I-04、F-30；1.40.0 起选日子不降等，只同级排后），仍可办。
 */
export interface HehunPlan { years: number[]; down: string[]; /** down 各年的公历年（立春起）与原因（第十轮 p24-2：列日子前先说） */ downWhy: { y: number; why: string }[]; months: string; avoidMonths: string; best: string[]; ok: string[]; /** 女方生肖的大利月、也可以的月（节气月，立春起为 1） */ bestMonths: number[]; okMonths: number[]; /** best 各月开始的公历年月（YYYY-MM），用来连到选日子 */ bestAt: string[]; /** 最近能办的大利月（含合婚书说不宜的年份）；比 best 第一个还早时才有（第四轮 I-08） */ soon: string[]; /** soon 各月开始的公历年月（第五轮 I-09：也能点去选日子看） */ soonAt: string[]; /** best、soon 各月的公历起止日（第五轮 I-09：合婚里写那段选日子能办几天） */ bestSpan: [string, string][]; soonSpan: [string, string][]; /** ok 各月（第六轮 I-22：「也可以」也写选日子里有几天、能点过去） */ okAt: string[]; okSpan: [string, string][] }
/** 两人八字五行互补（书中说合婚以「用神互补」为本；这里按一般人能懂的做法：数八个字的五行，看一方缺的另一方有没有）。 */
export interface Hubu { male: Record<string, number>; female: Record<string, number>; text: string; ok: boolean | null }
/** level：总的等级（上等、中上、中等、中下、下等），先说它，再说好的和要留意的（第三轮试用 n1）。 */
export interface HehunResult { male: Bazi; female: Bazi; items: HehunItem[]; level: string; summary: string; plan: HehunPlan; hubu: Hubu }
/** 每种方法看的是什么（一句话，总览里放在方法名后）。 */
export const LOOK: Record<string, string> = {
  纳音合婚: '看两人出生年的五行配不配',
  属相合婚: '看两人的生肖合不合、冲不冲',
  吕才九宫合婚: '按出生年各定一个「命宫」，看两宫配成上、中、下哪一等',
  配婚年表: '查书末按出生年列的「宜配」名单',
  孤辰寡宿: '看生辰里有没有古书说主孤单、晚婚的「孤辰」「寡宿」',
  八字对看: '看两人生日的天干地支是相合还是相冲',
  生日里的婚姻忌讳: '看两人的生日是不是古书说不利婚姻的那几种',
  阴差阳错: '看各人自己的日柱是不是「阴差阳错」（只作个人提示）',
};

/** 四柱（年按立春分界；不知时辰则时柱空）。 */
export function baziOf(p: HehunPerson): Bazi {
  // 第七轮 C6（x17）：不知时辰、生在立春当天的，和「我家」同一口径——当天就算新的一年（D-0006 立春当天即算新年；lichun.ts birthGz）。
  // 原来按中午 12 点推，立春在下午的（如 1995-02-04）属相差一年。按当天最后一刻排年柱、月柱（日柱照当天，时柱本来就空）。
  const ymd = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const late = p.hh == null && birthGz(ymd, '00:00') !== birthGz(ymd, '23:59');
  const ec = (late ? Solar.fromYmdHms(p.y, p.m, p.d, 23, 59, 59) : Solar.fromYmdHms(p.y, p.m, p.d, p.hh ?? 12, p.hh == null ? 0 : p.mm ?? 0, 0)).getLunar().getEightChar();
  const year = ec.getYear() as string;
  // 立春前出生，命年属上一年。
  const yearSolar = p.y - (JIAZI_YEAR(p.y) === year ? 0 : 1);
  return { year, month: ec.getMonth(), day: ec.getDay(), time: p.hh == null ? null : ec.getTime(), nayin: ec.getYearNaYin(), yearSolar };
}
const JIAZI_YEAR = (y: number) => GAN[(((y - 4) % 10) + 10) % 10] + ZHI[(((y - 4) % 12) + 12) % 12];
const MONTH_CN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const months = (ms: number[]) => ms.map((m) => `${MONTH_CN[m]}月`).join('、');
/** 节气月的第一天：y 年（立春年）第 m 月（1＝寅月，从立春起；12＝丑月，从次年小寒起）。 */
const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
function jieStart(y: number, m: number) {
  let d = Solar.fromYmd(m === 12 ? y + 1 : y, m === 12 ? 1 : m === 11 ? 12 : Math.min(m + 1, 12), 1);
  for (let i = 0; i < 40; i++, d = d.next(1)) if (d.getLunar().getJieQi() === JIE[m - 1]) return d;
  throw new Error(`找不到 ${y}年${JIE[m - 1]}`);
}
/** 这一天算哪一年（立春换年）。 */
export function lichunYear(d: string): number {
  const [y, m, day] = d.split('-').map(Number);
  return Solar.fromYmd(y, m, day).getLunar().getYearInGanZhiByLiChun() === JIAZI_YEAR(y) ? y : y - 1;
}
/** 第十轮 p05-2：内地登记结婚男满 22、女满 20 周岁；从两人都够的那天起才列婚期。 */
export function canMarryFrom(md: string, fd: string): string {
  const a = `${Number(md.slice(0, 4)) + 22}${md.slice(4)}`;
  const b = `${Number(fd.slice(0, 4)) + 20}${fd.slice(4)}`;
  return a > b ? a : b;
}
const ANIMAL: Record<string, string> = { 子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇', 午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪' };
const sx = (z: string) => `属${ANIMAL[z]}（${z}）`;
const GONG: Record<number, string> = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 5: '中', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
/** 从 from 年起，下一个（含当年）地支为 z 的公历年。 */
const nextYearOf = (z: string, from: number) => {
  for (let y = from; y < from + 12; y++) if (ZHI[(((y - 4) % 12) + 12) % 12] === z) return y;
  return from;
};

/** 吕才九宫：男宫 =(1900 − 年) mod 9 + 1，女宫 =(年 − 1905) mod 9 + 1（B080 表 1925–1984 推出）。 */
export function lvcaiGong(year: number): { male: number; female: number } {
  const m9 = (a: number) => ((a % 9) + 9) % 9;
  return { male: m9(1900 - year) + 1, female: m9(year - 1905) + 1 };
}

/** 《鳌头》合卦名与等级（原书繁体）的白话。 */
const AO_NAME: Record<string, string> = { 生炁: '生气', 天醫: '天医', 福德: '福德', 五鬼: '五鬼', 遊魂: '游魂', 歸魂: '归魂', 絕體: '绝体', 絕命: '绝命' };
const AO_GRADE: Record<string, string> = { 上吉: '上等婚（上吉）', 中婚: '中等婚', 口舌: '下等婚（书中说主口舌）', 不宜: '下等婚（书中说不宜）' };

const pair = (list: string[], a: string, b: string) => list.some((s) => s === a + b || s === b + a);
/** 天干相冲（甲庚、乙辛、丙壬、丁癸）；日干的五行（甲乙木……壬癸水）。 */
const GANCHONG = ['甲庚', '乙辛', '丙壬', '丁癸'];
const GAN_WX = '木木火火土土金金水水';
/** 地支半合：三合局里带旺支（子午卯酉）的两支；申辰这类不带旺支的（拱合）不算。 */
const BANHE_WX: Record<string, string> = { 申子: '水', 子辰: '水', 亥卯: '木', 卯未: '木', 寅午: '火', 午戌: '火', 巳酉: '金', 酉丑: '金' };
const BANHE = Object.keys(BANHE_WX);
/** 读起来顺：去掉中文之间多余的空格，干支一律加「」。 */
export const tidy = (t: string) =>
  t
    .replace(/([一-鿿」）：，、；。\d])\s+(?=[一-鿿「（\d])/g, '$1')
    .replace(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥](?!」)/g, (m, i: number, s: string) => (s[i - 1] === '「' ? m : `「${m}」`));
const BOOK = '《八字合婚》';
/** 凶项都提醒：书的作者说合婚要看两人八字全局，单凭一项不能定（「八字对看」一节所述）。页面上只说一次。 */
export const HEHUN_WHOLE = '书中强调，真正的合婚要看两人八字的用神能否互补、全局是否协调，单凭这一项不能下结论。';

/** today：YYYY-MM-DD，已过去的月份不列入婚期建议；默认取当天。 */
export function hehun(male: HehunPerson, female: HehunPerson, t: HehunTables, thisYear = new Date().getFullYear(), today = new Date().toISOString().slice(0, 10), opts: HehunOpts = {}): HehunResult {
  const M = baziOf(male);
  const F = baziOf(female);
  const items: HehunItem[] = [];
  // 已在办婚事：「晚婚」一说可以不看（I-03 u3）
  const wan = (s: string) => (opts.engaged ? s.replace('，只是旧说，不必当真', '').replace(/(容易晚婚|、晚婚|主晚婚)/g, '$1（已在办婚事，这一说可以不看）') : s);
  const add = (method: string, src: string, verdict: Verdict, about: string, text: string, short = '', jie?: string, more?: string) =>
    items.push({ method, src, verdict, about, text: wan(tidy(text)), short: wan(short), ...(verdict === '凶' && jie ? { jie } : {}), ...(more ? { more: tidy(more) } : {}) });
  const WHOLE = HEHUN_WHOLE;
  const mz = M.year[1];
  const fz = F.year[1];

  // 1. 纳音合婚
  const mx = M.nayin.slice(-1);
  const fx = F.nayin.slice(-1);
  const g = t.hehun.nayin_hehun.grade[mx + fx] ?? '';
  const gv: Verdict = g.startsWith('吉') ? '吉' : g.startsWith('中') ? '中' : '凶';
  add('纳音合婚', BOOK, gv,
    '把出生年的干支换成「纳音五行」（六十年各有一个名字，如甲子、乙丑年叫「海中金」），再看男女两人的五行怎么配。书中列了二十五种配法，各判吉凶。这是流传最广的老办法。',
    `男方${M.year}年生，纳音「${M.nayin}」，五行属${mx}；女方${F.year}年生，纳音「${F.nayin}」，五行属${fx}。按书中的配法，男${mx}配女${fx}为「${g.replace(/（.*）/, '')}」${g.includes('可化') ? '，书中又说双方互相体谅、互相原谅，可以化解' : g.includes('混杂') ? '，书中说吉凶混杂，但终能白头' : ''}。`,
    `出生年的五行男${mx}女${fx}，${{ 吉: '相配', 中: '虽是水克火，书里却说有好有坏、能白头到老，算平常' /* 书里「中」的只有这一组 */, 凶: '不太相配', 参考: '' }[gv]}`,
    `书的作者认为纳音合婚最浅。${WHOLE}`);

  // 2. 属相合婚
  const shx = t.hehun.shengxiao;
  const maleKeFemale = ke(xing(mz), xing(fz));
  const sxAbout = '看两人的生肖（出生年的地支）之间的关系：六合（如鼠牛、虎猪）最好；六冲（如鼠马、虎猴）最不稳定；六害（如鼠羊、牛马）和相刑（如牛狗）也不宜。书中补充一条：如果男方生肖的五行克女方生肖的五行，冲害就不算忌。';
  const both = `男方${sx(mz)}，女方${sx(fz)}`;
  const sxJie = `生肖只看出生年，是合婚里最粗的一层。${WHOLE}`;
  if (pair(shx.he, mz, fz)) add('属相合婚', BOOK, '吉', sxAbout, `${both}，两个生肖是「六合」，相处和睦，宜配。`, `属${ANIMAL[mz]}配属${ANIMAL[fz]}，生肖相合`);
  else if (pair(shx.chong, mz, fz)) add('属相合婚', BOOK, maleKeFemale ? '中' : '凶', sxAbout, `${both}，两个生肖「六冲」，书中说最不稳定，清代北京的命馆遇到属相冲的一般不给合婚。${maleKeFemale ? '不过男方生肖五行克女方，按书中的补充，这种冲不算忌。' : ''}`, `属${ANIMAL[mz]}配属${ANIMAL[fz]}，生肖相冲${maleKeFemale ? '，但按书中补充不算忌' : ''}`, sxJie);
  else if (pair(shx.hai, mz, fz)) add('属相合婚', BOOK, maleKeFemale ? '中' : '凶', sxAbout, `${both}，两个生肖「六害」，容易互相妨碍，书中列为忌。${maleKeFemale ? '不过男方生肖五行克女方，按书中的补充不算忌。' : ''}`, `属${ANIMAL[mz]}配属${ANIMAL[fz]}，生肖相害${maleKeFemale ? '，但按书中补充不算忌' : ''}`, sxJie);
  else if (pair(['丑戌'], mz, fz)) add('属相合婚', BOOK, '凶', sxAbout, `${both}，牛与狗「相刑」，书中列为忌。`, '属牛配属狗，生肖相刑', sxJie);
  // 三合（猴鼠龙等）民间说合得来，这部书讲属相合婚没列，只写明，不改这一项的结论
  else if (mz !== fz && ['申子辰', '亥卯未', '寅午戌', '巳酉丑'].some((x) => x.includes(mz) && x.includes(fz))) add('属相合婚', BOOK, '中', sxAbout, `${both}，两个生肖是「三合」，民间说合得来；这部书讲属相合婚没列三合，这一项按平常算，没有妨碍。`, `属${ANIMAL[mz]}配属${ANIMAL[fz]}，民间说三合，书里没列，算平常`);
  else add('属相合婚', BOOK, '中', sxAbout, `${both}，两个生肖既不相合，也不相冲、相害、相刑，属于平常的配合，这一项没有妨碍。`, `属${ANIMAL[mz]}配属${ANIMAL[fz]}，既不相合也不相冲，平常`);

  // 3. 吕才九宫
  const mg = lvcaiGong(M.yearSolar).male;
  const fg = lvcaiGong(F.yearSolar).female;
  const mgx = mg === 5 ? 2 : mg;
  const fgx = fg === 5 ? 8 : fg;
  const key = `${mgx}-${fgx}`;
  const grade = t.hehun.lvcai_jiugong.hehun_tu[key] ?? (key === '9-9' ? '中婚' : '');
  const cls = t.hehun.lvcai_jiugong.lvcai_youan[key] ?? (key === '9-9' ? '归魂' : '');
  // 《鳌头》同样按三元起宫，但八宫配名不同（书例 6-2：本书「绝体·中婚」，《鳌头》「福德·上吉」）：并列加按语，不替作者统一（D-0019 第 9 条）
  const aoName = t.aotou && Object.entries(t.aotou.合卦).find(([, ps]) => ps.includes(key))?.[0];
  const aoGrade = aoName && Object.entries(t.aotou!.等級).find(([, ns]) => ns.includes(aoName))?.[0];
  const aoSay = AO_GRADE[aoGrade ?? ''] ?? '书中未分等';
  // 按语（第三轮试用 n3 y1 y3 y4 m5）：两书命宫起法相同，只是两宫相配的名目不同；不说「排法不同」
  const aoLine = aoName ? (aoSay[0] === grade[0] && (AO_NAME[aoName] ?? aoName) === cls ? `《鳌头通书》的表也这样配。` : `《鳌头通书》的表把男 ${mgx} 宫配女 ${fgx} 宫叫「${AO_NAME[aoName] ?? aoName}」${aoSay[0] === grade[0] ? `，算${aoSay}` : '。两书命宫起法相同，两宫配名不同（《鳌头通书》的配名与八宅游年一致），所以等级不同'}。`) : ''; // 2026-12-17：等级一样的不讲两书怎么不同
  // 正文只说结论，两书对照收进 more 折起来（第四轮 I-14：九宫段落太长）；不同时正文点一句
  add('吕才九宫合婚', `${BOOK}《臞仙肘后神枢》${aoName ? '《鳌头通书》' : ''}`, grade === '上婚' ? '吉' : grade === '中婚' ? '中' : '凶',
    '唐代吕才传下的合婚法，又叫九宫合婚、三元合婚。先按出生年给男女各定一个「命宫」（九宫中的一宫，男女算法不同），再看两宫相配属于哪一类：生气、天医、福德为上等婚；归魂、游魂、绝体为中等婚；五鬼、绝命为下等婚。清代北京开「龙凤帖」就用这个法分三等。',
    `按出生年，男方命宫是 ${mg} 宫（${GONG[mg]}）${mg === 5 ? '，中宫按惯例寄坤宫' : ''}，女方是 ${fg} 宫（${GONG[fg]}）${fg === 5 ? '，中宫寄艮宫' : ''}；两宫相配为「${cls}」，属于${grade[0]}等婚。${aoName && aoSay[0] !== grade[0] ? `另一部书《鳌头通书》算${aoSay}。` : ''}`,
    `按出生年定的命宫相配，是${grade === '上婚' ? '上等' : grade === '中婚' ? '中等' : '下等'}婚`,
    WHOLE, // 2026-12-17：「下等婚只要不相妨克也可以成亲」上面结论那行已说
    `命宫按立春分年计算（立春前出生的算上一年）。${aoLine}`);

  // 4. 配婚年表
  const pm = t.peihun.pei_hun_nian.male[M.year]?.pei ?? [];
  const pf = t.peihun.pei_hun_nian.female[F.year]?.pei ?? [];
  const a = pm.includes(F.year);
  const b = pf.includes(M.year);
  add('配婚年表', BOOK, a || b ? '吉' : '中',
    '书末附有两张表：男方每一个出生年份最宜娶哪几个年份的女子，女方每一个出生年份最宜嫁哪几个年份的男子。表里只有「宜配」的年份，不在表上的并不是不合。',
    `男方${M.year}年生，表上宜配的女方年份是：${pm.join('、') || '无'}。女方${F.year}年生，表上宜配的男方年份是：${pf.join('、') || '无'}。${a && b ? '两张表都把你们列为宜配。' : a ? '男方的表把女方的年份列为宜配。' : b ? '女方的表把男方的年份列为宜配。' : '你们的年份不在两张表的宜配名单里。'}`,
    a || b ? '书中的配婚表说你们相配' : '不在配婚表的名单里，不算不合');

  // 5. 婚凶年
  const mx1 = t.peihun.hun_xiong_nian.male[mz];
  const mx2 = zhiAt(zi(mz) + 7);
  const fx1 = t.peihun.hun_xiong_nian.female[fz];
  // 用词与选日子统一：仍可办；不说「避开」「不宜结婚」（第三轮 F-30，D-0020）；1.40.0 起选日子只提醒、不降等
  // D-0039、D-0040：轻重和选日子、日课单一样——有老讲究说宜缓、讲究的先问长辈，不说「不宜出嫁」「先别办」
  add('新人宜缓的年份', `${BOOK}《剋择讲义》`, '参考',
    '按出生年的生肖，推出哪几年新人宜缓（书里叫「婚凶年」）。这是老书另有一说，仅供参考：选日子只提醒，同样等级的日子排在后面。',
    `男方宜缓的是${ANIMAL[mx1]}年（最近的是${nextYearOf(mx1, thisYear)}年），《剋择讲义》说${ANIMAL[mx2]}年（${nextYearOf(mx2, thisYear)}年）也是；女方宜缓的是${ANIMAL[fx1]}年（最近的是${nextYearOf(fx1, thisYear)}年），这年也是她的红鸾年，八字书反说易有婚事。选日子里这几年照常定等级，讲究的先问长辈。年按立春分，立春前的日子还算上一年。`);

  // 6. 嫁娶月
  const grp = Object.entries(t.peihun.jiaqu_yue.groups).find(([k]) => k.includes(fz))![1];
  add('适合出嫁的月份', BOOK, '参考',
    '以女方的出生年为准，把按节气划分的十二个月分成六类：「大利」月最好，「媒人」月也可以用；「翁姑」月对公婆不利，「父母」月对女方父母不利，「夫主」月对丈夫不利，「女身」月对新娘本人不利。',
    `女方${sx(fz)}，按节气算的月份（立春起是正月）：${months(grp['大利'] ?? [])}最好，${months(grp['媒人'] ?? [])}也可以；${months(grp['翁姑'] ?? [])}对公婆不利，${months(grp['父母'] ?? [])}对娘家父母不利，${months(grp['夫主'] ?? [])}对丈夫不利，${months(grp['女身'] ?? [])}对新娘自己不利。`);

  // 7. 孤辰寡宿
  const GUCHEN: Record<string, [string, string]> = { 亥: ['寅', '戌'], 子: ['寅', '戌'], 丑: ['寅', '戌'], 寅: ['巳', '丑'], 卯: ['巳', '丑'], 辰: ['巳', '丑'], 巳: ['申', '辰'], 午: ['申', '辰'], 未: ['申', '辰'], 申: ['亥', '未'], 酉: ['亥', '未'], 戌: ['亥', '未'] };
  const others = (x: Bazi) => [x.month[1], x.day[1], x.time?.[1]].filter(Boolean) as string[];
  const mHit = others(M).includes(GUCHEN[mz][0]);
  const fHit = others(F).includes(GUCHEN[fz][1]);
  // 第四轮 I-33（k11）：这一项只看各人自己的生日，换谁来配都一样；D-0021 第 30 条：不算进两人的等级，只作个人提示
  add('孤辰寡宿', BOOK, mHit || fHit ? '凶' : '吉',
    '孤辰、寡宿是按出生年推出的两个神煞。男命怕「孤辰」，女命怕「寡宿」：如果它出现在本人的出生月、日、时里，老话说带的人成家晚些；现在看，多大结婚看自己，不必当真。这一项只看各人自己的生日，和对方是谁无关。',
    `男方的孤辰是 ${GUCHEN[mz][0]}，${mHit ? '在他的出生月日时里，算是带「孤辰」' : '没有出现在他的出生月日时里'}；女方的寡宿是 ${GUCHEN[fz][1]}，${fHit ? '在她的出生月日时里，算是带「寡宿」' : '没有出现在她的出生月日时里'}。${M.time && F.time ? '' : '没填出生时刻的一方只看了月和日。'}`,
    mHit || fHit ? `${[mHit && '男方', fHit && '女方'].filter(Boolean).join('、')}的生辰带「孤寡」（只看本人生日，和对方无关），书中说容易晚婚，只是旧说，不必当真` : '两人的生辰都不带「孤寡」',
    '书中又说孤辰寡宿「有贵神相扶不为害」，要看完整八字才能定轻重。'); // 2026-12-17：「只看自己的生日」上面「这是什么方法」已说
  items[items.length - 1].personal = true;

  // 8. 四柱对看
  const pillars = (x: Bazi) => `年柱${x.year}、月柱${x.month}、日柱${x.day}、${x.time ? `时柱${x.time}` : '时辰未填'}`;
  const GANHE = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
  const rel: string[] = [];
  const dayClash = CHONG(M.day[1]) === F.day[1];
  const monthClash = CHONG(M.month[1]) === F.month[1];
  const bad = dayClash || monthClash;
  if (GANHE.some((s) => s.includes(M.day[0]) && s.includes(F.day[0]) && M.day[0] !== F.day[0])) rel.push(`两人的日干 ${M.day[0]}、${F.day[0]} 正好「五合」，书中排在日干搭配的第二好`);
  if (dayClash) {
    rel.push(`两人的日支 ${M.day[1]}、${F.day[1]} 相冲。日支是「夫妻宫」，相冲表示夫妻宫受冲，书中认为不利`);
  }
  if (pair(shx.he, M.day[1], F.day[1])) rel.push(`两人的日支 ${M.day[1]}、${F.day[1]} 六合，夫妻宫相合，是好的`);
  if (monthClash) {
    rel.push(`两人的出生月 ${M.month[1]}、${F.month[1]} 相冲，书中说生月相冲比生年相冲影响更大`);
  }
  // 第七轮 K17（x8，第六轮 I-45）：日干相冲、日支半合、日干同五行一阴一阳也写出来。
  // 书（p198、p201）把这几样算作较轻的相合、冲克，只作说明，这一项的吉凶仍按上面几处定（不改合婚等级）。
  const also: string[] = [];
  const ga = GAN.indexOf(M.day[0]);
  const gb = GAN.indexOf(F.day[0]);
  if (GANCHONG.some((s) => s.includes(M.day[0]) && s.includes(F.day[0]) && M.day[0] !== F.day[0])) also.push(`两人的日干 ${M.day[0]}、${F.day[0]} 天干相冲（${GAN_WX[ga]}与${GAN_WX[gb]}相克），书中说两人八字冲克多的，相处容易不愉快；只这一处，不算凶`);
  if (ga >> 1 === gb >> 1 && ga !== gb) also.push(`两人的日干 ${M.day[0]}、${F.day[0]} 同属${GAN_WX[ga]}、一阴一阳，书中说日干这样配机缘最大`);
  const hb = BANHE.find((s) => s.includes(M.day[1]) && s.includes(F.day[1]) && M.day[1] !== F.day[1]);
  if (hb) also.push(`两人的日支 ${M.day[1]}、${F.day[1]} 是三合里的「半合」（合${BANHE_WX[hb]}），也算相合之处`);
  const neg = also.filter((x) => x.includes('相冲')).length;
  const pos = also.length - neg;
  add('八字对看', BOOK, bad ? '凶' : rel.length ? '吉' : '中',
    '把两人的八字（年、月、日、时四柱）放在一起，先看几个关键处：日干（代表本人）是否「五合」，日支（代表配偶，称夫妻宫）是否相合或相冲，出生月是否相冲；书中强调，真正的八字合婚还要看两人的「用神」能否互补、十神是否协调，这一步要由懂行的师傅看完整八字才能判断。',
    `男方八字：${pillars(M)}。女方八字：${pillars(F)}。${rel.length ? `${rel.join('；')}。` : '日干不五合，日支、生月也没有六合、六冲。'}${also.length ? `另外，${also.join('；')}${rel.length ? '' : '；这一项按日干五合、日支和生月的六合六冲算，仍算平常'}。` : rel.length ? '' : '这几处是平常的。'}`,
    // 第九轮 T5（v4-T5）：说清是哪两个月（哪两个日支）相冲、相合的是哪一处，不只说「又冲又合」
    bad ? `${[dayClash && `两人的日支（夫妻宫）${M.day[1]}、${F.day[1]}`, monthClash && `出生月${M.month[1]}月、${F.month[1]}月`].filter(Boolean).join('，')}相冲，书中说不利${((g) => (g.length ? `；${g.join('、')}是相合之处` : ''))([GANHE.some((x) => x.includes(M.day[0]) && x.includes(F.day[0]) && M.day[0] !== F.day[0]) && '日干五合', pair(shx.he, M.day[1], F.day[1]) && '日支六合', ga >> 1 === gb >> 1 && ga !== gb && '日干同五行一阴一阳', !!hb && '日支半合'].filter((x): x is string => !!x))}`
      : rel.length ? `两人出生那天的${[GANHE.some((x) => x.includes(M.day[0]) && x.includes(F.day[0]) && M.day[0] !== F.day[0]) && '天干', pair(shx.he, M.day[1], F.day[1]) && '地支'].filter(Boolean).join('、')}相合，书上说是好的${neg ? '；另有一处小的相冲，不碍事' : ''}`
      : pos && neg ? '生日里一处小的相合、一处小的相冲，平常'
      : pos ? `两人的生日有${pos > 1 ? '几处' : '一处'}小的相合，比平常好一点`
      : neg ? '两人生日的天干相冲，只这一处，不算凶'
      : '两人的生日没有相合相冲，平常',
    WHOLE);

  // 9. 婚姻神煞
  const YINCHA = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
  const GULUAN = ['乙巳', '丁巳', '辛亥', '戊申', '壬寅', '戊午', '壬子', '丙午'];
  const KUIGANG = ['壬辰', '庚戌', '庚辰', '戊戌'];
  // D-0022 第 39 点（I-23）：阴差阳错只看各人自己的日柱，另起一项个人提示，不算进两人合不合
  const sha = (x: Bazi, who: string) => [
    x.time && GULUAN.includes(x.day) && GULUAN.includes(x.time) && `${who}日柱、时柱都是「孤鸾」（书中说婚姻多波折）`,
    KUIGANG.includes(x.day) && `${who}日柱 ${x.day} 是「魁罡」（书中说性格刚强、婚姻多不顺、主晚婚）`,
  ].filter(Boolean) as string[];
  const shas = [...sha(M, '男方'), ...sha(F, '女方')];
  // 说清是谁、带的是什么、怎么办（iPhone 实拍 App-25）
  const shaShort = ([[M, '男方'], [F, '女方']] as const).flatMap(([x, who]) => ((t) => (t.length ? [`${who}${t.some((s) => s.includes('孤鸾')) ? '生日和时辰带老书说的「孤鸾」，说婚事多波折' : ''}${t.length > 1 ? '，又' : ''}${t.some((s) => s.includes('魁罡')) ? '生日带老书说的「魁罡」，说性子刚、宜晚些结婚' : ''}`] : []))(sha(x, who))).join('；');
  const ycWho = [YINCHA.includes(M.day) && `男方日柱 ${M.day}`, YINCHA.includes(F.day) && `女方日柱 ${F.day}`].filter(Boolean) as string[];
  const ycSay = ycWho.length ? `（${ycWho.map((x) => x.slice(0, 2)).join('、')}个人另有一条提示）` : '';
  const incomplete = !M.time || !F.time;
  const missingTime = incomplete ? '孤鸾要看出生时刻，补上时刻可再看。' : '';
  const kg = KUIGANG.includes(M.day) || KUIGANG.includes(F.day);
  add('生日里的婚姻忌讳', BOOK, shas.length ? '凶' : '吉',
    '有几种日柱被认为不利婚姻：魁罡（壬辰、庚戌、庚辰、戊戌）、孤鸾（日柱和时柱都在八个特定干支里）。带了也不必紧张，只是合婚时要多留意的一项。',
    (shas.length ? `${shas.join('；')}。` : '两人都没有魁罡、孤鸾。') + missingTime,
    // 第六轮 I-26：阴差阳错另作个人提示，这里说「两人合看」，并点一句那一方另有提示
    shas.length ? `${shaShort}；不用做什么，平日多体谅就好` : `已填资料中未见这两项忌讳${ycSay}${incomplete ? '（孤鸾补上出生时刻可再看）' : ''}`,
    [
      '这一项看的是各人自己的生日，不是两人合不合；合婚书把它算作要留意的一项，所以也数在里头。',
      kg && '书中又把魁罡列为「魁罡贵人」，说这样的人耿直、聪明果断、有领导才能；婚姻上多一分体谅就好。',
      WHOLE,
    ].filter(Boolean).join(''));
  add('阴差阳错', BOOK, ycWho.length ? '凶' : '吉',
    '阴差阳错是十二个日柱（丙子、丁丑、戊寅、辛卯、壬辰、癸巳、丙午、丁未、戊申、辛酉、壬戌、癸亥）。老话说这几天生的人，和对方家里来往要多用心，成家也晚些。六十个日柱里占了十二个，五个人里就有一个带。',
    ycWho.length ? `${ycWho.join('、')}带「阴差阳错」。老话说和对方家里来往要多用心${opts.engaged || opts.married ? '' : '，成家晚些'}；五个人里就有一个带，现在看只当老话听，和两人合不合没有关系。` : '两人的日柱都不带阴差阳错。',
    ycWho.length ? `${ycWho.map((x) => x.slice(0, 2)).join('、')}的日柱带「阴差阳错」，书中说的主要是和对方家人相处，婚后多和长辈、亲戚走动沟通就好` : '两人的日柱都不带阴差阳错',
    undefined); // 2026-12-17：标题已写「个人提示」，不再说「只看各人自己的生日」
  items[items.length - 1].personal = true;

  // 10. 六十女
  const nv = t.nv60.women.find((w) => w.nv === F.year);
  // 与上面「适合出嫁的月份」大利月相同时不再重复列（AI 用户 u3）
  if (nv && (nv.months['大利'] ?? []).join() !== (grp['大利'] ?? []).join())
    add('新娘择日要点', '《剋择讲义》', '参考',
      '《剋择讲义》为六十种女命（按出生年干支）各列了一份选结婚日子的要点：哪些月份大利、哪些月份妨公婆或妨父母，以及她的「夫星」、产忌年等。挑结婚日子时用得上。',
      `女方生于「${nv.nv}」年，按节气算的月份：${months(nv.months['大利'] ?? [])}最好，${months(nv.months['吉利'] ?? [])}也吉利；${months(nv.months['妨翁姑'] ?? [])}对公婆不利，${months(nv.months['妨父母'] ?? [])}对娘家父母不利。`);

  const graded = items.filter((i) => i.verdict !== '参考' && !i.personal);
  // 「好的地方」按好的一面说（第四轮 I-26：「好的地方：生日里的婚姻忌讳」语义反了）
  const GOOD_SAY: Record<string, string> = { 生日里的婚姻忌讳: `按已填资料未见婚姻忌讳${incomplete ? '，缺时刻的一方只核对了日柱' : ''}${ycSay}`, 孤辰寡宿: '两人生辰都不带孤寡' };
  const good = graded.filter((i) => i.verdict === '吉').map((i) => GOOD_SAY[i.method] ?? i.method);
  // 第五轮 I-43：「八字对看」四个字看不懂，后面带上是哪里冲
  const badOnes = graded.filter((i) => i.verdict === '凶').map((i) => (i.method === '八字对看' ? `八字对看（${i.short}）` : i.method));
  // 第五轮 I-05（y3）：没有「吉」的项时，先说不冲的几项，不一开口就是要留意的
  const mids = graded.filter((i) => i.verdict === '中').map((i) => i.method);
  // 五行互补
  const cnt = (x: Bazi) => baziCount([x.year, x.month, x.day, ...(x.time ? [x.time] : [])]);
  const mc = cnt(M);
  const fc = cnt(F);
  const mq = WX5.filter((w) => !mc[w]);
  const fq = WX5.filter((w) => !fc[w]);
  const fills = (q: readonly string[], other: Record<string, number>) => q.filter((w) => other[w] > 0);
  const bothQ: readonly string[] = mq.filter((w) => fq.includes(w));
  // 一方缺的（两人都缺的已另说）：另一方都有
  const one = (q: readonly string[], who: string, other: string) => {
    const r = q.filter((w) => !bothQ.includes(w));
    return r.length ? `${who}缺${r.join('、')}，${other}正好${r.length > 1 ? '都' : ''}有` : '';
  };
  const hubuText = !mq.length && !fq.length
    ? '两人的八字五行都不缺，谈不上谁补谁，这一条平常。'
    // 推算 C3：两人都缺的合成一句「两人都缺金」，不说两遍「也没有」
    : [bothQ.length && `两人都缺${bothQ.join('、')}`,
       mq.length ? one(mq, '男方', '女方') : '男方五行不缺',
       fq.length ? one(fq, '女方', '男方') : '女方五行不缺'].filter(Boolean).join('；') + '。';
  const hubuOk = !mq.length && !fq.length ? null : fills(mq, fc).length === mq.length && fills(fq, mc).length === fq.length;
  // 没填时刻的一方只数了六个字（第三轮试用 y4）
  const noTime = [!M.time && '男方', !F.time && '女方'].filter(Boolean).join('、');
  const hubuFull = noTime ? `${hubuText}${noTime === '男方、女方' ? '两人都' : noTime}没填出生时刻，只数了年、月、日六个字，少算了一柱，缺什么可能不准。` : hubuText;
  // 「偏多」要过半数才说（7 项里 3 凶不算偏多）
  const level = !badOnes.length ? '上等' : good.length > badOnes.length ? '中上' : good.length === badOnes.length ? '中等' : badOnes.length * 2 > graded.length ? '下等' : '中下';
  // 第七轮 C7（x16）：「中下」多是没有「吉」、只有半吉和几项留意（如 4 项半吉、2 项留意），只说「要留意的比好的多一些」像坏的占多数；写出各几项
  const counts = [good.length && `${good.length} 项吉`, mids.length && `${mids.length} 项半吉`, `${badOnes.length} 项留意`].filter(Boolean).join('、');
  const LEVEL_SAY: Record<string, string> = { 上等: '整体相合，没有明显不合的地方', 中上: '大体相合', 中等: '好坏参半', 中下: `${good.length ? '要留意的比好的多一些' : '没有特别好的一项'}（${counts}）`, 下等: '不合的地方偏多' };
  const nineBad = badOnes.includes('吕才九宫合婚') ? '书中也说下等婚只要不相妨克，也可以成亲。' : '';
  const hubuSay = hubuOk === true ? `五行互补（古人合婚很看重的一条）：${hubuText}` : hubuOk === false ? '五行互补（古人合婚很看重的一条）：没有完全补上。' : '';
  // 第一句先说好的，再说要留意的，等级放在后头（D-0021 第 30 条，第四轮 I-03 k11）；孤寡只看一方，另起一句个人提示（I-33）
  const gu = items.filter((i) => i.personal && i.verdict === '凶').map((i) => i.short).join('；');
  // 已婚、在办婚事的（第五轮 I-05、I-36）：不写「中下」这类等级字眼，只说好坏多少
  // 第七轮 k1（fix14 K9）：手填两人生日的（免费、会员一样）也不写，全站一律只说好坏多少；level 仍返回给需要的地方
  const whole = `合起来看：${LEVEL_SAY[level]}。`;
  const summary = `${good.length ? `好的地方：${good.join('、')}。` : mids.length ? `平常的：${mids.join('、')}。` : ''}${badOnes.length ? `要留意的：${badOnes.join('、')}。${nineBad}` : ''}${whole}${hubuSay}${gu ? `个人提示（不算进两人合不合）：${gu}。` : ''}`;
  // 婚凶年、太岁冲新人生肖（与选日子 coupleChecks 同一套，第三轮 I-04；1.40.0 起选日子只提醒）；「最好」「也可以」照合婚书只从不犯这几样的年份里挑
  const downOf = (yz: string) => [
    yz === mx1 && '男方宜缓', yz === mx2 && '男方宜缓（《剋择讲义》）', yz === fx1 && '女方宜缓',
    CHONG(mz) === yz && `太岁冲男方的生肖（属${ANIMAL[mz]}）`, CHONG(fz) === yz && `太岁冲女方的生肖（属${ANIMAL[fz]}）`,
  ].filter(Boolean) as string[];
  const years: number[] = [];
  const downYears: number[] = [];
  const down: string[] = [];
  const downWhy: HehunPlan['downWhy'] = [];
  for (let y = thisYear; years.length < 5 && y < thisYear + 20; y++) {
    const yz = ZHI[(((y - 4) % 12) + 12) % 12];
    const why = downOf(yz);
    // 1.40.0（D-0035 F01 组合 A）：婚凶年、太岁冲新人选日子不降等（只提醒、同级排后）；合婚这里照合婚书说「最好」不挑这几年
    if (why.length) [down.push(`${y}年立春到${y + 1}年立春前（${ANIMAL[yz]}年）：${why.join('、')}`), downYears.push(y), downWhy.push({ y, why: why.join('、') })];
    else years.push(y);
  }
  /**
   * 这几年里的某几个月，换成公历起止日，按时间先后取前 n 个（已开始的不列，AI 用户 u1）。
   * 月份按节气分（立春起为正月，与选日子、出日课同口径；AI 用户 u3：按农历初一分时，正月头几天还在上一年的忌年里）。
   * 月名写「节气四月，巳月」，不写「（四月）」（第四轮 I-55：第一眼读成 April）。
   */
  const spans = (ms: number[], n: number, ys = years) => {
    const out: { key: string; end: string; say: string }[] = [];
    for (const y of ys) for (const m of ms) {
      const a = jieStart(y, m);
      const b = jieStart(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1).next(-1);
      if (a.toYmd() < today) continue;
      const tail = b.getYear() === a.getYear() ? `${b.getMonth()}月${b.getDay()}日` : `${b.getYear()}年${b.getMonth()}月${b.getDay()}日`;
      // 节气七月（申月）和农历七月盂兰月大半重叠，民间多不办喜事（第三轮试用 m1）；只加注，不改月份的取舍
      // 第六轮 I-16：合婚书说不宜的年份只说「宜缓」，不读成「这几年都不能结婚」
      out.push({ key: a.toYmd(), end: b.toYmd(), say: `${a.getYear()}年${a.getMonth()}月${a.getDay()}日至${tail}（节气${MONTH_CN[m]}月，${ZHI[(m + 1) % 12]}月${m === 7 ? '；和农历七月盂兰月大半重叠，民间多避' : ''}${downYears.includes(y) ? '；有老讲究说这年新人宜缓' : ''}）` });
    }
    return out.sort((x, z) => x.key.localeCompare(z.key)).slice(0, n);
  };
  // 长辈已不在的，对公婆、对女方父母不利的月份不再降一等，挪到「也可以」（第四轮 I-32，与选日子同一说法）
  const freed = [...(opts.noWengGu ? grp['翁姑'] ?? [] : []), ...(opts.noFumu ? grp['父母'] ?? [] : [])];
  // 第九轮 T5（k11-B2）：婚凶年、太岁冲新人选日子只同级排后（D-0035 F01），大利月不再跳过这几年（原来免费合婚头一个大利月排到 2032 年），只在那一行注一句
  const best = spans(grp['大利'] ?? [], 6, [...downYears, ...years].sort((x, y) => x - y));
  const okList = spans([...(grp['媒人'] ?? []), ...freed], 4, [...downYears, ...years].sort((x, y) => x - y));
  // 最近能办的：合婚书说不宜的年份也算，比「最好」第一个还早才列（第四轮 I-08：最好的排到几年后）
  // 第六轮 I-22：书里「也可以」的月份（不降等）比它还近的，也算最近能办的，按时间先后取两个
  const okSoon = okList.map((x) => ({ ...x, say: x.say.replace(/）$/, '；书里「也可以」的月份）') }));
  const soon = [...spans(grp['大利'] ?? [], 2, [...downYears, ...years].sort((x, y) => x - y)), ...okSoon].sort((x, y) => x.key.localeCompare(y.key)).filter((x) => !best.length || x.key < best[0].key).slice(0, 2);
  const plan: HehunPlan = {
    years,
    down,
    downWhy,
    months: `${months(grp['大利'] ?? [])}最好，${months([...(grp['媒人'] ?? []), ...freed].sort((x, y) => x - y))}也可以`,
    avoidMonths: months([...(opts.noWengGu ? [] : grp['翁姑'] ?? []), ...(opts.noFumu ? [] : grp['父母'] ?? []), ...(grp['夫主'] ?? []), ...(grp['女身'] ?? [])].sort((x, y) => x - y)),
    bestMonths: grp['大利'] ?? [],
    okMonths: [...(grp['媒人'] ?? []), ...freed],
    best: best.map((x) => x.say),
    bestAt: best.map((x) => x.key.slice(0, 7)),
    ok: okList.map((x) => x.say),
    okAt: okList.map((x) => x.key.slice(0, 7)),
    okSpan: okList.map((x) => [x.key, x.end]),
    soon: soon.map((x) => x.say),
    soonAt: soon.map((x) => x.key.slice(0, 7)),
    bestSpan: best.map((x) => [x.key, x.end]),
    soonSpan: soon.map((x) => [x.key, x.end]),
  };
  // 先说吉，再说平，再说凶；婚期类（参考）单列在后
  const rank: Record<Verdict, number> = { 吉: 0, 中: 1, 凶: 2, 参考: 3 };
  items.sort((x, y) => rank[x.verdict] - rank[y.verdict]);
  return { male: M, female: F, items, level, summary, plan, hubu: { male: mc, female: fc, text: hubuFull, ok: hubuOk } };
}
