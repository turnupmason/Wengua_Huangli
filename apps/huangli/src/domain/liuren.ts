/**
 * 大六壬起课：四课、三传、十二天将、课体。
 * 依据：B044《大六壬指南》第一节起课九宗门；B045《六壬大全》卷一 1.1–1.5（涉害计数、昼夜贵人、旬空、驿马）、
 * 课经集 07 稿 2.2（九宗门取用）、2.3（涉害计数）。知识稿 docs/knowledge/liuren/B044*.md、B045*.md。
 * 两书分歧按 B045 第六部分建议：涉害默认 B045 正文计数，B044「孟深仲浅」简法作选项；返吟无克按六日（井栏）；
 * 八专论克不论遥；贵人不避辰戌。AI 录入整理；创始人 2026-12-06 授权默认审定。
 */
import { Solar } from 'lunar-javascript';
import { CHONG, isYang, jiaziIndex, ke, liuqin, xing, xun, zhiAt, zi } from './ganzhi';

/** 干寄宫（「日干入式」）。 */
const JIGONG: Record<string, string> = { 甲: '寅', 乙: '辰', 丙: '巳', 丁: '未', 戊: '巳', 己: '未', 庚: '申', 辛: '戌', 壬: '亥', 癸: '丑' };
/** 各地盘位所寄之干（涉害计数时与地支各计一重）。 */
const JI_GAN: Record<string, string> = { 寅: '甲', 辰: '乙', 巳: '丙戊', 未: '丁己', 申: '庚', 戌: '辛', 亥: '壬', 丑: '癸' };
const GAN_HE: Record<string, string> = { 甲: '己', 乙: '庚', 丙: '辛', 丁: '壬', 戊: '癸', 己: '甲', 庚: '乙', 辛: '丙', 壬: '丁', 癸: '戊' };
/** 三刑（只顺刑）：子卯互刑；寅刑巳、巳刑申、申刑寅；丑刑戌、戌刑未、未刑丑；辰午酉亥自刑。 */
const XING: Record<string, string> = { 子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };
/** 三合（生、旺、墓次序）。 */
const SANHE = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
/** 驿马：三合首之冲。 */
export const yima = (z: string) => CHONG(SANHE.find((s) => s.includes(z))![0]);
/** 昼夜贵人（B045 卷四《贵人歌》：甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸蛇兔藏，六辛逢马虎）。 */
const GUI: Record<string, [string, string]> = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 辛: ['午', '寅'], 壬: ['巳', '卯'], 癸: ['巳', '卯'] };
export const TIANJIANG = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
/** 旬奇（B045 段 3327）。 */
const XUN_QI: Record<string, string> = { 甲子: '丑', 甲戌: '丑', 甲申: '子', 甲午: '子', 甲辰: '亥', 甲寅: '亥' };

export interface LiurenInput {
  /** 日干支，如「甲子」。 */
  dayGz: string;
  /** 占时地支。 */
  hourZhi: string;
  /** 月将（地支），如雨水后为亥。 */
  jiang: string;
  /** 昼夜贵人：省略时按占时，卯至申用昼贵、酉至寅用夜贵（B045 1.3）。 */
  night?: boolean;
  /** 涉害取法：B045 计数（默认）或 B044 孟深仲浅简法。 */
  shehai?: 'B045' | 'B044';
}
export interface LiurenKe { up: string; down: string; rel: '贼' | '克' | null }
export interface LiurenChuan { zhi: string; di: string; jiang: string; liuqin: string; dun: string; kong: boolean }
export interface LiurenKeti { name: string; note: string; src: string }
export interface LiurenPan {
  input: Required<LiurenInput>;
  /** 地盘支 → 天盘支（顺序子丑寅……）。 */
  tian: string[];
  /** 天盘支 → 天将（顺序子丑寅……）。 */
  jiangOf: string[];
  gui: { zhi: string; di: string; shun: boolean; night: boolean };
  ke: [LiurenKe, LiurenKe, LiurenKe, LiurenKe];
  chuan: [LiurenChuan, LiurenChuan, LiurenChuan];
  /** 九宗门所取之法（元首、重审、知一、涉害、见机……）。 */
  method: string;
  keti: LiurenKeti[];
  xun: { head: string; kong: [string, string]; ding: string };
  /** 取传经过，一步一句。 */
  steps: string[];
}

const uniq = <T,>(xs: T[]) => [...new Set(xs)];

export function liuren(inp: LiurenInput): LiurenPan {
  const { dayGz, hourZhi, jiang } = inp;
  if (jiaziIndex(dayGz) < 0 || zi(hourZhi) < 0 || zi(jiang) < 0) throw new Error('liuren input');
  const g = dayGz[0];
  const z = dayGz[1];
  const night = inp.night ?? !(zi(hourZhi) >= 3 && zi(hourZhi) <= 8);
  const shehaiWay = inp.shehai ?? 'B045';
  const off = zi(jiang) - zi(hourZhi);
  const tian = (d: string) => zhiAt(zi(d) + off);
  const diOf = (t: string) => zhiAt(zi(t) - off);
  const jg = JIGONG[g];
  const yang = isYang(g);
  const steps: string[] = [`月将${jiang}加${hourZhi}时，天盘${off % 12 === 0 ? '与地盘同位（伏吟）' : (off + 12) % 12 === 6 ? '与地盘对冲（返吟）' : '顺布'}。`];

  const rel = (up: string, down: string): LiurenKe['rel'] => (ke(xing(up), xing(down)) ? '克' : ke(xing(down), xing(up)) ? '贼' : null);
  const mk = (up: string, down: string): LiurenKe => ({ up, down, rel: rel(up, down) });
  const k1 = mk(tian(jg), g);
  const k2 = mk(tian(k1.up), k1.up);
  const k3 = mk(tian(z), z);
  const k4 = mk(tian(k3.up), k3.up);
  const ke4: [LiurenKe, LiurenKe, LiurenKe, LiurenKe] = [k1, k2, k3, k4];
  const ganUp = k1.up;
  const zhiUp = k3.up;
  const distinct = new Set([`${k1.up}/${jg}`, `${k2.up}/${k2.down}`, `${k3.up}/${k3.down}`, `${k4.up}/${k4.down}`]).size;
  const fuyin = ((off % 12) + 12) % 12 === 0;
  const fanyin = ((off % 12) + 12) % 12 === 6;
  const bazhuan = jg === z;

  let first = '';
  let mid = '';
  let last = '';
  let method = '';
  const zei = uniq(ke4.filter((k) => k.rel === '贼').map((k) => k.up));
  const keUp = uniq(ke4.filter((k) => k.rel === '克').map((k) => k.up));

  /** 涉害：B045 顺行回本家数受克重数；相等看所临地盘孟仲，复等刚日干上、柔日支上（缀瑕）。 */
  const shehai = (pool: string[]): [string, string] => {
    let tied = pool;
    if (shehaiWay === 'B045') {
      const depth = (x: string) => {
        let n = 0;
        for (let p = zi(diOf(x)) + 1; zhiAt(p) !== x; p++) {
          const at = zhiAt(p);
          if (ke(xing(at), xing(x))) n++;
          for (const gg of JI_GAN[at] ?? '') if (ke(xing(gg), xing(x))) n++;
        }
        return n;
      };
      const ds = pool.map((x) => [x, depth(x)] as const);
      steps.push(`涉害计数：${ds.map(([x, n]) => `${x}临${diOf(x)}受克${n}重`).join('，')}。`);
      const max = Math.max(...ds.map((d) => d[1]));
      tied = ds.filter((d) => d[1] === max).map((d) => d[0]);
      if (tied.length === 1) return [tied[0], '涉害'];
    }
    const meng = tied.filter((x) => '寅申巳亥'.includes(diOf(x)));
    if (meng.length === 1) return [meng[0], '见机'];
    if (meng.length === 0) {
      const zhong = tied.filter((x) => '子午卯酉'.includes(diOf(x)));
      if (zhong.length === 1) return [zhong[0], '察微'];
    }
    return [yang ? ganUp : zhiUp, '缀瑕'];
  };
  const byZeiKe = () => {
    const cands = zei.length ? zei : keUp;
    steps.push(zei.length ? `下贼上：${zei.join('、')}。` : `无下贼上；上克下：${keUp.join('、')}。`);
    if (cands.length === 1) {
      first = cands[0];
      method = zei.length ? '重审' : '元首';
    } else {
      const bi = cands.filter((c) => isYang(c) === yang);
      steps.push(`不止一处，${yang ? '阳' : '阴'}日取${yang ? '阳' : '阴'}神：${bi.join('、') || '俱不比'}。`);
      if (bi.length === 1) {
        first = bi[0];
        method = '知一';
      } else [first, method] = shehai(bi.length ? bi : cands);
    }
    mid = tian(first);
    last = tian(mid);
  };

  if (fuyin) {
    // 伏吟：有克取克；无克刚干柔支发用，依次取刑，初自刑则中取另一处（杜传），中自刑或刑回初则取冲。
    const k = k1.rel ? k1.up : null;
    let firstIsGan: boolean;
    if (k) {
      first = k;
      firstIsGan = true;
      steps.push(`伏吟有克，取${k}发用。`);
    } else {
      first = yang ? ganUp : zhiUp;
      firstIsGan = yang;
      steps.push(`伏吟无克，${yang ? '刚日取干上神' : '柔日取支上神'}${first}发用。`);
    }
    mid = XING[first] === first ? (firstIsGan ? zhiUp : ganUp) : XING[first];
    last = XING[mid] === mid || XING[mid] === first ? CHONG(mid) : XING[mid];
    method = k ? '伏吟' : yang ? '自任' : '自信';
    if (XING[first] === first) method += '·杜传';
  } else if (zei.length || keUp.length) {
    byZeiKe();
    if (fanyin) method = `返吟·${method}`;
    else if (bazhuan) method = `八专·${method}`;
  } else if (fanyin) {
    first = yima(z);
    mid = zhiUp;
    last = ganUp;
    method = '返吟·无依（井栏）';
    steps.push(`返吟无克：以日支驿马${first}发用，中传支上、末传干上。`);
  } else if (bazhuan) {
    first = yang ? zhiAt(zi(ganUp) + 2) : zhiAt(zi(k4.up) - 2);
    mid = ganUp;
    last = ganUp;
    method = '八专';
    steps.push(`八专无克（论克不论遥）：${yang ? `刚日从干上神${ganUp}顺数三位` : `柔日从支阴神${k4.up}逆数三位`}得${first}；中末归干上。`);
  } else {
    const far = uniq([k2.up, k3.up, k4.up]);
    const shenKeRi = far.filter((x) => ke(xing(x), xing(g)));
    const riKeShen = far.filter((x) => ke(xing(g), xing(x)));
    const pool = shenKeRi.length ? shenKeRi : riKeShen;
    if (pool.length) {
      const bi = pool.filter((c) => isYang(c) === yang);
      first = pool.length === 1 ? pool[0] : bi.length === 1 ? bi[0] : (bi[0] ?? pool[0]);
      method = shenKeRi.length ? '蒿矢' : '弹射';
      steps.push(`四课无克，取遥克：${shenKeRi.length ? `神遥克日 ${shenKeRi.join('、')}` : `日遥克神 ${riKeShen.join('、')}`}，用${first}。`);
      mid = tian(first);
      last = tian(mid);
    } else if (distinct === 4) {
      if (yang) {
        first = tian('酉');
        mid = zhiUp;
        last = ganUp;
        method = '昴星·虎视转蓬';
      } else {
        first = diOf('酉');
        mid = ganUp;
        last = zhiUp;
        method = '昴星·冬蛇掩目';
      }
      steps.push(`无克无遥克，四课俱全：${yang ? '刚日取地盘酉上神' : '柔日取天盘酉下神'}${first}发用。`);
    } else {
      first = yang ? tian(JIGONG[GAN_HE[g]]) : SANHE.map((s) => s.indexOf(z) >= 0 && s[(s.indexOf(z) + 1) % 3]).find(Boolean) as string;
      mid = ganUp;
      last = ganUp;
      method = '别责';
      steps.push(`四课不备，无克无遥：${yang ? `刚日取合干${GAN_HE[g]}寄宫上神` : '柔日取支三合前一辰'}${first}；中末归干上。`);
    }
  }

  // 天将：日干昼夜贵人，乘天盘该支；所临地盘亥子丑寅卯辰为顺，巳至戌为逆。
  const guiZhi = GUI[g][night ? 1 : 0];
  const guiDi = diOf(guiZhi);
  const shun = '亥子丑寅卯辰'.includes(guiDi);
  const jiangOf = Array.from({ length: 12 }, (_, i) => TIANJIANG[(((shun ? i - zi(guiZhi) : zi(guiZhi) - i) % 12) + 12) % 12]);
  const xn = xun(dayGz);
  const headIdx = jiaziIndex(xn.head);
  const dunOf = (x: string) => {
    for (let k = 0; k < 10; k++) if (zhiAt(zi(xn.head[1]) + k) === x) return '甲乙丙丁戊己庚辛壬癸'[(headIdx + k) % 10];
    return '';
  };
  const ding = zhiAt(zi(xn.head[1]) + 3);
  const chuan = [first, mid, last].map((x) => ({ zhi: x, di: diOf(x), jiang: jiangOf[zi(x)], liuqin: liuqin(g, x), dun: dunOf(x), kong: xn.kong.includes(x) })) as [LiurenChuan, LiurenChuan, LiurenChuan];

  const keti = ketiOf({ g, z, jg, off, ke4, chuan, method, shun, guiDi, hourZhi, xunHead: xn.head, tian, jiangOf });
  return {
    input: { dayGz, hourZhi, jiang, night, shehai: shehaiWay },
    tian: Array.from({ length: 12 }, (_, i) => tian(zhiAt(i))),
    jiangOf,
    gui: { zhi: guiZhi, di: guiDi, shun, night },
    ke: ke4,
    chuan,
    method,
    keti,
    xun: { ...xn, ding },
    steps,
  };
}

/** 课体（B044 第三节、B045 课目）：只列条件能由盘面直接判定的；行年、太岁、旺相等另需资料的不判。 */
function ketiOf(c: { g: string; z: string; jg: string; off: number; ke4: LiurenKe[]; chuan: LiurenChuan[]; method: string; shun: boolean; guiDi: string; hourZhi: string; xunHead: string; tian: (d: string) => string; jiangOf: string[] }): LiurenKeti[] {
  const out: LiurenKeti[] = [];
  const add = (name: string, note: string, src = '《大六壬指南》') => out.push({ name, note, src });
  const m = c.method;
  const NOTE: Record<string, string> = {
    元首: '象天，先喜后忧，事简', 重审: '法地，先迷后利', 知一: '得一为宜；事起同类', 涉害: '艰难稽迟，苦尽甘来', 见机: '宜速决', 察微: '宜究精微，防暗害', 缀瑕: '两雄相争、牵连日久',
    蒿矢: '力弱，所卜难成；始惊终无事', 弹射: '力弱；己谋人，利客', 别责: '无力，利守；事不备', 八专: '帷簿不修，不利妇人', 自任: '伏吟刚日，主静', 自信: '伏吟柔日，主静', 伏吟: '主静',
    虎视转蓬: '出外稽留', 冬蛇掩目: '虚惊不伤人', '无依（井栏）': '来去不定，主远', 返吟: '反复不定',
  };
  for (const part of m.split('·')) if (NOTE[part]) add(part === '八专' ? '八专（帷簿）' : part, NOTE[part], ['缀瑕', '涉害'].includes(part) ? '《六壬大全》' : '《大六壬指南》');
  if (m.startsWith('返吟') && !m.includes('无依')) add('返吟', NOTE['返吟']);
  const cz = c.chuan.map((x) => x.zhi);
  const set = new Set(cz);
  const all = (s: string) => [...s].every((x) => set.has(x));
  if (new Set(cz).size === 1) add('独足', '三传同一神，事难行', '《六壬大全》');
  if (cz.every((x) => '子午卯酉'.includes(x))) add('三交', '藏匿阴私');
  if (cz.every((x) => '寅申巳亥'.includes(x)) && new Set(cz).size === 3) add('玄胎', '隐匿或胎孕');
  if (cz.every((x) => '辰戌丑未'.includes(x)) && new Set(cz).size === 3) add('稼穑', '自微至著');
  for (const [s, name, note] of [['亥卯未', '曲直', '福者增福，祸者增祸'], ['巳酉丑', '从革', '革故鼎新，刑伤'], ['寅午戌', '炎上', '急进，亲傍'], ['申子辰', '润下', '宜施惠']] as const) if (all(s)) add(name, note);
  if (cz.join('') === '午卯子') add('高盖乘轩', '有官迁，无官反生口舌');
  if (cz[0] === '卯' && c.chuan[0].di === '申') add('斫轮', '有官迁，无官反生口舌');
  if (cz[0] === '戌' && c.chuan[0].di === '巳') add('铸印', '有官迁，无官反生口舌');
  if (c.chuan[0].jiang === '贵人') add('富贵', '贵人发用，增财喜庆');
  if (cz[0] === yima(c.z)) add('官爵', '驿马发用，升迁；常人摇动');
  if ('卯酉'.includes(c.guiDi)) add('励德', '贵人临卯酉，贵人不安');
  if (c.ke4.every((k) => k.rel === '克')) add('无禄', '四课皆上克下，最凶');
  if (c.ke4.every((k) => k.rel === '贼')) add('绝嗣', '四课皆下克上，尤凶');
  const k1 = c.ke4[0];
  if (k1.up === c.z && ke(xing(c.z), xing(c.g))) add('乱首', '支加干而克干，悖逆');
  if (k1.up === c.z && ke(xing(c.g), xing(c.z)) && cz[0] === c.z) add('赘婿', '支加干被克发用，屈身于人');
  for (const k of [c.ke4[0], c.ke4[2]]) {
    if ('辰戌'.includes(k.up) && ['六合', '青龙'].includes(c.jiangOf[zi(k.up)])) {
      add('斩关', '魁罡加干支、乘六合或青龙，奔波不定');
      break;
    }
  }
  if (ke(xing(c.hourZhi), xing(c.g)) && ke(xing(cz[0]), xing(c.g))) add('天网', '时与用神并克日干，囚系、凶病');
  if ('乙戊己辛壬'.includes(c.g) && '子午卯酉'.includes(c.z) && c.tian(c.z) === '丑') add('九丑', '家长有灾');
  const [j0, j2] = [c.chuan[0].jiang, c.chuan[2].jiang];
  if (cz.some((x) => '卯酉'.includes(x)) && ((j0 === '天后' && j2 === '六合') || (j0 === '六合' && j2 === '天后'))) add(j0 === '天后' ? '淫泆（泆女）' : '淫泆（狡童）', '淫奔', '《六壬大全》');
  if (cz.includes(c.xunHead[1])) add('六仪', '旬首入传', '《六壬大全》');
  if (cz.includes(XUN_QI[c.xunHead])) add('三奇', '旬奇入传', '《六壬大全》');
  return out;
}

/** 由公历日期时刻定日干支、时支、月将（月将按中气换将，B044 第一节第 2 步）。依赖 lunar-javascript。 */
export function liurenInputOf(y: number, m: number, d: number, hh: number, mm: number): { dayGz: string; hourZhi: string; jiang: string; qi: string } {
  const lunar = Solar.fromYmdHms(y, m, d, hh, mm, 0).getLunar();
  const qi = prevZhongqi(lunar, Solar.fromYmdHms(y, m, d, hh, mm, 0).toYmdHms());
  const JIANG: Record<string, string> = { 雨水: '亥', 春分: '戌', 谷雨: '酉', 小满: '申', 夏至: '未', 大暑: '午', 处暑: '巳', 秋分: '辰', 霜降: '卯', 小雪: '寅', 冬至: '丑', 大寒: '子' };
  return { dayGz: lunar.getDayInGanZhiExact(), hourZhi: lunar.getTimeZhi(), jiang: JIANG[qi], qi };
}

// lunar-javascript 无类型；只用到这几个方法。
type LunarLike = { getJieQiTable(): Record<string, { toYmdHms(): string }> };
const ZHONGQI = ['雨水', '春分', '谷雨', '小满', '夏至', '大暑', '处暑', '秋分', '霜降', '小雪', '冬至', '大寒'];
/** 不晚于该时刻的最近一个中气名。 */
function prevZhongqi(lunar: LunarLike, at: string): string {
  const table = lunar.getJieQiTable();
  const name: Record<string, string> = { DONG_ZHI: '冬至', DA_HAN: '大寒', YU_SHUI: '雨水' };
  let best = '';
  let bestAt = '';
  for (const [k, s] of Object.entries(table)) {
    const n = name[k] ?? k;
    const t = s.toYmdHms();
    if (ZHONGQI.includes(n) && t <= at && t > bestAt) {
      best = n;
      bestAt = t;
    }
  }
  return best;
}

