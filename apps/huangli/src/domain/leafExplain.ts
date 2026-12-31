/**
 * 撕页底部「冲煞、彭祖百忌、日家紫白、旺相」的白话解释（创始人 2026-12-06：这些没人能看懂，要解释）。
 * 只做解释，不改结论。
 */
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const ANIMAL = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

const GAN = '甲乙丙丁戊己庚辛壬癸';
const gzOfYear = (y: number) => GAN[(((y - 4) % 10) + 10) % 10] + ZHI[(((y - 4) % 12) + 12) % 12];
const gzIndex = (gz: string) => Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]).indexOf(gz);
/**
 * 某干支年在公历是哪几年、今年虚岁几岁（第四轮 H-15：「生于庚戌年」换算成「1970 年出生、虚岁 57」）。
 * year：这一天所在的干支年（按立春）对应的公历年；只列虚岁 1–100 的。
 */
export function gzBirthYears(gz: string, year: number): { year: number; age: number }[] {
  if (gzIndex(gz) < 0) return [];
  const d = (gzIndex(gzOfYear(year)) - gzIndex(gz) + 60) % 60;
  return [d, d + 60].filter((x) => x < 100).map((x) => ({ year: year - x, age: x + 1 }));
}
/** 撕页所在的干支年（按立春）对应的公历年：1、2 月立春前还是上一年。 */
export const gzYearOf = (date: string, yearGanzhi: string) => {
  const y = Number(date.slice(0, 4));
  return gzOfYear(y) === yearGanzhi ? y : y - 1;
};

/** 冲煞：冲某生肖（某干支），煞某方。year：这一天按立春的干支年对应的公历年（给了就换算出生年份与虚岁）。 */
/**
 * 第六轮 D-0023 第 13 点（A-21）：给了这天的日柱 dayGz，正冲按天克地冲说（天干相克、地支相冲的那几个生年，与「冲不冲你」、选日子同一口径）；
 * 其余属这个生肖的只是同属相，当天留意即可。不给 dayGz 照旧写「生于某干支年的人尤其如此」。H-36：「或 1950」补空格。
 */
/** 这天正冲（天克地冲）的那几个生年干支（fix16 A18：分享和页面冲煞栏同一份）。 */
export const zhengOf = (dayGz: string) => { const zhi = ZHI[(ZHI.indexOf(dayGz[1]) + 6) % 12]; return Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]).filter((g) => g[1] === zhi && ganKe(dayGz[0], g[0])); };
export function explainChongSha(chong: string, chongGanzhi: string, sha: string, year?: number, dayGz?: string): string {
  const animal = ANIMAL.includes(chong) ? chong : ANIMAL[ZHI.indexOf(chong)] ?? chong;
  const zhi = ZHI[ANIMAL.indexOf(animal)];
  const zheng = dayGz ? Array.from({ length: 60 }, (_, i) => GAN[i % 10] + ZHI[i % 12]).filter((g) => g[1] === zhi && ganKe(dayGz[0], g[0])) : [chongGanzhi];
  const yrs = (gz: string) => (year ? gzBirthYears(gz, year) : []).filter((x) => x.age <= 90 /* 2026-12-17：冲煞一段压短，不列九十岁以上的生年 */).map((x) => `${x.year}年出生、今年虚岁 ${x.age}`).join('，或 ');
  const fold = year ? '；立春前出生的算上一年' : '';
  const sha2 = `不吉的方位（凶煞）在${sha}方，这天不宜朝${sha}方动土、搬迁、出行（指动工、出门的方向，不是大门朝向）。「出行看日子」那张方位图是另一套说法，两边都不犯的方向最稳。`;
  return dayGz
    ? (() => { const ys = year ? zheng.flatMap((g) => gzBirthYears(g, year)).filter((x) => x.age <= 90).map((x) => x.year).sort((a, b) => a - b) : []; /* 第十轮 p03-10：先说是谁（哪几年出生的），再说为什么 */
        return `${ys.length ? `${ys.join('、')}年出生` : `${zheng.join('、')}年生`}、属${animal}的，大事换一天，平常过日子没影响；其他属${animal}的影响小，照常就好。为什么：${zheng.join('、')}年生的，出生年正好跟这天顶着，叫正冲；其余属${animal}的只是属相相冲，不是正冲。${year ? '生日在立春前的，按上一年的属相算。' : ''}${sha2}`; })()
    : `这天和属${animal}的人相冲，生于「${chongGanzhi}」年的人尤其如此${yrs(chongGanzhi) ? `（公历${yrs(chongGanzhi)}${fold}）` : ''}，属${animal}的人这天办大事宜谨慎；${sha2}`;
}
const WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const KE: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
const ganKe = (a: string, b: string) => KE[WX[a]] === WX[b] || KE[WX[b]] === WX[a];

/** 彭祖百忌：十天干、十二地支各一句，白话说这天不宜做什么。 */
const PENGZU_GAN: Record<string, string> = {
  甲: '不宜开仓取用钱粮', 乙: '不宜栽种', 丙: '不宜修灶', 丁: '不宜剃头', 戊: '不宜买卖田地',
  己: '不宜撕毁或改动契约', 庚: '不宜上机织布', 辛: '不宜做酱', 壬: '不宜放水、开渠', 癸: '不宜打官司',
};
// 第五轮 A-29：丑日原白话「远赴他乡」和出行上吉同页打架
const PENGZU_ZHI: Record<string, string> = {
  子: '不宜占卜问事', 丑: '不宜戴冠、上任（不是说这天不能出门）', 寅: '不宜祭祀', 卯: '不宜打井', 辰: '不宜哭泣', 巳: '不宜远行',
  午: '不宜修盖屋顶', 未: '有服药的旧忌讳，仅作民俗参考，服药请遵医嘱', 申: '不宜安床', 酉: '不宜请客喝酒', 戌: '不宜吃狗肉', 亥: '不宜嫁娶',
};
/** 单一个字的那条：甲 → 甲日… */
export const pengzuOne = (x: string) => PENGZU_GAN[x] ?? PENGZU_ZHI[x];
export function explainPengzu(dayGz: string): string {
  const g = PENGZU_GAN[dayGz[0]];
  const z = PENGZU_ZHI[dayGz[1]];
  // 「必见火殃」各本不一（第三轮 H-09，m4）
  const ban = ''; // 2026-12-17：各本异文（火殃／灾殃）是校勘，不给用户看
  // 原话「必主重丧」「头主生疮」吓人（第四轮 H-07）
  return `${dayGz[0]}日${g}，${dayGz[1]}日${z}。${ban}口诀后半句说得重，是旧时押韵的口气，不必当真。`;
}
/** 彭祖百忌地支那半句原文（撕页标题原来只写天干那半句，第三轮 H-09）。 */
const PENGZU_ZHI_TEXT: Record<string, string> = {
  子: '子不问卜，自惹灾殃', 丑: '丑不冠带，主不还乡', 寅: '寅不祭祀，鬼神不尝', 卯: '卯不穿井，泉水不香', 辰: '辰不哭泣，必主重丧', 巳: '巳不远行，财物伏藏',
  午: '午不苫盖，室主更张', 未: '未不服药，毒气入肠', 申: '申不安床，鬼祟入房', 酉: '酉不会客，宾主有伤', 戌: '戌不吃犬，作怪上床', 亥: '亥不嫁娶，必主分张',
};
export const pengzuZhi = (dayGz: string) => PENGZU_ZHI_TEXT[dayGz[1]] ?? '';

/** 日家紫白：九星轮流值日；一白、六白、八白、九紫为吉，二黑、五黄最凶。 */
export function explainZibai(zibai: string): string {
  const star = zibai.match(/[一二三四五六七八九][白黑碧绿黄赤紫]/)?.[0] ?? '';
  const good = ['一白', '六白', '八白', '九紫'].includes(star);
  const bad = ['二黑', '三碧', '五黄', '七赤'].includes(star);
  return `九颗星轮流值日，这天轮到「${star}」。按紫白九星的说法，一白、六白、八白、九紫为吉，二黑、三碧、五黄、七赤为凶，四绿书上没说好坏。${good ? '这天值吉星。' : bad ? '这天值凶星。单看这一样的说法，不改这天的等级。' : ''}`;
}

/** 旺相：日干五行在当月的强弱（旺、相、休、囚、死）。 */
const STATE: Record<string, string> = {
  旺: '正当令，力量最强',
  相: '得到当月之气的生扶，力量较强',
  休: '力量泄给了当月，弱下来，处在「休」',
  囚: '去克当月之气，反被困住，力量较弱',
  死: '被当月之气所克，力量最弱（古书把最弱叫「死」）',
};
const GAN_WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
export function explainWangxiang(wangxiang: string): string {
  const m = wangxiang.match(/^(.)日(.)于(.)月/);
  if (!m) return '';
  const [, gan, st, monthZhi] = m;
  return `看这天的天干在这个月强不强：「${gan}」属${GAN_WX[gan]}，在${monthZhi}月${STATE[st] ?? ''}。旺、相的日子做事更有力，休、囚、死的日子差一点。单看天干的老说法，不改这天的等级。`;
}
