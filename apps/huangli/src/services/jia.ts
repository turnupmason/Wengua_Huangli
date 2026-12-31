/**
 * 「我家」资料（1.15.0 相主扶山，D-0011）：事主（宅长）生日、女主人生日、住宅坐山。
 * 生日只存在这台设备（localStorage），发给服务器的只有推出来的生年干支与坐山（CLAUDE.md 第七节）；孩子的生日、称呼不发，
 * 为孩子办事时（1.23.0 B-05）只发孩子的生年干支。
 * 生年按立春分年（《协纪》论相主只论生年）；出生时刻只用来判断立春当天生的人属哪一年，没填按中午算。
 * 第三轮裁决（D-0020）：可存多套（B-11；第五轮 D-0022 第 24 点起最多 5 套）；身份加「准备结婚」；可「以妻子为主」（B-12，只换主事人，规则不变）；
 * 出生地时区选填，先换成北京时间再推生年（O-04②）。
 */
import { SHU_HAI, SHU_PO, SHU_XING } from '../domain/ganzhi';
import { useEffect, useMemo, useState } from 'react';
import { validZone, offsetMin, NO_SHAN, SHAN_RING, ruleOf, ymd, type EventId, type Zhu } from '../domain/almanacShared';
import { pregnantOn } from '../domain/taishen';
import { birthGz, lichunYear } from '../domain/lichun';
import { dayCn, lunarOf, lunarToSolar, MON_CN, monthDays } from '../domain/lunarLite';
import { saidNoSave } from './platform';
import { parseCal } from '../domain/calLink';
import { fieldHelp } from '../domain/helpGate';

/** 生日过公历还是农历（D-0042）。 */
export type Bd = '公历' | '农历';
/** 按农历选出来的生日，记成过农历。 */
export const byLunar = (v: string, lunar?: boolean): { bd?: Bd } => (v && lunar ? { bd: '农历' } : {});
export interface Jia {
  /** 这一套资料叫什么（B-11：如「我们家」「爸妈家」「我们俩」）。 */
  name?: string;
  /** 事主生日 YYYY-MM-DD 与时刻 HH:mm（选填）；tz：出生地时区（IANA 名，选填，不填就是北京时间，O-04②）。 */
  birth?: string;
  time?: string;
  tz?: string;
  /** 女主人生日（安床、作灶以女命为主）。 */
  nvBirth?: string;
  nvTime?: string;
  nvTz?: string;
  /** 两人的生日过哪种；没选的照 family.ts elderly：长辈农历，别人公历。孩子的在 kids 里。 */
  bd?: Bd;
  nvBd?: Bd;
  /** 单身（创始人 2026-12-07：直接说人——夫妻填丈夫、妻子；单身填自己）。单身女性的生年同时当女命用（安床、作灶）。 */
  single?: boolean;
  /** 准备结婚（B-11）：和已婚一样看两个人，称新郎、新娘。 */
  engaged?: boolean;
  /** 两人的称呼（B-19：帮家人看时，如「儿子」「儿媳」「爸爸」「妈妈」）；不填就叫丈夫、妻子（准备结婚叫新郎、新娘）。一个人时 nanName 是这个人的称呼（第四轮 B-39、B-41）。 */
  nanName?: string;
  nvName?: string;
  /** 以谁为主（B-12）：'妻子'＝主事人换成妻子；'丈夫' 或不填是丈夫（第四轮 B-13：两人都填了生日时由用户选，不默认）。 */
  lead?: '妻子' | '丈夫';
  sex?: '男' | '女';
  /** 住宅坐山（二十四山之一）。 */
  shan?: string;
  /** 还没有房子／不看房子（婚嫁、开业不需要朝向；AI 用户 u3）。 */
  noHouse?: boolean;
  /** 另外的地方（店铺、新房），各有坐山；按事选日时可选按哪一处（AI 用户 u5）。shop：是店铺（分店）、公司、厂房，开业、签约按它的大门朝向排时辰（D-0021 第 20 点）。 */
  /** newHome：要搬进的新家（第五轮 B-11），搬家、动土默认按它，不靠名字里有「新」字。 */
  /** partner：店铺的合伙人（D-0022 第 26 点，B-30）：只填出生年，开业、签约只提醒冲不冲，不改等级，不发给服务器。 */
  places?: { name: string; shan: string; shop?: boolean; newHome?: boolean; partner?: { name: string; year: number } }[];
  /** 不跟店铺的合伙人，最多 3 位（D-0039，r20-1）：开业、签约、动工都看；同上只提醒，只存本机。 */
  partners?: { name: string; year: number }[];
  /** 孩子（D-0019 第 13 条）：称呼与生日，只存本机；起名时可一键带入生日。称呼不填存「宝宝」（AI 用户 m3）。为孩子办事时只发生年干支（B-05）。 */
  /** sex、time：性别与出生时刻（选填，第五轮 B-18：起名时直接带入，不用再选一次）。 */
  kids?: { name: string; birth: string; sex?: '男' | '女'; time?: string; bd?: Bd }[];
  /** 长辈（D-0021 第 23 点，B-17、F-35；D-0022 第 24 点起最多 4 位，婚嫁要看双方父母）：只填出生年；只用来提醒这天冲不冲长辈，不降等，不发给服务器。 */
  /** lunar：农历生日「月-日」（选填，第十一轮 r37-1：过农历生日的多是长辈），只用来提醒；只记得月日的 year 为 0。 */
  elders?: { name: string; year: number; lunar?: string; /** 闰月生的；提醒照平月 */ run?: boolean }[];
  /** 家有孕妇（D-0021 第 23 点，B-27）：勾了才显示胎神提醒。 */
  pregnant?: boolean;
  /** 准备结婚：男方父母（公婆）、女方父母已不在（第五轮 B-17：和婚嫁页「家里长辈的情况」同步，存在「我家」里）。 */
  noWengGu?: boolean;
  noFumu?: boolean;
  /** 不存（fix16 D-01）：替亲友开的一个人那套、没填称呼时怎么叫他（套名，如「阿媽」「闺蜜」）；useJia 读出时按套补上，存的时候去掉。 */
  alias?: string;
  /** 拿手机的是谁（D-0037 Q12②，x9-T2）：'男'＝丈夫（新郎）那一位、'女'＝妻子（新娘）那一位；勾了之后 App 对这位说「你」（分享里换成「我」）。一个人那套本来就是「你」。 */
  self?: '男' | '女';
  /** 先按一个人填了生日、后来选「已婚」又没说自己是哪一方的（L04-A）：birth 那一位是自己，叫「你」不叫「丈夫」；以后说了是妻子，生日跟着搬过去。说过哪一方就没有这一项。 */
  yet?: true;
  /** 说过「都不是，替别人填」：不再问是哪一方（盲审 s18）。 */
  none?: true;
  /** 不存：没填生日、从手机日历点回来的，链接里带着属相（calLink.ts）——z 地支，who 是谁（本人是「你」）。useJia 读出时补上，存的时候去掉。 */
  sx?: { z: string; who: string };
  /** 称呼格里写过、像在求助的话：不当名字用（不进「冲谁」「属什么」那些句子），原话留在这台设备上（mang5c）。 */
  said?: string[];
  /** 这一套的人在哪里办事（D-0024 第 25 点）：'cn' 在国内，时辰按北京时间；'local' 按手机所在地的钟点；也可指定 IANA 时区。不记照全站开关（huangli.where）。 */
  where?: string;
}
export const MAX_ELDERS = 4;

/** 旧版只存一套：留着不删（迁移不动它，出问题还能回到旧版）。 */
const KEY = 'huangli.jia.v1';
const KEY2 = 'huangli.jia.v2';
export const MAX_SETS = 5;
/** 没起名的一家叫「我家」（g1-9，创始人 2026-12-21 统一叫法；以前叫「我们家」，读出时换掉）。 */
export const FIRST_NAME = '我家';
const OLD_FIRST = '我们家';
/** 一个人、没自己起名时这一套叫「我」（第四轮 B-02：单身看到「按『我们家』」读着怪）。 */
export const SINGLE_NAME = '我';
const autoName = (x?: string) => !x || x === FIRST_NAME || x === OLD_FIRST || x === SINGLE_NAME;
/**
 * 页面上说「按谁看」：一家人写「『爸妈家』」（第四轮 B-02）；一个人和冲不冲、冲煞里点名的同一个叫法（jiaNames：填了称呼写称呼，没填写「你」），
 * 不再一会儿「小周」一会儿「你」、一会儿「你」一会儿「『我自己』」（第二次回归 rH 新 4）。
 */
// 第九轮 D5（x13-R2、x19-T2、v4-T4、v5-T2、v14-T2）：套名不带引号进句子，自己那套（没起名、「我们家」「第 N 套」）叫「你家」——「对『我们家』来说」「已按『我们家』」读着怪
/** 套名里的括号备注（「王先生（客户）」）只是给自己分辨的，句子里不带（第九轮 DB，z11-T1；分享早已去掉，见 shareFam）。 */
const noNote = (n: string) => n.replace(/\s*[（(][^（）()]*[）)]\s*/g, '').trim() || n;
export const setWho = (j: Jia) => (j.single ? jiaNames(j)[0] : !j.name || autoName(j.name) || /^第\d+套$/.test(j.name) ? '我家' : noNote(j.name));
/** 选日子「已按你家的情况算」「你家大门朝北」里的「你家」（fix16 D-01）：替亲友开的一套写套名（「『姐姐家』」），自己那套（没起名、「我们家」「第 N 套」）仍叫「你家」。 */
export const famWho = (j: Jia) => (j.single ? jiaNames(j)[0] : !j.name || autoName(j.name) || /^第\d+套$/.test(j.name) ? '我家' : `「${noNote(j.name)}」`);
/** 分享里说按谁算（第五轮 E-02、E-03）：分享人的口吻、用这一套的名字——一个人是称呼或「我」，没起名的一家是「我家」，其余写套名（如「张哥家」）。 */
// 第二次回归 rH 新 4：一个人只用称呼或「我」（和分享里冲到谁、为谁办同一个叫法），不再用自己起的套名（「我自己」和「我」并列）
// 第八轮 S5（z11）：自己起的套名里的括号备注（「王先生（客户）」）只在 App 里用，分享出去去掉
export const shareFam = (j: Jia) => (j.single ? j.nanName?.trim() || '我' : autoName(j.name) ? '我家' : j.name!.replace(/\s*[（(][^（）()]*[）)]\s*/g, '').trim() || '我家');
/** 时刻规范成 HH:MM（第七轮 K19，k8 k18）：「9:30」「09:30:00」「9：30」都认；「9点」「25:00」等看不懂的给 undefined，按没填算。 */
export const normTime = (t?: string): string | undefined => {
  const m = t ? /^\s*([01]?\d|2[0-3])[:：]([0-5]\d)(?:[:：][0-5]\d)?\s*$/.exec(t) : null;
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : undefined;
};
/** 填了却看不懂的时刻（框下提示一句）。 */
export const badTime = (t?: string) => !!t?.trim() && !normTime(t);
/** 「我家」里的时刻存之前、读出来时都规范一遍：看不懂的去掉（旧数据里已存的「9点」读出也不出错）。 */
function fixTimes<T extends { time?: string; nvTime?: string }>(o: T): T {
  const r = { ...o };
  for (const k of ['time', 'nvTime'] as const) {
    if (r[k] === undefined) continue;
    const v = normTime(r[k]);
    if (v) r[k] = v;
    else delete r[k];
  }
  return r;
}
// fix16 D-02：旧版「再加一套」点「朋友」「客户」「子女」会把快捷身份预填成称呼（已婚叫「丈夫（客户）」、准备结婚叫「新郎（朋友）」）：读出、存时去掉这种预填
const preset = (j: Jia) => !j.nvName && ((j.nanName === j.name && (j.name === '朋友' || j.name === '客户')) || (j.nanName === '孩子' && j.name === '子女家'));
/** 像求助的称呼换回默认叫法，原话收进 said。没有这种称呼的原样返回。 */
function hushNames(j: Jia): Jia {
  const said = new Set(j.said);
  const ok = <T extends string | undefined>(n: string | undefined, plain: T) => (typeof n === 'string' && fieldHelp(n) ? (said.add(n), plain) : n) as T;
  const row = <T extends { name: string }>(xs: T[], plain: string) => xs.map((x) => (x && typeof x === 'object' ? { ...x, name: ok(x.name, plain) } : x));
  const out: Jia = { ...j, name: ok(j.name, undefined), nanName: ok(j.nanName, undefined), nvName: ok(j.nvName, undefined),
    ...(Array.isArray(j.kids) ? { kids: row(j.kids, '宝宝') } : {}), ...(Array.isArray(j.elders) ? { elders: row(j.elders, '长辈') } : {}), ...(Array.isArray(j.partners) ? { partners: row(j.partners, '合伙人') } : {}),
    ...(Array.isArray(j.places) ? { places: row(j.places, '另一处').map((p) => (p?.partner ? { ...p, partner: row([p.partner], '合伙人')[0] } : p)) } : {}) };
  return said.size > (j.said?.length ?? 0) ? { ...out, said: [...said] } : j;
}
export const cleanJia = (j1: Jia): Jia => {
  const j0 = hushNames(j1), { alias: _a, sx: _s, ...j } = preset(j0) ? { ...j0, nanName: undefined } : j0; // eslint-disable-line @typescript-eslint/no-unused-vars
  if (j.partners) j.partners = j.partners.filter((p) => Number(p?.year) >= 1901); // 旧资料里没填出生年的合伙人算不了属相，整页会打不开
  return fixTimes(j.kids ? { ...j, kids: kidNames(j.kids.map((k) => (k && typeof k === 'object' ? fixTimes(k) : k))) } : j);
};
/** 第八轮二 today#11（y1-B3、y3-B2）：两个以上没起称呼（或都叫「宝宝」）的孩子按排行叫「大宝」「二宝」……，不一律「宝宝」（摘要成「宝宝属羊、宝宝属羊」分不清）。 */
const KID_ORDER = ['大宝', '二宝', '三宝', '四宝', '五宝', '六宝'];
export function kidNames<K extends { name: string }>(kids: K[]): K[] {
  const blank = (k: K) => !k?.name?.trim() || k.name.trim() === '宝宝';
  if (kids.filter(blank).length < 2) return kids;
  const taken = new Set(kids.filter((k) => !blank(k)).map((k) => k.name.trim()));
  return kids.map((k, i) => { if (!blank(k)) return k; const name = [KID_ORDER[i], ...KID_ORDER].find((x) => x && !taken.has(x)) ?? `孩子${i + 1}`; taken.add(name); return { ...k, name }; });
}

/** 这一天是不是立春（时刻会影响属相，第四轮 B-56）：同一天早晚推出的生年不同就是。 */
export const isLichunDay = (birth?: string) => !!birth && yearGz(birth, '00:00') !== yearGz(birth, '23:59');
/** 生日挨着立春：看在哪里、几点出生，换成北京时间会换一个属相的（两头按时差最大的新西兰、夏威夷试；含立春当天）。盲审七 y28f-1 */
export const nearLichun = (birth?: string) => !!birth && yearGz(...toBeijing(birth, '00:00', 'Pacific/Auckland')) !== yearGz(...toBeijing(birth, '23:59', 'Pacific/Honolulu'));
export const NEAR_NOTE = '生日挨着立春：不在大陆出生的，填上时刻和出生地，属相可能不一样；在大陆出生的不用填。';
/** 立春当天出生的提醒（「我家」、合婚同一句，第七轮 C6）。 */
export const LICHUN_NOTE = (who: string) => `${who}的生日正好是立春那天：几点出生会影响属相，请填出生时刻（不填按当天就算新的一年）。`;

/** 生年干支（按立春分年）。 */
// 填了出生时刻按立春交节时刻分年，没填按立春当天（与出日课同一函数）
export const yearGz = birthGz;

/** 出生地时区（O-04②）：常见的几处，用 IANA 时区名，夏令时与历史时差都由系统时区库算。'' 是北京时间（不换算）。 */
export const TZ_OPTIONS: [string, string][] = [
  ['', '中国大陆（北京时间）'],
  ['Asia/Hong_Kong', '香港、澳门'],
  ['Asia/Taipei', '台湾'],
  // 第四轮 O-16：东马 1933 年起就是东八区，西马、新加坡 1982 年才改，之前慢半小时，分开选
  ['Asia/Singapore', '新加坡、马来西亚西马'],
  ['Asia/Kuching', '马来西亚东马（沙巴、砂拉越）'],
  ['Asia/Bangkok', '泰国、越南、印尼雅加达'],
  ['Asia/Tokyo', '日本、韩国'],
  ['Asia/Kolkata', '印度'],
  // 第五轮 O-07：中东、南非、澳洲西部
  ['Asia/Dubai', '阿联酋、阿曼'],
  ['Asia/Riyadh', '沙特、卡塔尔、科威特'],
  ['Africa/Johannesburg', '南非'],
  ['Europe/London', '英国、爱尔兰'],
  ['Europe/Paris', '法国、德国、意大利、荷兰等欧洲大陆'],
  ['America/Halifax', '加拿大大西洋省份'],
  ['America/New_York', '美国东部、加拿大多伦多'],
  ['America/Chicago', '美国中部、加拿大中部（温尼伯）'],
  ['America/Denver', '美国山地'],
  ['America/Los_Angeles', '美国西部、加拿大温哥华'],
  ['America/Anchorage', '阿拉斯加'],
  ['Pacific/Honolulu', '夏威夷'],
  ['America/Mexico_City', '墨西哥'],
  ['America/Bogota', '哥伦比亚、秘鲁'],
  ['America/Sao_Paulo', '巴西'],
  ['America/Argentina/Buenos_Aires', '阿根廷'],
  ['Australia/Perth', '澳洲珀斯'],
  ['Australia/Sydney', '澳洲悉尼、墨尔本'],
  ['Pacific/Auckland', '新西兰'],
];

/** 出生地的钟点 → 北京时间（UTC+8）的日期与时刻（O-04②）。没填时刻或时区、或认不出，原样返回。 */
export function toBeijing(date?: string, time?: string, tz?: string): [string | undefined, string | undefined] {
  if (!tz || !date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return [date, time];
  const wall = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(wall)) return [date, time];
  try {
    // 先按当地钟点猜一次，再按猜到的那一刻的时差校一次（跨夏令时也对）
    const utc = wall - offsetMin(wall - offsetMin(wall, tz) * 60000, tz) * 60000;
    const s = new Date(utc + 8 * 3600000).toISOString();
    return [s.slice(0, 10), s.slice(11, 16)];
  } catch {
    return [date, time]; // 系统不认这个时区：按北京时间
  }
}

/** 1986–1991 年夏天国内拨快一小时的那几个月（系统时区库里有）。 */
export const cnFast = (date?: string, time = '12:00') => !!date && date >= '1986' && date < '1992' && /^\d{4}-\d{2}-\d{2}$/.test(date) && offsetMin(Date.parse(`${date}T${time}:00Z`) - 9 * 3600000, 'Asia/Shanghai') === 540;

/** 某人（nv：妻子一方）的生日与时刻，已换成北京时间。 */
export const bjOf = (j: Jia, nv = false) => (nv ? toBeijing(j.nvBirth, j.nvTime, j.nvTz) : toBeijing(j.birth, j.time, j.tz));

/** 满月日（D-0019 追加确认「满三十天」）：从出生那天算起第 30 天，即生日加 29 天。 */
export function manyueDay(birth: string): string {
  const d = new Date(`${birth}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 29);
  return d.toISOString().slice(0, 10);
}
/** 宝宝的三个日子：满月（第 30 天）、百日（第 100 天）、周岁。今日页、提醒页同一份。 */
export function kidMarks(birth: string): [string, string][] {
  const d = new Date(`${birth}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 99);
  return [['满月', manyueDay(birth)], ['百日', d.toISOString().slice(0, 10)], ['周岁', `${Number(birth.slice(0, 4)) + 1}${birth.slice(4).replace('-02-29', '-02-28')}`]];
}
const halfYear = (birth: string) => { const d = new Date(`${birth}T12:00:00Z`), day = d.getUTCDate(); d.setUTCMonth(d.getUTCMonth() + 6); if (d.getUTCDate() !== day) d.setUTCDate(0); return d.toISOString().slice(0, 10); };
/** 宝宝的事从多大起才推荐：[哪天, 那天叫什么]。断奶、学坐、穿耳洞是照顾孩子的常理（盲审 t13m：第 26 天推断奶），不是书上的吉凶，等级不动。 */
export function kidSince(ev: EventId | 'all', birth: string): [string, string] | undefined {
  const [man, bai, zhou] = kidMarks(birth);
  if (ev === 'manyue' || ev === 'titai' || ev === 'titou') return [man[1], '满月'];
  return ev === 'bairi' ? [bai[1], '百日'] : ev === 'duanru' ? [zhou[1], '周岁'] : ev === 'zuolan' || ev === 'chuaner' ? [halfYear(birth), '半岁'] : undefined;
}
/** 同一天生的（双胞胎）并在一起说：名字用「、」连。 */
export const twinsOne = <T extends { name?: string; birth: string }>(kids: T[]): (T & { name: string })[] => kids.filter((k, i) => kids.findIndex((v) => v.birth === k.birth) === i).map((k) => ({ ...k, name: kids.filter((v) => v.birth === k.birth).map((v) => v.name?.trim() || '宝宝').filter((n, i, all) => all.indexOf(n) === i).join('、') }));
/** 今天和往后、家里宝宝的这三个日子（p40-7、p15-N2）。 */
export const kidDays = (j: Jia, today: string) => twinsOne(bornKids(j, today).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today)).flatMap((k) => kidMarks(k.birth).filter(([, d]) => d >= today).map(([n, date]) => ({ name: `${k.name}${n}`, date }))).sort((a, b) => a.date.localeCompare(b.date));

/**
 * 改身份时把本人那一行挪到对的位置（第七轮 C2，x13、x5）：一个人选了「女」、填了自己的生日（称呼、时刻、出生地），
 * 再点「已婚／准备结婚」，挪进妻子／新娘那一行（原来留在丈夫那行、「女」那行消失，所有结论按「丈夫」算）；
 * 反过来只填了妻子一方的改回「一个人」，挪回本人那一行并记成「女」。
 */
export function moveForWho(d: Jia, wed: boolean): Jia {
  if (wed && d.sex === '女' && !d.nvBirth) return { ...d, sex: undefined, birth: undefined, time: undefined, tz: undefined, bd: undefined, nanName: undefined, nvBirth: d.birth, nvTime: d.time, nvTz: d.tz, nvBd: d.bd, nvName: d.nvName ?? d.nanName };
  if (!wed && !d.birth && d.nvBirth) return { ...d, sex: '女', birth: d.nvBirth, time: d.nvTime, tz: d.nvTz, bd: d.nvBd, nanName: d.nvName, nvBirth: undefined, nvTime: undefined, nvTz: undefined, nvBd: undefined, nvName: undefined, lead: undefined };
  return d;
}
/** 两个人的资料对调（第十一轮 r37-2：先按「你」填了生日，再说自己是妻子）。 */
export const swapSides = (d: Jia): Jia => ({ ...d, ...(d.lead ? { lead: d.lead === '妻子' ? '丈夫' as const : '妻子' as const } : {}), birth: d.nvBirth, time: d.nvTime, tz: d.nvTz, bd: d.nvBd, nanName: d.nvName, nvBirth: d.birth, nvTime: d.time, nvTz: d.tz, nvBd: d.bd, nvName: d.nanName });
/** 生了：把记着预产期 due 的那个孩子（双胞胎同一天的一起）换成真实生日，去掉「家有孕妇」；没填过预产期的添一个（30 天验收 L05-1、L05-7）。 */
export function bornOn(j: Jia, due: string | undefined, birth: string): Jia {
  const kids = j.kids ?? [];
  const has = !!due && kids.some((k) => k.birth === due);
  return { ...j, pregnant: undefined, kids: has ? kids.map((k) => (k.birth === due ? { ...k, birth } : k)) : [...kids, { name: '', birth }] };
}
/** 不再提：预产期和「家有孕妇」一起收走，不当成到日子就出生（盲审六 x56m-1、2）。 */
export function noDue(j: Jia, due: string): Jia {
  const kids = (j.kids ?? []).filter((k) => k.birth !== due);
  return { ...j, pregnant: undefined, kids: kids.length ? kids : undefined };
}
/** 两个人怎么称呼：[丈夫一方, 妻子一方]。一个人就是「你」。 */
export function jiaNames(j: Jia): [string, string] {
  if (j.sx) return [j.sx.who, j.sx.who];
  if (j.single) { const me = j.nanName?.trim() || j.alias || '你'; return [me, me]; }
  const [a, b] = j.engaged ? ['新郎', '新娘'] : ['丈夫', '妻子'];
  const al = j.alias && oneSide(j) ? j.alias : ''; // 只填了一方的客户那套（withAlias）
  const n: [string, string] = [j.nanName?.trim() || (al && j.birth ? al : a), j.nvName?.trim() || (al && j.nvBirth ? al : b)];
  // D-0037 Q12②：勾了「拿手机的是我」的那一位叫「你」（今日页、选日子；分享各处已把「你」换成「我」）
  if (j.self) n[j.self === '男' ? 0 : 1] = '你';
  else if (j.yet) return ['你', j.nvName?.trim() || '另一半'];
  return n;
}
/** 不按「拿手机的是我」换成「你」的称呼（日课单给别人看，D-0037 Q12②）。 */
export const realNames = (j: Jia): [string, string] => jiaNames({ ...j, self: undefined, yet: undefined });
/**
 * 这天冲到家里谁（第四轮 H-02：「按我们家」一行冲到家里人却不点名）：生年地支与日冲的地支相同即冲，生年干支相同是「正冲」。
 * 孩子只算已经出生的（还没出生的看胎神，H-29）。today：今天（YYYY-MM-DD）。
 */
/** 第六轮 D-0023 第 13 点（A-21）：正冲只指天克地冲（地支相冲、天干相克，与选日子「我家」口径 server/xiangzhu.ts 同）；dayGz 不给时按旧口径（生年干支等于冲的干支）。 */
export function chongFamily(j: Jia, chongGz: string, today: string, dayGz?: string): { name: string; zheng: boolean; gz: string }[] {
  return familyGz(j, today).filter(([, gz]) => gz[1] === chongGz[1]).map(([name, gz]) => ({ name, gz, zheng: dayGz ? tkdc(dayGz, gz) : gz === chongGz }));
}
const WX_GAN: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const KE_WX: Record<string, string> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
/** 天克地冲：日支冲生年支，日干与生年干相克（哪边克哪边都算；与 server/xiangzhu.ts ganKe 同）。 */
export const tkdc = (dayGz: string, gz: string) => (ZHI.indexOf(dayGz[1]) + 6) % 12 === ZHI.indexOf(gz[1]) && (KE_WX[WX_GAN[dayGz[0]]] === WX_GAN[gz[0]] || KE_WX[WX_GAN[gz[0]]] === WX_GAN[dayGz[0]]);
/** 出生年按公历年数推干支（长辈只填年，D-0021 第 23 点）。shortcut: 立春前出生的会差一年，只用来提醒冲不冲；要准得填生日。 */
export const gzOfYear = (y: number) => '甲乙丙丁戊己庚辛壬癸'[(((y - 4) % 10) + 10) % 10] + '子丑寅卯辰巳午未申酉戌亥'[(((y - 4) % 12) + 12) % 12];
/** 长辈的公历生日：出生年（农历）、月、日都填了才有。 */
export const elderBorn = (e: NonNullable<Jia['elders']>[number]): string => {
  const [m, d] = (e.lunar ?? '').split('-').map(Number);
  return e.year >= 1901 && e.year <= 2100 && m && d ? lunarToSolar(e.year, e.run && monthDays(e.year, -m) ? -m : m, d) : '';
};
/** 长辈算哪一年的属相：填全了的按立春分年，和夫妻、孩子一处算（盲审五 w13m-Z1）；只填年的照那一年。 */
export const elderYear = (e: NonNullable<Jia['elders']>[number]): number => { const b = elderBorn(e); return b ? lichunYear(b) : e.year; };
/** 家里填了出生年的人：[称呼, 生年干支]。大人、已出生的孩子、长辈（只填年）。 */
export function familyGz(j: Jia, today: string): [string, string][] {
  const [a, b] = jiaNames(j);
  const ppl: [string, string | undefined][] = [
    [a, j.sx ? `·${j.sx.z}` /* 只知道属相，天干空着：冲得出，天克算不出 */ : yearGz(...bjOf(j))],
    ...(j.single ? [] : [[b, yearGz(...bjOf(j, true))] as [string, string | undefined]]),
    ...bornKids(j, today).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today).map((k): [string, string | undefined] => [k.name || '孩子', yearGz(k.birth, k.time)]),
    ...(j.elders ?? []).filter((e) => e.year >= 1901).map((e): [string, string] => [elderName(e, j.elders!), gzOfYear(elderYear(e))]),
  ];
  return ppl.filter((p): p is [string, string] => !!p[1]);
}
/** 长辈的叫法（fix16 D-03）：不填称呼的存成「长辈」；有两位以上都没起称呼的，按出生年分开叫「1966年生的长辈」，不一句里两个「长辈」。 */
export const elderName = (e: { name: string; year: number }, all: { name: string; year: number }[]) =>
  (e.name?.trim() || '长辈') === '长辈' && all.filter((x) => (x.name?.trim() || '长辈') === '长辈').length > 1 && e.year ? `${e.year}年生的长辈` : e.name?.trim() || '长辈';
/** 合伙人的叫法：没起称呼的存成「合伙人」，不写成「合伙人合伙人」（第二次回归 rB 新发现 5）。 */
export const partnerLabel = (name: string) => (!name ? '合伙人' : name === '你' || name.startsWith('合伙人') ? name : `合伙人${name}`);
/**
 * 合伙人另存成一套资料的（套名写着「合伙」「股东」，第十一轮 r20-2）：看自己这套时照合伙人提醒；切到合伙人那套时，提醒的是「你」。
 * 原来两套各看各的，同一天一套「很好」、一套「凶」，没人说一声。
 */
const PARTNER_SET = /合伙|股东/;
function partnerSets(j: Jia): { name: string; gz: string }[] {
  const s = loadStore(), theirs = PARTNER_SET.test(j.name ?? '');
  return s.sets.flatMap((x, i) => {
    const gz = x.name === j.name ? undefined : yearGz(...bjOf(x));
    return gz && (theirs ? i === 0 : PARTNER_SET.test(x.name ?? '')) ? [{ name: theirs ? '你' : x.name!, gz }] : [];
  });
}
/** 「我家」里填的合伙人：店铺里填的那位在前，单独填的在后；同一个人（同年生，同名或有一处没写称呼）只算一次。选日子提醒、日课单带入同一份。 */
export function matesOf(j: Jia): { name: string; gz: string }[] {
  const put = (xs: { name: string; year: number }[]) => xs.filter((p) => p.year >= 1901).map((p) => ({ name: p.name || '合伙人', gz: gzOfYear(p.year) }));
  const shop = put((j.places ?? []).filter((p) => p.shop && p.partner).map((p) => p.partner!)), own = put(j.partners ?? []);
  const same = (a: { name: string; gz: string }, b: { name: string; gz: string }) => a.gz === b.gz && (a.name === b.name || a.name === '合伙人' || b.name === '合伙人');
  return [...shop.map((s) => (s.name === '合伙人' && own.find((o) => same(s, o))) || s), ...own.filter((o) => !shop.some((s) => same(s, o)))]
    .filter((x, i, a) => a.findIndex((y) => y.name === x.name && y.gz === x.gz) === i);
}
/** 开业、签约这天冲到哪位合伙人（D-0022 第 26 点）：店铺填了合伙人出生年的；place 选了某家店铺就只看那一家。只提醒，不改等级。 */
/** gz：合伙人自己的生年干支（第七轮 C3，x14：正冲那句要写他自己的，不是当天冲的干支）。 */
export function chongPartners(j: Jia, chongGz: string, place = '', dayGz?: string): { name: string; zheng: boolean; gz: string }[] {
  const own = matesOf(place ? { ...j, places: j.places?.filter((p) => p.name === place) } : j);
  // 单独填的和「我家」里那一套是同一个人的，只说一次
  return [...own, ...partnerSets(j).filter((x) => !own.some((o) => o.name === x.name && o.gz === x.gz))]
    .filter((x) => x.gz[1] === chongGz[1])
    .map((x) => ({ name: x.name, gz: x.gz, zheng: dayGz ? tkdc(dayGz, x.gz) : x.gz === chongGz }));
}
/** 要看合伙人的事（D-0039）：签约没选店铺的、动工的，不看店铺那位，只看单独填的几位（fix16 B1-08）。 */
export const PARTNER_EV = new Set<string>(['kaiye', 'qiyue', 'dongtu']);
export const partnersHit = (j: Jia, ev: string | undefined, place: string | undefined, chongGz: string, dayGz?: string) =>
  !ev || !PARTNER_EV.has(ev) ? [] : chongPartners(ev === 'kaiye' || (ev === 'qiyue' && place) ? j : { ...j, places: undefined }, chongGz, place, dayGz);
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
/**
 * 今年犯太岁的家里人（D-0022 第 36 点，H-32）：生年地支与太岁（年支，立春分年）相同是值太岁（本命年），相冲是冲太岁；
 * 冲太岁与选日子「太岁冲本命」同一口径（server/xiangzhu.ts）。yearZhi：这一年的年支。
 */
export function fanTaisui(j: Jia, yearZhi: string, today: string): { name: string; zhi: string; kind: '值' | '冲' }[] {
  // 第六轮 D-0023 第 8 点（H-24）：今年出生的孩子不提本命年（出生这一年就是本命年）
  const born = new Set(bornKids(j, today).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today && Date.parse(today) - Date.parse(k.birth) < 400 * 864e5 && yearGz(k.birth, k.time)?.[1] === yearZhi).map((k) => k.name || '孩子'));
  return familyGz(j, today)
    .filter(([name, gz]) => !(born.has(name) && gz[1] === yearZhi))
    .map(([name, gz]) => ({ name, zhi: gz[1], kind: gz[1] === yearZhi ? ('值' as const) : (ZHI.indexOf(gz[1]) + 6) % 12 === ZHI.indexOf(yearZhi) ? ('冲' as const) : null }))
    .filter((x): x is { name: string; zhi: string; kind: '值' | '冲' } => !!x.kind);
}
/**
 * 民间另说的刑、害、破太岁（第六轮 D-0023 第 8 点，H-04）：值、冲以外，生年地支与太岁相刑、相害、相破的，只作一行轻提醒。
 * 2026 午年：害丑、破卯（刑午即值太岁，不另提）；2027 未年：刑丑戌、害子、破戌。
 */
export function taisuiLight(j: Jia, yearZhi: string, today: string): { name: string; zhi: string; kind: string }[] {
  const heavy = new Set(fanTaisui(j, yearZhi, today).map((x) => x.name));
  return familyGz(j, today)
    .filter(([name, gz]) => !heavy.has(name) && gz[1] !== yearZhi)
    .map(([name, gz]) => ({ name, zhi: gz[1], kind: [SHU_XING[yearZhi]?.includes(gz[1]) && '刑', SHU_HAI[yearZhi] === gz[1] && '害', SHU_PO[yearZhi] === gz[1] && '破'].filter(Boolean).join('、') }))
    .filter((x) => x.kind);
}
/** 预产期过了、还没说生了的那个孩子（时刻、男女都没填，六周以内）：不当已出生，不数第几天（盲审 s12）。 */
export const overdue = <T extends { birth: string; time?: string; sex?: string }>(j: { pregnant?: boolean; kids?: T[] }, today = ymd(new Date())): T | undefined => (j.pregnant ? (j.kids ?? []).find((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today && !k.time && !k.sex && Date.parse(today) - Date.parse(k.birth) <= 42 * 864e5) : undefined);
/** 去掉上面那个还没生的（双胞胎同一个预产期，一起去掉）。 */
/** 那天还没满月的孩子：冲着他也照常带，不标「正冲」吓人。 */
export const newborns = (jia: Jia, d: string) => new Set(bornKids(jia).filter((k) => k.birth <= d && d < manyueDay(k.birth)).map((k) => k.name || '孩子'));
export const bornKids = (j: Jia, today?: string) => { const w = overdue(j, today); return (j.kids ?? []).filter((k) => !w || k.birth !== w.birth); };
/** 还没出生：日子没到，或过了预产期还没说生了。日子都是按预产期估的，各页都问它，不各自拿生日和今天比（盲审 t12m）。 */
export const unborn = (j: Jia, k: { birth: string }, today: string) => k.birth > today || (!!k.birth && k.birth === overdue(j, today)?.birth);
/** 过了预产期还没生的那句：过一周起说去医院（盲审 t12m：过了 23 天还说「常有的事」）。 */
export const lateSay = (days: number) => (days >= 7 ? `满 ${40 + Math.floor(days / 7)} 周了，该去医院让医生安排，还没去的今天就联系。` : '按医院约的时间去检查就好。');
/** 「我家」的预产期：还没出生的孩子里最早的那个生日（today 以后）；没填为空。 */
export const jiaDue = (j: Pick<Jia, 'kids'>, today = ymd(new Date())) => (j.kids ?? []).map((k) => k.birth).filter((b) => /^\d{4}-\d{2}-\d{2}$/.test(b) && b > today).sort()[0];
/** 家里有孕妇：「我家」勾了「家有孕妇」才算（D-0021 第 23 点：勾了才显示胎神；第四轮按预产期推的不再用）。 */
/** date：看的那一天——过了预产期（宝宝按期已出生）不再按孕妇提醒、排序（第八轮 R4-2，taishen.ts pregnantOn）；不给只看勾没勾。 */
/** 勾着「家有孕妇」，可孩子已经按预产期算作出生了（半年内）：不再又说胎神、又数宝宝第几天（盲审六 x18m-6）。shortcut: 生完半年内又怀上、没填新预产期的也收起，填了预产期就照说。 */
const since = (j: Jia, today = ymd(new Date())) => !jiaDue(j) && !overdue(j) && (j.kids ?? []).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= today && Date.parse(today) - Date.parse(k.birth) < 183 * 864e5);
export const expecting = (j: Jia, date?: string) => (date ? pregnantOn(!!j.pregnant && !since(j), date, jiaDue(j)) : !!j.pregnant);
/**
 * 第九轮回归（k21-B1、z10-B2）：填了「我家」、到这天家里还没有出生的孩子（没孩子，或孩子还没生）——
 * 今日页宜栏、总评、分享不列满月酒、百日宴这些宝宝的事（通用宜忌照旧；选日子里那几件照常能查）。
 */
export const noBabyYet = (j: Jia, date: string) => !!zhuFor(j) && !bornKids(j).some((k) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth) && k.birth <= date);
/** 填了宝宝的生日、到这天还没满月（没到百日、周岁、半岁）：宜栏不列满月酒、剃胎头（百日宴、断奶、学坐），选日子那几页正说着「没满月，这天不办」（盲审二 s02f-7、s13m-6）。 */
export const kidTooEarly = (j: Jia, date: string, label: string) => { const ev: EventId | undefined = /^(满月酒|剃胎头)/.test(label) ? 'manyue' : /^百日/.test(label) ? 'bairi' : /断奶/.test(label) ? 'duanru' : /学坐/.test(label) ? 'zuolan' : undefined, ok = (k: { birth: string }) => /^\d{4}-\d{2}-\d{2}$/.test(k.birth); return !!ev && !!j.kids?.some(ok) && !bornKids(j).some((k) => ok(k) && kidSince(ev, k.birth)![0] <= date); };
/** 两个人只填了一个人的生日（D-0021 第 23 点）：只按已知的一方算，页面标明「只按一方算」。 */
export const oneSide = (j: Jia) => !j.single && !!j.birth !== !!j.nvBirth;
/** 以妻子为主（B-12）。 */
export const wifeLead = (j: Jia) => !j.single && j.lead === '妻子';
/** 主事人的生日；主事人没填、另一方填了的，按另一方（D-0021 第 23 点：只按已知一方算）。 */
export const leadBirth = (j: Jia) => (wifeLead(j) ? j.nvBirth || j.birth : j.birth || (j.single ? undefined : j.nvBirth));
/** 拿手机的是哪一位（0 丈夫或自己，1 妻子）：选过「我是哪一位」又填了生日的按他本人，没选的按主事人。「今天对你」、每天那条都说他。 */
export const meSide = (j: Jia): 0 | 1 => (j.self === '女' && j.nvBirth ? 1 : j.self === '男' && j.birth ? 0 : leadBirth(j) === j.nvBirth && !j.single && (wifeLead(j) || !j.birth) ? 1 : 0);
/** 两个人的生日都填了、没说自己是哪一方的：先问一句，不拿新郎当本人（N25-4）。 */
export const askSide = (j: Jia) => !j.single && !j.self && !j.yet && !j.none && !!j.nvBirth && (!!j.birth || !!j.pregnant) /* 只填了孕妇生日的也问：拿手机的是她还是他（r40-新6） */;
/** 办婚事的是他们自己时，拿手机的是新郎（男）还是新娘（女）；已婚的那套多半在替别人看，不拿来认。 */
export const wedSide = (j: Jia): '男' | '女' | undefined => (j.single ? j.sex : j.engaged ? j.self : undefined);
/**
 * 这个生日的生年干支：是「我家」里谁的，就按那个人填的出生时刻（大人还有出生地时区）算；不是家里人的按当天算。
 * 立春当天、交节前出生又填了时刻的，选日子按时刻算属兔，今天对你、顺不顺、孩子那几处原来不带时刻说属龙（第三十批第 3 组）。
 * shortcut: 两口子同一天生、时刻分在交节两边的认成丈夫那一位；要分开得让调用的地方传是谁。
 */
export const gzFor = (j: Jia, birth?: string) => (birth && birth === j.birth ? yearGz(...bjOf(j)) : birth && birth === j.nvBirth ? yearGz(...bjOf(j, true)) : yearGz(birth, (j.kids ?? []).find((k) => k.birth === birth)?.time));
export type Someone = { birth: string; time?: string; tz?: string; sex?: '男' | '女' | '' };
/** 把推算里手填的自己的生日放进「我家」；只是算一算、还没存的（每月一条）也照这个样子。 */
export const putBirth = (jia: Jia, p: Someone): Jia => {
  const single = jia.single ?? !(jia.kids?.length || jia.engaged);
  const got = { time: p.time || undefined, tz: p.tz || undefined };
  return !single && p.sex === '女' ? { ...jia, nvBirth: p.birth, nvTime: got.time, nvTz: got.tz } : { ...jia, single, birth: p.birth, ...got, ...(single && p.sex ? { sex: p.sex } : {}) };
};
export const meBirth = (j: Jia) => (askSide(j) ? undefined : (meSide(j) ? j.nvBirth : j.birth) || leadBirth(j));

/** 按事选日要用的是否已填（D-0021 第 21 点起没填也能先看通用结论，这里只决定要不要提示「填了更准」）。house：这件事要不要看房子；只看人的事传 false，只要生日。 */
export const jiaReady = (j: Jia, house = true) => !!leadBirth(j) && (!house || !!j.shan || !!j.noHouse);

/** 生年干支：gz 丈夫一方（单身是自己），nv 妻子一方（单身女性也当女命用）。不管以谁为主，这里不换位。 */
export const zhuOf = (j: Jia): Zhu | undefined => {
  const own = yearGz(...bjOf(j));
  const z: Zhu = { gz: own, nv: j.single ? (j.sex === '女' ? own : undefined) : yearGz(...bjOf(j, true)), shan: j.shan || undefined, ...(j.single ? { one: '1' as const } : {}) };
  return z.gz || z.nv || z.shan ? z : undefined;
};

/** 以女命为主的事（与 server/xiangzhu.ts NV_MING 同）：本来就以妻子为主，「以谁为主」不影响。 */
const NV_EVENTS = new Set<string>(['anchuang', 'anzao']);

/**
 * 按事选日、今日宜忌发给服务器的「我家」。以妻子为主（B-12）时主事人（gz）换成妻子、丈夫退到另一方（nv）；
 * 安床、安灶本来就以女主人为主，不换。who：两格各是谁，只给页面称呼用（服务器只收 gz、nv、shan、fen）。
 * shortcut: 今日宜忌一次算全部事（不传 event），以妻子为主时安床、安灶两项也按换位算；要精确得让服务器按事换位。
 */
export function zhuFor(j: Jia, event?: string): Zhu | undefined {
  const z = zhuOf(j);
  if (!z) return undefined;
  const [a, b] = jiaNames(j);
  // 主事人没填生日、另一方填了：按另一方算（D-0021 第 23 点）
  const wife = !!z.nv && !j.single && (wifeLead(j) || !z.gz);
  // her：女命那一格是谁，不跟着「以谁为主」换（第六轮 B-15、C-05：六十女写成新郎的名字）
  const her = j.single ? (j.sex === '女' ? a : undefined) : b;
  return wife && !NV_EVENTS.has(event ?? '') ? { ...z, gz: z.nv, nv: z.gz, who: [b, a], her } : { ...z, who: [a, b], her };
}

/** 这件事要不要问大门朝向（B-09）：营造各工序、搬家入宅、安床、安灶（与 server/xiangzhu.ts 山重＋MING_SHAN 同，tests 对照）。只看人的事只要生日。 */
const HOUSE_EVENTS = new Set<string>(['dongtu', 'xiuzao', 'shangliang', 'anmen', 'gaiwu', 'pingji', 'zhuqiang', 'jiama', 'dingsang', 'shuzhu', 'kaigou', 'chuanjing', 'zuoce', 'xiuchu', 'chaiwu', 'nibi', 'caihua', 'xietu', 'cangku', 'banjia', 'anchuang', 'anzao']);
// 室内装修只看日子，不问大门朝向（1.25.0，D-0021 第 13 点）
export const needsHouse = (event: string) => !NO_SHAN.has(event as EventId) && HOUSE_EVENTS.has(event === 'all' ? event : ruleOf(event as EventId));

// ---------------------------------------------------------------- 多套资料（B-11）

export interface JiaStore {
  cur: number;
  sets: Jia[];
}
const EMPTY: JiaStore = { cur: 0, sets: [] };

/** D-0024 第 25 点：原来全站一个「改按北京时间」开关（huangli.where）的值记到当前这一套（这一套还没记过的）；别的套没记过的仍照全站开关。 */
const whereMoved = (s: JiaStore): JiaStore => {
  let g: string | null = null;
  try { g = localStorage.getItem('huangli.where'); } catch { /* 读不到不迁 */ }
  const j = s.sets[s.cur];
  return g === 'cn' && j && !j.where ? { ...s, sets: s.sets.map((x, i) => (i === s.cur ? { ...x, where: 'cn' } : x)) } : s;
};
/** 从本机读出；没有新版就把旧版单套原样当第一套（不改旧数据）。 */
export function loadStore(): JiaStore {
  try {
    const raw = localStorage.getItem(KEY2);
    if (raw) {
      const s = JSON.parse(raw) as JiaStore;
      if (Array.isArray(s?.sets)) {
        // fix16 D-26：没有名字的一套（旧数据、导入的）补上「我」「我们家」「第 N 套」，切换按钮不成空框
        const sets = s.sets.filter((x) => x && typeof x === 'object').slice(0, MAX_SETS).map(cleanJia).map((x, i) => (x.name?.trim() === OLD_FIRST ? { ...x, name: FIRST_NAME } : x.name?.trim() ? x : { ...x, name: i ? `第${i + 1}套` : x.single ? SINGLE_NAME : FIRST_NAME }))
          // 第八轮二 today#12：以前存下的「第4套」（一个人、没起名）读出来也换成称呼、「我」或「1995年生的她」
          .reduce<Jia[]>((acc, x, i, all) => [...acc, x.single && /^第\d+套$/.test(x.name ?? '') ? { ...x, name: singleSetName(x, [...acc, ...all.slice(i + 1)], x.name!) } : x], []);
        return whereMoved({ cur: Math.min(Math.max(0, Number(s.cur) || 0), Math.max(0, sets.length - 1)), sets });
      }
    }
  } catch {
    /* 新版坏了：退回旧版 */
  }
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || '{}') as Jia;
    return old && typeof old === 'object' && Object.keys(old).length ? whereMoved({ cur: 0, sets: [cleanJia({ ...old, name: old.name || FIRST_NAME })] }) : EMPTY;
  } catch {
    return EMPTY;
  }
}

/**
 * 新加的一套按手机所在地的钟点（D-0025 第 21 点）：记成 local，不再跟全站开关；已有的套不变。
 * 第一套（还没有我家）照原来全站开关的选择（用户在没填我家时自己点过「按北京时间」）。
 */
const newWhere = (i: number): 'cn' | 'local' => {
  let g: string | null = null;
  try { g = localStorage.getItem('huangli.where'); } catch { /* 读不到按当地 */ }
  return i === 0 && g === 'cn' ? 'cn' : 'local';
};
/** 存当前这一套（还没有就新建）；name 空着按原名或「我们家」「第 N 套」；第一套没自己起名的，一个人叫「我」（第四轮 B-02）。 */
export function putJia(s: JiaStore, j0: Jia): JiaStore {
  const j = hushNames(j0);
  const sets = [...s.sets];
  const i = sets[s.cur] ? s.cur : sets.length;
  const typed = j.name?.trim();
  const name = (i === 0 && autoName(typed || sets[i]?.name)) ? (j.single ? SINGLE_NAME : FIRST_NAME) : typed || sets[i]?.name || `第${i + 1}套`;
  sets[i] = cleanJia({ ...j, where: j.where ?? sets[i]?.where ?? newWhere(i), name: j.single && /^第\d+套$/.test(name) ? singleSetName(j, sets.filter((_, k) => k !== i), name) : name });
  return { cur: i, sets };
}
/**
 * 第八轮二 today#12（y3-RB5）：没起名的一个人那套不叫「第4套」——有称呼用称呼，没有就按出生年叫「1995年生的她」。
 * 不叫「我」：第一套才是替自己看的（isSelfSet），后加的一个人多是替亲友看，叫「我」会被当成本人、称「你」。
 */
const singleSetName = (j: Jia, others: Jia[], fallback: string) => {
  const name = j.nanName?.trim() || (j.birth ? `${Number(j.birth.slice(0, 4))}年生的${j.sex === '女' ? '她' : j.sex === '男' ? '他' : '那位'}` : fallback);
  return others.some((x) => x.name === name) ? fallback : name;
};
/** 再加一套（空的，切到它）；满 MAX_SETS 套不加。 */
export const addSet = (s: JiaStore): JiaStore => (s.sets.length >= MAX_SETS ? s : { cur: s.sets.length, sets: [...s.sets, { name: `第${s.sets.length + 1}套` }] });
/** 删去第 i 套；删的是当前这套就回到第一套。 */
export const dropSet = (s: JiaStore, i: number): JiaStore => {
  const sets = s.sets.filter((_, k) => k !== i);
  return { cur: s.cur === i ? 0 : s.cur > i ? s.cur - 1 : s.cur, sets };
};
export const pickSet = (s: JiaStore, i: number): JiaStore => (s.sets[i] ? { ...s, cur: i } : s);
/** 第 i 套是不是替自己看的（第七轮 N1，x7 y4）：第一套；或一个人的那套、叫「我」或生日和第一套的本人一样。 */
export const isSelfSet = (s: JiaStore, i: number): boolean => {
  const x = s.sets[i], first = s.sets[0];
  return i === 0 || (!!x?.single && (x.name === SINGLE_NAME || (!!x.birth && (x.birth === first?.birth || x.birth === first?.nvBirth))));
};

// ---------------------------------------------------------------- 换手机：导出、导入（fix16 D-13，x20）

/** 导出全部几套（存成本机文件，不上传；同日课单「导出全部委托」）。 */
/** extra：丧事页填的过世的人生日（huangli.wang）、坟的坐山（huangli.fen）也一起导出（第八轮二 today#10，x20-B5：换手机后要重填）。 */
/** said：像求助的原话，自己勾了才带（keep.ts）。 */
export const exportJia = (s: JiaStore, extra: { wang?: string | null; fen?: string | null; said?: boolean } = {}) => JSON.stringify({ app: 'huangli', kind: 'jia', v: 2, cur: s.cur, sets: s.sets.map(cleanJia).map((x) => (extra.said ? x : { ...x, said: undefined })), ...(extra.wang ? { wang: extra.wang } : {}), ...(extra.fen ? { fen: extra.fen } : {}) }, null, 1);
// Date.parse 会把某些不存在的日期进位到下个月，需用 ISO 日历日再核对一次。
function backupDay(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '1901-01-01' || v > '2100-12-31') return;
  const date = new Date(`${v}T00:00:00Z`);
  if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === v) return v;
}

/** 导入的文件来自外部：逐项按类型收，认不出的字段丢掉（不让坏数据进本机、推生年时出错）。 */
export function sanitizeJia(x: unknown): Jia | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const str = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? [...v.trim()].slice(0, n).join('') /* 按字数截，表情不截成半个（半个的存账号、放进网址都会出错） */ : undefined);
  const day = backupDay;
  const tz = (v: unknown) => (typeof v === 'string' && TZ_OPTIONS.some(([k]) => k === v) ? v : undefined);
  const shan = (v: unknown) => (typeof v === 'string' && (SHAN_RING as readonly string[]).includes(v) ? v : undefined);
  const yes = (v: unknown) => (v === true ? true : undefined);
  const bd = (v: unknown): Bd | undefined => (v === '公历' || v === '农历' ? v : undefined);
  const year = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 1901 && v <= 2100 ? v : 0);
  const arr = (v: unknown) => (Array.isArray(v) ? v.filter((y): y is Record<string, unknown> => !!y && typeof y === 'object') : []);
  const places = arr(o.places).slice(0, 3).map((p) => {
    const pt = p.partner && typeof p.partner === 'object' ? (p.partner as Record<string, unknown>) : null;
    return { name: str(p.name, 12) ?? '', shan: shan(p.shan) ?? '', shop: yes(p.shop), newHome: yes(p.newHome), partner: pt && year(pt.year) ? { name: str(pt.name, 8) ?? '合伙人', year: year(pt.year) } : undefined };
  }).filter((p) => p.name && p.shan && p.name !== '家');
  const kids = arr(o.kids).slice(0, 6).map((k) => ({ name: str(k.name, 8) ?? '宝宝', birth: day(k.birth) ?? '', sex: k.sex === '男' || k.sex === '女' ? (k.sex as '男' | '女') : undefined, time: str(k.time, 8), bd: bd(k.bd) })).filter((k) => k.birth);
  const elders = arr(o.elders).slice(0, MAX_ELDERS).map((e) => ({ name: str(e.name, 8) ?? '长辈', year: year(e.year), lunar: typeof e.lunar === 'string' && /^([1-9]|1[0-2])-([1-9]|[12]\d|30)$/.test(e.lunar) ? e.lunar : undefined, ...(yes(e.run) ? { run: true } : {}) })).filter((e) => e.year || e.lunar);
  const partners = arr(o.partners).slice(0, 3).map((p) => ({ name: str(p.name, 8) ?? '合伙人', year: year(p.year) })).filter((p) => p.year);
  const j: Jia = {
    ...(partners.length ? { partners } : {}),
    name: str(o.name, 12), birth: day(o.birth), time: str(o.time, 8), tz: tz(o.tz), nvBirth: day(o.nvBirth), nvTime: str(o.nvTime, 8), nvTz: tz(o.nvTz), bd: bd(o.bd), nvBd: bd(o.nvBd),
    single: yes(o.single), engaged: yes(o.engaged), nanName: str(o.nanName, 10), nvName: str(o.nvName, 10),
    self: o.single !== true && (o.self === '男' || o.self === '女') ? o.self : undefined, yet: o.single !== true && !o.self ? yes(o.yet) : undefined, none: o.single !== true && !o.self ? yes(o.none) : undefined,
    lead: o.lead === '妻子' || o.lead === '丈夫' ? o.lead : undefined, sex: o.sex === '男' || o.sex === '女' ? o.sex : undefined,
    shan: shan(o.shan), noHouse: yes(o.noHouse), places: places.length ? places : undefined, kids: kids.length ? kids : undefined, elders: elders.length ? elders : undefined,
    said: Array.isArray(o.said) ? o.said.filter((x) => typeof x === 'string').slice(0, 20) : undefined, pregnant: yes(o.pregnant), noWengGu: yes(o.noWengGu), noFumu: yes(o.noFumu), where: o.where === 'cn' || o.where === 'local' || (typeof o.where === 'string' && validZone(o.where)) ? o.where : undefined,
  };
  const out = cleanJia(JSON.parse(JSON.stringify(j)) as Jia);
  return Object.keys(out).some((k) => k !== 'name') ? out : null;
}
/** 导入：加在已有的几套后面；一模一样的一套不重复加，同名的改名，最多 MAX_SETS 套。文件认不出给 null。 */
export function importJia(text: string, s: JiaStore): { store: JiaStore; added: number; same: number; over: number; invalidDates: number; wang?: string; fen?: string } | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  // 「存一份」的总文件（services/keep.ts）里也有「我家」这一段，在这里选了照样能导入
  if ((raw as { kind?: unknown } | null)?.kind === 'keep') raw = (raw as { jia?: unknown }).jia;
  const r = raw as { kind?: unknown; cur?: unknown; sets?: unknown; wang?: unknown; fen?: unknown };
  if (!r || r.kind !== 'jia' || !Array.isArray(r.sets)) return null;
  const wang = backupDay(r.wang);
  const fen = typeof r.fen === 'string' && (SHAN_RING as readonly string[]).includes(r.fen) ? r.fen : undefined;
  const sets = [...s.sets];
  let invalidDates = r.wang && !wang ? 1 : 0;
  let added = 0, same = 0, over = 0, cur = s.cur;
  for (const [i, rawSet] of r.sets.entries()) {
    const kids = Array.isArray(rawSet?.kids) ? rawSet.kids : [];
    for (const date of [rawSet?.birth, rawSet?.nvBirth, ...kids.map((k: unknown) => (k as { birth?: unknown } | null)?.birth)]) {
      if (date && !backupDay(date)) invalidDates++;
    }
    const g = sanitizeJia(rawSet);
    if (!g) continue;
    // 名称相同时保留双方。再次导入要认得上次自动加过的后缀，且不合并内容不同的家庭。
    const base = rootName(g.name || `第${i + 1}套`);
    const prefix = `${base.slice(0, 10)}·`;
    const exists = (name: string) => sets.some((x) => x.name === name);
    const duplicate = sets.findIndex((x) => {
      const name = x.name;
      if (name !== base && !(name?.startsWith(prefix) && /^\d+$/.test(name.slice(prefix.length)))) return false;
      return JSON.stringify(sanitizeJia({ ...x, name: base, said: undefined })) === JSON.stringify(sanitizeJia({ ...g, name: base, said: undefined })); // 文件里多半不带原话（said）
    });
    if (duplicate >= 0) {
      if (!s.sets.length && r.cur === i) cur = duplicate;
      same++;
      continue;
    }
    if (sets.length >= MAX_SETS) { over++; continue; }
    let name = base;
    for (let suffix = sets.length + 1; exists(name); suffix++) name = prefix + suffix;
    if (!s.sets.length && r.cur === i) cur = sets.length;
    sets.push({ ...g, name });
    added++;
  }
  if (!added && !same && !over && !wang && !fen) return null;
  return { store: { cur, sets }, added, same, over, invalidDates, ...(wang ? { wang } : {}), ...(fen ? { fen } : {}) };
}

let mem: JiaStore | null = null; // 私密窗口等存不进去时，只在本页生效
let memoryOnly = false;
const listeners = new Set<(s: JiaStore) => void>();
// 存得进本机时按本机读（D-0024 第 25 点：钟点也从本机读，两边不能不一致）；存不进去才用本页的 mem
const read = () => mem ?? loadStore();

/** 全部几套与当前是哪一套；update 改完存本机并同步同页各处。 */
export function useJiaStore(): [JiaStore, (f: (s: JiaStore) => JiaStore) => void, boolean] {
  const [store, setStore] = useState<JiaStore>(read);
  useEffect(() => {
    listeners.add(setStore);
    // 另一个标签页改了、点了「撤回」：重读。没变的留着原来那个对象，免得全页跟着重排
    const again = () => setStore((s) => { const x = read(); return JSON.stringify(x) === JSON.stringify(s) ? s : x; });
    window.addEventListener('storage', again);
    return () => { listeners.delete(setStore); window.removeEventListener('storage', again); };
  }, []);
  return [store, (f) => writeStore(f(read())), memoryOnly];
}
const BAD = 'huangli.jia.bad';
const readable = (raw: string) => { try { return Array.isArray(JSON.parse(raw)?.sets); } catch { return false; } };
/** 「不看房子」是没填朝向的时候点的：后来填上了哪一处的，不再照着不看（盲审七 y01f-2）。 */
function dropNoHouse(prev: JiaStore, next: JiaStore) {
  const raw = readPlace();
  if (!raw || typeof raw !== 'object') return;
  const filled = next.sets.filter((j) => (!j.shan || j.noHouse) && j.places?.some((p) => p.shan && !p.shop && !prev.sets.find((x) => x.name === j.name)?.places?.some((q) => q.name === p.name && q.shan === p.shan))).map((j) => j.name ?? '');
  const all = Object.entries(raw), kept = all.filter(([k, v]) => { const i = k.lastIndexOf('|'); return v !== '' || shopHour(k.slice(i + 1)) || !filled.includes(k.slice(0, i)); });
  if (kept.length === all.length) return;
  const map = Object.fromEntries(kept);
  try { localStorage.setItem(PLACE_KEY, JSON.stringify(map)); } catch { return; }
  placeListeners.forEach((l) => l(map));
}
/** 删掉一处房子：按它算的那几天跟着眼下选的那处；只是改了名字的，跟着新名字。键名同 picked.ts INFO（那边引着这里，不能反过来引）。 */
function movePlace(prev: JiaStore, next: JiaStore) {
  let all: Record<string, { at?: string; j?: string }>;
  try { all = JSON.parse(localStorage.getItem('huangli.picked.info.v1') ?? '{}'); } catch { return; }
  let hit = false;
  for (const j of prev.sets) {
    const now = next.sets.find((x) => x.name === j.name), a = j.places ?? [], b = now?.places ?? [];
    if (now) a.forEach((p, i) => {
      if (!p.name || b.some((q) => q.name === p.name)) return;
      const to = a.length === b.length && !a.some((q) => q.name === b[i].name) ? b[i].name : undefined;
      for (const [k, x] of Object.entries(all)) if (x?.at === p.name && (x.j ?? j.name) === j.name) { all[k] = { ...x, at: to }; hit = true; }
    });
  }
  if (hit) try { localStorage.setItem('huangli.picked.info.v1', JSON.stringify(all)); window.dispatchEvent(new Event('huangli:picked')); } catch { /* 记不下：照眼下选的那处 */ }
}
function writeStore(next: JiaStore, persistentOnly = false) {
  const prev = persistentOnly ? null : read();
  try {
    // 原来那份读不懂的，先原样另存一份再写：不丢，也不会从此回回都存不进
    const raw = localStorage.getItem(KEY2);
    if (raw && !readable(raw)) localStorage.setItem(BAD, raw);
    localStorage.setItem(KEY2, JSON.stringify(next));
    mem = null; // 持久化成功后以本机为准，换页不能恢复已在其他标签页清除的旧资料。
    memoryOnly = false;
  } catch {
    if (persistentOnly) return false;
    mem = next;
    memoryOnly = true;
    saidNoSave();
  }
  if (prev) { dropNoHouse(prev, next); movePlace(prev, next); }
  if (prev && prev.cur === next.cur && localStorage.getItem('huangli.family.v1')?.includes('"birth"')) void import('./homePlan').then((m) => m.followJia(prev.sets[prev.cur] ?? {}, next.sets[next.cur] ?? {}, ymd(new Date())), () => {}); // 要历法库，用到才下载
  listeners.forEach((l) => l(next));
  window.dispatchEvent(new Event('huangli:jia')); // 手机提醒里「冲你」、农历生日跟着改（remind.ts）
  return true;
}
/** 「我家」刚才那一下存进本机了没有（没有的只在这次打开里有效）。 */
export const jiaKept = () => !memoryOnly;
/** 不在组件里存（services/keep.ts）：整份换成 next，同页各处跟着变；本机原档读不懂、存不进时不动，返回 false。 */
export const putStore = (next: JiaStore): boolean => writeStore(next, true);
/** 读取文件是异步的。合并时重读本机，保留其他标签页刚保存的资料及当前选择。 */
/** 文件里同名、内容不一样的几套（盲审五 w22m-1、2）：say 说哪几样不一样；swap 为真时换成文件里的（原话只在本机，留着）。换不进去给 null。 */
/** 换成文件里的那套，这台原来的孩子、长辈、朝向、另一半会没掉的。只是改了数字的（生日、称呼）不算。 */
const loses = (a: Jia, b: Jia): boolean => (['birth', 'nvBirth', 'shan'] as const).some((k) => a[k] && !b[k])
  || !!(a.birth && a.birth !== b.birth && a.nanName !== b.nanName) || !!(a.nvBirth && a.nvBirth !== b.nvBirth && a.nvName !== b.nvName)
  || !!a.kids?.some((x) => !b.kids?.some((y) => y.birth === x.birth || (x.name !== '宝宝' && y.name === x.name)))
  || (['elders', 'partners', 'places'] as const).some((k) => (a[k] as { name: string }[] | undefined)?.some((x) => !(b[k] as { name: string }[] | undefined)?.some((y) => y.name === x.name)));
/** 两边同名、内容不一样的几套：[文件里的, 本机第几套]。 */
function clashing(text: string, s: JiaStore): [Jia, number][] {
  let raw: { sets?: unknown };
  try { raw = JSON.parse(text) as { sets?: unknown }; } catch { return []; }
  const bare = (x: Jia) => JSON.stringify(sanitizeJia({ ...x, name: '', said: undefined }));
  return (Array.isArray(raw.sets) ? raw.sets : []).flatMap((r): [Jia, number][] => {
    const g = sanitizeJia(r), i = g ? s.sets.findIndex((x) => x.name === g.name) : -1;
    return !g || i < 0 || s.sets.some((x) => rootName(x.name ?? '') === rootName(g.name ?? '') && bare(x) === bare(g)) ? [] : [[g, i]];
  });
}
/** 两边不一样的几套：叫什么；文件里那套有这台没有的东西没有（留这台的，先说清）；两套都留着，放得下时新的那几套叫什么。 */
export function jiaPairs(text: string): { names: string[]; more: boolean; both: string[] } {
  const s = read(), xs = clashing(text, s);
  const r = xs.length ? importJia(JSON.stringify({ kind: 'jia', sets: xs.map(([g]) => g) }), s) : null;
  return { names: xs.map(([g]) => g.name || FIRST_NAME), more: xs.some(([g, i]) => loses(g, s.sets[i])), both: r && !r.over ? r.store.sets.slice(s.sets.length).map((x) => x.name!) : [] };
}
/** 生日两边各是哪天：按农历填的写农历，不和公历混着看。 */
const bornOf = (d: string, bd?: Bd) => { const y = `${Number(d.slice(0, 4))}年`, l = bd === '农历' ? lunarOf(d) : null; return l ? `农历${l.y}年${l.m < 0 ? '闰' : ''}${MON_CN[Math.abs(l.m) - 1]}月${dayCn(l.d)}` : `${y}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`; };
/** kept：换的时候会没掉东西的，原来那套另外留着（盲审六 x22m-1：孩子、长辈不声不响没了），这里给出叫什么。 */
export function jiaClash(text: string, swap = false, kept: string[] = []): string[] | null {
  const s = read(), sets = [...s.sets], says: string[] = [];
  for (const [g, i] of clashing(text, s)) {
    const keep = loses(s.sets[i], g);
    if (swap && keep && sets.length >= MAX_SETS) continue; // 没地方留：不换，restoreJia 会说放不下
    const a = s.sets[i] as unknown as Record<string, unknown>, b = g as unknown as Record<string, unknown>;
    // 两边都填了、只是哪天不一样的生日，写清是谁、各是哪天（盲审七 y22f-7）；别的合成一句
    const old = s.sets[i], nm = `「${g.name || FIRST_NAME}」`, ns = jiaNames(old), born: [string, string, string, string][] = [];
    for (const [k, bd, n] of [['birth', 'bd', 0], ['nvBirth', 'nvBd', 1]] as const) if (old[k] && g[k] && old[k] !== g[k]) born.push([k, ns[n], bornOf(old[k], old[bd]), bornOf(g[k], g[bd])]);
    for (const x of born) says.push(`${nm}里${x[1]}的生日：这台是${x[2]}，文件里是${x[3]}`);
    const what = [...new Set(Object.entries(SAY_JIA).filter(([k]) => JSON.stringify(a[k]) !== JSON.stringify(b[k]) && !born.some((x) => x[0] === k)).map(([, v]) => v))];
    if (what.length || !born.length) says.push(`${nm}的${what.join('、') || '资料'}`);
    sets[i] = { ...g, ...(s.sets[i].said ? { said: s.sets[i].said } : {}) };
    if (!keep || sets.length >= MAX_SETS) continue;
    const base = rootName(g.name ?? '我家');
    let n = 2;
    while (sets.some((x) => x.name === `${base.slice(0, 10)}·${n}`)) n++;
    kept.push(`${base.slice(0, 10)}·${n}`);
    sets.push({ ...s.sets[i], name: kept.at(-1) });
  }
  if (swap && says.length && !writeStore({ ...s, sets })) return null;
  return says;
}
const SAY_JIA: Record<string, string> = { birth: '生日', time: '出生时刻', nvBirth: '生日', nvTime: '出生时刻', nanName: '称呼', nvName: '称呼', kids: '孩子', elders: '长辈', partners: '合伙人', places: '房子、店铺', shan: '大门朝向' };
/** 导入时自动加过的「·2」「·2·3」不算名字（盲审五 w22m-2：来回放几次变成「我家·2·3」）。 */
const rootName = (n: string) => n.replace(/(·\d+)+$/, '') || n;
/** mine：两边不一样的留这台的，文件里那几套不添（盲审七 y22f-1：点了「留这台的」还多出一套）。 */
export function restoreJia(text: string, mine = false) {
  const skip = mine ? clashing(text, read()).map(([g]) => g.name) : [];
  const result = importJia(skip.length ? JSON.stringify({ kind: 'jia', sets: (JSON.parse(text) as { sets: unknown[] }).sets.filter((x) => !skip.includes(sanitizeJia(x)?.name)) }) : text, read());
  if (!result) return null;
  if (result.added) writeStore(result.store);
  return { ...result, memoryOnly };
}
/** 只改当前家庭。没有家庭时返回 null，由调用方保存为全局时区。 */
export function setCurWhere(where: string): boolean | null {
  const s = read();
  if (!s.sets[s.cur]) return null;
  return writeStore({ ...s, sets: s.sets.map((x, i) => (i === s.cur ? { ...x, where } : x)) }, true);
}

/** 读写当前选中的那一套「我家」；选日子、今日、坐向工具、出日课带入都用它。 */
// 还没有资料时每次给同一个空对象：每次新建 {} 会让依赖它的副作用反复触发、页面无限重渲染（首次打开、没填「我家」时）
const NO_JIA: Jia = {};
/** 第 i 套，替亲友开的一个人那套、没填称呼的补上 alias（fix16 D-01：叫套名「阿媽」，不叫「你」；套名「姐姐家」叫「姐姐」）。 */
export function withAlias(s: JiaStore, i: number): Jia | undefined {
  const j = s.sets[i];
  const nm = j?.name?.trim() ?? '';
  // 第九轮 D7（k11-R1）：替客户开的已婚一套只填了一方、没填称呼，也按套名叫（「这位客户」），不叫「妻子」
  const unnamed = j && (j.single ? !j.nanName?.trim() : oneSide(j) && !j.nanName?.trim() && !j.nvName?.trim());
  if (!j || !unnamed || isSelfSet(s, i) || !nm || autoName(rootName(nm)) /* 导入时改名的「我家·2」不当人名，不写「丈夫（我家·2）」 */ || /^第\d+套$/.test(nm)) return j;
  return { ...j, alias: aliasOf(nm) };
}
/** 没填称呼时按套名怎么叫（第八轮 D15，k11、k22、m5：预设的「客户」「朋友」「子女」叫「这位客户」「这位朋友」「孩子」，不叫「客户」「子女」）。 */
export const aliasOf = (nm0: string) => { const nm = noNote(nm0); return ({ 客户: '这位客户', 朋友: '这位朋友', 子女: '孩子', 亲戚: '这位亲戚', 兄弟姐妹: '这位兄弟姐妹' } as Record<string, string>)[nm] ?? (nm.length > 2 && nm.endsWith('家') ? nm.slice(0, -1) : nm); };
export function useJia(): [Jia, (j: Jia) => void] {
  const [s, update] = useJiaStore();
  // 同一份 store 给同一个对象（每次新建会让依赖它的副作用反复触发）
  const j = useMemo(() => withSx(withAlias(s, s.cur) ?? NO_JIA), [s]);
  return [j, (x: Jia) => update((y) => putJia(y, x))];
}

/** 从手机日历点回来那一条带的：属相、是谁、说的哪天、「小心的日子」别办什么。地址会改写，这次打开里一直记着；关了就没了，不写进「我家」。 */
export interface CalSx { z: string; who: string; d: string; big: string; t: string }
export function calSx(): CalSx | undefined {
  const c = typeof location === 'undefined' ? null : parseCal(location.hash);
  try {
    if (c?.sx) sessionStorage.setItem('huangli.sx', JSON.stringify({ z: c.sx, who: c.ren || '你', d: c.d, big: /^小心的日子：.*?别办(.+)$/.exec(c.t)?.[1] ?? '', t: c.t }));
    const x = JSON.parse(sessionStorage.getItem('huangli.sx') ?? 'null') as CalSx | null;
    return x?.z ? x : undefined;
  } catch { return undefined; }
}
/** 大人的生日一个都没有时，先按日历带来的属相说冲不冲（r24d-1）。 */
export function withSx(j: Jia): Jia { const x = leadBirth(j) ? undefined : calSx(); return x ? { ...j, sx: { z: x.z, who: x.who } } : j; }

const PLACE_KEY = 'huangli.place';
const placeListeners = new Set<(v: unknown) => void>();
export function readPlace(): unknown {
  try {
    return JSON.parse(localStorage.getItem(PLACE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** 选中的是哪一处（'' 是家）。按名称记（AI 用户 u5：按序号记，删改「我家」后会悄悄换成另一处）；名称找不到就回到家。旧版存的序号照旧认一次。 */
export function placeOf(j: Jia, raw: unknown): string {
  const name = typeof raw === 'number' ? j.places?.[raw - 1]?.name : typeof raw === 'string' ? raw : undefined;
  return name && j.places?.some((p) => p.name === name) ? name : '';
}

/**
 * 推荐时辰按店门朝向排、但等级不看朝向的事（与 server/shichen.ts HOUSE_HOUR 同）：开业、签约。
 * D-0021 第 20 点：只按「我家」里标了店铺的那一处排；没有店铺（或选了不按朝向）就不按朝向排，不拿住家的朝向顶。
 */
const HOUR_HOUSE = new Set<string>(['kaiye', 'qiyue']);
export const shopHour = (event?: string) => !!event && HOUR_HOUSE.has(event);
/**
 * 这件事要不要问「按哪一处的大门朝向挑」：等级看房子朝向的，有另外的地方就问；开业、签约有店铺才问。
 * 室内装修不看朝向，有另外的地方也问「按哪一处」（D-0022 第 10 点：只影响冲谁、以谁为主，不按那一处的朝向算）。
 */
const placeEvent = (event: string) => needsHouse(event) || NO_SHAN.has(event as EventId);
export const placeAsks = (j: Jia, event?: string) => !!event && event !== 'all' && (shopHour(event) ? !!j.places?.some((p) => p.shop) : !!j.places?.length && placeEvent(event));
/** 没选过时默认哪一处（第四轮 B-01）：搬家、动土这类看房子的事，名称带「新」的一处（新房、新厂房）优先；开业是第一家店铺（签约不按朝向）；其余是家。 */
// 第五轮 C-33：签约（买车、签房租多是私事）默认不按店门；开业才默认第一家店铺
export const defaultPlace = (j: Jia, event?: string) => (shopHour(event) ? (event === 'kaiye' ? j.places?.find((p) => p.shop)?.name : '') : event && event !== 'all' && placeEvent(event) && (newHomeOf(j)?.name || (j.noHouse && event === 'anmen' && j.places?.find((p) => p.shop)?.name) /* 第九轮 X11（k12-B2）：不看房子、有店的，安门默认按店门 */)) || '';
/** 要搬进的新家：勾了「要搬进的新家」的那一处，没勾就是名称带「新」的（第五轮 B-11：叫「出租屋」「二厂」的也能指定）。 */
export const newHomeOf = (j: Pick<Jia, 'places'>) => j.places?.find((p) => p.newHome) ?? j.places?.find((p) => p.name.includes('新'));

/**
 * 读写「按哪一处挑」（存 huangli.place）：按套、按事各记各的（第四轮 B-48：几套共用；B-06：开业悄悄沿用搬家时选的）。
 * 传 event：这件事选过的，没选过按 defaultPlace；这件事不看房子就是家。不传（坐向工具、摘要）：这一套最近选的那一处。
 * 旧版存的是一个名称或序号：当作这一套最近选的。同页各处同步。
 */
export function usePlace(j: Jia, event?: string): [string, (name: string) => void] {
  const [raw, setRaw] = useState<unknown>(readPlace);
  useEffect(() => {
    placeListeners.add(setRaw);
    return () => void placeListeners.delete(setRaw);
  }, []);
  const map = placeMap(raw, j);
  const k = `${j.name ?? ''}|${event && event !== 'all' ? event : ''}`;
  const set = (name: string) => {
    const next = { ...map, [k]: name, [`${j.name ?? ''}|`]: name };
    try {
      localStorage.setItem(PLACE_KEY, JSON.stringify(next));
    } catch {
      /* 私密窗口等：只在本页生效 */
    }
    placeListeners.forEach((l) => l(next));
    if (name !== placeFrom(raw, j, event)) window.dispatchEvent(new Event('huangli:jia')); // 定好的那天、提醒跟着换了的这处重算
  };
  return [placeFrom(raw, j, event), set];
}
const placeMap = (raw: unknown, j: Jia): Record<string, unknown> => (raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : raw == null ? {} : { [`${j.name ?? ''}|`]: raw });
/** 这件事按哪一处挑（usePlace 与今日「常看的几件」共用，raw 是 readPlace() 读到的）。 */
export function placeFrom(raw: unknown, j: Jia, event?: string): string {
  const map = placeMap(raw, j);
  const ev = event && event !== 'all' ? event : '';
  const k = `${j.name ?? ''}|${ev}`;
  if (ev && !placeAsks(j, ev)) return '';
  const name = placeOf(j, ev && !(k in map) ? defaultPlace(j, ev) : map[k]);
  // 开业、签约只认店铺：记着的是住家以外的别处（如新房）就回到默认那家店铺
  return shopHour(ev) && name && !j.places?.some((p) => p.name === name && p.shop) ? defaultPlace(j, ev) : name;
}

/** 为谁办默认哪个孩子（第四轮 B-15）：满月还没过的（最早到的那个），否则最小的；返回下标，没有孩子给 -1。 */
export function defaultKid(kids: { birth: string }[], today: string): number {
  const ms = kids.map((k, i) => ({ i, m: manyueDay(k.birth), b: k.birth }));
  const up = ms.filter((x) => x.m >= today).sort((a, b) => (a.m < b.m ? -1 : 1))[0];
  return up ? up.i : ms.length ? ms.reduce((a, b) => (b.b > a.b ? b : a)).i : -1;
}

/** 填过朝向、住人的地方：家、另外的地方。店铺没有床和书桌，不列。 */
export const homesOf = (j: Jia): { name: string; shan: string }[] => [{ name: '家', shan: j.shan ?? '' }, ...(j.places ?? []).filter((p) => !p.shop).map(({ name, shan }) => ({ name, shan }))].filter((p) => p.shan);
/** 填到一半的「我家」，只留在这个标签页。 */
export const DRAFT_KEY = 'huangli.jia.draft';
