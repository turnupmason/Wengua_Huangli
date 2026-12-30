/**
 * 推算工具（合婚、解梦、起名）的分享：竖版图片（1080 宽 PNG，高随内容，版式同「把这一天告诉家人」）与复制文字。
 * 第三轮试用 n1 y1 n2：推算结果要能做成图发给家人。只画已算出的结果，不另加判断，不出内部用语。
 */
import { currentLang, follow } from '../../domain/lang';
import { cardLine } from './cardLine';
import { haptic } from '../../services/haptic';
import { dateLabel } from '../../domain/calendarShare';
import { shareBase } from '../../domain/shareBase';
import { BAND, IL, IR, PAD, ROW, RULE, SANS, SERIF, W, fold, footH, paintFooter, paintLeaf, paintRows, qrOf, renderPng, rowsH, rule, tailHalf, withLooks } from '../../domain/shareImage';
import { showPreview } from '../../domain/shareDelivery';
import './copy-box.css';

export interface ToolCard {
  /** 顶上一行：工具名，如「八字合婚」。 */
  tool: string;
  /** 大字：结论或名字。 */
  big: string;
  /** 大字下一行小字。 */
  sub?: string;
  /** 几条白话。 */
  lines: string[];
  /** 下载时的文件名（不含扩展名）。 */
  file: string;
  /** 二维码（第六轮 E-33：合婚图和选日子、今日图一样带二维码，扫了打开这个工具；不带两人的生日）。 */
  qr?: { url: string; caption: string };
  /** 逐行的单子（做七排期、过年安排、全年一览）：每行都要，图随内容加高；不给的是 3:4，最多三块话。 */
  list?: boolean;
  /** 白事（做七排期）：素色，不用红框红字（fix14 K12，x9：发家族群用红色长辈会说不吉利）。 */
  sang?: boolean;
  /** 图底那句；不给就是 CARD_NOTE（f30-1：小儿关煞写「旧时民俗，和孩子的健康无关」）。 */
  note?: string;
}

/** 白事素色：灰墨框、灰墨字，白底（和选日子丧事分享图同一个灰，shareImage.ts SANG）。 */
const SANG = '#4a4a46';
/** 这张图的品牌、边框、网址用什么颜色、什么底色。 */
// 2026-12-17 改版：和今日、选日子的分享图同一个墨色顶条与品牌色（原来是朱红，红在别处只用于「凶」）
export const cardInk = (x: Pick<ToolCard, 'sang'>) => (x.sang ? { ink: SANG, bg: '#fafaf8' } : { ink: '#1d2c28', bg: '#fffcf4' });
/** 折行，超过 maxRows 行截断加省略号（第八轮 U3：和今日、选日子的分享图同一个折行，数字、时辰、年份、括号短注不拆；末行不留孤字）。 */
export function wrapRows(measure: (s: string) => number, text: string, width: number, maxRows: number): string[] {
  const rows = fold(measure, text, width);
  // f30-5：倒数第二行逗号后只剩一两个字（「…（三月十三），按农｜历过世那天算」）：挪到末行，从逗号后断
  const n = rows.length, a = rows[n - 2] ?? '', k = Math.max(a.lastIndexOf('，'), a.lastIndexOf('；')), tail = a.slice(k + 1);
  if (k > 0 && tail && tail.length <= 2) {
    const b = [tail + rows[n - 1], `${tail} ${rows[n - 1]}`].find((x) => text.includes(x) && measure(x) <= width); // 断在空格上的把空格补回来
    if (b) rows.splice(n - 2, 2, a.slice(0, k + 1), b);
  }
  if (rows.length > maxRows) {
    rows.length = maxRows;
    // 第九轮 T7（z13-A11）：截断不落在英文单词、数字中间（「打c…」）
    rows[maxRows - 1] = `${rows[maxRows - 1].slice(0, -1).replace(/([^A-Za-z0-9])[A-Za-z0-9]+$/, '$1')}…`;
  }
  return rows;
}

export { CARD_NOTE } from '../../domain/shareImage';
export { cardLine };
/** 连着的两个标点挤掉半个字的空（「怕。「水」」「」，」），和页面上一样；切成几段，每段前收回半个字。 */
export const squeezed = (s: string) => currentLang() === 'fan' ? [s] /* 繁体的标点在格子正中，收半个字会叠上 */ : s.replace(/([，。、；：」』）》](?=[，。、；：！？「『（《」』）》])|[「『（《](?=[「『（《]))/g, '$1\u0000').split('\u0000');
/** 大字两行从哪个字起换行：「左耳鸣：……；右耳鸣：……」两边各带冒号的在分号后（f30-5：原来在头一个冒号后断成「左耳鸣：｜留心不顺的事；右耳鸣：大吉」）；其余在冒号后。没有返回 0。 */
export const bigCut = (big: string) => { const semi = big.indexOf('；') + 1; return semi && big.slice(0, semi).includes('：') && big.slice(semi).includes('：') ? semi : big.indexOf('：') + 1; };
/** 冒号（或上面说的分号）前后各占一行时大字用多大：84 放不下就小一号，最小 64；再放不下返回 0，照老办法（结论两行、前半截放小字）。 */
export function bigSize(measure: (s: string, size: number) => number, big: string, width: number): number {
  const i = bigCut(big);
  if (!i || i >= big.length) return 0;
  return [84, 76, 68, 64].find((s) => measure(big.slice(0, i - 1), s) <= width && measure(big.slice(i), s) <= width) ?? 0;
}

/** 一条话分成小标题和话：「工作：有贵人」冒号前短的写在上头一行小字，后面的写大字；没有冒号的、有几个冒号的整条是话。 */
const partOf = (s: string): [label: string, body: string] => { const m = /^([^：，。；]{1,14})：([^：]+)$/su.exec(s); return m ? [m[1], m[2]] : ['', s]; };
/** 三块话的字号、行距、块间空；AIR 是结论上下、话上下最少留的空。 */
const BODY = 44, LINE = 62, GAP = 64, AIR = 36;
/**
 * 一张推算图，和今日、选日子的同一页黄历：顶条写工具名，正中大字结论，底下最多三块话，撕页栏。3:4。
 * r14h-7（发给家里人字又小又挤）：放不下就少说一块，不缩字、不截半句；多于三条的，带小标题的是答案，先印。
 * 逐行的单子（list：做七排期、过年安排、全年一览）行行都要，图随内容加高。
 */
function draw(canvas: HTMLCanvasElement, x: ToolCard) {
  canvas.width = W;
  const ctx = canvas.getContext('2d')!;
  const m = (s: string) => ctx.measureText(s).width;
  const bigW = W - PAD * 2 - 160;
  // 结论一行放得下的，越短字越大（名字三个字 180 号）；f30-5：放不下的小一号，不在「多半是有／事让你…」的半句处断
  const at = (n: number) => { ctx.font = `700 ${n}px ${SERIF}`; return bigCut(x.big) ? 0 : m(x.big); };
  const size = (x.list ? undefined : [180, 148, 120, 108, 96].find((n) => { const w = at(n); return w > 0 && w <= (n > 96 ? 760 : bigW); })) ?? (bigSize((s, n) => { ctx.font = `700 ${n}px ${SERIF}`; return m(s); }, x.big, bigW) || 84), step = Math.round(size * 100 / 84);
  ctx.font = `700 ${size}px ${SERIF}`;
  // 大字折两行时，句中有逗号且两半都放得下就在逗号后断（「梦见一条蛇在水里，」「我坐船过河」）
  const fit = wrapRows(m, x.big, bigW, 2);
  // 冒号后先断（「梦见被蛇追着咬：」「多半是有件事想躲」），再看逗号、顿号
  const cuts = [...x.big.matchAll(/[：，、；]/g)].map((c) => c.index! + 1).filter((i) => m(x.big.slice(0, i - 1)) <= bigW /* 行尾的标点悬在外面 */ && m(x.big.slice(i)) <= bigW && i < x.big.length);
  const cut = cuts.find((i) => i === bigCut(x.big)) ?? cuts.find((i) => x.big[i - 1] === '：') ?? cuts.find((i) => x.big[i - 1] !== '、') /* 顿号后面不断，实在没有别的才断，断在最中间，不剩两个字单独一行（N11-新2） */ ?? cuts.sort((a, b) => Math.abs(2 * a - x.big.length) - Math.abs(2 * b - x.big.length))[0];
  // 第十一轮 p21-N7：两行还放不下的，结论（冒号后）留作大字，前半截放小字，不截成「多半是…」
  const colon = !cut && fit.at(-1)?.endsWith('…') && !x.big.endsWith('…') ? x.big.indexOf('：') : -1;
  const big = colon > 0 ? wrapRows(m, x.big.slice(colon + 1), bigW, 2) : fit.length > 1 && cut ? [x.big.slice(0, cut), x.big.slice(cut)] : fit;
  ctx.font = `40px ${SANS}`;
  const sub = [colon > 0 ? x.big.slice(0, colon) : '', x.sub ?? ''].filter(Boolean).flatMap((s) => wrapRows(m, s, bigW, x.list ? 3 : 2));
  const headH = (big.length ? size * 0.86 + (big.length - 1) * step + 10 : 0) + (sub.length ? 78 + (sub.length - 1) * 56 : 0);
  const y0 = PAD + BAND, foot = footH(!!qrOf(x.qr?.url));
  const say = x.lines.map(cardLine);
  ctx.font = ROW.font;
  // 一行一个日子的：等级对齐成一列（盲审五 w48m-18）
  const dayOf = (l: string) => /^\d+月\d+日（周.）(?=上吉|次吉|平|凶|大凶)/.exec(l)?.[0] ?? '', col = Math.max(0, ...(x.list ? say : []).map((l) => m(dayOf(l))));
  const rows = x.list ? say.map((l) => wrapRows(m, l, ROW.width - (dayOf(l) ? col - m(dayOf(l)) : 0), 10)) : []; // 末行孤字 wrapRows 里已管
  // 三块话：先量，放得下才印
  type Block = { label: string; rows: string[]; h: number };
  const block = (l: string, k = 1): Block => { const [label, body] = partOf(l); ctx.font = `600 ${Math.round(BODY * k)}px ${SERIF}`; const r = wrapRows(m, body, IR - IL, 99) /* 不截：放不下的整块不印 */; return { label, rows: r, h: ((label ? 90 : 38) + (r.length - 1) * LINE + 10) * k }; };
  const tall = (bs: Block[]) => bs.reduce((n, b) => n + b.h, 0) + GAP * Math.max(0, bs.length - 1);
  const gaps = headH ? 4 : 2, room = 1440 - PAD - foot - y0 - headH - gaps * AIR;
  const all = x.list ? [] : say.filter((l) => !big.length || partOf(l)[1] !== partOf(x.big)[1] /* 和大字说的是同一句的不再说一遍 */).map((l) => ({ l, ...block(l) })), kept = new Set<Block>();
  for (const b of all.length > 3 ? [...all.filter((b) => b.label), ...all.filter((b) => !b.label)] : all) if (kept.size < 3 && tall([...kept, b]) <= room) kept.add(b);
  // 话少、中间空出一大片的，正文放大
  const say3 = all.filter((b) => kept.has(b)), K = [1.36, 1.18].find((k) => tall(say3.map((b) => block(b.l, k))) <= room - gaps * AIR) ?? 1;
  const blocks = say3.map((b) => block(b.l, K)), px = Math.round(BODY * K);
  // 单子随内容加高；3:4 的把空处匀成四份：结论上下、虚线到话、话到撕页线
  const free = x.list ? 0 : (room - tall(blocks)) / gaps + AIR;
  const top = y0 + (x.list ? (headH ? 78 + headH + 60 : 26) : headH ? headH + free * 2 : 0); // 虚线（没有大字也没有小字的不画，f30-5）
  canvas.height = x.list ? top + 84 + rowsH(rows) + 12 + foot + PAD : 1440;
  const h = canvas.height;
  paintLeaf(ctx, h, { left: x.tool, sang: x.sang });
  ctx.textBaseline = 'alphabetic';
  // 连着的标点挤掉半个字的空（f30-1）；上吉、次吉用绿字，一眼挑得出（r33e-6）
  const write = (r: string, x0: number, y: number, px: number, color: string) => {
    ctx.textAlign = 'left';
    for (const seg of squeezed(r)) { for (const t of seg.split(/(上吉|次吉)/)) { ctx.fillStyle = /^[上次]吉$/.test(t) && !x.sang ? '#2f6b4a' : color; ctx.fillText(t, x0, y); x0 += m(t); } x0 -= px / 2; }
  };
  const center = (s: string, y: number, font: string, px: number, color: string) => {
    ctx.font = font;
    const segs = squeezed(s);
    write(s, W / 2 - (segs.reduce((n, t) => n + m(t), 0) - (px / 2) * (segs.length - 1) - tailHalf(ctx, s)) / 2, y, px, color);
  };
  const main = '#1f1c17';
  let y = y0 + (x.list ? 78 : free) + (big.length ? size * 0.86 : -38);
  for (const r of big) { center(r, y, `700 ${size}px ${SERIF}`, size, main); y += step; }
  y += 78 - (big.length ? step : 0);
  for (const r of sub) { center(r, y, `40px ${SANS}`, 40, '#4a453c'); y += 56; }
  if (headH) rule(ctx, top);
  // 行首的开括号顶到左边线
  const line = (r: string, x0: number, yy: number, px: number) => write(r, x0 - (/^[「『（《]/.test(r) ? px / 2 : 0), yy, px, main);
  if (x.list) paintRows(ctx, rows, top + 84, (r, x0, yy) => { const d = dayOf(r); if (d) line(d, x0, yy, 38); line(r.slice(d.length), x0 + (d ? col : 0), yy, 38); });
  y = top + free;
  blocks.forEach((b, i) => {
    if (i) { ctx.fillStyle = RULE; ctx.fillRect(IL, y - GAP / 2 - 1, IR - IL, 2); }
    if (b.label) { ctx.font = `${Math.round(36 * K)}px ${SANS}`; ctx.fillStyle = '#6e675b'; ctx.textAlign = 'left'; ctx.fillText(b.label, IL, y + 32 * K); }
    ctx.font = `600 ${px}px ${SERIF}`;
    if (blocks.length === 1 && !b.label && b.rows.length === 1) center(b.rows[0], y + 38 * K, `600 ${px}px ${SERIF}`, px, main); // 只有一句的跟着大字居中（「往后也好好过」）
    else b.rows.forEach((r, k) => line(r, IL, y + ((b.label ? 90 : 38) + k * LINE) * K, px));
    y += b.h + GAP;
  });
  paintFooter(ctx, h, { qr: qrOf(x.qr?.url), caption: x.qr?.caption ?? '', note: x.note, accent: cardInk(x).ink });
}

/** 给测试用：直接往一张画布上画。 */
export { draw as drawToolCard };
const paint = (x: ToolCard) => (c: HTMLCanvasElement) => draw(c, x);

/** 画好后：能分享文件就调系统分享，否则下载 PNG（与选日子的分享图同一个出口，繁体设置下图上的字也转繁体）。 */
export async function shareCard(x: ToolCard) {
  // 第十轮 p38-N3：没给二维码的（小六壬、眼跳、宿曜、起名、做七……）补上当前这个工具的，只带工具名，不带地址里的资料；p38-N4：说「今天」的印上是哪天
  const id = /^#\/tuisuan\/([a-z]+)/.exec(location.hash)?.[1];
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  x = { ...x, qr: x.qr ?? (id ? { url: `${shareBase()}#/tuisuan/${id}`, caption: x.sang ? '扫码自己排一份' /* 不带过世的日子，扫开是空表（盲审五 w48m-6） */ : '扫码自己算一算' } : undefined), sub: x.sub ?? (/今天|今日/.test(`${x.big}${x.lines.join('')}`) ? dateLabel(today) : undefined) };
  const file = await toolCardFile(x);
  return file ? showPreview(file) : '';
}

/** 只画不送：「今天对我」、满 100 天那两张（按钮自己出预览）。 */
export async function toolCardFile(x: ToolCard): Promise<File | null> {
  const more = x.list || x.sang ? null : await import('../../domain/shareLooks').catch(() => null); // 逐行的单子、白事只有一个样子；别的和今日图一样能换大字（38i-3）
  return more ? withLooks(['撕页', '大字'], [paint(x), (c) => more.drawToolWord(c, x)], [`问卦黄历-${x.file}.png`, `问卦黄历-${x.file}-大字.png`]) : renderPng(paint(x), follow(`问卦黄历-${x.file}.png`));
}

/** 复制不了的，把字摆出来、选好，长按就能拷贝。手机上点按钮不留焦点，找不到是哪一颗按的，所以贴在屏底，不插进页里。 */
function copyBox(text: string) {
  document.querySelector('.copy-box')?.remove();
  const box = document.createElement('div'), p = document.createElement('p'), t = document.createElement('textarea'), b = document.createElement('button');
  const off = () => { box.remove(); removeEventListener('hashchange', off); };
  box.className = 'copy-box';
  for (const x of ['字已经选好，', '长按它，', '点「拷贝」。']) p.append(Object.assign(document.createElement('span'), { textContent: follow(x) }));
  t.readOnly = true; t.rows = 4; t.value = text; t.setAttribute('aria-label', follow('要复制的字'));
  b.type = 'button'; b.textContent = '收起'; b.onclick = off;
  box.append(p, t, b);
  (document.querySelector('.app') ?? document.body).append(box);
  addEventListener('hashchange', off);
  t.onclick = () => t.setSelectionRange(0, text.length); // iPhone 上只读的框 select() 选不中
  t.focus({ preventScroll: true }); t.setSelectionRange(0, text.length);
}
/** 用户选择的是复制，失败时保留当前页面和原文。box：自己已经摆着那段字的（订阅地址）给 false。 */
export async function copyWords(text: string, box = true): Promise<string> {
  try {
    await navigator.clipboard.writeText(follow(text));
    haptic('ok');
    document.querySelector('.copy-box')?.remove();
    return '已复制，可以粘贴了';
  } catch {
    haptic('bad');
    if (box) copyBox(follow(text));
    return '没能复制。字放在下面了，长按它，点「拷贝」。';
  }
}
