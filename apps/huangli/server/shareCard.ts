/**
 * 分享链接的卡片配图（第十一轮 r38-7：原来不管分享哪天都是同一张）：1200×630，写那天的日期，有等级的盖上等级章。
 * 地址 /s/card/<日期>-<等级序号>.png，序号按 TIERS，没有等级的写 x。字的点阵由 scripts/build-share-card.py 画好；微信只取中间一块，所以内容都在正中 630 宽里。
 */
import { EVENT_LIST, TIERS, showLabel, type EventId } from '../src/domain/almanacShared';
import glyphs from './shareCardGlyphs.json';
import { validDay } from './sharePage';

const W = 1200, H = 630;
type G = [at: number, w: number, h: number, x: number, y: number, adv: number];
const index = glyphs.index as unknown as Record<string, G>;
/** 底色 → 字色各 16 级：纸上墨字、墨条上浅字、绿章、灰章、章上的纸色字。 */
const PAPER = [255, 252, 244], INK = [31, 28, 23], BAND = [29, 44, 40], ON_BAND = [244, 236, 214], GREEN = [39, 106, 63], GREY = [110, 103, 91];
const RAMPS = [[PAPER, INK], [BAND, ON_BAND], [PAPER, GREEN], [PAPER, GREY], [GREEN, PAPER]];
const PALETTE = Uint8Array.from(RAMPS.flatMap(([a, b]) => Array.from({ length: 16 }, (_, i) => a.map((v, k) => Math.round(v + ((b[k] - v) * i) / 15))).flat()));

const pipe = async (b: Uint8Array, by: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(by as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
let ink: Promise<Uint8Array> | undefined;
const inkOf = () => (ink ??= pipe(Uint8Array.from(atob(glyphs.data), (c) => c.charCodeAt(0)), new DecompressionStream('deflate')));

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(body.length + 12), v = new DataView(out.buffer);
  v.setUint32(0, body.length);
  out.set([...type].map((c) => c.charCodeAt(0)), 4);
  out.set(body, 8);
  let c = 0xffffffff;
  for (let i = 4; i < out.length - 4; i++) c = CRC[(c ^ out[i]) & 255] ^ (c >>> 8);
  v.setUint32(out.length - 4, (c ^ 0xffffffff) >>> 0);
  return out;
}

/** what：什么事（官网按事看吉日页给；发到家人群里只看图也知道说的是搬家）。 */
export async function shareCardPng(date: string, tier: string, what = ''): Promise<Uint8Array> {
  const bits = await inkOf();
  const row = W + 1; // 每行前一个字节是 PNG 的行滤波方式，留 0
  const px = new Uint8Array(row * H);
  const box = (x: number, y: number, w: number, h: number, v: number) => { for (let j = y; j < y + h; j++) px.fill(v, j * row + 1 + x, j * row + 1 + x + w); };
  /** 一串字以 x 为中线、y 为基线。 */
  const write = (keys: string[], y: number, ramp: number, x = W / 2) => {
    let at = Math.round(x - keys.reduce((n, k) => n + index[k][5], 0) / 2);
    for (const k of keys) {
      const [off, w, h, gx, gy, adv] = index[k];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const n = j * w + i, b = bits[off + (n >> 1)], a = n & 1 ? b & 15 : b >> 4;
        if (a) px[(y + gy + j) * row + 1 + at + gx + i] = ramp * 16 + a;
      }
      at += adv;
    }
  };
  const [yy, mm, dd] = date.split('-').map(Number);
  const week = '日一二三四五六'[new Date(`${date}T00:00:00Z`).getUTCDay()];
  box(0, 0, W, 116, 16);
  write(['brand'], 78, 1);
  write([...`${what && `${what}  `}${yy}年 周${week}`].map((c) => `s${c}`), 208, 0);
  write([...`${mm}月${dd}日`].map((c) => `b${c}`), 390, 0);
  if (TIERS.includes(tier as never)) {
    const good = tier.includes('吉');
    const [x, y, w, h] = [W / 2 - 130, 448, 260, 124];
    const line = good ? 2 * 16 + 15 : 3 * 16 + 15;
    box(x, y, w, h, line);
    if (!good) box(x + 6, y + 6, w - 12, h - 12, 0);
    write([...tier].map((c) => `t${c}`), y + 92, good ? 4 : 3);
  } else write(['look'], 520, 0);
  const head = new Uint8Array(13), v = new DataView(head.buffer);
  v.setUint32(0, W); v.setUint32(4, H); head.set([8, 3], 8); // 8 位、调色板
  const parts = [Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', PALETTE), chunk('IDAT', await pipe(px, new CompressionStream('deflate'))), chunk('IEND', new Uint8Array())];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((n, p) => (out.set(p, n), n + p.length), 0);
  return out;
}

/** 借别的事的日子、自己另有一页的（领证看结婚，提车看签约）：图上写它自己的名字（官网第二十二轮盲审：提车的图写着「签约交易」）。 */
const OWN: Record<string, string> = { lingzheng: '领证', tiche: '提车' };
export const cardPath = (date: string, tier?: string, ev?: string) => `s/card/${date}-${tier ? TIERS.indexOf(tier as never) : 'x'}${ev ? `-${ev}` : ''}.png`;
/** 图上写的事名：括号里的不写。 */
export const cardName = (e: EventId) => showLabel(EVENT_LIST.find((x) => x.id === e)!.label).replace(/（.*/, '');
/** 不是卡片配图的地址给 null。 */
export function cardAt(path: string): Promise<Uint8Array> | null {
  const m = /^\/s\/card\/(\d{4}-\d{2}-\d{2})-([0-4x])(?:-(\w+))?\.png$/.exec(path), what = m?.[3] ? EVENT_LIST.find((e) => e.id === m[3]) : undefined;
  return m && validDay(m[1]) && (!m[3] || what || OWN[m[3]]) ? shareCardPng(m[1], TIERS[Number(m[2])] ?? '', what ? cardName(what.id) : m[3] && OWN[m[3]]) : null;
}
