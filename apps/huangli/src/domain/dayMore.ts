/**
 * 「古书论日」补充：七十二候、节令日（三伏、数九、社日、腊日、入梅出梅）与月相、《四民月令》本月家事农事。
 * 出处（AI 录入整理；创始人 2026-12-06 授权默认审定）：
 * - 七十二候：《协纪辨方书》卷十二气候（docs/knowledge/zeri/B007/12-13-卷十二至十三-公规.md:101–133）；
 *   《开元占经》卷九十三易候（docs/knowledge/tianwen/B031-开元占经/卷92-96.md:379–457，data B031-ncl-j93-qishier-hou.json；抄本 71 候，次序与《协纪》不全同）。
 * - 三伏、霉天、二社：《协纪》12-13.md:95–99；《臞仙肘后神枢》B079-下卷-候气神符鳌极.md:161–183（data B079-v2-tuifa.json）；《鳌头通书》B013/part2…:137–140。
 *   社日两说：《协纪》引《历例》「二分前后近戊」；《臞仙》《鳌头》立春、立秋后第五戊（交节午后当日不计）＝ server/yuxiaji.ts sheRi（判定不改，这里只并列）。
 * - 腊日：《臞仙》冬至后第三戌（冬至当日戌计一；第三戌仍在十一月用第四戌），《鳌头》同。
 * - 数九：冬至当日起九日一九（《宝宝起名实用宝典》万年历栏，docs/knowledge/qiming/B094/06-p168-p223.md:169）。
 * - 《四民月令》：docs/knowledge/suishi/B020-四民月令.md，data B020-yueling.json（农历月；医药、名物、体例类与崔寔自注不列）。
 * - 月相：src/domain/moon.ts phaseOn（上弦、望、下弦）；朔即农历初一。
 */
import { Solar } from 'lunar-javascript';
import { type BookEntry, type BookTables } from './bookDay';
import { phaseOn } from './moon';
import { toJian } from './fanti';

export const DAY_MORE_TABLES = ['sources/data/B020-yueling.json'];

// 《协纪》卷十二七十二候，自立春初候起（12-13.md:105–130，已按今人注改 OCR 误字）
const XIEJI_HOU = [
  ['立春', '东风解冻', '蛰虫始振', '鱼陟负冰'], ['雨水', '獭祭鱼', '候雁北', '草木萌动'], ['惊蛰', '桃始华', '仓庚鸣', '鹰化为鸠'],
  ['春分', '玄鸟至', '雷乃发声', '始电'], ['清明', '桐始华', '田鼠化为鴽', '虹始见'], ['谷雨', '萍始生', '鸣鸠拂其羽', '戴胜降于桑'],
  ['立夏', '蝼蝈鸣', '蚯蚓出', '王瓜生'], ['小满', '苦菜秀', '靡草死', '麦秋至'], ['芒种', '螳螂生', '鵙始鸣', '反舌无声'],
  ['夏至', '鹿角解', '蜩始鸣', '半夏生'], ['小暑', '温风至', '蟋蟀居壁', '鹰始挚'], ['大暑', '腐草为萤', '土润溽暑', '大雨时行'],
  ['立秋', '凉风至', '白露降', '寒蝉鸣'], ['处暑', '鹰乃祭鸟', '天地始肃', '禾乃登'], ['白露', '鸿雁来', '玄鸟归', '群鸟养羞'],
  ['秋分', '雷始收声', '蛰虫坯户', '水始涸'], ['寒露', '鸿雁来宾', '雀入大水为蛤', '菊有黄华'], ['霜降', '豺乃祭兽', '草木黄落', '蛰虫咸俯'],
  ['立冬', '水始冰', '地始冻', '雉入大水为蜃'], ['小雪', '虹藏不见', '天气上升，地气下降', '闭塞而成冬'], ['大雪', '鹖鴠不鸣', '虎始交', '荔挺出'],
  ['冬至', '蚯蚓结', '麋角解', '水泉动'], ['小寒', '雁北乡', '鹊始巢', '雉雊'], ['大寒', '鸡乳', '征鸟厉疾', '水泽腹坚'],
];
/**
 * 《开元占经》易候与《协纪》各候的对应（键＝自立春初候起第几候，从 0 数）：先按同一物候对，夹在两个已对上的候之间、
 * 位置相当的按位置对（如雨水末候「始雨水」、小暑末候「鹰乃学习」）。抄本只 71 候：春分后多「蛰虫咸动」「蛰虫开户始出」、
 * 秋分多「杀气浸上」「阳气始衰」、大雪多「芸始生」，少鸣鸠拂其羽、大雨时行、草木黄落、蛰虫咸俯和大寒后两候——这六候对不上，不列。
 * 写法照 data B031-ncl-j93-qishier-hou.json 转简体；「田鼠化为駕」抄本字形照录。
 */
const KAIYUAN_HOU: Record<number, string> = {
  0: '东风解冻', 1: '蛰虫出振', 2: '鱼上负冰', 3: '獭祭鱼', 4: '鸿雁归', 5: '始雨水', 6: '桃始华', 7: '鸧鹒鸣', 8: '鹰化为鸠', 9: '玄鸟至', 10: '雷始发声', 11: '电始见',
  12: '桐始华', 13: '田鼠化为駕', 14: '虹始见', 15: '萍始生', 17: '戴胜降于桑', 18: '蝼蝈鸣', 19: '蚯蚓出', 20: '王瓜生', 21: '苦菜秀', 22: '靡草死', 23: '小暑至',
  24: '螳螂生', 25: '鵙始鸣', 26: '反舌无声', 27: '鹿角解', 28: '蝉始鸣', 29: '半夏生', 30: '木槿荣', 31: '蟋蟀居辟', 32: '鹰乃学习', 33: '腐草化为萤', 34: '土润溽暑',
  36: '凉风至', 37: '白露降', 38: '寒蝉鸣', 39: '鹰祭鸟', 40: '天地始肃', 41: '暴风至', 42: '鸿雁来', 43: '玄鸟归', 44: '群鸟养羞', 45: '雷收声', 46: '蛰虫附户', 47: '水始涸',
  48: '鸿雁来宾', 49: '雀入大水化为蛤', 50: '菊有黄华', 51: '豺祭兽', 54: '水始冰', 55: '地始冻', 56: '野鸡入水化为蜃', 57: '虹藏不见', 58: '水益壮', 59: '地始坼',
  60: '鹖鸟鸣', 61: '虎始交', 62: '荔挺出', 63: '蚯蚓结', 64: '麋角解', 65: '水泉动', 66: '雁北向', 67: '鹊始巢', 68: '雉始雊', 69: '鸡始乳',
};
/** 每一候的白话（与 XIEJI_HOU 同次序，自立春初候起）；古人以为「鹰化为鸠」这类是一物变另一物，白话只说看到的变化。 */
const HOU_PLAIN = [
  '春风吹来，冰开始化', '冬眠的虫开始苏醒', '鱼游上来，背着碎冰',
  '水獭捕鱼，摆在岸边', '大雁往北飞回', '草木开始发芽',
  '桃花开了', '黄鹂开始叫', '鹰少了，斑鸠多了',
  '燕子飞回来了', '开始打雷', '开始见闪电',
  '泡桐开花', '田鼠少了，鹌鹑多了', '雨后开始见彩虹',
  '浮萍长出来', '斑鸠理羽毛，催人播种', '戴胜鸟落在桑树上',
  '蛙开始叫', '蚯蚓钻出地面', '王瓜藤长起来',
  '苦菜长得茂盛', '喜阴的细草枯了', '麦子熟了',
  '小螳螂孵出来', '伯劳鸟开始叫', '百舌鸟不叫了',
  '鹿角脱落', '知了开始叫', '半夏（一种草药）长出来',
  '吹来热风', '蟋蟀躲到墙边避暑', '小鹰学着捕食',
  '萤火虫出来了', '土地潮湿，天气闷热', '常下大雨',
  '吹起凉风', '早晨有了露水', '寒蝉开始叫',
  '鹰大量捕鸟', '天地开始萧瑟', '庄稼成熟',
  '大雁南飞', '燕子飞回南方', '鸟儿储备过冬的食物',
  '不再打雷', '虫子封好洞口准备过冬', '河湖的水渐渐落下',
  '最后一批大雁南来', '雀鸟少了，海边蛤蜊多了', '菊花开了',
  '豺捕兽储食', '草木枯黄落叶', '虫子都藏进洞里冬眠',
  '水开始结冰', '地面开始冻上', '野鸡少了，海边大蛤多了',
  '不再见到彩虹', '天地之气不相通', '天地闭塞，进入寒冬',
  '寒号鸟也不叫了', '老虎开始求偶', '马兰草冒出新芽',
  '蚯蚓在土里蜷成一团', '麋鹿角脱落', '地下的泉水开始流动',
  '大雁准备北飞', '喜鹊开始筑巢', '野鸡鸣叫求偶',
  '母鸡开始孵小鸡', '鹰隼捕食最凶猛', '湖面冰冻得最厚',
];
const HOU_NAME = ['初候', '次候', '末候'];
/** 白话里说第几候。 */
export const HOU_NTH = ['第一候', '第二候', '第三候'];

const ymd = (s: any): string => s.toYmd();
const day0 = (s: any) => Solar.fromYmd(s.getYear(), s.getMonth(), s.getDay());
const diff = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const ganOf = (s: any): string => s.getLunar().getDayGan();
const zhiOf = (s: any): string => s.getLunar().getDayZhi();
/** 从 s（含当天）起第 n 个日干（或日支）为 c 的日子。 */
function nth(s: any, c: string, n: number) {
  let d = day0(s);
  for (let k = 0; ; d = d.next(1)) if ((ganOf(d) === c || zhiOf(d) === c) && ++k === n) return d;
}
const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const table = (y: number) => Solar.fromYmd(y, 6, 1).getLunar().getJieQiTable();

/** 这天在第几候：最近一个节气（含当天）起每五日一候，第三候到下一个节气前。 */
export function houOf(y: number, m: number, d: number) {
  const l = Solar.fromYmd(y, m, d).getLunar();
  const q = l.getPrevJieQi(true);
  const name: string = q.getName();
  const n = diff(ymd(q.getSolar()), `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  const k = Math.min(2, Math.floor(n / 5));
  const row = XIEJI_HOU.findIndex((r) => r[0] === name);
  return { qi: name, n, k, idx: row * 3 + k, xieji: XIEJI_HOU[row][k + 1], plain: HOU_PLAIN[row * 3 + k], kaiyuan: KAIYUAN_HOU[row * 3 + k] as string | undefined };
}

/** 社日两说：《臞仙》《鳌头》立春、立秋后第五戊；《协纪》春分、秋分前后最近的戊日（前后一样近时两个都列）。 */
export function sheDays(y: number) {
  const t = table(y);
  const wu5 = (k: string) => {
    const s = t[k];
    let off = (4 - s.getLunar().getDayGanIndex() + 10) % 10;
    if (off === 0 && s.getHour() >= 12) off = 10; // 交节在午后，当天不算第一戊
    return ymd(day0(s).next(off + 40));
  };
  const near = (k: string) => {
    const s = day0(t[k]);
    const g = s.getLunar().getDayGanIndex();
    const f = (4 - g + 10) % 10;
    const b = (g - 4 + 10) % 10;
    return [...(b <= f ? [ymd(s.next(-b))] : []), ...(f <= b ? [ymd(s.next(f))] : [])];
  };
  return { quxian: { 春社: wu5('立春'), 秋社: wu5('立秋') }, xieji: { 春社: near('春分'), 秋社: near('秋分') } };
}

/** 三伏起点：夏至后第三庚初伏、第四庚中伏，立秋后第一庚末伏（当天逢庚算第一庚），末伏十天。 */
export function sanfu(y: number) {
  const t = table(y);
  return { chu: ymd(nth(t['夏至'], '庚', 3)), zhong: ymd(nth(t['夏至'], '庚', 4)), mo: ymd(nth(t['立秋'], '庚', 1)) };
}

/** 腊日（冬至在 y 年的那一个）：冬至后第三戌，第三戌仍在十一月则用第四戌。 */
export function laRi(y: number) {
  const dz = table(y)['DONG_ZHI'];
  const a = nth(dz, '戌', 3);
  return ymd(Math.abs(a.getLunar().getMonth()) === 11 ? nth(dz, '戌', 4) : a);
}

/** 霉天两说（当天逢该日也算）：《神枢经》（《臞仙》同）芒种后丙入、小暑后未出；《碎金》芒种后壬入、夏至后庚出。 */
export function meiDays(y: number) {
  const t = table(y);
  return { shenshu: [ymd(nth(t['芒种'], '丙', 1)), ymd(nth(t['小暑'], '未', 1))], suijin: [ymd(nth(t['芒种'], '壬', 1)), ymd(nth(t['夏至'], '庚', 1))] };
}

/** 这一年的两个冬至和三伏；一年只算一回（逐日算要翻几次节气表，一天十几毫秒）。 */
const SEASONS = new Map<number, { dz: string[]; f: ReturnType<typeof sanfu> }>();
function seasonsOf(y: number) {
  if (!SEASONS.has(y)) SEASONS.set(y, { dz: ['冬至', 'DONG_ZHI'].map((k) => ymd(table(y)[k])), f: sanfu(y) });
  return SEASONS.get(y)!;
}

/** 今日页、每天那条提醒的时令一句（N36-B：不办事的人两周以后每天只是换句话）：n 是短的（数九、三伏第几天，或这一候的头一天），写在日期后面；say 说这几天的物候。 */
export function wuhou(date: string): { n?: string; say: string } {
  const [y, m, d] = date.split('-').map(Number), { dz, f } = seasonsOf(y), h = houOf(y, m, d);
  const jiu = dz.map((x) => diff(x, date)).find((x) => x >= 0 && x < 81), fu = diff(f.mo, date) < 10 ? ([['末伏', f.mo], ['中伏', f.zhong], ['初伏', f.chu]] as const).find((x) => date >= x[1]) : undefined;
  const n = jiu !== undefined ? `${NUM[Math.floor(jiu / 9)]}九第 ${(jiu % 9) + 1} 天` : fu && `${fu[0]}第 ${diff(fu[1], date) + 1} 天`;
  const first = h.n === h.k * 5;
  return { ...(n || first ? { n: n ?? h.plain } : {}), say: `${h.qi}${HOU_NTH[h.k]}「${h.xieji}」：${h.plain}。` };
}

/** 当天是哪些节令（白话一句一条）与出处。 */
export function jielingOf(date: string): { name: string; text: string }[] {
  const y = Number(date.slice(0, 4));
  const out: { name: string; text: string }[] = [];

  const f = sanfu(y);
  const end = ymd(Solar.fromYmd(...(f.mo.split('-').map(Number) as [number, number, number])).next(9));
  if (date >= f.chu && date <= end) {
    const [name, from] = date < f.zhong ? ['初伏', f.chu] : date < f.mo ? ['中伏', f.zhong] : ['末伏', f.mo];
    out.push({ name: '三伏', text: `这天是${name}第 ${diff(from, date) + 1} 天。《协纪辨方书》《臞仙肘后神枢》：夏至后第三个庚日入初伏，第四个庚日入中伏，立秋后第一个庚日入末伏；今年初伏 ${cn(f.chu)}、中伏 ${cn(f.zhong)}、末伏 ${cn(f.mo)} 起，中伏${diff(f.zhong, f.mo) === 20 ? '有二十天' : '十天'}。` });
  }

  for (const dz of [table(y)['冬至'], table(y)['DONG_ZHI']]) {
    const n = diff(ymd(day0(dz)), date);
    if (n >= 0 && n < 81) out.push({ name: '数九', text: `这天是${NUM[Math.floor(n / 9)]}九第 ${(n % 9) + 1} 天。民间从冬至当天起每九天算一个「九」，数到九九八十一天，现代万年历都这样列（如《宝宝起名实用宝典》所附历表）。` });
  }

  const she = sheDays(y);
  for (const k of ['春社', '秋社'] as const) {
    const a = she.quxian[k];
    const b = she.xieji[k];
    if (date === a || b.includes(date)) {
      const both = b.length > 1 ? `${b.map(cn).join('或')}（前后两个戊日一样近）` : cn(b[0]);
      const lead = date === a && b.includes(date) ? `这天是${k}，两种算法都落在这天。` : date === a ? `按《臞仙肘后神枢》《鳌头通书》的算法，这天是${k}；按《协纪辨方书》的算法不是这天。` : `按《协纪辨方书》的算法，这天是${k}；按《臞仙肘后神枢》《鳌头通书》的算法不是这天。`;
      out.push({
        name: k,
        text: `${lead}《臞仙肘后神枢》《鳌头通书》：立春、立秋后第五个戊日（交节在午后，当天不算），今年是 ${cn(a)}。《协纪辨方书》引《历例》：春分、秋分前后最近的戊日，今年是 ${both}。`,
      });
    }
  }

  for (const yy of [y - 1, y]) {
    if (laRi(yy) === date) out.push({ name: '腊日', text: '这天是腊日。《臞仙肘后神枢》《鳌头通书》：冬至后第三个戌日为腊（冬至当天是戌日算第一个），第三个戌日还在十一月的，用第四个。古时腊日祭祖先、百神；和农历腊月初八的「腊八」不是一回事；《玉匣记》把王侯腊写在十二月初八。' });
  }

  const m = meiDays(y);
  const say: string[] = [];
  if (date === m.shenshu[0]) say.push('按《神枢经》（芒种后逢丙日入霉，《臞仙肘后神枢》同）这天入梅');
  if (date === m.shenshu[1]) say.push('按《神枢经》（小暑后逢未日出霉）这天出梅');
  if (date === m.suijin[0]) say.push('按《碎金》（芒种后逢壬日入霉）这天入梅');
  if (date === m.suijin[1]) say.push('按《碎金》（夏至后逢庚日出霉）这天出梅');
  if (say.length)
    out.push({ name: '入梅出梅', text: `${say.join('；')}。《协纪辨方书》两说都录、没有定论：《神枢经》今年 ${cn(m.shenshu[0])} 入梅、${cn(m.shenshu[1])} 出梅；《碎金》${cn(m.suijin[0])} 入梅、${cn(m.suijin[1])} 出梅。《鳌头通书》按语说芒种后逢丙一说较近实。入梅到出梅之间叫「霉天」。` });

  const [yy, mm, dd] = date.split('-').map(Number);
  const p = Solar.fromYmd(yy, mm, dd).getLunar().getDay() === 1 ? 0 : phaseOn(date);
  if (p !== null) out.push({ name: ['朔日', '上弦', '望日', '下弦'][p], text: `这天是${['朔日（初一，看不见月亮）', '上弦（月亮亮一半，西边亮）', '望日（满月）', '下弦（月亮亮一半，东边亮）'][p]}，按北京时间推算。` });
  return out;
}

const SKIP = new Set(['名物', '体例', '医药']);
const MON = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']; // 第八轮 T11：农历月同今日页叫冬月、腊月

/** 补充的各书说法：七十二候、节令（有才列）、《四民月令》本月事。 */
export function dayMore(y: number, m: number, d: number, tables: BookTables): BookEntry[] {
  const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const out: BookEntry[] = [];
  const h = houOf(y, m, d);
  out.push({
    book: '七十二候',
    title: `${h.qi}${HOU_NTH[h.k]}：${h.plain}`,
    plain: `这天是${h.qi}${HOU_NTH[h.k]}「${h.xieji}」：${h.plain}。古人用鸟兽草木的变化记时令${h.kaiyuan && h.kaiyuan !== h.xieji ? `；《开元占经》引的易候写作「${h.kaiyuan}」` : ''}。`,
    lines: [
      { label: '《协纪辨方书》', text: `${h.qi}${HOU_NAME[h.k]}「${h.xieji}」` },
      ...(h.kaiyuan ? [{ label: '《开元占经》', text: `引易候：「${h.kaiyuan}」${h.kaiyuan === h.xieji ? '，与《协纪辨方书》同' : ''}` }] : []),
      { label: '怎么算', text: '从这个节气那天起，每五天换一候，第三候一直到下一个节气前一天。物候以古代黄河流域为准，各地早晚不同' },
    ],
  });

  const jl = jielingOf(date);
  if (jl.length)
    out.push({
      book: '节令与月相',
      title: jl.map((x) => x.name).join('、'),
      plain: jl.map((x) => x.text).join(''),
      lines: [],
    });

  const yl = tables['B020-yueling.json'];
  if (yl) {
    const lm = Math.abs(Solar.fromYmd(y, m, d).getLunar().getMonth() as number);
    // 原书一句话录成了几条：同段里已包在别条里的不再列；和上一条连成一句的（jie）照原书的标点接回去；接在不列的医药条后面的半句也不列
    type It = { duan: number; yue_no: number; yuanwen: string; lei: string; zhu: boolean; tiaojian: string[]; jie?: string; tuo?: boolean };
    const its = (yl.items as It[]).filter((x) => x.yue_no === lm && !x.zhu);
    const rows: { lei: string; text: string; when: string[]; last: It }[] = [];
    let cut = false;
    for (const [i, x] of its.entries()) {
      const prev = its[i - 1];
      cut = prev?.jie !== undefined && (prev.lei === '医药' || cut);
      if (SKIP.has(x.lei) || cut || its.some((o) => o !== x && o.duan === x.duan && !SKIP.has(o.lei) && o.yuanwen.length > x.yuanwen.length && o.yuanwen.includes(x.yuanwen))) continue;
      const when = x.tiaojian.map((c) => toJian(c.split(':')[1] ?? '')).filter((c) => c && !/\d/.test(c) && !toJian(x.yuanwen).includes(c));
      const row = rows[rows.length - 1];
      if (row && row.last === prev && prev.jie !== undefined && row.lei === x.lei) Object.assign(row, { text: `${row.text}${prev.jie}${toJian(x.yuanwen)}`, when: [...new Set([...row.when, ...when])], last: x });
      else rows.push({ lei: x.lei, text: `${x.tuo ? '□' : ''}${toJian(x.yuanwen)}` /* 辑本注「此有脱字」的，句首补□ */, when, last: x });
    }
    const by = new Map<string, string[]>();
    for (const r of rows) by.set(r.lei, [...(by.get(r.lei) ?? []), `${r.text.replace(/。$/, '')}${r.when.length ? `（${r.when.join('、')}）` : ''}`]);
    const top = [...by.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 3).map(([k]) => k);
    if (by.size)
      out.push({
        book: '《四民月令》',
        title: `${MON[lm - 1]}月的家事农事`,
        plain: `东汉崔寔按农历月写的庄户人家日程。${(Solar.fromYmd(y, m, d).getLunar().getMonth() as number) < 0 ? '这天在闰月，按本月看。' : ''}${MON[lm - 1]}月主要写${top.join('、')}等事，下面按类列出原文。`,
        lines: [...by.entries()].map(([k, v]) => ({ label: k, text: v.join('；') })),
      });
  }
  return out;
}
