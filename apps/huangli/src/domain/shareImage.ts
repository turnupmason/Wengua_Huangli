/**
 * 「把这一天告诉家人」的竖版分享图（1080 宽 PNG，高随内容；2026-12-17 改成一页日历的样子）。只用已算出的结果与现有白话，不另加判断，不出内部用语。
 */
import { CARD_NOTE, NOTE_MAX } from './shareLimit';
export { NOTE_MAX } from './shareLimit';
import { EVENT_LIST, YANKE_FEST, tierOf, tierWord, type AlmanacJudgedData, type AlmanacLeafData, type ZiliaoHour } from './almanacShared';
import { currentLang, follow } from './lang';
import { sayLite, whoSay } from './say';
import { PLAIN_DAY } from './plain';
import { HOURS_LINE, tierPlain, BRAND_URL, shareClock, dateLabel, dayShareLines, goShare, MOVED, noMore, fixedOf, noHourSay, todayShare, type DayShareOpts, type TodayShare } from './share';
import { elseWho } from './calendarShare';
import { calmDay, jiBig } from './todayShare';
import { lateHead } from './rank';
import qrcode from 'qrcode-generator';
import { AHEAD } from './errand';
import { lookAt, looksOf, noQr, redrawOf, saidOf, shortOf, showPreview, tipOf } from './shareDelivery';
export { PREVIEW_EVENT, deliverPng, setPreviewReady, showPreview } from './shareDelivery';

// 链接里有中文（等级、时辰）时按 UTF-8 编进二维码
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
/**
 * 二维码边长（像素）。第六轮 E-05、E-17：微信压缩（缩到一半宽、JPEG）后也要扫得出，模块不小于 6 像素。
 * 网址长时换低一档纠错，格子不低于 6 像素（2026-12-23：原来码比预留的格子大，短版压出了纸边）；再长也不出 box。
 * 改版（2026-12-17 创始人：「分享的东西 UI 不太好看，而且很空」）：码放进底部撕页栏左边，旁边写品牌、网址，不再孤零零一块白方居中、上面空一大截。
 */
const QR = 300;
const qrGrid = (text: string, box: number) => {
  const make = (level: 'M' | 'L') => { const q = qrcode(0, level); q.addData(text); q.make(); return { q, n: q.getModuleCount(), cell: Math.floor(box / (q.getModuleCount() + 8)) }; };
  const c = make('M');
  return c.cell < 6 ? make('L') : c;
};
/** 二维码连四格静区一共多宽。 */
export const qrSize = (text: string, box: number) => { const { n, cell } = qrGrid(text, box); return cell * (n + 8); };
/** 在 (x, y) 左上角画二维码（浅底含四格静区，round 是那块底的圆角），返回边长。 */
export function drawQr(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, box = QR, round = 0): number {
  const { q, n, cell } = qrGrid(text, box);
  const size = cell * (n + 8);
  ctx.fillStyle = LEAF; // 印在纸上的和纸同色，不贴一块白方
  if (round) { roundRect(ctx, x, y, size, size, round); ctx.fill(); } else ctx.fillRect(x, y, size, size);
  ctx.fillStyle = INK;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) ctx.fillRect(x + (k + 4) * cell, y + (r + 4) * cell, cell, cell);
  return size;
}
/** 印在同色的纸上：黑格子左边正好压着 x（和字、印章同一条左边线，静区留在线外），上下以 mid 居中。返回黑格子的边长。 */
function flushQr(ctx: CanvasRenderingContext2D, text: string, x: number, mid: number): number {
  const { n, cell } = qrGrid(text, QR);
  drawQr(ctx, text, x - 4 * cell, mid - (n / 2 + 4) * cell);
  return n * cell;
}

// ---------------------------------------------------------------- 日历页版式（今日、选日子、推算三种分享图共用）

/** 纸外的底色、纸、顶上一条墨色、细线。和 App 里「一页黄历」同一套颜色。 */
const GROUND = '#e7dcc1';
const LEAF = '#fffcf4';
const ZHU = '#1d2c28';
const ON_ZHU = '#f4ecd6';
export const RULE = '#e2d6ba';
/** 纸四周留的底色宽、圆角、顶条高。 */
export const PAD = 36;
const RADIUS = 40;
export const BAND = 176;
/** 页脚（撕页栏）高：有二维码时码在左、字在右。 */
let sawQr = false;
/** 这张图印哪个码：选了不带码的不印。画法里只问这里。 */
export const qrOf = (qr?: string) => { if (qr) sawQr = true; return noQr() ? undefined : qr; };
export const footH = (qr: boolean) => (qr ? 324 : 250);
/** 正文左右边线：印章、小标题、二维码、表格线都压在这两条上。 */
export const IL = PAD + 64, IR = 1080 - IL;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * 一页黄历：底色上一张圆角纸，顶上一条墨色带装订孔，左写年月、右写农历（right 空时 left 居中）。
 * sang：白事整张素色，顶条用灰墨。
 */
export function paintLeaf(ctx: CanvasRenderingContext2D, h: number, o: { left: string; right?: string; sang?: boolean; fest?: boolean }) {
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, 0, W, h);
  ctx.save();
  ctx.shadowColor = 'rgba(60, 45, 20, 0.18)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, PAD, PAD, W - PAD * 2, h - PAD * 2, RADIUS);
  ctx.fillStyle = LEAF;
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, PAD, PAD, W - PAD * 2, h - PAD * 2, RADIUS);
  ctx.clip();
  ctx.fillStyle = o.sang ? SANG : o.fest ? RED : ZHU;
  ctx.fillRect(PAD, PAD, W - PAD * 2, BAND);
  ctx.restore();
  // 装订孔
  ctx.fillStyle = GROUND;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 + i * 66, PAD + 36, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = `600 42px ${SANS}`;
  ctx.fillStyle = ON_ZHU;
  ctx.textBaseline = 'alphabetic';
  const y = PAD + 132;
  if (o.right) {
    ctx.textAlign = 'left';
    ctx.fillText(o.left, PAD + 60, y, W / 2 - PAD - 80);
    ctx.textAlign = 'right';
    ctx.fillText(o.right, W - PAD - 60, y, W / 2 - PAD - 80);
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(o.left, W / 2, y, W - PAD * 2 - 120);
  }
  ctx.textAlign = 'center';
}

/** 横贯纸面的虚线；edge 为真时两头各咬一个半圆缺口（撕页处）。 */
export function rule(ctx: CanvasRenderingContext2D, y: number, edge = false) {
  ctx.save();
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(edge ? PAD + 44 : IL, y);
  ctx.lineTo(edge ? W - PAD - 44 : IR, y);
  ctx.stroke();
  ctx.restore();
  if (!edge) return;
  ctx.fillStyle = GROUND;
  for (const x of [PAD, W - PAD]) {
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** 撕页栏：码在左、黑格子压着左边线，右边品牌、扫码说明、网址、民俗参考，四行和码一样高；没码时几行居中。长图短图同一个。 */
export function paintFooter(ctx: CanvasRenderingContext2D, h: number, o: { qr?: string; caption: string; note?: string; accent: string }) {
  const y0 = h - PAD - footH(!!o.qr), note = o.note ?? CARD_NOTE;
  rule(ctx, y0, true);
  const say = (s: string, x: number, y: number, font: string, color: string, max?: number) => { ctx.font = font; ctx.fillStyle = color; ctx.fillText(s, x, y, max); };
  if (!o.qr) {
    drawBrand(ctx, W / 2, y0 + 100, `600 54px ${SERIF}`, o.accent);
    ctx.textAlign = 'center';
    say(BRAND_URL, W / 2, y0 + 158, `36px ${SANS}`, o.accent);
    say(note, W / 2, y0 + 210, `36px ${SANS}`, INK3);
    return;
  }
  const mid = y0 + footH(true) / 2, x = IL + flushQr(ctx, o.qr, IL, mid) + 52, max = IR - x;
  drawBrand(ctx, x, mid - 66, `600 54px ${SERIF}`, o.accent, 'left');
  ctx.textAlign = 'left';
  say(o.caption, x, mid - 5, `600 38px ${SANS}`, INK, max);
  say(BRAND_URL, x, mid + 50, `36px ${SANS}`, o.accent, max);
  say(note, x, mid + 103, `36px ${SANS}`, INK3, max);
  ctx.textAlign = 'center';
}

/** 竖排一列字（以 x 为中线、y 为第一个字的顶），返回这一列有几个字。 */
export function sideText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 600) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${SERIF}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // 第八轮 T11（z11）：逐字画时繁体转换只看得到单字，「冬月十二」没换成「十一月十二」——整列先转
  [...follow(text)].forEach((ch, i) => ctx.fillText(ch, x, y + i * size * 1.18));
  ctx.restore();
}
/**
 * 老黄历撕页正中一组：大号日子，左边竖写农历、右边竖写星期，下面一行干支（日干支用金色）；有节日、节气的，行尾跟一枚小章。
 * yTop 是这一组的顶，返回这一组的底。
 */
export function paintHero(ctx: CanvasRenderingContext2D, yTop: number, o: { day: string; lunar: string; week: string; gz: string; jie?: string }): number {
  const base = yTop + 236;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 280px ${SERIF}`;
  ctx.fillStyle = INK;
  // 按笔画的实际左右边居中，不按字框：「1」「4」字框两边的空不一样，照字框排，左右两列离大数字一边近一边远
  const m = ctx.measureText(o.day), l = m.actualBoundingBoxLeft ?? m.width / 2, r = m.actualBoundingBoxRight ?? m.width / 2;
  ctx.fillText(o.day, W / 2 + (l - r) / 2, base);
  const vs = 46, side = Math.max(130, (l + r) / 2) + 66 + vs / 2;
  // 两列各自和大数字上下居中
  const top = (n: number) => base - 103 - (n * vs * 1.18 - vs * 0.18) / 2 + 2;
  sideText(ctx, o.lunar, W / 2 - side, top([...follow(o.lunar)].length), vs, INK2);
  sideText(ctx, o.week, W / 2 + side, top([...o.week].length), vs, INK2);
  // 干支一行：年、月墨二，日金色；小章跟在行尾，有章没章底下那句话都在一个地方
  const parts = o.gz.split(' ').filter(Boolean), gap = 36;
  ctx.font = `600 36px ${SANS}`;
  const seal = o.jie ? ctx.measureText(o.jie).width + 44 : 0;
  ctx.font = `600 42px ${SERIF}`;
  const widths = [...parts.map((t) => ctx.measureText(t).width), ...(seal ? [seal] : [])];
  let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)) / 2;
  ctx.textAlign = 'left';
  parts.forEach((t, i) => {
    ctx.fillStyle = i === parts.length - 1 ? JIN : INK2;
    ctx.fillText(t, x, base + 84);
    x += widths[i] + gap;
  });
  if (seal) {
    ctx.font = `600 36px ${SANS}`;
    roundRect(ctx, x, base + 41, seal, 56, 28);
    ctx.strokeStyle = ctx.fillStyle = JIN;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillText(o.jie!, x + 22, base + 82);
  }
  ctx.textAlign = 'center';
  return base + 84;
}
/** 「周三」写成竖排的「星期三」。 */
const weekWord = (w: string) => w.replace(/^周/, '星期');
/** 中间写字、两边细线的小标题（「总评」）。 */
function caption(ctx: CanvasRenderingContext2D, text: string, y: number, color: string) {
  ctx.font = `600 36px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
  const w = ctx.measureText(text).width / 2 + 28;
  ctx.fillStyle = RULE;
  ctx.fillRect(IL, y - 11, W / 2 - w - IL, 2);
  ctx.fillRect(W / 2 + w, y - 11, W / 2 - w - IL, 2);
}

/** 「2026年12月16日」拆成「2026年12月」与「16」，日历页顶条写年月、正中写大号日子。 */
export function splitDate(date: string): { ym: string; day: string } {
  const m = /^(.*月)(\d+)日$/.exec(date);
  return m ? { ym: m[1], day: m[2] } : { ym: '', day: date };
}

export interface ShareImageContent {
  /** 用所选日的时差，避免夏令时跨季时图和文字不一致。 */
  clock: string;
  date: string;
  week: string;
  lunar: string;
  event: string;
  tier: string;
  /** 几条白话：按谁算、理由、要留意、冲煞、好时辰。 */
  lines: string[];
  url: string;
  /** 分享人自己加的一行（店名、队名电话，第四轮 E-07）。 */
  note?: string;
  /** 「平」是古书都说可以、因别的不利降下来的（第四轮 E-02：印章下写「古书说法不一」不对）。 */
  flatDown?: boolean;
  /** 交节当天只有交节以后能用、或没有能用的时辰（第五轮 F-01）：不盖「好日子」章。 */
  late?: string;
  /** 二维码里的链接（这一天的分享链接，D-0022 第 34 点）。 */
  qr?: string;
  /** 交节当天前后都没有能用的时辰（第六轮 E-30）。 */
  noHour?: string;
  /** 丧事（第六轮 E-25）：素色，不盖红章「好日子」。 */
  sang?: boolean;
  /** 日子定了的（冬至、清明、头七……，fix14 K12）：「这天是头七」，印章写「照常办」。 */
  fixed?: string; /** 等级是给谁看的（calendarShare elseWho） */ elseWho?: string; soft?: boolean;
  /** 领证那天登记处不一定办：章照写等级，不写「好日子」 */
  reg?: boolean;
}
/**
 * 图上那行字超长时怎么截（第八轮 X9，k4：截成「…（虛構」少右括号）：按字截到 NOTE_MAX，截断处落在括号里的，连那半个括号一起去掉，末尾加省略号（输入框下已提示超字）。
 */
export function cutNote(s: string): string {
  const cs = [...s.trim()];
  if (cs.length <= NOTE_MAX) return cs.join('');
  let t = cs.slice(0, NOTE_MAX - 1).join('');
  for (const [a, b] of [['（', '）'], ['(', ')'], ['「', '」'], ['《', '》']]) if (t.lastIndexOf(a) > t.lastIndexOf(b)) t = t.slice(0, t.lastIndexOf(a));
  return `${t.replace(/[\s·，、；：]+$/, '')}…`;
}
/** 第八轮 X9-2（k4）：截到 NOTE_MAX 个字时，截断处在括号里的，整个半截括号不印（不留「（虛構」）。 */
export const noteCut = (n?: string) => { const t = n?.slice(0, NOTE_MAX); return t && n!.length > NOTE_MAX && /（[^）]*$/.test(t) ? t.replace(/\s*（[^）]*$/, '') : t; };

export function shareImageContent(opts: DayShareOpts & { eventLabel: string; judged: AlmanacJudgedData; hours?: ZiliaoHour[] }): ShareImageContent {
  const { date, eventLabel, judged: j, coupleLine } = opts;
  const [, day, week] = /^(.*?)（(.*)）$/.exec(dateLabel(date))!;
  const go = goShare(opts);
  if (go) return { clock: '', date: day, week, lunar: `农历${j.lunarLabel} · ${j.ganzhi}日`, event: eventLabel, tier: go.tier, lines: [...(opts.notes ?? []).filter((x) => MOVED.test(x)), ...go.lines.map(sayLite)], url: BRAND_URL, note: opts.note ? cutNote(opts.note) : undefined };
  // 和复制文字同一套几行（第五轮 E-31：两边说法不一）
  const s = dayShareLines(opts);
  // 第四轮 E-02、E-04、E-10、E-14：按谁算、升降等原因、要留意、冲煞都进图；图随内容加高，不截断（E-11、E-12）；第五轮 E-38：出行等带方位
  // 第六轮根因④：和复制文字同一套几行、同一顺序（胎神也在）
  const lines = [coupleLine, opts.placeLine, ...s.why, noMore(s.heed) && `要留意：${noMore(s.heed)}`, s.chong, s.hours, s.fang, s.taishen, ...(opts.notes ?? [])].filter((x): x is string => !!x).map((l) => whoSay(sayLite(l), opts.who)).sort((a, b) => Number(MOVED.test(b)) - Number(MOVED.test(a))) /* 改期了排头一条（盲审七 y58m-7） */;
  // 第六轮 E-30：交节当天前后都没有能用的时辰而只到「平」的，印章下直说，不写「古书都说可以」
  const noHour = noHourSay(j); // 第六轮回归新发现 6：和升降一句、「要留意」同一句
  return { clock: shareClock(date, s.hours), date: day, week, lunar: `农历${j.lunarLabel} · ${j.ganzhi}日`, event: eventLabel, tier: tierOf(j), lines, url: BRAND_URL, note: opts.note ? cutNote(opts.note) : undefined, flatDown: tierOf(j) === '平' && !!j.zonghe && !j.zonghe.no.length, ...(noHour ? { noHour } : {}), ...(opts.grave || AHEAD.includes(opts.ev ?? '') /* 寿衣、寿材、生基也用素的（盲审六 x11m-M5） */ ? { sang: true } : {}), ...(fixedOf(opts.ev, j) ? { fixed: fixedOf(opts.ev, j), elseWho: elseWho(opts.ev) } : {}) /* D-0037 Q7 B：考试、面试也盖「照常办」 */, ...(lateHead(j.cautions) ? { late: lateHead(j.cautions) } : {}), ...(tierWord(tierOf(j), opts.ev) !== tierOf(j) ? { soft: true } : {}) };
}

/** 印章（第三轮 E-04）：好日子写「好日子」（「次吉」不喜庆），等级小字写在章下；「平」不用红章；凶日写「不宜」。 */
export function sealOf(tier: string, flatDown = false, _late = '', o: { noHour?: string; sang?: boolean; fixed?: string; elseWho?: string; soft?: boolean; reg?: boolean } = {}): { text: string; color: string; sub: string; /** 上吉实底，次吉空心：和页面的等级牌同一套 */ hollow?: boolean } {
  // fix14 K12（x9）：头七、冬至这类日子定了的，不盖「不宜」，写「照常办」，等级写明是给另外择日的
  if (!/[吉平凶]/.test(tier)) return { text: tier, color: INK2, sub: '' }; // 免费的：已定、照习俗，不写等级
  if (o.fixed) return { text: /^考试/.test(o.fixed) ? '照常去' /* 自己挑日子考的（fixedOf），也和页面同一个说法 */ : '照常办', color: INK2, sub: /^行程/.test(o.fixed) ? `定了照常走；还能挑日子的：${tier}` /* 「行程定了的；另外择日办的：平」要读两三遍（盲审五 w58f-13） */ : `${o.fixed}；${o.elseWho ?? elseWho('')}：${tier}` };
  // fix14 K23（k13）：印章只按等级盖（本月最好的一天印「留意」客户当成警告）；交节以后才能用这类提醒照旧在正文「要留意」里（第五轮 F-01 不丢，只说一次）
  // 第六轮 E-25：丧事发到家族群里不用「好日子」章，素色写「可以办」
  if (o.sang && (tier === '上吉' || tier === '次吉')) return { text: '可以办', color: SANG, sub: `等级：${tier}`, hollow: tier === '次吉' };
  if (o.reg && /吉/.test(tier)) return { text: tier, color: GREEN, sub: '', hollow: tier === '次吉' }; // 去了多半办不了，不盖「好日子」；结论还和页面一样（盲审七 y17f-1：页面上吉，图上「换一天」）
  if (tier === '上吉' || tier === '次吉') return { text: '好日子', color: GREEN, sub: tierPlain(tier), hollow: tier === '次吉' };
  if (tier === '平') return { text: '可考虑', color: o.sang ? SANG : INK2, sub: `${o.noHour ? `${flatDown ? '古书说可以，但' : ''}${o.noHour}` : flatDown ? '古书都说可以，但另有不利' : '古书说法不一'}（平）` };
  return { text: '不宜', color: INK3, sub: o.sang ? `等级：${tier}` : o.soft ? '改天就行' /* 小事不写「凶」（r02-5） */ : `能挑的话另选一天（${tier}）` };
}

export const W = 1080;

// 「9–11 点」的横线用西文的，不占一整格；繁体用繁体的字，标点居中，和屏上一样（app.css --hd、--sn；盲审五 w47m-7）。画之前按当时的语言挑（renderPng）。
export let SERIF = '', SANS = '';
const isFan = () => currentLang() === 'fan';
const faces = () => {
  SERIF = isFan() ? `'WG Dash', 'Noto Serif TC', 'Songti TC', 'WG Fan', 'Noto Serif SC', 'Songti SC', serif` : `'WG Dash', 'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
  SANS = isFan() ? `'WG Dash Sans', 'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif` : `'WG Dash Sans', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
};
faces();
// 改版配色：墨黑做品牌与边框，绿只给吉、红只给凶（和页面一致）
const RED = '#b8261a';
const GREEN = '#276a3f';
const INK = '#1f1c17';
// 页面同一套：墨二、墨三（灰）、赭（提醒）
const INK2 = '#4a453c';
const INK3 = '#6e675b';
const JIN = '#7a5a22';
// 第六轮 E-25：丧事整张图素色（不暖不红）
const SANG = '#4a4a46';
// 图上最小的字 36 号：402 宽的手机上看原图是 13.4（r14h-7，发给家里人看不清）
/** 图底那句，图上和复制的文字里同一句（D-0047 第 48、83 条）。 */
export { CARD_NOTE };

/** 不能放在行首的标点、不能留在行尾的开引号（第三轮 E-02：「」」「》」甩到行首）。 */
const NO_HEAD = '，。、；：？！）」』》〉…·';
const NO_TAIL = '（「『《〈';
/**
 * 折行时不拆开的一小块（第八轮 U3、X9：「11–13点」拆成「1｜1–13点」、「酉｜时」、「2｜029年」）：
 * 连续数字（连同中间的「–」「:」「.」、后面紧跟的年月日点时分等单位）、「酉时」这类时辰、英文词、8 字以内的括号短注和书名、6 字以内的引语；
 * 「71 岁者」「当天」「名单里」同页面（tidy.tsx），日课单的图上曾断成「71 岁｜者当天」。
 */
// 第九轮 S6（v2-U1）：「未时（13–15 点）」时辰连同后面的短钟点整块不拆
// 第三十批（f30-5，第 2 组看到「1月｜19日」分在两行）：整个日期（「1月19日」「2027年1月19日」）、「上午 9 点」、「周四」不拆；
// 数字连同后面的单位不拆，中间隔一个空格的也算（「12 天」「3 次」「15–17 点」「12 个月」）——数字后面跟着汉字的一律带上一个字，行尾不剩光秃秃的数字
const UNIT_BASE = /[能可]用|当天|名单里?|\d+ ?岁者|(?:\d+年)?\d+月\d+[日号]|\d+年\d+月|(?:上午|下午|中午|早上|晚上|凌晨|夜里|傍晚|半夜|清早)\s?\d+(?:[–\-:.：]\d+)*\s?点(?:半|钟)?|\d+(?:[–\-:.：]\d+)*(?:\s?(?:个月|个小时|小时|分钟|星期|周岁|点半|点钟|[\u4e00-\u9fff]))?|周[一二三四五六日天末]|星期[一二三四五六日天]|[子丑寅卯辰巳午未申酉戌亥]时|[正东南西北][东南西北](?:偏[东南西北])?方?|[A-Za-z]+|（[^（）]{1,8}）|《[^《》]{1,8}》|「[^「」]{1,6}」|[\u{1f1e6}-\u{1f1ff}]{2}|[\s\S](?:[\ufe0f\u20e3\u{1f3fb}-\u{1f3ff}]|\u200d[\s\S])*/gu; // 末一项：拼起来的表情整个算一个字，同 tidy.tsx
/** 整个日期、「上午 9 点」比一行还宽时（很窄的栏）退回这样的小块：数字连同紧跟的一个单位。 */
const UNIT_SMALL = /\d+(?:[–\-:.：]\d+)*(?:\s?[\u4e00-\u9fff])?|[\s\S]/gu;
/* 「5月15日（周六，次吉）」不带年份的也整块不拆（盲审二 s04m-15） */
const UNIT = new RegExp(`[子丑寅卯辰巳午未申酉戌亥]时（[^（）]{1,12}）|(?:\\d+年)?\\d+月\\d+日（[^（）]{1,14}）|说的是接亲|开席按习惯|${UNIT_BASE.source}`, 'gu');
/**
 * 折行（中文没有空格可断）：按上面的小块往下排，守行首行尾的禁则——行首标点挤回上一行，行尾开引号、开括号挪到下一行。
 * 今日、选日子、推算各项的分享图同一个（第八轮 U3：原来两份，规则不一样）。
 */
export function wrapRows(measure: (s: string) => number, text: string, width: number): string[] {
  const plain = text.match(UNIT) ?? [], byWord = words(text, plain);
  const a = lay(measure, [...byWord], width);
  if (byWord.length === plain.length) return a;
  // 按词排多出一行的退回逐字排：大字只许两行、每条只许两行的地方，多一行就要截成「…」
  const b = lay(measure, plain, width);
  return a.length > b.length ? b : a;
}
/**
 * 词不从中间断（第三十批，第 2 组在方位几项的图上看到「西南｜偏西」「不｜碍事」）：用平台自带的分词（Intl.Segmenter），
 * 它认得的词并成一块，「不」「没」「别」连着后面那个词；只并单个汉字——数字、时辰、括号短注那些小块各有各的规矩，不动。没有分词的环境照旧逐字排。
 */
let seg: Intl.Segmenter | null | undefined;
const NAMES = new RegExp(EVENT_LIST.map((e) => e.label).filter((n) => /^[\u4e00-\u9fff]{3,4}$/.test(n)).concat('抛柑').join('|'), 'g');
const HAN = /^[\u4e00-\u9fff]+$/u;
function words(text: string, toks: string[]): string[] {
  if (seg === undefined) seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
  if (!seg) return toks;
  const starts = new Set<number>();
  for (const w of seg.segment(text)) starts.add(w.index);
  for (const m of text.matchAll(NAMES)) for (let i = 1; i < m[0].length; i++) starts.delete(m.index! + i); // 「出行｜远行」是一件事的名字，不拆
  const out: string[] = [];
  let at = 0;
  for (const [i, t] of toks.entries()) {
    const prev = out[out.length - 1], end = prev?.at(-1);
    // 「修修」「聚一聚」叠着说的不拆；「可以安排上，」后面就是标点的那一个字跟着前面，不单独起一行
    const stuck = t === end || (end === '一' && t === prev?.at(-2)) || (t === '一' && toks[i + 1] === end) || /^[，。；：、！？]/.test(toks[i + 1] ?? '');
    if (prev && t.length === 1 && HAN.test(t) && HAN.test(prev) && prev.length < (stuck ? 6 : 4) && (!starts.has(at) || stuck || /^[不没别]$/.test(prev))) out[out.length - 1] = prev + t;
    else out.push(t);
    at += t.length;
  }
  return out;
}
function lay(measure: (s: string) => number, toks: string[], width: number): string[] {
  const rows: string[] = [];
  let cur = '';
  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i];
    // 整个日期、「上午 9 点」比一行还宽：先拆回「2029年」「2月」「10日」这样的小块再排，不逐字拆，也不整块顶出边
    if (tok.length > 2 && /^(?:\d|[上下中早晚凌夜傍半清].\s?\d)/.test(tok) && measure(tok) > width) { const parts = tok.match(UNIT_SMALL) ?? []; if (parts.length > 1 && parts.length < [...tok].length) { toks.splice(i, 1, ...parts); i--; continue; } }
    if (!cur || measure(cur + tok) <= width || NO_HEAD.includes(tok)) { cur += tok; continue; }
    // 「未时（13–15 点）」一块放不下时，先换行整块挪下去；新起一行也放不下的，拆回「未时」和括号里的小块（第九轮 S6），不逐字拆
    if (/^.时（/.test(tok) && measure(tok) > width) { toks.splice(i, 1, tok.slice(0, 2), ...(tok.slice(2).match(UNIT_BASE) ?? [])); i--; continue; }
    // 一块本身就比一行宽（很长的数字串）：只好逐字拆
    if (tok.length > 1 && measure(tok) > width) { for (const ch of tok) { if (measure(cur + ch) > width && cur) { rows.push(cur); cur = ''; } cur += ch; } continue; }
    // 行尾是开引号、书名号、开括号：带着它换行
    let carry = '';
    while (cur.length > 1 && NO_TAIL.includes(cur[cur.length - 1])) (carry = cur[cur.length - 1] + carry), (cur = cur.slice(0, -1));
    if (cur.trim()) rows.push(cur.trimEnd()); // 断在空格上的，空格不留在行尾、也不带到下一行行首（f30-5）
    cur = (carry + tok).trimStart();
  }
  if (cur) rows.push(cur);
  return rows;
}
/**
 * 品牌名「问卦•黄历」：中间的点单独画成小圆点、两边不留空（第四轮 E-05：衬线字体里 U+2022 两边留白，看着像点的两边各空一格）。
 */
export function drawBrand(ctx: CanvasRenderingContext2D, cx: number, y: number, font: string, color: string, align: 'center' | 'left' = 'center') {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const a = ctx.measureText('问卦').width;
  const b = ctx.measureText('黄历').width;
  const size = Number(/(\d+)px/.exec(font)?.[1] ?? 48);
  const gap = size * 0.36;
  const x0 = align === 'left' ? cx : cx - (a + gap + b) / 2;
  ctx.fillText('问卦', x0, y);
  ctx.fillText('黄历', x0 + a + gap, y);
  ctx.beginPath();
  // 第五轮 E-06：点画大一些，免得看成细的「·」
  ctx.arc(x0 + a + gap / 2, y - size * 0.36, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * 最后一行只剩一个字（「等」「。」）时，从上一行挪一个字下来（2026-12-17：忌栏末行只剩「等」）。
 * 挪的是折行用的那种整块（f30-5：「19日」「12 天」不拆成「19｜日起」）；一块占了半行以上的不挪。
 */
export function noWidow(rows: string[], text?: string): string[] {
  const n = rows.length;
  if (n < 2 || [...rows[n - 1]].length > 1 || [...rows[n - 2]].length < 4) return rows;
  const toks = rows[n - 2].match(UNIT) ?? [];
  // 挪下来的是标点就多挪一块（标点不落行首；折行本身已不让标点单独成行）；开引号、开括号不留在行尾
  let k = toks.length - 1;
  if (NO_HEAD.includes(toks[k]) || !toks[k].trim()) k--;
  while (k > 0 && NO_TAIL.includes(toks[k - 1])) k--;
  const tail = toks.slice(k).join('').trimStart(), last = rows[n - 1];
  if (k < 1 || [...tail].length * 2 > [...rows[n - 2]].length) return rows;
  // 原来断在空格上的（「共 3｜次」行尾的空格折行时去掉了）：给了原话就把空格补回去，不拼成「在家」（f30-5）
  const gap = text && !text.includes(tail + last) && text.includes(`${tail} ${last}`) ? ' ' : '';
  return [...rows.slice(0, -2), toks.slice(0, k).join('').trimEnd(), tail + gap + last];
}
/** 靠左排的一行，行首是开括号、开引号的往左挪半个字：全角开括号的墨在右半格，不挪看着像缩进了半个字（和页面上、推算的图 toolShare.ts 同一个做法）。 */
export const hang = (ctx: Pick<CanvasRenderingContext2D, 'measureText'>, r: string) => (/^[「『（《〈]/.test(r) ? ctx.measureText(r[0]).width / 2 : 0);
/** 居中的一行，末尾是标点的（「2026年安灶：」）：标点右半格是空的，不算进宽里，不然整行看着偏左。返回那半格。 */
export const tailHalf = (ctx: Pick<CanvasRenderingContext2D, 'measureText'>, r: string) => (/[，。；：、]$/.test(r) && !isFan() /* 繁体的标点在格子正中 */ ? ctx.measureText(r.at(-1)!).width / 2 : 0);
/** 靠左的一段折行：正好一个分号、两边各放得下一行的，从分号断（「……没有说忌的；｜其余没提到这件事」）；逗号后头只剩一两个字挂在行尾的（「可以出嫁，但｜比「大利月」差一些」）挪到下一行，和后面的话在一起。 */
export function fold(measure: (s: string) => number, text: string, width: number): string[] {
  const two = measure(text) > width ? /^([^；]+；)([^；]+)$/.exec(text)?.slice(1) : undefined;
  if (two?.every((r) => measure(r) <= width)) return two;
  const rows = noWidow(wrapRows(measure, text, width), text);
  for (let i = 0, at = 0; i < rows.length - 1; i++) {
    at = text.indexOf(rows[i], at);
    const a = at < 0 ? undefined : /^(.{4,}[，；。])[\u4e00-\u9fff]{1,2}$/u.exec(rows[i])?.[1];
    const rest = a ? fold(measure, text.slice(at + a.length), width) : []; // 从逗号后面重新排；多出一行的不挪
    if (a && rest.length < rows.length - i) return [...rows.slice(0, i), a, ...rest];
    at = Math.max(0, at) + rows[i].length;
  }
  return rows;
}
/** 连着的两个标点挤掉半个字的空（「怕。「水」」「」，」），和页面上一样；切成几段，每段前收回半个字。 */
export const squeezed = (s: string) => currentLang() === 'fan' ? [s] /* 繁体的标点在格子正中，收半个字会叠上 */ : s.replace(/([，。、；：」』）》](?=[，。、；：！？「『（《」』）》])|[「『（《](?=[「『（《]))/g, '$1\u0000').split('\u0000');
/** 靠左写一行，连着的标点挤紧（「上午）、」不空一格）；繁体的不挤。 */
export const tight = (ctx: CanvasRenderingContext2D, s: string, x: number, y: number) => { const half = ctx.measureText('，').width / 2; for (const t of squeezed(s)) { ctx.fillText(t, x, y); x += ctx.measureText(t).width - half; } };
/** 折行，最多几行，多的截断加省略号。 */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxRows: number): string[] {
  const rows = fold((x) => ctx.measureText(x).width, text, width);
  if (rows.length > maxRows) {
    rows.length = maxRows;
    rows[maxRows - 1] = rows[maxRows - 1].slice(0, -1) + '…';
  }
  return rows;
}

/** 等级章：以 (cx, cy) 为中心，好日子实心、其余空心，略斜。 */
function paintSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, sw: number, sh: number, seal: ReturnType<typeof sealOf>) {
  const k = sh / 168;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.045);
  const solid = (seal.text === '好日子' || seal.text === '可以办') && !seal.hollow;
  roundRect(ctx, -sw / 2, -sh / 2, sw, sh, 16 * k);
  if (solid) {
    ctx.fillStyle = seal.color;
    ctx.fill();
  } else {
    ctx.strokeStyle = seal.color;
    ctx.lineWidth = 7 * k;
    ctx.stroke();
  }
  roundRect(ctx, -sw / 2 + 13 * k, -sh / 2 + 13 * k, sw - 26 * k, sh - 26 * k, 9 * k);
  ctx.strokeStyle = solid ? LEAF : seal.color;
  ctx.lineWidth = 2.5 * k;
  ctx.stroke();
  ctx.font = `700 ${Math.round(104 * k)}px ${SERIF}`;
  ctx.fillStyle = solid ? LEAF : seal.color;
  ctx.textAlign = 'center';
  ctx.fillText(seal.text, 0, 38 * k);
  ctx.restore();
}
/** 一条一条的话：菱形小点压着左边线，字从同一条线起，行首的开括号顶出去半个字。ys 是头一行的底，返回下一条的底。paint 另有画法的（推算的图：「上吉」用绿字）。 */
export const ROW = { get font() { return `38px ${SANS}`; }, indent: 40, step: 56, gap: 22, width: IR - IL - 40 };
export function paintRows(ctx: CanvasRenderingContext2D, items: string[][], y: number, paint = (r: string, x: number, yy: number) => ctx.fillText(r, x - hang(ctx, r), yy)) {
  ctx.textAlign = 'left';
  for (const rows of items) {
    ctx.fillStyle = JIN;
    ctx.save();
    ctx.translate(IL + 9, y - 13);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6.5, -6.5, 13, 13);
    ctx.restore();
    ctx.font = ROW.font;
    for (const r of rows) { ctx.fillStyle = INK; paint(r, IL + ROW.indent, y); y += ROW.step; }
    y += ROW.gap;
  }
  return y;
}
export const rowsH = (items: string[][]) => items.reduce((n, rows) => n + rows.length * ROW.step + ROW.gap, -ROW.gap);

export function drawShareImage(canvas: HTMLCanvasElement, x: ShareImageContent) {
  canvas.width = W;
  const accent = x.sang ? SANG : ZHU; // 品牌与网址；第六轮 E-25：丧事整张图素色
  const ctx = canvas.getContext('2d')!;
  // 先量好每条折几行，图的高度随内容定：内容少不留大片空白，内容多不截断、不压页脚（第四轮 E-11、E-12）
  ctx.font = ROW.font;
  const items = x.lines.map((line) => wrap(ctx, line, ROW.width, 8));
  const [lunar, gz = '', ...jie] = x.lunar.split(' · ');
  const { ym, day } = splitDate(x.date);
  // 2026-12-17 创始人：「比北京晚多少小时不需要」——图上不写时差；是哪边的钟点跟在几点那句后面（withClock）
  let y = PAD + BAND + 86;
  const yEvent = y;
  y += 82;
  const yNote = x.note ? y : 0;
  ctx.font = `600 40px ${SANS}`;
  const noteRows = x.note ? wrap(ctx, x.note, W - PAD * 2 - 120, 2) : []; // 第九轮 S6（k4-R2）：一行放不下折成两行，不截
  y += 60 * noteRows.length;
  const yHero = y + 10;
  // 先在空画布上量出正中一组的高度
  const heroBottom = paintHero(document.createElement('canvas').getContext('2d') ?? ctx, yHero, { day, lunar: lunar.replace(/^农历/, ''), week: weekWord(x.week), gz, jie: jie.join('、') });
  const ySeal = heroBottom + 60;
  const ySub = ySeal + 168 + 62;
  // 等级印章：好日子实心章、其余空心章，略斜，像盖上去的；章下那句长的（「古书说可以，但这天交节，前后都没有能用的时辰（平）」）折两行，不缩字
  const seal = sealOf(x.tier, x.flatDown, x.late, x);
  ctx.font = `38px ${SANS}`;
  const sub = seal.sub ? halves(ctx, seal.sub, W - 240) : [];
  const yRule = ySub + 4 + sub.length * 52;
  const top = yRule + 84;
  canvas.height = top + rowsH(items) + 12 + footH(!!qrOf(x.qr)) + PAD;
  const h = canvas.height;
  paintLeaf(ctx, h, { left: ym, sang: x.sang }); // 品牌在底部撕页栏，顶条不重复
  const text = (s: string, yy: number, font: string, color = INK) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(s, W / 2, yy, W - PAD * 2 - 120);
  };
  ctx.textAlign = 'center';
  text('要办的事', yEvent - 4, `36px ${SANS}`, INK3);
  text(x.event, yEvent + 66, `700 64px ${SERIF}`);
  noteRows.forEach((r, i) => text(r, yNote + 52 + i * 60, `600 40px ${SANS}`, accent));
  paintHero(ctx, yHero, { day, lunar: lunar.replace(/^农历/, ''), week: weekWord(x.week), gz, jie: jie.join('、') });
  paintSeal(ctx, W / 2, ySeal + 84, 400, 168, seal);
  sub.forEach((r, i) => text(r, ySub + i * 52, `38px ${SANS}`, INK2));
  rule(ctx, yRule);
  paintRows(ctx, items, top);
  paintFooter(ctx, h, { qr: qrOf(x.qr), caption: '扫码打开这一天', accent }); // 第四轮 O-10
}

// ---------------------------------------------------------------- 今日页「分享这一天」（第二轮试用 n1、n2）

export type TodayImageContent = TodayShare & { /** 哪一天（2026-12-24） */ day: string; clock: string; url: string; qr?: string; gz?: string; /** 喜庆的节：撕页顶上换红（r38、r35：天天一个样）；家里这天有忌日、做七的由 TodayView 改回 false，不换红、也不用节日那一款 */ fest?: boolean };
/** 喜庆的节（撕页上的短名）；清明、中元不算。 */
const GLAD = /^(元旦|腊八|除夕|春节|元宵|龙头|端午|七夕|中秋|重阳)/; // 二月二在历书里叫「龙头」
// 图上印品牌网址 wengualabs.com/huangli（D-0022 第 34 点，E-22）；二维码是这一天的链接（E-10）
export const todayImageContent = (...a: Parameters<typeof todayShare>): TodayImageContent => {
  const data = todayShare(...a);
  const lf = a[0] as Partial<Pick<AlmanacLeafData, 'yearGanzhi' | 'monthGanzhi'>>;
  // 撕页正中一行干支：年、月、日（今日页有年月干支就带上）
  const gz = [lf.yearGanzhi && `${lf.yearGanzhi}年${lichunGap(a[0].date, lf.yearGanzhi, a[0].lunarLabel)}`, lf.monthGanzhi && `${lf.monthGanzhi}月`, `${a[0].ganzhi}日`].filter(Boolean).join(' ');
  const f = a[0].festival ?? '';
  return { ...data, day: a[0].date, gz, fest: GLAD.test(f) || !!data.west || /小年/.test(data.summary.slice(0, 9)), clock: shareClock(a[0].date, data.hours, ''), url: BRAND_URL, ...(a[5]?.url ? { qr: a[5].url } : {}) };
};

/** 干支年立春换、平常说的年初一换：中间那几天写清，免得除夕那张印着「羊年」（盲审七 y48f-3）。 */
const lichunGap = (date: string, gz: string, lunar: string) => { const y = Number(date.slice(0, 4)), now = '子丑寅卯辰巳午未申酉戌亥'[(y + 8) % 12] === gz[1], la = /^闰?(腊|十二)月/.test(lunar); return Number(date.slice(5, 7)) > 2 ? '' : la && now ? '（立春起）' : !la && /^正月/.test(lunar) && !now ? '（立春前）' : ''; };
/** 顶条右边：「丙午马年」；立春和初一之间的写平常说的「马年腊月」。 */
export const yearRight = (x: Pick<TodayImageContent, 'gz' | 'lunar'>) => {
  const m = /^(.(.))年(（立春[起前]）)?/.exec(x.gz ?? ''), i = m ? '子丑寅卯辰巳午未申酉戌亥'.indexOf(m[2]) : -1;
  if (!m || i < 0) return '';
  const sx = (n: number) => '鼠牛虎兔龙蛇马羊猴鸡狗猪'[(n + 12) % 12];
  return m[3] ? (m[3] === '（立春起）' ? `${sx(i - 1)}年腊月` : `${sx(i + 1)}年正月`) : `${m[1]}${sx(i)}年`;
};
/**
 * 今日卡竖图：日期、农历、总评、宜、忌、好时辰，底下印品牌网址。版式与「把这一天告诉家人」一致。
 * 内容紧跟日期往下排，图的高度随内容收（第三轮 E-03：日期和总评之间空一大块）。「时辰」用绿字（E-04：好时辰不用凶色）。
 */
export function drawTodayImage(canvas: HTMLCanvasElement, x: TodayImageContent) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  // 总评：两边细线的「总评」小标题（吉日绿、其余墨色：红只给「忌」，圣诞、平常日子的小标题不发红），下面宋体一段
  const tone = x.good && !PLAIN_DAY.test(x.summary) ? GREEN : INK;
  ctx.font = `600 40px ${SERIF}`;
  const sum = wrap(ctx, x.summary, IR - IL - 40, 6); // 第九轮 S6（y4-U2）：行尾挤进的标点不伸出两栏右边
  // 宜、忌并排两栏，一行一件（老黄历的样子）；宜栏空写一句，忌里的神煞名写在忌栏顶上
  const colW = (IR - IL - 28) / 2;
  ctx.font = `600 40px ${SERIF}`;
  const calm = calmDay(x);
  const yiRows = calm ? calm.flatMap((t) => wrap(ctx, t, colW - 48, 2)) : x.yi.map((t, i) => (i === x.yi.length - 1 && x.more ? `${t}等` : t)).flatMap((t) => wrap(ctx, t, colW - 48, 2));
  const jiItems = x.ji.map((t, i) => (i === x.ji.length - 1 && x.jiMore ? `${t}等` : t));
  const jiRows = jiItems.length ? jiItems.flatMap((t) => wrap(ctx, t, colW - 48, 2)) : x.jiNote ? [] : wrap(ctx, '没有特别要避开的大事', colW - 48, 3);
  ctx.font = `36px ${SANS}`;
  // 「大事都不宜」一行、「逢月忌日、月破」一行，不在括号中间断开
  const jiNote = x.jiNote === '诸事不宜' ? ['诸事不宜'] /* 第九轮 S4（v6-T2）：不说两遍 */ : x.jiNote ? [...wrap(ctx, jiBig(x).replace(/^([^、]+、[^、]+)、[^、]+(?=等大事$)/, '$1') /* 半栏宽，举两件，「大事」不单掉一行 */, colW - 48, 2), ...(/不宜$/.test(x.jiNote) ? [] : wrap(ctx, x.jiNote, colW - 48, 2))] : [];
  const colH = 150 + Math.max(yiRows.length * 60, jiNote.length * 50 + (jiNote.length && jiRows.length ? 16 : 0) + jiRows.length * 60) + 20;
  // 细线分隔的几行：注、时辰、冲煞、方位、胎神、节气、节俗
  const LW = 150;
  ctx.font = `38px ${SANS}`;
  const info = [
    x.mine ? (['注', x.mine, JIN] as const) : null,
    x.far ? (['出远门', x.far, JIN] as const) : null, // 第九轮 S4（x19-B1）：单独一行
    // 2026-12-17 创始人看不懂「时辰  申时（15–17点）（出远门最好改天）」：标「好时辰」，补充的话另起一行
    x.hours ? (/^好时辰/.test(x.hours) ? (['好时辰', `${x.hours.replace(/^好时辰(?:（(.*?)）)?：(.*)$/, (_, lv, rest) => `${rest}${lv ? `；${lv.replace(/的，/, '，')}` : ''}`)}${x.clock && `，${x.clock}`}`, GREEN] as const) : (['时辰', x.hours, GREEN] as const)) : null,
    x.chongsha ? (['冲煞', x.chongsha, JIN] as const) : null,
    x.fang ? (['方位', x.fang, JIN] as const) : null, // 第四轮 E-33
    x.taishen ? (['胎神', x.taishen, JIN] as const) : null,
    x.jieTime ? (['节气', x.jieTime, JIN] as const) : null, // 第五轮 E-39
    x.jiesu ? (['节俗', x.jiesu, JIN] as const) : null,
  ]
    .filter((r): r is NonNullable<typeof r> => !!r)
    .map(([label, body, color]) => ({ label, color, lines: (label === '好时辰' ? body.split('；') : [body.replace(/。$/, '')]).flatMap((part, k) => wrap(ctx, part, IR - IL - LW, 6).map((t) => ({ t, aside: k > 0 }))) })); // 好时辰「；」后的补充话另起一行浅一号
  const [lunar, , ...jie] = x.lunar.split(' · ');
  const { ym, day } = splitDate(x.date);
  const hero = { day, lunar: lunar.replace(/^农历/, ''), week: weekWord(x.week), gz: x.gz || (x.lunar.split(' · ')[1] ?? ''), jie: jie.join('、') };
  const yHero = PAD + BAND + 60;
  // 2026-12-17 创始人：「比北京晚多少小时不需要，都是当地时间起的」——图上不写钟点一行
  const heroBottom = paintHero(document.createElement('canvas').getContext('2d') ?? ctx, yHero, hero);
  const ySum = heroBottom + 96;
  const yCols = ySum + 30 + sum.length * 60 + 40;
  const yInfo = yCols + colH + 40;
  const infoH = info.reduce((n, r) => n + r.lines.length * 56 + 40, 0);
  canvas.height = yInfo + infoH + 30 + footH(!!qrOf(x.qr)) + PAD;
  const h = canvas.height;
  paintLeaf(ctx, h, { left: ym, right: yearRight(x), fest: redTop(x) }); // 和 App 里那一页一样：年月 · 丙午马年
  paintHero(ctx, yHero, hero);
  caption(ctx, '总评', ySum, tone);
  ctx.textAlign = 'left';
  ctx.font = `600 40px ${SERIF}`;
  ctx.fillStyle = INK;
  let y = ySum + 30 + 50;
  for (const r of sum) {
    ctx.fillText(r, IL - hang(ctx, r), y);
    y += 60;
  }
  // 宜、忌两栏
  const col = (cx: number, label: string, color: string, tint: string, rows: string[], note: string[]) => {
    roundRect(ctx, cx, yCols, colW, colH, 22);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + colW / 2, yCols + 62, 40, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.font = `700 46px ${SERIF}`;
    ctx.fillStyle = LEAF;
    ctx.textAlign = 'center';
    ctx.fillText(label, cx + colW / 2, yCols + 78);
    // 两栏一样高，都从圆标底下排起，左右一行对一行
    let yy = yCols + 150;
    ctx.font = `36px ${SANS}`;
    ctx.fillStyle = color;
    for (const r of note) {
      ctx.fillText(r, cx + colW / 2, yy);
      yy += 50;
    }
    if (note.length && rows.length) yy += 16;
    ctx.font = `600 40px ${SERIF}`;
    ctx.fillStyle = INK;
    for (const r of rows) {
      ctx.fillText(r, cx + colW / 2, yy + 14);
      yy += 60;
    }
  };
  col(IL, '宜', GREEN, 'rgba(39, 106, 63, 0.07)', yiRows, []); // 第四轮 E-15：宜栏空也写一句
  col(IL + colW + 28, '忌', RED, 'rgba(184, 38, 26, 0.06)', jiRows, jiNote); // 第五轮 E-15：神煞名另说
  // 细线表格
  y = yInfo;
  ctx.textAlign = 'left';
  for (const r of info) {
    ctx.fillStyle = RULE;
    ctx.fillRect(IL, y, IR - IL, 2);
    ctx.font = `600 36px ${SERIF}`;
    ctx.fillStyle = r.color;
    ctx.fillText(r.label, IL, y + 58);
    ctx.font = `38px ${SANS}`;
    ctx.fillStyle = INK;
    let yy = y + 58;
    for (const line of r.lines) {
      ctx.fillStyle = line.aside ? INK2 : INK;
      tight(ctx, line.t, IL + LW - hang(ctx, line.t), yy);
      yy += 56;
    }
    y += r.lines.length * 56 + 40;
  }
  ctx.textAlign = 'center';
  paintFooter(ctx, h, { qr: qrOf(x.qr), caption: '扫码打开这一天', accent: ZHU }); // 第四轮 O-10
}

/** 过节那天顶上换红（D-0045 第七节第 6 条），只换家里摆酒团圆的那六个节；撕页上写的是短名「元宵」「端午」「中秋」。 */
const redTop = (x: TodayImageContent) => !!x.fest && x.lunar.split(' · ').some((n) => YANKE_FEST.has(n) || YANKE_FEST.has(`${n}节`));
/** 一行放不下的，在冒号、逗号后（开括号前）断成差不多长的两行，两行还放不下的三行，不剩「齐。」一个字单独一行；没有合适的断处再照字数折。 */
export const halves = (ctx: CanvasRenderingContext2D, s: string, width: number): string[] => {
  const len = (x: string) => ctx.measureText(x).width;
  const cut = (x: string, n: number): string[] | undefined => {
    if (n < 2) return len(x) <= width ? [x] : undefined;
    return [...x.matchAll(/[：，；](?!$)|.(?=（)/gu)].map((m) => m.index! + 1).flatMap((i) => { const rest = len(x.slice(0, i)) <= width && cut(x.slice(i), n - 1); return rest ? [[x.slice(0, i), ...rest]] : []; })
      .sort((a, b) => Math.max(...a.map(len)) - Math.max(...b.map(len)))[0];
  };
  return cut(s, 1) ?? cut(s, 2) ?? cut(s, 3) ?? wrap(ctx, s, width, 3);
};
/** 头一句的几行：两行以内 48 号字，要排三行的（「正月初四：民间开工开市的日子（各地不一）……」）小一号。排好以后画笔就是那个字号。 */
export function leadRows(ctx: CanvasRenderingContext2D, lead: string, width: number) {
  ctx.font = `600 48px ${SERIF}`;
  const sum = halves(ctx, lead, width);
  if (sum.length < 3) return { sum, step: 70 };
  ctx.font = `600 42px ${SERIF}`;
  return { sum: halves(ctx, lead, width), step: 60 };
}
export const shortSummary = (s: string) => /^.+?[。；]/.exec(s)?.[0].replace(/；$/, '。') ?? s;
/** 今日图三个样子（撕页、大字、节日当月）说的是同一份话：头一句，宜忌两行。头一句就是今日页那一句（todayShare 的开头）。 */
export function shortWords(x: TodayImageContent): { lead: string; rows: [label: string, body: string, color: string][] } {
  const calm = calmDay(x), first = shortSummary(x.summary);
  const list = (xs: string[], more: boolean) => `${xs.slice(0, 3).join('、')}${xs.length > 3 || more ? '等' : ''}`; // 没列全的写「等」（盲审七 y48f-2）
  const ji = calm ? jiBig(x) : x.jiNote ? (x.jiNote === '诸事不宜' ? '诸事不宜' : jiBig(x)) : list(x.ji, x.jiMore) || '没有特别要避开的大事';
  // 头一句就是「上班、出门照常」的，和「宜」那行说的一样，换一句；「忌」那行也说过了，换成好时辰
  if (calm && (/^这天(?!适合|是)|上班、/.test(first))) {
    const hr = [...(x.hours ?? '').replace(/（坐车.*$/, '').matchAll(/(\S时)（(\d+–\d+ 点)/g)].slice(0, 2).map((m) => `${m[1]}（${m[2]}）`).join('、');
    return { lead: '平常的事照常做，大事另挑日子。', rows: [['宜', calm.join('、'), GREEN], ...(hr ? [['时', `${hr}${x.clock && `，${x.clock.replace(/^时辰/, '')}`}`, JIN] as [string, string, string]] : [])] };
  }
  return { lead: first, rows: [['宜', calm ? calm.join('、') : list(x.yi, x.more), GREEN], ['忌', ji, RED]] };
}
/** 今日图的 3:4 短版（1080×1440，第十轮 p38-6：长图发小红书、朋友圈封面会被裁），「撕页」那个样子：日期、头一句、宜忌各三件、二维码。 */
export function drawTodayShort(canvas: HTMLCanvasElement, x: TodayImageContent) {
  canvas.width = W;
  canvas.height = 1440;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const [lunar, gz, ...jie] = x.lunar.split(' · ');
  const { ym, day } = splitDate(x.date);
  paintLeaf(ctx, h, { left: ym, right: '', fest: redTop(x) });
  const { lead, rows } = shortWords(x), row = 96, yFoot = h - PAD - footH(!!qrOf(x.qr));
  // 头一句已经点了名的节（「元旦：……」）不再另盖一枚小章，说两遍还把下面挤紧
  const y0 = paintHero(ctx, PAD + BAND + 44, { day, lunar: lunar.replace(/^农历/, ''), week: weekWord(x.week), gz: x.gz || (gz ?? ''), jie: jie.filter((n) => !lead.includes(n)).join('、') });
  // 头一句在日期和表格之间上下居中；宜忌两行是一张小表，细线两头压着左右边线，贴着撕页线往上排
  const yTab = yFoot - 30 - rows.length * row;
  const { sum, step } = leadRows(ctx, lead, IR - IL);
  let y = y0 + (yTab - y0 - sum.length * step) / 2 + step * 0.76;
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  for (const r of sum) { ctx.fillText(r, W / 2 + tailHalf(ctx, r) / 2, y); y += step; }
  rows.forEach(([label, body, color], i) => {
    const mid = yTab + (i + 0.5) * row;
    ctx.fillStyle = RULE;
    ctx.fillRect(IL, yTab + i * row - 1, IR - IL, 2);
    ctx.beginPath();
    ctx.arc(IL + 36, mid, 36, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `700 40px ${SERIF}`;
    ctx.fillStyle = LEAF;
    ctx.fillText(label, IL + 36, mid + 14.5);
    ctx.textAlign = 'left';
    ctx.font = `600 44px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(body, IL + 104, mid + 16, IR - IL - 104);
  });
  paintFooter(ctx, h, { qr: qrOf(x.qr), caption: '扫码打开这一天', accent: ZHU });
}
/** 平、不宜那天为什么：升降一句、没有能用的时辰、冲到新人的（免费）。冲属什么的那行天天都有，不算。 */
const WHY_DOWN = /^(?!要留意|开席).*(没有(能用的|好)时辰|所以(差一些|不宜)|好坏相抵|出发可以)|^这天冲[^；]*（属.）$/;
/** 要紧的留意（清明、中元这类日子，白天只有几点能用）：短图也写，只留这几句（盲审五 w07m-4：合伙人只看短图）。 */
const mustSay = (lines: string[]): string => {
  const x = lines.find((l) => l.startsWith('要留意：'))?.slice(4).split(/；(?![^（]*）)/).map((t) => t.replace(/（[^（）]*）/g, '').replace(/。$/, '')).filter((t) => /清明|中元|鬼月|寒衣|除夕|只有 ?\d/.test(t)) ?? [];
  return x.length ? `要留意：${x.slice(0, 2).join('；')}` : '';
};
/** 几点能用、按谁的生肖算的：撕页、大字也得带着，不能只剩一个「好日子」（盲审五 w58f-1、2）。 */
export const isHourLine = (x: string): boolean => HOURS_LINE.test(x) || /^(不得不这天|(?:白天)?只有|接亲|书上挑|看病的时辰|好钟点都和新人|挑(?=.*\d+–\d+ 点))|开席|^要留意：.*只有 ?\d/.test(x);
export const isWhoLine = (x: string): boolean => /^按.+算的$|^[男女]方属|^还没按/.test(x);
/** 短版先写哪几条：几点办、为什么差一些、婚期的备选、几部书怎么说、要留意；平、不宜的，为什么和换哪天写在最前。还有空的，按长图的次序往下填。 */
export function shortLines(lines0: string[], tier = ''): string[] {
  const must = mustSay(lines0), lines = must ? [must, ...lines0.filter((x) => !x.startsWith('要留意：'))] : lines0;
  const why = (x: string) => WHY_DOWN.test(x), alt = (x: string) => /^(还没按|备选|换到)/.test(x) /* 发给人看的，没按生肖算要说在前头；婚期另有一天可换（N04-8） */, swap = (x: string) => /^(备选|换到|更好的)/.test(x);
  const hour = isHourLine, am = (x: string) => x.startsWith('上午接亲') /* 只有下午钟点的，紧跟着说（N04-13） */;
  const book = (x: string) => /部古?书|部说[宜忌]/.test(x) && !x.startsWith('要留意');
  return [(x: string) => MOVED.test(x) /* 收到过旧日子的，头一眼先看见 */, (x: string) => /登记处办不办|民政局一般不上班|才够登记的年龄/.test(x), (x: string) => /照定好的时间去$/.test(x), (x: string) => x.startsWith('前一晚：'), ...(/平|凶/.test(tier) ? [lines.some(why) ? why : book /* 没降过、本来就是书上说不宜的 */, swap] : []), (x: string) => !!must && x === must, (x: string) => /^逢(鬼月|中元节)，老辈人/.test(x), hour, am, why, isWhoLine, alt, book, (x: string) => x.startsWith('要留意')]
    .flatMap((ok) => lines.find(ok) ?? []).concat(lines).filter((x, i, all) => all.indexOf(x) === i);
}
/** 短图上「为什么」那条太长的（连着四五样，一条就占满）：只留前头写得下的几样，整样整样地去，不截半句；没有能用的时辰先说。全的在长图、页面上。 */
export function briefWhy(l: string): string {
  if (l.startsWith('开席不择时')) return l.replace(/（[^（）]*）/g, ''); // 省一行给「为什么差一些」
  const m = [...l].length > 40 && WHY_DOWN.test(l) && /^(.*)，(所以(?:差一些|不宜)|好坏相抵|出发可以)/.exec(l);
  if (!m) return l;
  const [first, ...rest] = m[1].split(/；(?![^（]*）)/).sort((x, y) => Number(y.includes('没有能用的时辰')) - Number(x.includes('没有能用的时辰')));
  let t = [...first].length > 32 ? first.replace(/（[^（）]*）/g, '') : first;
  for (const x of rest) if ([...t, ...x].length < 34) t += `；${x}`;
  return `${t}，${m[2]}`;
}
/** 选日子的 3:4 短版（第十一轮 r38-3：1080×2168 的长图发小红书、朋友圈封面会裁掉标题或二维码）：事、等级章、日子、三条，底下二维码。 */
export function drawDayShort(canvas: HTMLCanvasElement, x: ShareImageContent) {
  canvas.width = W;
  canvas.height = 1440;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const accent = x.sang ? SANG : ZHU;
  const [lunar, gz = '', ...jie] = x.lunar.split(' · ');
  const { ym, day } = splitDate(x.date);
  paintLeaf(ctx, h, { left: ym, sang: x.sang });
  // 顶上一行：左边是什么事，右边盖章
  const seal = sealOf(x.tier, x.flatDown, x.late, x);
  const yTop = PAD + BAND + 36;
  paintSeal(ctx, IR - 150, yTop + 70, 300, 126, seal);
  ctx.textAlign = 'left';
  ctx.font = `700 60px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.fillText(x.event, IL, yTop + 74, IR - IL - 330);
  ctx.font = `36px ${SANS}`;
  ctx.fillStyle = INK2;
  // 章下那句长的（「古书说可以，但这天前后都没有能用的时辰」）在这儿挤不下：只写等级（日子别人定的，只写是谁定的），整句在长图里
  ctx.fillText(x.noHour /* 下面头一条就是它 */ || ctx.measureText(seal.sub).width > IR - IL - 330 ? x.fixed || `等级：${x.tier}` : seal.sub, IL, yTop + 132, IR - IL - 330);
  // 自己加的那行跟着标题，不和古书的理由排在一起（同长图；盲审五 w48m-11）
  ctx.font = `600 40px ${SANS}`; ctx.fillStyle = accent;
  const noteRows = x.note ? wrap(ctx, x.note, IR - IL, 2) : [];
  noteRows.forEach((r, i) => ctx.fillText(r, IL, yTop + 200 + i * 56));
  const y0 = paintHero(ctx, yTop + 160 + noteRows.length * 60, { day, lunar: lunar.replace(/^农历/, ''), week: weekWord(x.week), gz, jie: jie.join('、') });
  const yFoot = h - PAD - footH(!!qrOf(x.qr));
  // 能放几行放几行；放不下的整条不印，不截半句
  ctx.font = ROW.font;
  const room = yFoot - y0 - 72;
  const items: string[][] = [];
  for (const l of shortLines(x.lines, x.fixed ? '' : x.tier)) { const r = wrap(ctx, briefWhy(l).replace(/^不得不这天办的，(?=挑)/, '实在要办，') /* 少折一行，钟点那句才排得下（盲审七 y58m-10） */, ROW.width, 8); if (rowsH([...items, r]) <= room) items.push(r); }
  paintRows(ctx, items, y0 + (yFoot - y0 - rowsH(items)) / 2 + 45);
  paintFooter(ctx, h, { qr: qrOf(x.qr), caption: '扫码打开这一天', accent });
}

/**
 * 画成 PNG 文件（等字体、编码都在这里，可以慢）；没画成给 null。
 * 改版：iPhone Safari 的系统分享必须在点按当下调用，中间等了字体、编码、签链接就静默失败；
 * 所以先画好交给预览层，预览里「分享」那一下再调 deliverPng（ShareButtons SharePreview）。
 */
export async function renderPng(draw: (c: HTMLCanvasElement) => void, name: string, conv = follow): Promise<File | null> {
  const paint = (canvas: HTMLCanvasElement, seen?: Map<string, string>) => {
    // 繁体设置下图上的字也转繁体（量字宽同样按转后的字）
    const ctx = canvas.getContext('2d')!;
    const fill = ctx.fillText.bind(ctx);
    const measure = ctx.measureText.bind(ctx);
    ctx.fillText = (s, x, y, w) => {
      seen?.set(ctx.font, (seen.get(ctx.font) ?? '') + conv(s));
      fill(conv(s), x, y, w);
    };
    ctx.measureText = (s) => measure(conv(s));
    draw(canvas);
  };
  faces();
  // 宋体按字分片下载：先空画一遍记下用到的字，把这些字的字形取来再真画（不然图上的字退成别的字体）
  const seen = new Map<string, string>();
  sawQr = false;
  paint(document.createElement('canvas'), seen);
  const hasQr = sawQr;
  await Promise.all([...seen].map(([font, text]) => document.fonts?.load(font, text).catch(() => [])));
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  paint(canvas);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) return null;
  const file = new File([blob], name, { type: 'image/png' });
  if (hasQr) redrawOf.set(file, () => renderPng(draw, name, conv));
  return file;
}
export async function sharePng(draw: (c: HTMLCanvasElement) => void, name: string, say = '', conv = follow, /** 念给读屏的人听的字 */ said = ''): Promise<'shown' | 'shared' | 'saved' | 'fail' | ''> {
  const file = await renderPng(draw, name, conv);
  if (!file) return '';
  if (say) tipOf.set(file, say);
  if (said) saidOf.set(file, said);
  return showPreview(file);
}

/** 第六轮 E-11：选日子、今日的分享图先出预览，再选分享或保存（电脑上点了直接下载、看不到图）。 */
const withShort = async (long: Promise<File | null>, short: Promise<File | null>, said: string) => {
  const [a, b] = await Promise.all([long, short]);
  for (const f of [a, b]) if (f) saidOf.set(f, said);
  if (a && b) shortOf.set(a, b);
  return a;
};
export const cardSaid = (x: ShareImageContent) => [`${x.event}，${x.date}`, sealOf(x.tier, x.flatDown, x.late, x).text, ...(x.note ? [x.note] : []), ...x.lines].join('。');
/** 写了几点的那句后面跟上是哪边的钟点（盲审七 y58m-2）；句里自己写了「北京时间」的不重复。 */
export const withClock = (lines: string[], clock: string): string[] => {
  const has = (l: string) => /\d+–\d+ 点/.test(l) && isHourLine(l), at = lines.findIndex((l) => has(l) && !l.startsWith('要留意')), i = at < 0 ? lines.findIndex(has) : at;
  // 「挑卯时（北京时间 5–7 点，清早）」：写进括号里最短，撕页少折一行；没有括号、说的是「办事当地」的跟在句尾
  const where = /^时辰按(\S{2,5}时间)$/.exec(clock)?.[1], put = (l: string) => (where && /（\d+–\d+ 点/.test(l) ? l.replace(/（(?=\d+–\d+ 点)/, `（${where} `) : `${l.replace(/。$/, '')}，${clock}`);
  return !clock || i < 0 || /时间/.test(lines[i]) ? lines : lines.map((l, k) => (k === i ? put(l) : l));
};
/** 大字图底下只排得下两行的：长的那句钟点收短，别整条不印（盲审七 y58m-10）。 */
export const hourShort = (l: string): string => {
  if (!isHourLine(l) || [...l].length <= 38) return l;
  const c = /，时辰(?:按|是按).+$/.exec(l)?.[0] ?? '', b = l.slice(0, l.length - c.length), m = /的好时辰都和新人.*?可退一步用(\S时（[^；，）]+)/.exec(b);
  return `${m ? `好时辰都和新人不太合，可退一步用${m[1]}）` : b.split('；')[0]}${c}`;
};
export const dayImageFile = async (x0: ShareImageContent) => {
  const x = { ...x0, lines: withClock(x0.lines, x0.clock) };
  const more = x.sang ? null : await import('./shareLooks').catch(() => null); // 白事只有素的那一张
  const at = `问卦黄历-${x.event}-${x.date}`;
  if (more) return withLooks(['撕页', '大字'], [(c) => drawDayShort(c, x), (c) => more.drawDayWord(c, x)], [`${at}-短版.png`, `${at}-大字.png`], follow(cardSaid(x)), x.lines.length < 3 && x.lines.every((l) => l.length < 40) && sealOf(x.tier, x.flatDown, x.late, x).sub.length < 15 ? undefined /* 短图上都写下了，长图一句不多（盲审六 x58f-7） */ : () => renderPng((c) => drawShareImage(c, x), follow(`${at}.png`)));
  return withShort(
    renderPng((c) => drawShareImage(c, x), follow(`${at}.png`)),
    renderPng((c) => drawDayShort(c, x), follow(`${at}-短版.png`)),
    follow(cardSaid(x)),
  );
};
/** 同一份话几个样子：先画上回挑的那个，别的预览里翻到再画。said 念给读屏的人听。 */
export async function withLooks(names: string[], paint: ((c: HTMLCanvasElement) => void)[], files: string[], said = '', long?: () => Promise<File | null>, first = lookAt()): Promise<File | null> {
  const read = async (p: Promise<File | null>) => { const f = await p; if (f && said) saidOf.set(f, said); return f; };
  const draw = (i: number) => read(renderPng(paint[i], follow(files[i])));
  const at = Math.min(first, names.length - 1), file = await draw(at);
  if (file) looksOf.set(file, { names, draw, at, ...(long && { long: () => read(long()) }) });
  return file;
}
/** 今日图：同一份话三个样子（撕页、整张大字、节日当月），先画上回挑的那个，别的预览里翻到、画到了再给；长图点了才画。 */
export async function todayImageFile(x: TodayImageContent, first = lookAt()): Promise<File | null> {
  const more = await import('./shareLooks').catch(() => null); // 断网取不到：只有撕页这一个
  const names = more ? ['撕页', '大字', more.lookName(x)] : ['撕页'];
  const paint = [drawTodayShort, more?.drawWord, more?.drawScene];
  return withLooks(names, names.map((_, i) => (c: HTMLCanvasElement) => paint[i]!(c, x)), names.map((n) => `问卦黄历-${x.date}-${n}.png`), follow(((w) => [x.date, w.lead, ...w.rows.map(([k, v]) => `${k}：${v}`)].join('，').replace(/。，/g, '。'))(shortWords(x))) /* 读屏听得到图上写了什么（盲审六 x20m-4） */, () => renderPng((c) => drawTodayImage(c, x), follow(`问卦黄历-${x.date}.png`)), first);
}

// ---------------------------------------------------------------- 出日课客户单存成图片（第四轮 G-30：发微信）

/** 客户日课表的图：和手机上的预览一个排法——文武线框、馆号居中、一件一块（事、日子、时辰一条，农历和理由栏名在左）、落款带盖章处（N39g-7；第三十三批 4 跟着单子改版）。最小的字 34 号，客户在微信里看原图也看得清。 */
export interface SheetPic { office: string; title: string; /** 「致某某」 */ to: string; meta: string[]; day: string; items: { what: string; day: string; hour: string; rows: [string, string[]][] }[]; /** 做七：第一条是标题，后面一天一条，两天一行 */ more?: string[]; master: string; shop: string; seal: boolean; basis: string }
/** plain：有安葬的不用红（第四轮 G-31）。颜色同 pro.css 的 .ps-client。 */
export function drawSheetImage(canvas: HTMLCanvasElement, s: SheetPic, plain = false) {
  const ctx = canvas.getContext('2d')!, red = plain ? '#333' : '#8a2c22', line = '#b8a98c', X = 76, R = W - X, P = 32, KEY = 92;
  const font = (px: number, bold = false, face = SERIF) => `${bold ? '600 ' : ''}${px}px ${face}`;
  // 先空走一遍量出高度，定了画布再真画（改画布尺寸会清掉字体等设置）
  const paint = (on: boolean) => {
    let y = 92;
    const say = (text: string, f: string, lh: number, color: string, x = X, w = R - X, mid = false) => {
      ctx.font = f;
      const rows = text ? noWidow(wrapRows((t) => ctx.measureText(t).width, text, w), text) : [];
      if (on) { ctx.fillStyle = color; ctx.textAlign = mid ? 'center' : 'left'; rows.forEach((t, k) => ctx.fillText(t, mid ? x + w / 2 : x - hang(ctx, t), y + k * lh)); }
      y += rows.length * lh;
    };
    const rule = () => { if (!on) return; ctx.strokeStyle = red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(R, y); ctx.stroke(); };
    const box = (color: string, x: number, top: number, w: number, h: number, thick = 2) => { if (!on) return; ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.strokeRect(x, top, w, h); };
    /** 一块：上面一条米色抬头（几行大字），下面是内容。先空走抬头量高，铺了底色再写字。 */
    const block = (head: string[], body: () => void) => {
      const top = y, wasOn = on;
      const heads = () => { y = top + 20; head.forEach((t, k) => say(t, font(k ? 40 : 42, true), 58, '#111', X + P, R - X - 2 * P)); y += 14; };
      on = false; heads(); on = wasOn;
      if (on) { ctx.fillStyle = '#f5efe2'; ctx.fillRect(X, top, R - X, y - top); }
      heads(); y += 16; body(); y += 16;
      box(line, X, top, R - X, y - top);
      y += 26;
    };
    if (s.office) say([...s.office].join('\u2009'), font(38, true), 62, red, X, R - X, true); // 字间空开一点，同预览
    say(s.title, font(66, true), 100, '#111', X, R - X, true);
    say(s.to, font(38, true), 58, '#111', X, R - X, true);
    for (const t of s.meta) say(t, font(34), 52, '#333', X, R - X, true);
    y += 22; rule(); y += 30;
    for (const it of s.items) block([it.what, it.day, it.hour], () => it.rows.filter(([, lines]) => lines.length).forEach(([k, lines], n) => {
      if (n) y += 10;
      const from = y; say(k, font(34), 52, '#7a6a4f', X + P, KEY); y = from;
      for (const t of lines) { // 一条折成几行的，后面几行和字对齐，不退到小圆点底下（盲审五 w48m-21）
        const li = t.startsWith('· '); ctx.font = font(35);
        const x = X + P + KEY, d = li ? ctx.measureText('· ').width : 0;
        if (li && on) { ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.fillText('·', x, y); }
        say(li ? t.slice(2) : t, font(35), 52, '#222', x + d, R - X - 2 * P - KEY - d);
      }
    }));
    if (s.more) {
      const [head, ...days] = s.more, full = R - X - 2 * P, half = full / 2;
      ctx.font = font(34);
      const two = days.every((t) => ctx.measureText(t).width < half - 12); // 有一条半行放不下的（12月30日），一天一行
      block([head], () => days.forEach((t, i) => { const right = two && i % 2; if (right) y -= 52; say(t, font(34), 52, '#333', X + P + (right ? half : 0), two ? half : full); }));
    }
    y += 4; rule(); y += 26;
    const from = y, side = s.seal ? 160 : 0, w = R - X - (side && side + 32);
    say(s.master, font(38, true), 60, '#111', X, w);
    for (const t of s.shop.split('　')) say(t, font(34), 52, '#333', X, w); // 馆址、电话各起一行，「电话：」不和号码拆开（盲审五 w35m-9）
    say(s.day, font(34), 52, '#333', X, w);
    if (side) { // 盖章处：浅浅一方「印」，同单子
      const end = y; box(plain ? '#aaa' : '#cfa49e', R - side, from, side, side);
      y = from + side / 2 - 24; say('印', font(48, true), 48, plain ? '#bbb' : '#dcbcb7', R - side, side, true);
      y = Math.max(end, from + side);
    }
    y += 28; // 盖章处下面离字也留 4 毫米多
    say(s.basis, font(34, false, SANS), 50, '#555');
    y += 72;
    box(red, 30, 30, W - 60, y - 60, 5); box(red, 41, 41, W - 82, y - 82, 2); // 文武线框
    return y;
  };
  canvas.width = W;
  canvas.height = Math.ceil(paint(false));
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, canvas.height);
  ctx.textBaseline = 'top';
  paint(true);
}
/** say：配这张图的话（「发给客人」），预览里照着说。 */
export async function shareSheetImage(s: SheetPic, name: string, plain = false, say = ''): Promise<void> {
  const fan = <T,>(x: T): T => (typeof x === 'string' ? follow(x) : Array.isArray(x) ? x.map(fan) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, fan(v)])) : x) as T;
  const f = fan(s); // 整句先转好再折行：折了行、字间空开以后，认不出哪几个字是客人的名字
  await sharePng((c) => drawSheetImage(c, f, plain), follow(name), say, (x) => x, [f.office, f.title, f.to, ...f.meta, ...f.items.flatMap((i) => [i.what, i.day, i.hour, ...i.rows.flatMap(([, ls]) => ls)]), ...(f.more ?? []), f.master, f.shop, f.day].filter(Boolean).join('。') /* 念给读屏的人听（盲审四 v20m-8） */); // 第五轮 E-42：繁体下档名也繁体
}
