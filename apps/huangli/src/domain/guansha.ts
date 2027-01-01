/**
 * 推算「小儿关煞」（2026-12-15）：按孩子出生年月日时，列《鳌头通书》《臞仙肘后神枢》两书的小儿关煞，并排对照；只列书上的说法与书里的化解、禁忌原话。
 * 依据：《鳌头通书》docs/knowledge/zeri/B013/part2-用事吉日与嫁娶.md:445–476（书页 178–196），数据 docs/sources/data/B013-v3-guansha.json「關」；
 * 《臞仙肘后神枢》docs/knowledge/zeri/B079-下卷-合婚通天和天倪.md:463–537，数据 docs/sources/data/B079-guansha.json（取核定读法）。
 * 表照数据抄在下面；tests/guansha.test.ts 逐格对照 JSON。AI 录入整理；创始人 2026-12-06 授权默认审定。
 * 月按节气（月建，与八字月柱同），季按月建（寅卯辰春……）。地支除注明外都指生时（《臞仙》核定 V3b-65；《鳌头》各关「→时」）。
 * 不做：夜啼关例一（分组不知按年按月，又有一格看不清；书说后一例有验）、直难关（原文只说起数，没说落到哪里算犯）、
 * 坐栏轿日时（是挑坐栏日子用的，不是孩子犯的关）、《鳌头》金锁关的数法（起点「戊」不像宫位，不代算）、各关「主」什么（多吓人，又涉疾病，页面不列）。
 */
import { Solar } from 'lunar-javascript';
import { TIANDE, YUEDE, ZHI, zi } from './ganzhi';
import { birthGz } from './lichun';

export interface Bz { yGan: string; yZhi: string; mZhi: string; dGan: string; dZhi: string; tZhi: string | null; nayin: string; lm: number; ld: number; /** 月干、时干：只有李广箭看「八字有没有相冲」时用 */ mGan?: string; tGan?: string | null }
export type Book = 'aotou' | 'quxian';
/** 一条关在一本书里的判法：zhis 是会犯的地支（on 指生时还是生日）；doubt：原书这一格看不清或存疑（白话）。 */
export interface Rule { label: string; on?: '时' | '日'; zhis?: (b: Bz) => string; doubt?: (b: Bz) => string | undefined; fix?: string; calc?: (b: Bz) => { hit: boolean | null; say: string; freeSay?: string };
  /** 书上自带的免除条件（D-0047）：off＝条件明确，不计入；off 为假＝条件含糊或还差一样资料，照算、把这句写在旁边。days 是到今天出生了多少天（不知道给 null）。落在那一格或还没法判（没填时刻）时才问。 */
  free?: (b: Bz, days: number | null) => { off: boolean; say: string } | undefined }

const SEASON = (z: string) => '春夏秋冬'[Math.floor(((zi(z) + 10) % 12) / 3)]; // 寅卯辰春
const MON = (z: string) => (zi(z) + 10) % 12; // 寅月 0＝正月
/** 按分组键查（键是若干字，任一字等于 x 就取） */
const pick = (t: Record<string, string>, x: string) => Object.entries(t).find(([k]) => k.includes(x))?.[1] ?? '';
const by12 = (s: string, x: string, from = ZHI) => s.split(' ')[from.indexOf(x)];
/** 夜里：戌亥子丑寅（19 点到早上 5 点）一定天黑；酉、卯时（日落、日出前后）看季节，说不准。 */
const NIGHT = '戌亥子丑寅', DUSK = '酉卯';
/** 百日关：《鳌头》「俗忌百日不出大門；或云忌過週歲；或云止忌百日」。过了周岁，哪种说法都已过；满百日没到周岁，两说，页面写了「可以放下」，就不计入个数。 */
const BAIRI: Rule['free'] = (_b, days) => (days == null || days < 100 ? undefined : days >= 365
  ? { off: true, say: '书里说的是出生后一百天里别出大门（也有说到周岁），已经过了' }
  : { off: true, say: '书里说只忌出生后一百天，也有说忌到周岁；孩子已经满了百日，不用放在心上' });
const GAN_CHONG = ['甲庚', '乙辛', '丙壬', '丁癸'];
/** 四柱里相冲的一对：先找地支六冲，再找天干四冲。 */
function chongIn(b: Bz): { zhi?: string; gan?: string } {
  const zs = [b.yZhi, b.mZhi, b.dZhi, b.tZhi ?? ''].filter(Boolean), gs = [b.yGan, b.mGan ?? '', b.dGan, b.tGan ?? ''].filter(Boolean);
  for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) if ((zi(zs[i]) + 6) % 12 === zi(zs[j])) return { zhi: `${zs[i]}${zs[j]}` };
  for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) if (GAN_CHONG.some((p) => p.includes(gs[i]) && p.includes(gs[j]) && gs[i] !== gs[j])) return { gan: `${gs[i]}、${gs[j]}` };
  return {};
}

/**
 * 雷公打脑关「解：天月二德」：不自动免（各家看哪几柱说法不一），只把事实列出来——按出生月天德、月德各是哪个字，四柱（没填时辰只看三柱）里哪几柱带了（D-0047 第三轮）。
 */
export function deSay(b: Bz): string {
  const td = TIANDE[b.mZhi], yd = YUEDE[b.mZhi];
  const cols = [['年柱', b.yGan + b.yZhi], ['月柱', (b.mGan ?? '') + b.mZhi], ['日柱', b.dGan + b.dZhi], ...(b.tZhi ? [['时柱', (b.tGan ?? '') + b.tZhi]] : [])];
  const has = (c: string) => cols.filter(([, gz]) => gz.includes(c)).map(([n]) => n).join('、');
  const [a, d] = [has(td), has(yd)];
  const where = b.tZhi ? '四柱里' : '没填出生时辰，只看年、月、日三柱：';
  const found = td === yd ? (a ? `${where}${a}带这个字` : `${where}没有这个字`) : a || d ? `${where}${[a && `${a}带天德`, d && `${d}带月德`].filter(Boolean).join('，')}` : `${where}没有这两个字`;
  return `书里说带「天德」「月德」的可以化解；按出生月，${td === yd ? `天德、月德都是${td}` : `天德是${td}、月德是${yd}`}，${found}；算不算化解，各家说法不一样`;
}

/** 《鳌头通书》（B013-v3-guansha.json「關」） */
const A: Record<string, Rule> = {
  百日关: { label: '百日关', zhis: (b) => pick({ 寅申巳亥: '辰戌丑未', 子午卯酉: '寅申巳亥', 辰戌丑未: '子午卯酉' }, b.mZhi), fix: '旧俗百日内不出大门（房门不忌）；也有说忌到周岁、或只忌百日的。', free: BAIRI },
  千日关: { label: '千日关', zhis: (b) => pick({ 甲乙: '午辰', 丙丁: '申', 戊己: '巳', 庚辛: '寅', 壬癸: '丑亥' }, b.dGan) },
  铁蛇关: { label: '铁蛇关', zhis: (b) => pick({ 金: '戌', 火: '未申', 木: '辰', 水土: '丑寅' }, b.nayin) },
  短命关: {
    label: '短命关', zhis: (b) => pick({ 寅午戌: '辰', 巳酉丑: '寅', 申子辰: '巳', 亥卯未: '未' }, b.yZhi),
    doubt: (b) => ('寅午戌亥卯未'.includes(b.yZhi) ? '这一格原书的小字看不太清，照《臞仙肘后神枢》同一格的字。' : undefined),
    fix: '出生那天的天干旺就没事。',
    free: (b) => (b.tZhi ? { off: false, say: '书里说出生那天的天干旺就没事；旺不旺要看整个八字，这里看不出，当个参考就好' } : undefined),
  },
  夜啼关: { label: '夜啼关', zhis: (b) => pick({ 春: '午', 夏: '酉', 秋: '子', 冬: '卯' }, SEASON(b.mZhi)) },
  四柱关: { label: '四柱关', zhis: (b) => by12('巳亥 辰戌 卯酉 寅申 丑未 子午 巳亥 辰戌 卯酉 寅申 丑未 子午', b.mZhi, '寅卯辰巳午未申酉戌亥子丑'), fix: '旧俗忌坐轿子、立栏（学站的栏车）。' },
  鸡飞关: {
    label: '鸡飞关', zhis: (b) => pick({ 甲己: '巳酉丑', 庚辛: '亥卯未', 壬癸: '寅午戌', 乙戊丙丁: '子' }, b.yGan),
    doubt: (b) => ('乙戊丙丁'.includes(b.yGan) ? '乙、丙、丁、戊年这一格原书只看得清一个「子」字，未必完整。' : undefined),
    fix: '夜里出生的无妨。',
    // D-0047：夜里生的不计入；日落、日出前后的照算、写明；没填时刻的先写一句
    free: (b) => (!b.tZhi ? { off: false, say: '书里说夜里出生的无妨，填了出生时辰再看' } : NIGHT.includes(b.tZhi) ? { off: true, say: '书里说夜里出生的无妨' } : DUSK.includes(b.tZhi) ? { off: false, say: '书里说夜里出生的无妨；天黑以后、天亮以前出生的可以不算' } : undefined),
  },
  断桥关: { label: '断桥关', zhis: (b) => by12('寅 卯 申 丑 戌 酉 辰 巳 午 未 亥 子', b.mZhi, '寅卯辰巳午未申酉戌亥子丑') },
  落井关: { label: '落井关', zhis: (b) => pick({ 甲己: '巳', 乙庚: '子', 丙辛: '申', 丁壬: '戌', 戊癸: '卯' }, b.dGan) },
  阎王关: { label: '阎王取命关', zhis: (b) => pick({ 春: '丑未', 夏: '辰戌', 秋: '子午', 冬: '寅卯' }, SEASON(b.mZhi)), fix: '出生那天的天干旺就不妨。', free: (b) => (b.tZhi ? { off: false, say: '书里说出生那天的天干旺就不妨；旺不旺要看整个八字，这里看不出，当个参考就好' } : undefined) },
  鬼门关: { label: '鬼门关', zhis: (b) => by12('酉 午 未 申 亥 戌 丑 寅 卯 子 巳 辰', b.yZhi), fix: '旧俗忌出远门。' },
  李广箭: { label: '李广将军箭', zhis: (b) => pick({ 春: '酉戌辰', 夏: '未卯子', 秋: '午寅丑', 冬: '亥申巳' }, SEASON(b.mZhi)), fix: '八字里有相冲才算（「弓」）。',
    // 「弓：八字有相沖則凶」：地支有冲，条件齐了；地支没有、只天干有，算不算两说；都没有（月干、时干也知道时），有箭无弓，不计入
    free: (b) => { if (!b.tZhi) return undefined; const c = chongIn(b); return c.zhi ? { off: false, say: `书里说八字里有相冲才算；这个生辰${c.zhi}相冲` } : c.gan ? { off: false, say: `书里说八字里有相冲才算；这个生辰地支不冲，只有天干${c.gan}相冲，算不算，各家说法不一样` } : b.mGan && b.tGan ? { off: true, say: '书里说八字里有相冲才算（有箭无弓不算），这个生辰四柱没有相冲' } : undefined; },
  },
  流霞: { label: '流霞', zhis: (b) => pick({ 甲: '酉', 乙: '戌', 丙: '未', 丁: '申', 戊: '巳', 己: '午', 庚: '辰', 辛: '卯', 壬: '亥', 癸: '寅' }, b.dGan) },
  白虎关: { label: '白虎关', zhis: (b) => pick({ 火: '子', 金: '卯', 水土: '午', 木: '酉' }, b.nayin) },
  雷公关: { label: '雷公打脑关', zhis: (b) => pick({ 甲: '丑', 乙: '午', 丙丁: '子', 戊己: '戌', 庚辛: '寅', 壬: '酉', 癸: '亥' }, b.dGan), fix: '生辰里有天德、月德的，可以化解。', free: (b) => ({ off: false, say: deSay(b) }) },
  天狗关: { label: '天狗关', zhis: (b) => ZHI[(zi(b.yZhi) + 10) % 12] },
  浴盆关: { label: '浴盆关', zhis: (b) => pick({ 春: '辰', 夏: '未', 秋: '戌', 冬: '丑' }, SEASON(b.mZhi)), fix: '旧俗出生时不用脚盆洗，改用铁锅、火盆；满一个月以后不忌。',
    free: (_b, days) => (days == null ? undefined : days >= 30 ? { off: true, say: '书里说满月以后不忌，已经满月' } : { off: false, say: '书里说满月以后就不忌' }),
  },
  汤火煞: { label: '汤火煞', zhis: (b) => pick({ 子午卯酉: '午', 寅申巳亥: '寅', 辰戌丑未: '未' }, b.yZhi) },
  四季关: { label: '四季关', on: '日', zhis: (b) => pick({ 春: '巳丑', 夏: '申辰', 秋: '亥未', 冬: '寅卯' }, SEASON(b.mZhi)) },
  急脚关: {
    label: '急脚关', zhis: (b) => pick({ 春: '亥子', 夏: '卯未', 秋: '寅戌', 冬: '辰戌' }, SEASON(b.mZhi)),
    doubt: (b) => (SEASON(b.mZhi) === '冬' ? '冬季这一格原书字迹存疑；《臞仙肘后神枢》冬季作丑、辰。' : undefined),
    fix: '这就是「八座」，只忌修造动土。',
  },
  急脚煞: { label: '急脚煞', zhis: (b) => pick({ 甲乙: '申酉', 丙丁: '亥子', 戊己: '寅卯', 庚辛: '巳午', 壬癸: '丑未' }, b.yGan) },
  五鬼关: {
    label: '五鬼关', zhis: (b) => by12('辰 卯 寅 丑 子 亥 戌 申 酉 未 午 巳', b.yZhi),
    doubt: (b) => ('未申'.includes(b.yZhi) ? '别的年份都是一年退一个时辰，书上未年、申年这两格像是印颠倒了，未必准。' : undefined),
  },
  金锁关: {
    label: '金锁关',
    calc: () => ({ hit: null, say: '要按年、月、日、时一宫一宫数：男孩数到辰、戌，女孩数到丑、未，就算犯。可以请当地的先生对着原书数。' }),
    fix: '旧俗忌给孩子戴金银锁、纽扣、串绳。',
  },
  锁铁蛇关: {
    label: '锁铁蛇关',
    // 戌宫起子年顺数到生年，年上起正月逆数到生月，月上起初一顺数到生日，日上起子时逆数到生时（农历月日）
    calc: (b) => {
      if (!b.tZhi) return { hit: null, say: '要知道出生时辰才能数。' };
      const p = ZHI[(((10 + zi(b.yZhi) - (b.lm - 1) + (b.ld - 1) - zi(b.tZhi)) % 12) + 12) % 12];
      return '辰戌'.includes(p) ? { hit: true, say: `按书数到${p}宫，算犯。` } : '丑未'.includes(p) ? { hit: true, say: `按书数到${p}宫，书上说「有救」，比辰、戌宫轻。`, freeSay: '书里说数到这一宫「有救」，比另两宫轻' } : { hit: false, say: `按书数到${p}宫，不在丑、未、辰、戌，不犯。` };
    },
  },
};

/** 《臞仙肘后神枢》（B079-guansha.json，用核定读法）。 */
const Q: Record<string, Rule> = {
  短命关: { label: '短命关', zhis: (b) => by12('巳 寅 辰 未 巳 寅 辰 未 巳 寅 辰 未', b.yZhi) },
  鬼门关: { label: '鬼门关', zhis: (b) => by12('酉 午 未 申 亥 戌 丑 寅 卯 子 巳 辰', b.yZhi) },
  撞命关: { label: '撞命关', zhis: (b) => by12('卯 未 巳 子 辰 申 午 丑 午 酉 未 亥', b.yZhi) },
  四柱关: { label: '四柱关', zhis: (b) => '巳辰卯寅丑子亥戌酉申未午'[MON(b.mZhi)] },
  金锁关: { label: '金锁关', zhis: (b) => '巳巳戌戌未未子子亥亥戌戌'[MON(b.mZhi)] },
  鸡飞关: { label: '鸡飞落井关', zhis: (b) => pick({ 甲己: '巳酉丑', 乙丙丁: '亥卯未', 庚辛: '寅午戌', 壬癸: '申子辰' }, b.yGan), doubt: (b) => (b.yGan === '戊' ? '原书这一表没有刻「戊」，戊年生的这里查不到。' : undefined) },
  胸关: { label: '□胸关', zhis: (b) => pick({ 甲己: '巳酉丑', 乙丙丁: '申子辰', 庚辛: '亥卯未', 壬癸: '寅午戌' }, b.yGan), doubt: (b) => (b.yGan === '戊' ? '原书这一表没有刻「戊」，戊年生的这里查不到。' : undefined) },
  四季关: { label: '四季关', zhis: (b) => pick({ 春: '丑巳', 夏: '辰申', 秋: '亥未', 冬: '寅戌' }, SEASON(b.mZhi)) },
  阎王关: { label: '阎罗关', zhis: (b) => pick({ 春: '丑未', 夏: '辰戌', 秋: '子午', 冬: '卯酉' }, SEASON(b.mZhi)) },
  急脚关: { label: '急脚关', zhis: (b) => pick({ 春: '亥子', 夏: '卯未', 秋: '寅戌', 冬: '丑辰' }, SEASON(b.mZhi)) },
  百日关: { label: '百日关', zhis: (b) => pick({ 寅巳申亥: '辰戌丑未', 辰未戌丑: '子午卯酉', 卯午酉子: '寅申巳亥' }, b.mZhi), free: BAIRI /* 两书同一张表；期限只有《鳌头》写了，照它说 */ },
  铁蛇关: { label: '铁蛇关', zhis: (b) => pick({ 金: '戌', 木: '辰', 水: '丑寅', 火: '未申', 土: '丑寅' }, b.nayin) },
  鬼关: { label: '鬼关', zhis: (b) => pick({ 金: '午', 木: '卯', 水: '酉', 火: '丑', 土: '亥' }, b.nayin) },
  白虎关: { label: '白虎煞', zhis: (b) => pick({ 金: '卯', 木: '酉', 水: '午', 火: '子', 土: '午' }, b.nayin) },
  急脚煞: { label: '急脚煞', zhis: (b) => '申酉亥子寅卯巳午丑未'['甲乙丙丁戊己庚辛壬癸'.indexOf(b.yGan)] },
};

/** 两书同名（或同类）的关并排；顺序按《鳌头通书》。 */
export const ROWS: { key: string; a?: Rule; q?: Rule }[] = [...new Set([...Object.keys(A), ...Object.keys(Q)])].map((key) => ({ key, a: A[key], q: Q[key] }));

export interface Hit { label: string; hit: boolean | null; on: '时' | '日'; zhis?: string; say?: string; doubt?: string; fix?: string; /** 落在那一格，但书上自带的条件说不算 */ off?: boolean; /** 书上那个条件，写给人看的一句 */ freeSay?: string }
export function judge(r: Rule, b: Bz, days: number | null = null): Hit {
  const on = r.on ?? '时';
  if (r.calc) return { label: r.label, on, ...r.calc(b), fix: r.fix };
  const zhis = r.zhis!(b);
  const doubt = r.doubt?.(b);
  const me = on === '日' ? b.dZhi : b.tZhi;
  // hit 为 null：表里查不到这一干，或没填时刻
  const hit = !zhis || me == null ? null : zhis.includes(me);
  const f = hit === false || !zhis ? undefined : r.free?.(b, days);
  return { label: r.label, on, zhis, doubt, fix: r.fix, hit, ...(f ? { off: hit === true && f.off, freeSay: f.say } : {}) };
}
/** 算数的：落在那一格，书上也没说可以不算。 */
export const counts = (h?: Hit) => !!h?.hit && !h.off;
/** days：到今天出生了多少天（百日关、浴盆关书上说过了期限不忌）；不给就不看期限。 */
export function guansha(b: Bz, days: number | null = null) {
  return ROWS.map((r) => ({ key: r.key, a: r.a && judge(r.a, b, days), q: r.q && judge(r.q, b, days) }));
}

/** 出生年月日（时刻可空）→ 八字要用的几样；年按立春、月按节气。 */
export function bzOf(date: string, time?: string): Bz {
  const [y, m, d] = date.split('-').map(Number);
  // 没填时刻按中午；立春当天出生的按当天就算新的一年（与「我家」、合婚同一口径）
  const [hh, mm] = time ? time.split(':').map(Number) : birthGz(date, '00:00') !== birthGz(date, '23:59') ? [23, 59] : [12, 0];
  const l = Solar.fromYmdHms(y, m, d, hh, mm, 0).getLunar();
  const ec = l.getEightChar();
  const [yp, mp, dp] = [ec.getYear() as string, ec.getMonth() as string, ec.getDay() as string];
  return { yGan: yp[0], yZhi: yp[1], mGan: mp[0], mZhi: mp[1], dGan: dp[0], dZhi: dp[1], tGan: time ? (ec.getTime() as string)[0] : null, tZhi: time ? (ec.getTime() as string)[1] : null, nayin: (ec.getYearNaYin() as string).slice(-1), lm: Math.abs(l.getMonth() as number), ld: l.getDay() as number };
}
