/**
 * 今日图另外两个样子（shareImage.ts todayImageFile 画到才取）：整张一句大字；节日、节气、当月的底色配一扇圆窗小景。
 * 话、宜忌和撕页那张同一处取（shortWords），这里只管排版。
 */
import { CARD_NOTE, SANS, SERIF, W, drawBrand, drawQr, halves, hang, leadRows, noWidow, qrOf, qrSize, renderPng, roundRect, sealOf, shortLines, isHourLine, isWhoLine, briefWhy, hourShort, shortWords, sideText, tight, wrapRows, type ShareImageContent, type TodayImageContent } from './shareImage';
import { nextOf } from './shareDelivery';
import { nowClock } from './almanacShared';
import { MONTHS, SCENES, lunarNo, moonArt, type Scene } from './shareScenes';
import { currentLang, follow } from './lang';
import { BRAND_URL } from './share';
import { SHUN_WORD, type ShunMonth } from './shun';

const H = 1440, L = 84, R = W - 84, FOOT = 256;
/** 平日那句大字的底色，六种轮着来：天天发、每周同一天发，都不会连着一个颜色。 */
const WORDS: [bg: string, ink: string][] = [['#2b3a54', '#f6efdd'], ['#ecccbf', '#3d211c'], ['#e4c36d', '#35270c'], ['#5a3a4e', '#f8ecdc'], ['#c6d8dc', '#1c3138'], ['#854732', '#fbeed9']];
const names = (x: TodayImageContent) => x.lunar.split(' · ').slice(2);
/** 这天用哪幅小景：话先说的是哪个节就是哪个（「重阳：登高、敬老。」），没说的按节日、节气的次序；喜庆的节、家里有白事的（fest 给 false）不用。 */
export function sceneOf(x: TodayImageContent): { name: string; scene: Scene } | null {
  const own = /^腊月廿[三四]：.方小年/.test(x.summary) ? '小年' : '';
  const name = [own, ...names(x).sort((a, b) => +x.summary.startsWith(b) - +x.summary.startsWith(a))].find((n) => n && SCENES[n]);
  return !name || (SCENES[name].glad && x.fest === false) ? null : { name, scene: SCENES[name] };
}
/** 第三个样子叫什么：节日、节气的名字；平常日子是「月色」。 */
export const lookName = (x: TodayImageContent) => sceneOf(x)?.name ?? '月色';
const start = (canvas: HTMLCanvasElement, bg: string) => {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  return ctx;
};
/** 顶上一小行：几月几号星期几，右边农历（节日、节气那天写上名字）。今年的不写年份，跨年的写（D-0047 第 36 条）。 */
function dateRow(ctx: CanvasRenderingContext2D, x: Pick<TodayImageContent, 'date' | 'week'>, right: string) {
  ctx.font = `600 38px ${SANS}`;
  ctx.fillText(`${x.date.replace(`${new Date().getFullYear()}年`, '')} ${x.week.replace(/^周/, '星期')}`, L, 122);
  ctx.textAlign = 'right'; ctx.fillText(right, R, 122); ctx.textAlign = 'left';
}
/** 底下一条：左边品牌，右边二维码（浅底圆角一块，深底也扫得出）。 */
function foot(ctx: CanvasRenderingContext2D, url: string | undefined, ink: string, say = '扫码打开这一天') {
  const qr = qrOf(url);
  if (qr) { const size = qrSize(qr, FOOT); drawQr(ctx, qr, R - size, H - 84 - size, FOOT, 20); }
  ctx.fillStyle = ink;
  drawBrand(ctx, L, H - 84 - 114, `600 54px ${SERIF}`, ink, 'left');
  ctx.font = `600 38px ${SANS}`; ctx.fillText(qr ? say : BRAND_URL, L, H - 84 - 56);
  ctx.font = `36px ${SANS}`; ctx.fillText(CARD_NOTE, L, H - 84 - 4);
}
/** 大字怎么折：一个停顿一行；一行放不下的从中间的顿号、开括号断，还不行按词断成差不多长的两行。whole：1 一行也不许拆，2 只许从顿号、括号断，排不下给空。 */
export function verse(measure: (s: string) => number, text: string, width: number, whole = 0): string[] {
  const parts = text.match(/[^，。；：！？]+[，。；：！？]?/g) ?? [text], bare = (s: string) => measure(s) - (/[，。；：、]$/.test(s) && currentLang() !== 'fan' ? measure(s.at(-1)!) / 2 : 0); // 行尾的标点只有左半格有墨，右半格悬在外面；繁体的在正中，照整格算（盲审五 w48m-16）
  if (whole === 1) return parts.every((s) => bare(s) <= width) ? parts : [];
  let bad = false;
  const out = parts.flatMap((s) => {
    if (bare(s) <= width) return [s];
    const cut = [...s.matchAll(/、|.(?=（)/gu)].map((m) => m.index! + 1).filter((i) => i > 3 /* 「搬家、」不单独占一行（盲审五 w48m-16） */ && bare(s.slice(0, i)) <= width && bare(s.slice(i)) <= width).sort((a, b) => Math.abs(2 * a - s.length) - Math.abs(2 * b - s.length))[0];
    if (cut) return [s.slice(0, cut), s.slice(cut)];
    bad = true;
    const n = wrapRows(measure, s, width).length;
    // 行数不变，能窄就窄：两行差不多长，不剩一两个字
    let w = width; while (w > 60 && wrapRows(measure, s, w - 12).length === n) w -= 12;
    return noWidow(wrapRows(measure, s, w), s);
  });
  return bad && whole ? [] : out;
}
const GREY = ['#5a5750', '#f4efe4'];
const wordInk = (day: string) => WORDS[Math.floor(Date.parse(day) / 864e5) % WORDS.length];
/** 整张一句大字。 */
export function drawWord(canvas: HTMLCanvasElement, x: TodayImageContent) {
  const s = sceneOf(x)?.scene, [bg, ink] = s ? [s.bg, s.ink] : wordInk(x.day);
  const ctx = start(canvas, bg);
  ctx.fillStyle = ink;
  dateRow(ctx, x, [x.lunar.split(' · ')[0].replace(/^农历/, ''), ...names(x)].join(' · '));
  bigLead(ctx, shortWords(x).lead);
  foot(ctx, x.qr, ink);
}
/** 选日子那张的大字（38i-3）：什么事、哪天、盖的什么章，底下两条小字；钟点、按谁算的排在后头也写上（盲审五 w58f-1、2）。 */
export function drawDayWord(canvas: HTMLCanvasElement, x: ShareImageContent) {
  const name = x.event.replace(/（已定）$/, ''), fixed = name !== x.event || x.tier === '已定', day = x.date.replace(/^\d+年/, ''); // 年份左上角写着（盲审五 w48m-17）
  const [bg, ink] = !fixed && !x.fixed && /凶/.test(x.tier) ? GREY /* 不宜的用灰，小图里也分得出（同一条） */ : wordInk(x.date.replace(/^(\d+)年(\d+)月(\d+)日$/, (_, y, m, d) => `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`)), ctx = start(canvas, bg);
  ctx.fillStyle = ink;
  dateRow(ctx, x, x.lunar.split(' · ')[0].replace(/^农历/, ''));
  bigLead(ctx, fixed ? `${name}，就定${day}。` : `${name}，${day}，${sealOf(x.tier, x.flatDown, x.late, x).text}。`, [...(x.note ? [x.note] : []), ...shortLines(x.lines, x.fixed ? '' : x.tier)].filter((l, i) => i < 2 || isHourLine(l) || isWhoLine(l)).map(briefWhy).map(hourShort));
  foot(ctx, x.qr, ink);
}
/** 推算那张的大字：工具名、那句结论，底下是自己写的那句。 */
export function drawToolWord(canvas: HTMLCanvasElement, x: { tool: string; big: string; sub?: string; qr?: { url: string; caption: string } }) {
  const [bg, ink] = /大?凶$/.test(x.big) ? GREY : WORDS[(Math.floor(Date.parse(nowClock().day) / 864e5) + [...x.tool].reduce((n, c) => n + c.charCodeAt(0), 0)) % WORDS.length] /* 每样推算一个颜色，连着发不像同一张（盲审七 y48f-17） */, ctx = start(canvas, bg); // 「出行大凶」不用喜气的底色（盲审六 x48m-7）
  ctx.fillStyle = ink; ctx.font = `600 38px ${SANS}`; ctx.fillText(x.tool, L, 122);
  bigLead(ctx, x.big, x.sub ? [x.sub] : []);
  foot(ctx, x.qr?.url, ink, x.qr?.caption);
}
/** 中间那句大字；small 是底下的小字，两行放不下的整条不印。 */
function bigLead(ctx: CanvasRenderingContext2D, lead: string, small: string[] = []) {
  ctx.font = `42px ${SANS}`;
  const under = small.map((s) => wrapRows((t) => ctx.measureText(t).width, s, R - L - 21 /* 行尾挤进来的标点不伸出右边 */)).filter((r) => r.length < 3).flat(), extra = under.length && 30 + under.length * 62;
  const top = 190, room = H - 84 - FOOT - 60 - top - extra;
  // 能多大就多大：一个停顿一行、谁也不拆的，字不小于 104 就这么排；只从顿号、括号断的不小于 96；不行再让长的那半句按词拆成两行
  const fit = (from: number, to: number, whole = 0) => { for (let size = from; size >= to; size -= 4) { ctx.font = `900 ${size}px ${SERIF}`; const rows = verse((t) => ctx.measureText(t).width, lead, R - L, whole); if (rows.length && rows.length < 7 && rows.length * size * 1.42 <= room) return { size, rows }; } };
  const { size, rows } = fit(136, 104, 1) ?? fit(136, 96, 2) ?? fit(92, 76, 2) /* 宁可小一号也不把「洗衣液」拆成两行、「等」掉到行首（盲审七 y48f-9、10） */ ?? fit(136, 60)!;
  const lh = Math.round(size * 1.42);
  let y = top + (room - rows.length * lh) / 2 + size * 1.06;
  for (const r of rows) { tight(ctx, r, L - hang(ctx, r), y); y += lh; }
  if (!under.length) return;
  y += 30 + 42 - size * 1.06 + (lh - size) / 2;
  ctx.font = `42px ${SANS}`;
  for (const r of under) { ctx.fillText(r, L - hang(ctx, r), y); y += 62; }
}
/** 圆窗的顶和半径。 */
const TOP = 172, ROUND = 284;
/** 节日、节气、当月：圆窗小景，左边竖写大字，底下那句话和宜忌。 */
export function drawScene(canvas: HTMLCanvasElement, x: TodayImageContent) {
  const hit = sceneOf(x), month = MONTHS[Number(x.day.slice(5, 7)) - 1], { bg, ink } = hit?.scene ?? month;
  const lunar = x.lunar.split(' · ')[0].replace(/^农历/, ''), title = hit ? lookName(x) : lunar;
  const ctx = start(canvas, bg), { lead, rows } = shortWords(x);
  // 圆窗
  ctx.save();
  ctx.translate(R - ROUND, TOP + ROUND); ctx.scale(ROUND / 300, ROUND / 300);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pen = { f: (c: string, d: string) => { ctx.fillStyle = c; ctx.fill(new Path2D(d)); }, s: (c: string, w: number, d: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(new Path2D(d)); } };
  if (hit) { ctx.beginPath(); ctx.arc(0, 0, 300, 0, Math.PI * 2); ctx.clip(); ctx.fillStyle = hit.scene.win; ctx.fillRect(-300, -300, 600, 600); hit.scene.art(pen); } else moonArt(pen, month, lunarNo(lunar));
  ctx.restore();
  ctx.fillStyle = ink;
  dateRow(ctx, x, hit ? [lunar, ...names(x).filter((n) => n !== hit.name)].join(' · ') : (x.gz ?? '').split(' ').at(-1) ?? '');
  // 竖写的名字，和圆窗一样高（两个字的不再放大，留白）
  const n = [...follow(title)].length, size = Math.min(180, Math.floor((ROUND * 2) / (n * 1.18 - 0.18)));
  ctx.font = `900 ${size}px ${SERIF}`; ctx.textBaseline = 'top';
  const lift = ctx.measureText(follow(title)[0]).actualBoundingBoxAscent ?? 0; // 头一个字的笔画（不是字框）和圆窗一样齐顶
  ctx.textBaseline = 'alphabetic';
  sideText(ctx, title, L + size / 2, TOP + 3 + lift, size, ink, 900);
  // 那句话：名字已经写成大字的不再说一遍
  const name = hit?.name ?? lunar /* 正月初二、初三 */, said = lead.startsWith(name) && /^[：，]/.test(lead.slice(name.length)) ? lead.slice(name.length + 1) : lead;
  ctx.textAlign = 'left'; ctx.fillStyle = ink;
  const { sum, step } = leadRows(ctx, said, R - L), tall = sum.length * step + 22 + rows.length * 70, top = TOP + ROUND * 2;
  // 圆窗底到二维码顶之间，话和宜忌这一块上下居中；话长的先离圆窗够 44，再往下排（左边到品牌还有空）
  let y = Math.max((top + H - 84 - 246 - tall) / 2, top + 44) + step * 0.72;
  for (const r of sum) { ctx.fillText(r, L - hang(ctx, r), y); y += step; }
  y += 22 + 35 - step * 0.72;
  for (const [label, body] of rows) {
    ctx.beginPath(); ctx.arc(L + 29, y, 29, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.fill();
    ctx.font = `900 36px ${SERIF}`; ctx.fillStyle = bg; ctx.textAlign = 'center'; ctx.fillText(label, L + 29, y + 13);
    ctx.font = `40px ${SANS}`; ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.fillText(body, L + 80, y + 14.5, R - L - 80);
    y += 70;
  }
  foot(ctx, x.qr, ink);
}
/**
 * 「过得顺不顺」的一个月（r35h，深色）：一格一天，顺是实的、平常是半透的、不顺是虚线框；底下几天顺、黄历说的对不对得上。
 * words：带上自己写的几句，放不下的整句不印。
 */
export function drawShun(canvas: HTMLCanvasElement, x: ShunMonth, words: boolean, url: string) {
  const [y, m] = x.month.split('-').map(Number), { bg: a, ink: b } = MONTHS[m - 1], [bg, ink] = [a, b].sort(); // 当月那两个颜色，深的做底
  const ctx = start(canvas, bg), xs = Object.entries(x.days), num = (v: number) => xs.filter(([, d]) => d.v === v).length;
  const off = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, last = new Date(Date.UTC(y, m, 0)).getUTCDate(), weeks = Math.ceil((off + last) / 7);
  const gap = 12, w = (R - L - gap * 6) / 7, h = ((words ? 410 : 530) - gap * (weeks - 1)) / weeks;
  const text = (s: string, px: number, py: number, font: string, dim = 1, align: CanvasTextAlign = 'left') => { ctx.globalAlpha = dim; ctx.font = font; ctx.fillStyle = ink; ctx.textAlign = align; ctx.fillText(s, px, py); ctx.globalAlpha = 1; };
  /** 一格：顺实底，平常半透，不顺虚线框。 */
  const box = (v: number, px: number, py: number, bw: number, bh: number, r: number) => {
    ctx.beginPath(); roundRect(ctx, px, py, bw, bh, r);
    if (v < 0) { ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.stroke(); ctx.setLineDash([]); return; }
    ctx.globalAlpha = v ? 1 : 0.24; ctx.fillStyle = ink; ctx.fill(); ctx.globalAlpha = 1;
  };
  text('过得顺不顺', L, 122, `600 38px ${SANS}`); text(`${y}年${m}月`, R, 122, `600 38px ${SANS}`, 1, 'right');
  text(num(1) ? `${m}月，顺了 ${num(1)} 天` : `${m}月，记了 ${xs.length} 天`, L, words ? 236 : 262, `900 ${words ? 84 : 104}px ${SERIF}`);
  let top = words ? 292 : 330;
  [...'一二三四五六日'].forEach((d, i) => text(d, L + i * (w + gap) + w / 2, top + 30, `36px ${SANS}`, 0.75, 'center'));
  top += 52;
  for (let d = 1; d <= last; d++) {
    const i = off + d - 1, px = L + (i % 7) * (w + gap), py = top + Math.floor(i / 7) * (h + gap), v = x.days[`${x.month}-${String(d).padStart(2, '0')}`]?.v;
    if (v !== undefined) box(v, px, py, w, h, 16);
    ctx.fillStyle = v === 1 ? bg : ink; ctx.globalAlpha = v === undefined ? 0.65 : 1;
    ctx.font = `600 38px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(String(d), px + w / 2, py + h / 2 + 14); ctx.globalAlpha = 1;
  }
  let at = top + weeks * (h + gap) - gap + 64, px = L;
  for (const v of [1, 0, -1]) {
    box(v, px, at - 31, 36, 36, 8);
    const s = `${SHUN_WORD[v]} ${num(v)} 天`;
    text(s, px + 50, at, `38px ${SANS}`); px += 50 + ctx.measureText(s).width + 44;
  }
  if (x.say) { at += 78; text(x.say, L, at, `600 46px ${SERIF}`); }
  if (words) {
    // 从近的往前放，三行为止；一句放不下的整句不印
    ctx.font = `40px ${SANS}`;
    const notes = xs.filter(([, d]) => d.n).reverse().map(([d, n]) => ({ d: `${Number(d.slice(8))}日`, rows: halves(ctx, n.n!, R - L - 118) }));
    let left = 3; const kept = notes.filter((n) => n.rows.length <= left && (left -= n.rows.length, true)).reverse();
    at += 24;
    for (const n of kept) for (const [i, r] of n.rows.entries()) { at += 56; if (!i) text(n.d, L, at, `600 38px ${SANS}`, 0.75); text(r, L + 118, at, `40px ${SANS}`); }
  }
  foot(ctx, url, ink, '扫码自己也记一记');
}
/** 出这张图；预览里点「带上我写的」换成带字的那张，默认不带。 */
export async function shunFile(x: ShunMonth, url: string, words = false): Promise<File | null> {
  const file = await renderPng((c) => drawShun(c, x, words, url), follow(`问卦黄历-${x.month}-顺不顺.png`));
  if (file && Object.values(x.days).some((d) => d.n)) nextOf.set(file, { say: words ? '不带我写的' : '带上我写的', go: () => shunFile(x, url, !words) });
  return file;
}
