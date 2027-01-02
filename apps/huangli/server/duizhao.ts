/**
 * 诸书对照与查漏补缺（ZHENGLI 11.4 G1；创始人 2026-12-06「玉匣记不是唯一，要做很多对比」「查漏补缺做到极致」）。
 * 数据 ./data/duizhao-720.json 由 docs/sources/data/duizhao_build.py 生成（协纪月表、鳌头逐日、诹吉便览逐日、臞仙逐月吉凶日、
 * 1.14.0 起加董公逐日、历学会通逐日（D-0010）；
 * 节气月 × 日干支 720 格），与 docs 副本逐字节相同（tests/duizhao.test.ts）。只作对照与提醒，不改《玉匣记》口径的判定。
 */
import DZ from './data/duizhao-720.json';
import { aoUse } from './aotou';
import { phaseOn } from './astro';
import { EVENTS, baishiJi, dayFacts, dayHuangHei, type DayFacts } from './yuxiaji';
import type { AlmanacDuizhao, EventId } from '../src/domain/almanacShared';

type BookDay = { jishen: string[]; xiongshen: string[]; yi: string[]; ji?: string[]; buyi?: boolean; xi?: string; xl?: string; zd?: string; j35?: string[]; jiao?: { jishen: string[]; xiongshen: string[] } };
type Cell = { xieji: BookDay; aotou: BookDay; zhuji: BookDay; quxian: string; dong: BookDay; lixue: BookDay };
const MONTHS = DZ.months as unknown as Record<string, Record<string, Cell>>;
// 1.32.0（D-0028 Q57）：《协纪》月表 26 格印本神名与推法不合，判定、排序、页面都用推算校正名（数据里 jiao；印本名照存）
for (const row of Object.values(MONTHS)) for (const c of Object.values(row)) if (c.xieji.jiao) c.xieji = { ...c.xieji, ...c.xieji.jiao };
const BOOKS = DZ.books as Record<string, string>;

/** 各书用事名 ↔ 本 App 入口（包含匹配：书中名目含其一即算）。 */
export const ALIASES: Partial<Record<EventId, string[]>> = {
  jiaqu: ['嫁娶', '结婚姻', '结婚', '结姻', '婚姻'], dinghun: ['纳采', '问名', '下定', '求婚'],
  banjia: ['移徙', '入宅', '移居', '安宅'], chuxing: ['出行'], kaiye: ['开市', '开店', '开张'], qiyue: ['立券', '交易', '立契'],
  dongtu: ['动土'], xiuzao: ['修造', '竖造', '起造', '起工'], shangliang: ['上梁', '竖柱'], anzang: ['安葬', '破土'], gaizang: ['启攒'],
  pochou: ['破土', '斩草'], anchuang: ['安床', '设帐'], caiyi: ['裁衣', '合帐'], shangren: ['上官', '赴任', '临官', '视事', '临政'],
  ruxue: ['入学', '求师'], kaoshi: ['赴举', '应试'], shoucai: ['纳财', '收敛'], jiechu: ['出财', '放债', '出货财'],
  qiuyi: ['求医', '疗病', '治病'], titou: ['剃头', '整容'], muyu: ['沐浴'], jisi: ['祭祀'], qifu: ['祈福'], qiusi: ['求嗣'],
  jizao: ['祀灶'], anzao: ['作灶', '修灶'], anmen: ['造门', '作门'], zuoce: ['作厕'], chuanjing: ['穿井'], kaitang: ['开池', '作陂'],
  kaigou: ['开渠'], cangku: ['仓库', '作仓', '造仓', '修仓'], rucang: ['入仓', '开库'], zaizhong: ['栽种', '栽植', '种莳', '种植'],
  zaihua: ['栽接'], xingchuan: ['乘船', '行船', '装载'], famu: ['伐木'], diaoyu: ['取鱼', '捕鱼', '结网', '畋猎'],
  niulan: ['畜栏', '栏枋'], zhujuan: ['猪栏', '畜栏'], majiu: ['马枋', '栏枋'], jiaoniu: ['教牛'], jiaomaju: ['教马', '教牛马'], chuanniu: ['穿牛'],
  namao: ['纳猫'], naquan: ['纳猫犬'], gaiwu: ['盖屋', '苫盖'], pingji: ['平基'], zhuqiang: ['筑墙', '垣墙', '补垣'],
  // 1.38.0（R-YXJ-2B0-001 第 6 条）：泥壁在《协纪》卷十一叫「修饰垣墙」
  nibi: ['泥饰', '泥墙', '修饰垣墙'], chaiwu: ['破屋'], xiuqiao: ['平治道涂', '治路'], yanke: ['会亲', '宴会', '会客'], chengfu: ['成服'],
  chuling: ['除服'], shoumu: ['寿木'], shengji: ['生坟'], shigu: ['启攒'], libei: ['安葬', '破土'], andui: ['碓'], anji: ['经络'], ranbu: ['起染'], zaojiu: ['酝酿', '造酒'], hejiang: ['合酱'],
  yangcan: ['养蚕'], gehe: ['收割'], gemi: ['割蜂'], shixin: ['试新'], shezhai: ['设斋', '设醮', '建醮'], kezhang: ['雕刻'],
  xiezhen: ['绘像'], chuhuo: ['出火', '香火'], susong: ['词讼'], shangshu: ['表章', '上表', '纳表'], shoufeng: ['受封', '袭爵', '拜封'],
  chuchong: ['塞鼠', '塞穴', '断蚁'], guanji: ['冠带', '冠笄'], maima: ['纳畜'], maoniu: ['纳畜'], maizhu: ['纳畜'], maiqin: ['纳畜'],
  yangzi: ['进人口'], dingsang: ['定磉'], shuzhu: ['竖柱'],
};
const ALL_JI = /诸事不宜|诸事不吉|百事不吉|百事不宜|凡事不宜|凡事不吉/;
const ORDER = ['xieji', 'zhuji', 'aotou', 'quxian', 'dong', 'lixue'] as const;
const SHORT: Record<string, string> = { xieji: '协纪辨方书', zhuji: '诹吉便览', aotou: '鳌头通书', quxian: '臞仙肘后神枢', dong: '董公选择日要览', lixue: '历学会通' };

const hit = (list: string[] | undefined, al: string[]) => (list ?? []).filter((t) => al.some((a) => t.includes(a)));
/** 1.32.0（D-0028 Q29）：《协纪》《诹吉》那一票的别名另定——造修仓库不含「开仓库出货财」，钓鱼不含「畋猎」（各书共用表不动）。 */
const XIEJI_ALIASES: Partial<Record<EventId, string[]>> = { cangku: ['修仓库', '作仓', '造仓', '修仓'], diaoyu: ['取鱼', '捕鱼', '结网'] };
/** 1.32.0（D-0028 Q02）：《协纪》卷三十五逐事吉日表（数据 j35 由 duizhao_build.py 按月×干支写入）；这九件事月表无名目，《协纪》一票按表。 */
const J35: Partial<Record<EventId, string>> = { anmen: '逐月造门吉日', niulan: '逐月作牛栏吉日', majiu: '逐月作马枋吉日', yangcan: '养蚕作茧吉日', chengfu: '逐月成服吉日', chuling: '逐月除服吉日', xiezhen: '逐月塑绘神像吉日', dingsang: '定磉扇架吉日', pochou: '斩草吉日' };

/** 董公的叫法：娶亲、埋葬、上学等。1.32.0（D-0028 Q32 K3）起逐日宜忌栏与干支细判同一张词表。 */
const DONG_EXTRA: Partial<Record<EventId, string[]>> = {
  jiaqu: ['娶亲'], anzang: ['埋葬', '葬'], libei: ['埋葬'], chuxing: ['远行'], ruxue: ['上学'], xiuzao: ['造作', '修作', '修整', '兴工', '营为'], banjia: ['徙居', '迁居', '移居'],
  dongtu: ['兴工动土'], shuzhu: ['拴架'], shangliang: ['拴架'], dingsang: ['定磉'], famu: ['伐木'], pochou: ['斩草', '开山'], niulan: ['牛羊栏', '羊牛栏'],
};
/** 1.32.0（D-0028 Q32 K7）：与 duizhao_build.py 的 DONG_BAD 同（补「不用（按语）」）。 */
const DONG_BAD = /^(凶|大凶|不可用|不吉|不宜|不利|忌用|忌|更不吉|不用（按语）)$/;
/**
 * fix14 K1（第七轮 x7 x13 x18）：《董公》干支细判对这件事怎么说（「娶亲、开张、出行、入宅…不宜」「诸事不利」）。
 * 1.28.0（D-0024 第 2 点，R-YXJ-1R0-002）：细判点名宜、忌这件事的，和「百事」「诸事」忌一样记一票（D-0010「书中点名所忌的事；或原文写百事、诸事忌」）；
 * 只笼统说「百事皆吉」这类的不记票（named=false），页面照旧如实说明。
 * 安葬只写「破土」的不算说宜安葬（D-0024 第 3 点），说忌照算。
 */
export function dongXi(event: EventId, d: Pick<BookDay, 'xi' | 'xl'>): { v: '宜' | '忌'; named: boolean } | null {
  if (!d.xi) return null;
  const terms = [...(ALIASES[event] ?? []), ...(DONG_EXTRA[event] ?? [])];
  const yesTerms = event === 'anzang' || event === 'libei' ? terms.filter((t) => t !== '破土') : terms;
  const good = !DONG_BAD.test(d.xl ?? '');
  let v: { v: '宜' | '忌'; named: boolean } | null = null;
  for (const c of d.xi.replace(/（[^）]*）/g, '').split(/[；，。]/)) {
    const neg = /不宜|不利|忌|不吉|凶/.test(c);
    const all = /百事|诸事|凡事/.test(c);
    if (neg && (all || terms.some((t) => c.includes(t)))) return { v: '忌', named: true };
    if (!neg && good && yesTerms.some((t) => c.includes(t))) v = { v: '宜', named: true };
    else if (!neg && good && all && !v) v = { v: '宜', named: false };
  }
  return v;
}
/** 《玉匣记》没有专篇、那一栏用《鳌头通书》专门名单的事（1.12.0 起 24 个入口）：《鳌头》逐日表和专门名单合成一票，以专门名单为准（1.28.0，D-0024 第 1 点）。 */
export const AO_SLOT = new Set<EventId>(EVENTS.filter((e) => e.section.endsWith('（《鳌头通书》）')).map((e) => e.id));

/**
 * 《鳌头》卷三「小兒剃頭」篇（书页 193–194）对这一天的说法（1.24.0，D-0020 追加 B-30；R-YXJ-1N0-001）。
 * 忌：建、破、丙日、丁日、每月十五日、望日（望日按农历十五）。宜：所列八个吉日、四季（辰未戌丑月）午日，
 * 及天德、月德、益后、续世（照《协纪》当日吉神）、黄道（青龙起例）。逐月表不用。
 */
const TT = aoUse('小兒剃頭') as { 吉日: string[]; 宜: string[]; 忌: string[] };
const S2T: Record<string, string> = { 黃道: '黄道', 益後: '益后', 續世: '续世' };
// 1.32.0（D-0028 Q49）：望日按天文实际望（月圆）那天，与真灭没同一套月相（server/astro.ts，北京日期）；每月十五照旧忌
export function aoTitou(f: Pick<DayFacts, 'date' | 'gan' | 'zhi' | 'ganzhi' | 'jianchu' | 'lunarDay' | 'monthZhi'>, jishen: string[]) {
  const ji = TT.忌.filter((x) => x === f.jianchu || x === `${f.gan}日` || (/十五/.test(x) && f.lunarDay === 15) || (/望/.test(x) && phaseOn(f.date) === 2));
  const yi = [
    ...(TT.吉日.includes(f.ganzhi) ? [`${f.ganzhi}日是所列吉日`] : []),
    ...('辰未戌丑'.includes(f.monthZhi) && f.zhi === '午' ? ['是季月的午日'] : []),
    ...TT.宜.map((x) => S2T[x] ?? x).filter((x) => (x === '黄道' ? dayHuangHei(f).label === '黄道' : jishen.includes(x))).map((x) => `逢${x}`),
  ];
  return { ji: ji.map((x) => (/^[建破]$/.test(x) ? `${x}日` : x.replace('每月十五日', '十五').replace('望日', f.lunarDay === 15 ? '十五' : '望日（月圆那天）'))).filter((x, i, a) => a.indexOf(x) === i), yi };
}

/**
 * 1.27.0（D-0023 第 1 点，R-YXJ-1Q0-001）：《协纪辨方书》卷十「月忌日〔止注〕宜：祭祀、宴会、沐浴、整容剃头、整手足甲、求医疗病、补垣、
 * 扫舍宇、修饰垣墙、平治道途（余事不注）」——这几件事月忌日不算忌、不排后（《玉匣记》专项判语照旧）。宴会含满月酒，剃头含剃胎头（同一判定）。
 */
export const YUEJI_YI = new Set<EventId>(['jisi', 'yanke', 'muyu', 'titou', 'qiuyi', 'zhuqiang', 'xiuqiao', 'nibi']);
/** 第六轮回归 A-03：月忌日（不逢月破）《协纪》月表、《诹吉》只写「诸事不宜」的，卷十所宜这几件事按卷十算说可以（逢月破的照月破，忌整容剃头）。 */
const yuejiYi = (event: EventId | undefined, f: DayFacts) => {
  if (!event || !YUEJI_YI.has(event)) return false;
  const ns = baishiJi(f).map((w) => w.name);
  return ns.includes('月忌日') && !ns.some((n) => n.startsWith('月破'));
};

/** 《臞仙》逐月吉凶日：天宁、地宁、人宁为上吉，天和、地和、人和为中吉，其余（建、破、天罡、河魁……）为凶（成化本神机鬼藏章序、《图书集成》本、《玉匣记》刻本三处同；D-0050 更正：此前两组录反）。 */
export const quxianLevel = (g: string): '上吉' | '中吉' | '凶' => (/宁/.test(g) ? '上吉' : /和/.test(g) ? '中吉' : '凶');
export function duizhaoOf(date: string, event?: EventId, f: DayFacts = dayFacts(date)): AlmanacDuizhao {
  const cell = MONTHS[String(f.monthNo)][f.ganzhi];
  const al = event ? ALIASES[event] : undefined;
  const yy = yuejiYi(event, f);
  const books = ORDER.map((id) => {
    if (id === 'quxian') {
      const g = cell.quxian;
      const level = quxianLevel(g);
      return { id, title: BOOKS[id], short: SHORT[id], grade: `${g}（${level}）`, jishen: [], xiongshen: [], yi: [], ji: [], verdict: null as AlmanacDuizhao['books'][number]['verdict'], hits: [] as string[] };
    }
    const b = cell[id];
    let verdict: '宜' | '忌' | '未提' | null = null;
    let hits: string[] = [];
    if (al) {
      const alb = id === 'dong' ? [...al, ...(DONG_EXTRA[event!] ?? [])] : (id === 'xieji' || id === 'zhuji') && XIEJI_ALIASES[event!] ? XIEJI_ALIASES[event!]! : al;
      const yi = hit(b.yi, alb);
      const ji = hit(b.ji, alb);
      const allJi = b.buyi || [...(b.ji ?? []), ...b.yi].some((t) => ALL_JI.test(t));
      if (ji.length) [verdict, hits] = ['忌', ji];
      else if (yi.length) [verdict, hits] = ['宜', yi];
      else if (allJi && yy && (id === 'xieji' || id === 'zhuji')) [verdict, hits] = ['宜', [al[0]]];
      else if (allJi) [verdict, hits] = ['忌', [(b.ji ?? []).find((t) => /百事|诸事/.test(t)) ?? '诸事不宜']]; // 董公写「百事（凶）」等，照录
      else verdict = '未提';
    }
    // 1.32.0（D-0028 Q02）：卷三十五逐事吉日表列了这天的，《协纪》一票算说可以（月表说忌、诸事不宜的仍忌）
    const j35 = id === 'xieji' && event && J35[event] && verdict !== '忌' && b.j35?.includes(J35[event]!) ? J35[event] : undefined;
    if (j35) [verdict, hits] = ['宜', [j35]];
    // 剃头（剃胎头同判）：《鳌头》一票改按卷三剃头篇——篇中说忌的算忌；逐日表说忌的仍忌（从忌）；篇中说宜的算宜；都没说照逐日表（B-30）
    let note: string | undefined = j35 ? `《协纪辨方书》卷三十五「${j35}」列了这天，所以算可以` : verdict === '宜' && yy && (id === 'xieji' || id === 'zhuji') && !hit(b.yi, al ?? []).length ? '月表这天只写「诸事不宜」；卷十说月忌日宜祭祀、宴会、沐浴、整容剃头、求医疗病等十件事，这件事照卷十，算可以' : undefined;
    if (id === 'aotou' && event === 'titou') {
      const t = aoTitou(f, cell.xieji.jishen);
      if (t.ji.length) [verdict, hits] = ['忌', [`剃头篇忌${t.ji.join('、')}`]];
      else if (verdict !== '忌' && t.yi.length) [verdict, hits] = ['宜', [`剃头篇：${t.yi.join('，')}`]];
      note = `按《鳌头通书》卷三专讲剃头的一篇（忌丙日、丁日、建日、破日和每月十五；所列吉日及逢天德、月德、黄道、益后、续世的日子为宜）：${
        t.ji.length ? `这天逢${t.ji.join('、')}，所以算不宜` : verdict === '忌' ? `${t.yi.length ? `这天${t.yi.join('，')}，但` : '篇中没说到这天，'}逐日表说这天不宜，所以算不宜` : t.yi.length ? `这天${t.yi.join('，')}，所以算可以` : `篇中没说到这天；按它的逐日表，这天${verdict === '宜' ? '说可以' : '没有说宜也没有说忌'}`
      }`;
    }
    // 1.28.0（D-0024 第 3 点，R-YXJ-1R0-003）：书里只写宜「破土」（开挖墓穴）、没写「安葬」的，不算说宜安葬（说忌破土的照算不宜）
    if ((event === 'anzang' || event === 'libei') && verdict === '宜' && !note && hits.length && hits.every((h) => !h.includes('葬'))) { // 董公「埋葬」也算说安葬（1.32.0，Q32 K3）
      note = `这天书里宜「${hits.join('、')}」（开挖墓穴），没写「安葬」，不能算它说可以安葬`;
      [verdict, hits] = ['未提', []];
    }
    // 1.28.0（D-0024 第 2 点）：逐日宜忌栏没说到、干支细判点名说到这件事的，按细判记一票；只笼统说「百事皆吉」的不记，如实写出原话
    const xi = id === 'dong' && al && verdict === '未提' ? dongXi(event!, b) : null;
    if (xi?.named) [verdict, hits, note] = [xi.v, [`干支细判：${b.xi}`], `这天${f.ganzhi}日逐日宜忌栏没说到；干支细判说：「${b.xi}」，${xi.v === '忌' ? '所以算不宜' : '所以算可以'}`];
    else if (xi) note = `这天${f.ganzhi}日的干支细判只笼统说：「${b.xi}」，没提这件事，不算票`;
    // 1.28.0（D-0024 第 1 点，R-YXJ-1R0-001）：《玉匣记》那一栏已用《鳌头通书》专门名单的，逐日表和专门名单合成一票，以专门名单为准
    const one = id === 'aotou' && !!event && AO_SLOT.has(event) && (verdict === '宜' || verdict === '忌');
    if (one) note = `这部书专讲这件事的名单上面已经列了；它的逐日表说这天${verdict === '宜' ? '可以' : '不宜'}，以名单为准`;
    // 1.43.0（R-YXJ-2G0-002）：《协纪》月表四个季月「土王用事后……巳、午日添母仓」，只影响同级先后
    const jishen = (id === 'xieji' || id === 'zhuji') && f.tuWang && '巳午'.includes(f.zhi) && !b.jishen.includes('母仓') ? [...b.jishen, '母仓'] : b.jishen;
    return { id, title: BOOKS[id], short: SHORT[id], grade: null, jishen, xiongshen: b.xiongshen, yi: b.yi, ji: b.ji ?? [], verdict, hits, buyi: !!b.buyi && !(yy && id === 'xieji'), ...(note ? { note } : {}), ...(xi && !xi.named ? { xi: xi.v } : {}), ...(id === 'dong' && (verdict === '未提' || verdict === null) && b.zd ? { zd: b.zd } : {}), ...(one ? { one: true as const } : {}) };
  });
  const gaps = books.filter((b) => b.verdict === '忌').map((b) => `《${b.short}》${b.hits.join('、')}`);
  return { monthNo: f.monthNo, ganzhi: f.ganzhi, mapped: !!al, books, gaps };
}
