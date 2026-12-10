/**
 * 诸书对照与查漏补缺（ZHENGLI 11.4 G1；创始人 2026-12-06「玉匣记不是唯一，要做很多对比」「查漏补缺做到极致」）。
 * 数据 ./data/duizhao-720.json 由 docs/sources/data/duizhao_build.py 生成（协纪月表、鳌头逐日、诹吉便览逐日、臞仙逐月吉凶日、
 * 1.14.0 起加董公逐日、历学会通逐日（D-0010）；
 * 节气月 × 日干支 720 格），与 docs 副本逐字节相同（tests/duizhao.test.ts）。只作对照与提醒，不改《玉匣记》口径的判定。
 */
import DZ from './data/duizhao-720.json';
import { aoUse } from './aotou';
import { baishiJi, dayFacts, dayHuangHei, type DayFacts } from './yuxiaji';
import type { AlmanacDuizhao, EventId } from '../src/domain/almanacShared';

type BookDay = { jishen: string[]; xiongshen: string[]; yi: string[]; ji?: string[]; buyi?: boolean };
type Cell = { xieji: BookDay; aotou: BookDay; zhuji: BookDay; quxian: string; dong: BookDay; lixue: BookDay };
const MONTHS = DZ.months as unknown as Record<string, Record<string, Cell>>;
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
  nibi: ['泥饰', '泥墙'], chaiwu: ['破屋'], xiuqiao: ['平治道涂', '治路'], yanke: ['会亲', '宴会', '会客'], chengfu: ['成服'],
  chuling: ['除服'], shoumu: ['寿木', '生坟'], andui: ['碓'], anji: ['经络'], ranbu: ['起染'], zaojiu: ['酝酿', '造酒'], hejiang: ['合酱'],
  yangcan: ['养蚕'], gehe: ['收割'], gemi: ['割蜂'], shixin: ['试新'], shezhai: ['设斋', '设醮', '建醮'], kezhang: ['雕刻'],
  xiezhen: ['绘像'], chuhuo: ['出火', '香火'], susong: ['词讼'], shangshu: ['表章', '上表', '纳表'], shoufeng: ['受封', '袭爵', '拜封'],
  chuchong: ['塞鼠', '塞穴', '断蚁'], guanji: ['冠带', '冠笄'], maima: ['纳畜'], maoniu: ['纳畜'], maizhu: ['纳畜'], maiqin: ['纳畜'],
  yangzi: ['进人口'], dingsang: ['定磉'], shuzhu: ['竖柱'],
};
const ALL_JI = /诸事不宜|诸事不吉|百事不吉|百事不宜|凡事不宜|凡事不吉/;
const ORDER = ['xieji', 'zhuji', 'aotou', 'quxian', 'dong', 'lixue'] as const;
const SHORT: Record<string, string> = { xieji: '协纪辨方书', zhuji: '诹吉便览', aotou: '鳌头通书', quxian: '臞仙肘后神枢', dong: '董公选择日要览', lixue: '历学会通' };

const hit = (list: string[] | undefined, al: string[]) => (list ?? []).filter((t) => al.some((a) => t.includes(a)));

/**
 * 《鳌头》卷三「小兒剃頭」篇（书页 193–194）对这一天的说法（1.24.0，D-0020 追加 B-30；R-YXJ-1N0-001）。
 * 忌：建、破、丙日、丁日、每月十五日、望日（望日按农历十五）。宜：所列八个吉日、四季（辰未戌丑月）午日，
 * 及天德、月德、益后、续世（照《协纪》当日吉神）、黄道（青龙起例）。逐月表不用。
 */
const TT = aoUse('小兒剃頭') as { 吉日: string[]; 宜: string[]; 忌: string[] };
const S2T: Record<string, string> = { 黃道: '黄道', 益後: '益后', 續世: '续世' };
export function aoTitou(f: Pick<DayFacts, 'gan' | 'zhi' | 'ganzhi' | 'jianchu' | 'lunarDay' | 'monthZhi'>, jishen: string[]) {
  const ji = TT.忌.filter((x) => x === f.jianchu || x === `${f.gan}日` || (/十五|望/.test(x) && f.lunarDay === 15));
  const yi = [
    ...(TT.吉日.includes(f.ganzhi) ? [`${f.ganzhi}日是所列吉日`] : []),
    ...('辰未戌丑'.includes(f.monthZhi) && f.zhi === '午' ? ['是季月的午日'] : []),
    ...TT.宜.map((x) => S2T[x] ?? x).filter((x) => (x === '黄道' ? dayHuangHei(f).label === '黄道' : jishen.includes(x))).map((x) => `逢${x}`),
  ];
  return { ji: ji.map((x) => (/^[建破]$/.test(x) ? `${x}日` : x.replace('每月十五日', '十五').replace('望日', '十五'))).filter((x, i, a) => a.indexOf(x) === i), yi };
}

/**
 * 1.27.0（D-0023 第 1 点，R-YXJ-1Q0-001）：《协纪辨方书》卷十「月忌日〔止注〕宜：祭祀、宴会、沐浴、整容剃头、整手足甲、求医疗病、补垣、
 * 扫舍宇、修饰垣墙、平治道途（余事不注）」——这几件事月忌日不算忌、不排后（《玉匣记》专项判语照旧）。宴会含满月酒，剃头含剃胎头（同一判定）。
 */
export const YUEJI_YI = new Set<EventId>(['jisi', 'yanke', 'muyu', 'titou', 'qiuyi', 'zhuqiang', 'xiuqiao']);
/** 第六轮回归 A-03：月忌日（不逢月破）《协纪》月表、《诹吉》只写「诸事不宜」的，卷十所宜这几件事按卷十算说可以（逢月破的照月破，忌整容剃头）。 */
const yuejiYi = (event: EventId | undefined, f: DayFacts) => {
  if (!event || !YUEJI_YI.has(event)) return false;
  const ns = baishiJi(f).map((w) => w.name);
  return ns.includes('月忌日') && !ns.some((n) => n.startsWith('月破'));
};

export function duizhaoOf(date: string, event?: EventId, f: DayFacts = dayFacts(date)): AlmanacDuizhao {
  const cell = MONTHS[String(f.monthNo)][f.ganzhi];
  const al = event ? ALIASES[event] : undefined;
  const yy = yuejiYi(event, f);
  const books = ORDER.map((id) => {
    if (id === 'quxian') {
      const g = cell.quxian;
      const level = /和/.test(g) ? '上吉' : /宁/.test(g) ? '中吉' : '凶';
      return { id, title: BOOKS[id], short: SHORT[id], grade: `${g}（${level}）`, jishen: [], xiongshen: [], yi: [], ji: [], verdict: null as AlmanacDuizhao['books'][number]['verdict'], hits: [] as string[] };
    }
    const b = cell[id];
    let verdict: '宜' | '忌' | '未提' | null = null;
    let hits: string[] = [];
    if (al) {
      const yi = hit(b.yi, al);
      const ji = hit(b.ji, al);
      const allJi = b.buyi || [...(b.ji ?? []), ...b.yi].some((t) => ALL_JI.test(t));
      if (ji.length) [verdict, hits] = ['忌', ji];
      else if (yi.length) [verdict, hits] = ['宜', yi];
      else if (allJi && yy && (id === 'xieji' || id === 'zhuji')) [verdict, hits] = ['宜', [al[0]]];
      else if (allJi) [verdict, hits] = ['忌', [(b.ji ?? []).find((t) => /百事|诸事/.test(t)) ?? '诸事不宜']]; // 董公写「百事（凶）」等，照录
      else verdict = '未提';
    }
    // 剃头（剃胎头同判）：《鳌头》一票改按卷三剃头篇——篇中说忌的算忌；逐日表说忌的仍忌（从忌）；篇中说宜的算宜；都没说照逐日表（B-30）
    let note: string | undefined = verdict === '宜' && yy && (id === 'xieji' || id === 'zhuji') && !hit(b.yi, al ?? []).length ? '月表这天只写「诸事不宜」；卷十说月忌日宜祭祀、宴会、沐浴、整容剃头、求医疗病等十件事，这件事按卷十算说可以' : undefined;
    if (id === 'aotou' && event === 'titou') {
      const t = aoTitou(f, cell.xieji.jishen);
      if (t.ji.length) [verdict, hits] = ['忌', [`剃头篇忌${t.ji.join('、')}`]];
      else if (verdict !== '忌' && t.yi.length) [verdict, hits] = ['宜', [`剃头篇：${t.yi.join('，')}`]];
      note = `按这部书卷三专讲剃头的一篇（忌丙日、丁日、建日、破日和每月十五；所列吉日及逢天德、月德、黄道、益后、续世的日子为宜）：${
        t.ji.length ? `这天逢${t.ji.join('、')}，算说不宜` : verdict === '忌' ? `${t.yi.length ? `这天${t.yi.join('，')}，但` : '篇中没说到这天，'}逐日表这天说不宜，从不宜` : t.yi.length ? `这天${t.yi.join('，')}，算说可以` : `篇中没说到这天；按它的逐日表，这天${verdict === '宜' ? '说可以' : '没有说宜也没有说忌'}`
      }`;
    }
    return { id, title: BOOKS[id], short: SHORT[id], grade: null, jishen: b.jishen, xiongshen: b.xiongshen, yi: b.yi, ji: b.ji ?? [], verdict, hits, buyi: !!b.buyi && !(yy && id === 'xieji'), ...(note ? { note } : {}) };
  });
  const gaps = books.filter((b) => b.verdict === '忌').map((b) => `《${b.short}》${b.hits.join('、')}`);
  return { monthNo: f.monthNo, ganzhi: f.ganzhi, mapped: !!al, books, gaps };
}
