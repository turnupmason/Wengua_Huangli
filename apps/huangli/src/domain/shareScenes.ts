/**
 * 今日图「节日、节气、当月」那一款的底色和圆窗小景（shareLooks.ts 用）。
 * 全部用代码画（SVG 路径写法），没有图片素材，不碰版权；一扇圆窗半径 300，窗心是原点，往下为正。
 */
const DEG = Math.PI / 180;
const n1 = (x: number) => Math.round(x * 10) / 10;
/** 圆、椭圆。 */
export const O = (x: number, y: number, r: number, ry = r) => `M${n1(x - r)} ${n1(y)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
/** 一片叶、一瓣花：从 (x, y) 朝 deg 度（0 朝上，顺时针）长 len，半宽 w。 */
const leaf = (x: number, y: number, len: number, w: number, deg: number) => {
  const ux = Math.sin(deg * DEG), uy = -Math.cos(deg * DEG);
  const p = (t: number, s: number) => `${n1(x + ux * len * t - uy * w * s)} ${n1(y + uy * len * t + ux * w * s)}`;
  return `M${p(0, 0)}C${p(0.22, 1.25)} ${p(0.72, 1.1)} ${p(1, 0)}C${p(0.72, -1.1)} ${p(0.22, -1.25)} ${p(0, 0)}Z`;
};
/** 一圈花瓣，r0 是离花心多远。 */
const bloom = (x: number, y: number, n: number, len: number, w: number, turn = 0, r0 = 0) =>
  Array.from({ length: n }, (_, i) => { const a = turn + (i * 360) / n; return leaf(x + Math.sin(a * DEG) * r0, y - Math.cos(a * DEG) * r0, len, w, a); }).join('');
/** 梅花、桃花那样圆瓣的。 */
const round = (x: number, y: number, n: number, r: number, turn = 0, k = 0.62) =>
  Array.from({ length: n }, (_, i) => { const a = (turn + (i * 360) / n) * DEG; return O(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k, n1(r * (n > 6 ? 0.34 : 0.46))); }).join('');
/** 从里往外的一圈线。 */
const rays = (x: number, y: number, n: number, a: number, b: number, turn = 0, span = 360) =>
  Array.from({ length: n }, (_, i) => { const t = (turn + (i * span) / (span === 360 ? n : n - 1)) * DEG; return `M${n1(x + Math.sin(t) * a)} ${n1(y - Math.cos(t) * a)}L${n1(x + Math.sin(t) * b)} ${n1(y - Math.cos(t) * b)}`; }).join('');
/** 雨点、露珠：尖头朝上。 */
const drop = (x: number, y: number, r: number) => `M${x} ${y - r * 2.1}C${n1(x + r * 0.5)} ${n1(y - r * 1.1)} ${x + r} ${n1(y - r * 0.6)} ${x + r} ${y}A${r} ${r} 0 0 1 ${x - r} ${y}C${x - r} ${n1(y - r * 0.6)} ${n1(x - r * 0.5)} ${n1(y - r * 1.1)} ${x} ${n1(y - r * 2.1)}Z`;
const heart = (x: number, y: number, s: number) => { const p = (a: number, b: number) => `${n1(x + a * s)} ${n1(y + b * s)}`; return `M${p(0, 34)}C${p(-62, -8)} ${p(-50, -52)} ${p(-24, -52)}C${p(-8, -52)} ${p(0, -40)} ${p(0, -28)}C${p(0, -40)} ${p(8, -52)} ${p(24, -52)}C${p(50, -52)} ${p(62, -8)} ${p(0, 34)}Z`; };
/** 每次都一样的「随手」：同一天画两回，一个点也不差。 */
export const rand = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** 窗里撒 n 个点，彼此隔开 gap。 */
const scatter = (n: number, gap: number, seed: number, y0 = -300, y1 = 300) => {
  const r = rand(seed), out: [number, number, number][] = [];
  for (let t = 0; t < 4000 && out.length < n; t++) {
    const x = r() * 600 - 300, y = y0 + r() * (y1 - y0), k = r();
    if (Math.hypot(x, y) < 290 && out.every(([a, b]) => Math.hypot(a - x, b - y) > gap)) out.push([x, y, k]);
  }
  return out;
};
const rain = (n: number, gap: number, seed: number, len = 44, y1 = 300) => scatter(n, gap, seed, -300, y1).map(([x, y]) => `M${n1(x)} ${n1(y)}l${n1(-len * 0.3)} ${len}`).join('');
const snow = (n: number, gap: number, seed: number, a: number, b: number, y1 = 300) => scatter(n, gap, seed, -300, y1).map(([x, y, k]) => O(n1(x), n1(y), n1(a + k * (b - a)))).join('');
/** 一道水纹。 */
const wave = (y: number, amp: number, len: number, shift = 0) => { let d = `M${-340 + shift} ${y}`; for (let x = -340 + shift; x < 320; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`; return d; };
/** 一道山坡，从左到右几个点，往下填满。 */
const hill = (...p: number[]) => { let d = `M-320 320L${p[0]} ${p[1]}`; for (let i = 2; i < p.length; i += 2) { const mx = n1((p[i - 2] + p[i]) / 2); d += `C${mx} ${p[i - 1]} ${mx} ${p[i + 1]} ${p[i]} ${p[i + 1]}`; } return `${d}L320 320Z`; };
/** 灯笼：身、骨、上下盖、穗子各一段路径。 */
const lantern = (x: number, y: number, r: number) => ({
  body: O(x, y, r, n1(r * 0.84)), ribs: `${O(x, y, n1(r * 0.62), n1(r * 0.84))}M${x} ${n1(y - r * 0.84)}V${n1(y + r * 0.84)}`,
  caps: `M${n1(x - r * 0.4)} ${n1(y - r * 0.94)}h${n1(r * 0.8)}v${n1(r * 0.2)}h${n1(-r * 0.8)}ZM${n1(x - r * 0.4)} ${n1(y + r * 0.74)}h${n1(r * 0.8)}v${n1(r * 0.2)}h${n1(-r * 0.8)}Z`,
  cord: `M${x} ${n1(y - r * 0.94)}V${n1(y - r * 1.5)}`, tassel: `M${n1(x - r * 0.14)} ${n1(y + r * 0.94)}v${n1(r * 0.6)}M${x} ${n1(y + r * 0.94)}v${n1(r * 0.78)}M${n1(x + r * 0.14)} ${n1(y + r * 0.94)}v${n1(r * 0.6)}`,
});
/** 康乃馨那样齿边的花。 */
const frill = (x: number, y: number, r: number, n: number, turn = 0) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const a = (turn + (i * 180) / n) * DEG, k = i % 2 ? r : r * 0.84; d += `${i ? 'L' : 'M'}${n1(x + Math.sin(a) * k)} ${n1(y - Math.cos(a) * k)}`; } return `${d}Z`; };
/** 冰裂纹：一整块冰一次次裂开，每回大致横着最长的方向裂、带点斜，裂到够小为止。 */
function ice(seed: number, min: number): [string, [number, number][]] {
  type P = [number, number];
  const r = rand(seed), cuts: string[] = [], joints: P[] = [];
  const split = (p: P[]) => {
    const n = p.length, area = Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % n]; return s + x * b - a * y; }, 0)) / 2;
    if (area < min * (0.7 + r() * 0.8)) return;
    const i = p.map(([x, y], k) => Math.hypot(p[(k + 1) % n][0] - x, p[(k + 1) % n][1] - y)).reduce((m, d, k, all) => (d > all[m] ? k : m), 0);
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % n], t = 0.34 + r() * 0.32, sx = n1(x0 + (x1 - x0) * t), sy = n1(y0 + (y1 - y0) * t);
    const dir = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2 + (r() - 0.5) * 1.15, dx = Math.cos(dir), dy = Math.sin(dir);
    // 从最长那条边斜着裂过去，碰到哪条边算哪条
    let best = Infinity, j = -1;
    for (let k = 0; k < n; k++) { if (k === i) continue; const [ax, ay] = p[k], [bx, by] = p[(k + 1) % n], ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex; if (!det) continue; const u = ((ax - sx) * ey - (ay - sy) * ex) / det, v = ((ax - sx) * dy - (ay - sy) * dx) / det; if (Math.abs(u) > 1 && v >= 0 && v <= 1 && Math.abs(u) < best) { best = Math.abs(u); j = k; } }
    if (j < 0) return;
    const [ax, ay] = p[j], [bx, by] = p[(j + 1) % n], det = dx * (by - ay) - dy * (bx - ax), u = ((ax - sx) * (by - ay) - (ay - sy) * (bx - ax)) / det, q: P = [n1(sx + dx * u), n1(sy + dy * u)], o: P = [sx, sy];
    cuts.push(`M${o}L${q}`); joints.push(o, q);
    const [lo, hi, a, b] = i < j ? [i, j, o, q] : [j, i, q, o];
    split([a, ...p.slice(lo + 1, hi + 1), b]); split([b, ...p.slice(hi + 1), ...p.slice(0, lo + 1), a]);
  };
  split([[-330, -300], [310, -330], [330, 310], [-310, 330]]);
  return [cuts.join(''), joints];
}
/** 冬天的树：一枝分两枝。 */
const tree = (x: number, y: number, len: number, deg: number, w: number, r: () => number, out: Record<number, string>) => {
  const a = x + Math.sin(deg * DEG) * len, b = y - Math.cos(deg * DEG) * len;
  out[w] = `${out[w] ?? ''}M${n1(x)} ${n1(y)}L${n1(a)} ${n1(b)}`;
  if (w > 3) for (const s of [-1, 1]) tree(a, b, len * (0.68 + r() * 0.16), deg + s * (17 + r() * 16), Math.max(3, Math.round(w * 0.66)), r, out);
  return out;
};

export type Pen = { /** 填 */ f: (color: string, d: string) => void; /** 描 */ s: (color: string, w: number, d: string) => void };
export interface Scene {
  /** 整张底色、字色、窗里的底色。 */
  bg: string; ink: string; win: string;
  art: (p: Pen) => void;
  /** 喜庆的节：家里这天有忌日、做七的不用这一款，换成当月的（shareImage.ts）。 */
  glad?: true;
}
const CREAM = '#f6efdd';

/** 二十四节气。 */
const TERMS: Record<string, Scene> = {
  立春: { bg: '#cfddb0', ink: '#26351d', win: '#eef3da', art: ({ f, s }) => {
    f('#f3a95c', O(96, -70, 104));
    f('#c3d6a0', hill(-320, 130, -120, 60, 90, 120, 320, 70));
    f('#a4c07c', hill(-320, 210, -80, 170, 140, 214, 320, 176));
    s('#5c4a36', 13, 'M-330 120C-230 110 -150 60 -70 -20S60 -150 170 -190');
    s('#5c4a36', 8, 'M-150 60C-128 10 -140 -50 -116 -110M-20 -72C30 -76 80 -60 120 -30');
    f('#6e9a45', [leaf(-116, -108, 78, 19, 8), leaf(-134, -40, 58, 15, -52), leaf(168, -188, 84, 21, 62), leaf(100, -164, 66, 17, -6), leaf(118, -30, 64, 16, 112), leaf(-6, -84, 58, 15, -28), leaf(52, -70, 52, 14, 24), leaf(-206, 88, 56, 14, -14)].join(''));
  } },
  雨水: { bg: '#b9cdd0', ink: '#1d3237', win: '#dbe7e8', art: ({ f, s }) => {
    s('#8fb0b6', 5, rain(46, 58, 11));
    s('#7a9ca3', 5, `${O(-150, 236, 74, 15)}${O(-150, 236, 34, 7)}${O(168, 206, 60, 12)}`);
    s('#5c4a36', 9, 'M0 -168V180a27 27 0 0 0 54 0');
    f('#d9694a', 'M-206 44C-200 -84 -100 -164 0 -164S200 -84 206 44C166 12 108 12 70 44C44 16 -44 16 -70 44C-108 12 -166 12 -206 44Z');
    s('#b4482d', 5, 'M0 -164C-46 -110 -66 -40 -70 42M0 -164C46 -110 66 -40 70 42');
  } },
  惊蛰: { bg: '#34504a', ink: CREAM, win: '#50716a', art: ({ f, s }) => {
    f('#f4c95d', 'M58 -268L-52 -92H18L-34 46L108 -138H34L92 -268Z');
    f('#263a34', hill(-320, 150, -130, 96, 60, 132, 320, 90));
    s('#b9d66b', 10, 'M-104 106C-110 60 -100 30 -112 -8');
    f('#b9d66b', leaf(-112, -4, 96, 27, -52) + leaf(-112, -4, 96, 27, 46));
    // 虫醒了
    f('#d9694a', 'M118 118a50 50 0 0 1 100 0Z'); f('#1d2b27', 'M98 118a22 22 0 0 1 30 -22v22Z' + O(150, 98, 7) + O(184, 98, 7) + O(168, 78, 6));
    s('#1d2b27', 5, 'M100 100l-16 -16M140 118v12M196 118v12');
  } },
  春分: { bg: '#f0d3c4', ink: '#3b2520', win: '#fbf0e2', art: ({ f }) => {
    f('#8fb3aa', 'M0 -300A300 300 0 0 1 0 300Z');
    f('#f0a35e', 'M0 -110A110 110 0 0 0 0 110Z'); f('#f3e7cd', 'M0 -110A110 110 0 0 1 0 110Z');
    const bird = (x: number, y: number, k: number, a: number) => { const c = Math.cos(a * DEG) * k, d = Math.sin(a * DEG) * k; const p = (u: number, v: number) => `${n1(x + u * c - v * d)} ${n1(y + u * d + v * c)}`; return `M${p(0, -48)}C${p(11, -42)} ${p(15, -26)} ${p(15, -10)}C${p(62, -34)} ${p(124, -28)} ${p(180, 18)}C${p(124, 2)} ${p(70, 14)} ${p(23, 40)}C${p(19, 58)} ${p(24, 88)} ${p(44, 128)}C${p(18, 104)} ${p(7, 82)} ${p(0, 62)}C${p(-7, 82)} ${p(-18, 104)} ${p(-44, 128)}C${p(-24, 88)} ${p(-19, 58)} ${p(-23, 40)}C${p(-70, 14)} ${p(-124, 2)} ${p(-180, 18)}C${p(-124, -28)} ${p(-62, -34)} ${p(-15, -10)}C${p(-15, -26)} ${p(-11, -42)} ${p(0, -48)}Z`; };
    f('#24363d', bird(-70, -116, 0.86, 52) + bird(118, 128, 0.62, 58));
  } },
  清明: { bg: '#c9d1ca', ink: '#26332f', win: '#e5eae4', art: ({ f, s }) => {
    f('#d2dbd4', hill(-320, 120, -150, 40, 40, 110, 200, 60, 320, 100)); f('#bccac0', hill(-320, 210, -60, 150, 160, 206, 320, 170));
    s('#a9bab6', 4, rain(20, 84, 5, 38));
    // 柳条
    let stem = '', leaves = '';
    for (const [x, len, b] of [[-262, 330, 26], [-200, 430, 34], [-138, 300, 22], [-78, 380, 30], [-14, 250, 18], [60, 200, 14]]) {
      stem += `M${x} -310C${x + b} ${-310 + len * 0.35} ${x - b * 0.6} ${-310 + len * 0.7} ${x + b * 0.5} ${-310 + len}`;
      for (let i = 1; i * 34 < len; i++) leaves += leaf(x + Math.sin((i * 34) / len * 3) * b * 0.55, -310 + i * 34, 44, 7, 180 + (i % 2 ? 26 : -26));
    }
    s('#6f8b6c', 4, stem); f('#7f9d79', leaves);
  } },
  谷雨: { bg: '#b8cda4', ink: '#22341d', win: '#e6eed7', art: ({ f, s }) => {
    s('#9fbcc0', 5, rain(24, 80, 21, 40));
    s('#557f3f', 12, 'M6 320C-8 200 8 110 0 0');
    f('#8ab85f', leaf(0, 30, 236, 62, -46)); f('#6d9f49', leaf(2, 40, 236, 62, 48)); f('#a7cb74', leaf(0, 20, 210, 34, 2));
    s('#dcebc2', 5, 'M-14 12L-146 -108M16 24L152 -96M2 0L8 -150');
    f('#7fb0bd', drop(-176, 96, 20) + drop(196, 66, 16) + drop(118, 196, 22) + drop(-96, 216, 14));
  } },
  立夏: { bg: '#f1d27c', ink: '#3a2f12', win: '#fbefc6', art: ({ f, s }) => {
    f('#ee8e3c', O(118, -108, 92));
    f('#9fc8b8', hill(-320, 104, 320, 104)); s('#f4fbf3', 5, wave(170, 7, 120, 10) + wave(250, 7, 120, 70));
    f('#4f8f62', 'M-40 150a164 44 0 1 0 164 -44L112 150L92 106.8A164 44 0 0 0 -40 150Z');
    s('#8fc495', 4, 'M112 150L-26 132M112 150L30 190M112 150L150 193M112 150L262 170M112 150L250 124');
    s('#4f7f4c', 9, 'M-118 210C-122 120 -106 60 -112 -20'); f('#ea8b91', leaf(-112, -8, 134, 36, 4)); s('#c9616c', 4, 'M-112 -8C-124 -52 -118 -92 -104 -136');
    // 蜻蜓
    s('#2f4b45', 9, 'M-96 -150L-158 -196'); f('#2f4b45', O(-90, -146, 10)); f('#7fa9b5cc', leaf(-112, -162, 96, 13, 8) + leaf(-122, -170, 84, 12, -14) + leaf(-112, -162, 96, 13, 96) + leaf(-122, -170, 84, 12, 118));
  } },
  小满: { bg: '#dccb80', ink: '#362f15', win: '#f5edc6', art: ({ f, s }) => {
    const ear = (x: number, y: number, a0: number, a1: number, n: number, k: number, c: string, d: string) => {
      let px = x, py = y, g = '', b = '', st = `M${x} ${y}`;
      for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n; px += Math.sin(a * DEG) * 30 * k; py -= Math.cos(a * DEG) * 30 * k; st += `L${n1(px)} ${n1(py)}`; for (const q of [-1, 1]) { g += leaf(px, py, 74 * k, 17 * k, a + q * 30); b += `M${n1(px + Math.sin((a + q * 30) * DEG) * 66 * k)} ${n1(py - Math.cos((a + q * 30) * DEG) * 66 * k)}l${n1(Math.sin((a + q * 20) * DEG) * 84 * k)} ${n1(-Math.cos((a + q * 20) * DEG) * 84 * k)}`; } }
      s(d, 4 * k, b); s('#7d8a45', 8 * k, st); f(c, g + leaf(px, py, 78 * k, 17 * k, a1));
    };
    s('#7d8a45', 9, 'M-190 320C-170 210 -150 150 -124 92M-60 320C-40 200 -20 130 10 64');
    f('#94a354', leaf(-160, 220, 210, 18, -34) + leaf(-24, 200, 230, 20, 58));
    ear(-124, 92, 14, 40, 6, 0.86, '#d2ab4d', '#c4a050'); ear(10, 64, 10, 62, 8, 1, '#bd8c2b', '#c4a050');
  } },
  芒种: { bg: '#8fb39a', ink: '#17301f', win: '#dbeadb', art: ({ f, s }) => {
    f('#f0b44c', O(-104, -132, 66)); f('#9dbfa4', hill(-320, -20, -170, -78, 20, -24, 170, -70, 320, -30)); f('#b8d8cd', hill(-320, -10, 320, -10));
    s('#e9f5ee', 4, 'M-300 40H300M-300 112H300M-300 208H300');
    let d = ''; for (const [y, k, n, o] of [[36, 0.55, 9, 0], [104, 0.8, 7, 20], [196, 1.15, 5, 0], [300, 1.5, 4, 40]]) for (let i = 0; i < n; i++) { const x = -270 + o + (i * 540) / (n - 1); d += `M${n1(x)} ${y}q${n1(-4 * k)} ${n1(-30 * k)} ${n1(-24 * k)} ${n1(-52 * k)}M${n1(x)} ${y}V${n1(y - 68 * k)}M${n1(x)} ${y}q${n1(4 * k)} ${n1(-30 * k)} ${n1(26 * k)} ${n1(-48 * k)}`; }
    s('#3b7a50', 7, d);
  } },
  夏至: { bg: '#f3a352', ink: '#3b1e0a', win: '#fbd694', art: ({ f, s }) => {
    s('#e4572e', 9, rays(0, 0, 24, 168, 226)); s('#e4572e', 6, rays(0, 0, 24, 168, 200, 7.5)); f('#e4572e', O(0, 0, 130)); s('#fbd694', 6, O(0, 0, 100) + O(0, 0, 66));
  } },
  小暑: { bg: '#8fc3b8', ink: '#14332d', win: '#dcefe8', art: ({ f, s }) => {
    const arc = (r: number, a: number, b: number) => [n1(Math.sin(a * DEG) * r), n1(196 - Math.cos(a * DEG) * r), n1(Math.sin(b * DEG) * r), n1(196 - Math.cos(b * DEG) * r)];
    const [x1, y1, x2, y2] = arc(356, -62, 62), [x3, y3, x4, y4] = arc(150, 62, -62);
    f('#fbf4e2', `M${x1} ${y1}A356 356 0 0 1 ${x2} ${y2}L${x3} ${y3}A150 150 0 0 0 ${x4} ${y4}Z`);
    s('#d7c9a5', 4, rays(0, 196, 15, 150, 356, -62, 124));
    f('#5f9a8b', leaf(40, 30, 130, 17, 62) + leaf(40, 30, 120, 16, 96) + leaf(30, 20, 120, 16, 24) + leaf(-60, 20, 110, 15, -48) + leaf(-60, 20, 104, 14, -14)); s('#3f7468', 6, 'M-150 70C-60 10 40 30 150 -8');
    s('#8a5a34', 8, rays(0, 196, 9, 0, 152, -62, 124)); f('#8a5a34', O(0, 196, 15)); s('#d9694a', 6, 'M0 214V292M-9 236V286M9 236V286');
  } },
  大暑: { bg: '#ec8d78', ink: '#3a1310', win: '#fbe3d2', art: ({ f, s }) => {
    const half = (r: number) => `M${n1(-r * 0.966)} ${n1(-96 + r * 0.259)}A${r} ${r} 0 1 0 ${n1(r * 0.966)} ${n1(-96 - r * 0.259)}Z`;
    f('#3f7a4e', half(244)); f('#f7ebd3', half(220)); f('#dc4a3f', half(200));
    f('#fbe3d2', O(154, -146, 40) + O(98, -138, 36));
    f('#2b1a16', ([[-120, -14], [-66, 40], [-8, -26], [-6, 72], [54, 24], [106, -40], [-60, -36], [112, 34]] as const).map(([x, y]) => drop(x, y, 9)).join(''));
    s('#f0a08f', 5, 'M-226 232H-150M-110 232H120M150 232H214');
  } },
  立秋: { bg: '#e3bb70', ink: '#38260e', win: '#f8e8c2', art: ({ f, s }) => {
    s('#d3a95d', 6, 'M-280 -40C-170 -96 -90 -20 10 -66S180 -160 280 -110M-270 210C-160 160 -60 236 60 196S200 150 270 180');
    s('#8a4522', 11, 'M-150 176L-88 104'); f('#c8632b', leaf(-92, 110, 330, 112, 44));
    s('#f0c186', 6, 'M-88 104L120 -112'); s('#f0c186', 4.5, 'M-44 60C-40 10 -46 -20 -58 -46M-44 60C6 64 40 72 62 90M8 6C14 -40 8 -74 -2 -100M8 6C56 8 92 16 116 32M60 -50C66 -82 62 -106 56 -126M60 -50C94 -48 120 -42 138 -32');
  } },
  处暑: { bg: '#84abbb', ink: '#10272f', win: '#d6e5e8', art: ({ f, s }) => {
    f('#efa552', O(150, -120, 58)); f('#8fb7c6', hill(-320, 116, 320, 116));
    s('#6a4a34', 8, 'M-6 100V-206'); f('#fbf4e2', 'M-18 80V-196C-96 -140 -142 -40 -146 80Z'); f('#e8876a', 'M8 80V-160C66 -110 96 -20 100 80Z');
    s('#d8cba9', 4, 'M-40 80C-44 -20 -36 -90 -18 -150M-92 80C-90 10 -66 -70 -18 -150');
    f('#6a3a24', 'M-176 98H150C132 154 96 170 -10 170S-160 154 -176 98Z');
    s('#f1f8f7', 6, wave(176, 10, 110, 0) + wave(224, 10, 110, 50) + wave(270, 10, 110, 14)); s('#3f5f6b', 6, 'M-230 -140q16 -18 30 0q14 -18 30 0M-176 -88q12 -14 24 0q12 -14 24 0');
  } },
  白露: { bg: '#3d5c60', ink: CREAM, win: '#5d8285', art: ({ f, s }) => {
    f('#eee9d2', O(104, -120, 88));
    const blade = (x: number, h: number, b: number, w: number) => `M${x - w} 320C${x - w} ${320 - h * 0.5} ${n1(x + b * 0.2)} ${n1(320 - h * 0.86)} ${x + b} ${320 - h}C${n1(x + b * 0.4)} ${n1(320 - h * 0.7)} ${x + w} ${320 - h * 0.4} ${x + w} 320Z`;
    f('#2b484a', blade(-210, 330, 90, 13) + blade(-60, 400, -80, 15) + blade(90, 300, 100, 13) + blade(210, 260, -60, 12)); f('#a8c5ad', blade(-150, 430, 130, 15) + blade(10, 330, 110, 14) + blade(150, 360, 80, 13) + blade(-250, 240, 40, 11) + blade(250, 210, 30, 11));
    const dews: [number, number, number][] = [[-22, -76, 17], [-70, -10, 13], [120, 22, 15], [94, 66, 11], [-128, 94, 15], [226, -4, 13], [40, 150, 12], [-196, 160, 12]];
    f('#f2faf6', dews.map(([x, y, r]) => O(x, y, r)).join('')); s('#7fa6a6', 3.5, dews.map(([x, y, r]) => `M${n1(x - r * 0.5)} ${y}a${n1(r * 0.5)} ${n1(r * 0.5)} 0 0 0 ${n1(r * 0.5)} ${n1(r * 0.5)}`).join(''));
  } },
  秋分: { bg: '#d9924f', ink: '#2e1908', win: '#f8dfab', art: ({ f, s }) => {
    f('#40536b', 'M-320 0H320V320H-320Z'); f('#dc5a30', 'M-138 0a138 138 0 0 1 276 0Z'); f('#f1e8cf', 'M-138 0a138 138 0 0 0 276 0Z');
    s('#e8a15a', 7, rays(0, 0, 11, 172, 214, -90, 180)); s('#8496aa', 5, 'M-250 44H-168M168 44H250M-216 96H-134M134 96H216M-150 176H-70M70 176H150M-90 226H90');
  } },
  寒露: { bg: '#85543f', ink: CREAM, win: '#ecd3b4', art: ({ f, s }) => {
    f('#d9603b', O(-120, -96, 70)); f('#d2a582', hill(-320, 90, -160, 10, 20, 84, 190, 16, 320, 70)); f('#b27b5c', hill(-320, 170, -60, 104, 130, 172, 320, 110)); f('#8f5b43', hill(-320, 240, 0, 200, 200, 244, 320, 206));
    s('#3a241b', 7, ([[-40, -170], [6, -148], [52, -126], [98, -104], [144, -82], [2, -204], [46, -220], [92, -236]] as const).map(([x, y]) => `M${x - 21} ${y - 6}q13 -9 21 7q9 -15 23 -8`).join(''));
  } },
  霜降: { bg: '#566a7a', ink: CREAM, win: '#d3dce0', art: ({ f, s }) => {
    s('#4a3a30', 13, 'M-330 -210C-220 -190 -120 -180 -30 -130S140 -60 320 -90'); s('#4a3a30', 8, 'M-110 -172C-112 -120 -120 -96 -118 -66M40 -98C44 -60 40 -30 44 2M182 -84C186 -60 184 -40 186 -22M-30 -130C20 -190 80 -214 120 -260');
    f('#b9793a', leaf(116, -254, 90, 26, 118) + leaf(-206, -188, 78, 23, 24));
    const kaki = (x: number, y: number, r: number) => { f('#e2762f', O(x, y, r, n1(r * 0.86))); s('#f2a061', 6, `M${x - r * 0.62} ${y + r * 0.1}a${n1(r * 0.62)} ${n1(r * 0.5)} 0 0 0 ${n1(r * 0.4)} ${n1(r * 0.42)}`); f('#5f6d3d', bloom(x, n1(y - r * 0.74), 4, r * 0.44, r * 0.17, 45)); };
    kaki(-118, 8, 82); kaki(46, 78, 86); kaki(188, 38, 70);
    f('#ffffff', snow(26, 62, 9, 3, 6));
  } },
  立冬: { bg: '#685e53', ink: CREAM, win: '#e0d8ca', art: ({ f, s }) => {
    f('#d06b40', O(116, 46, 84)); f('#b9ad9a', hill(-320, 150, -60, 120, 160, 156, 320, 128)); f('#9f927e', hill(-320, 226, 0, 206, 320, 232));
    const t = tree(-60, 236, 128, -3, 20, rand(29), {}); for (const w of Object.keys(t).map(Number)) s('#3b342c', w, t[w]);
  } },
  小雪: { bg: '#b9c5d1', ink: '#1d2a39', win: '#93a6b9', art: ({ f, s }) => {
    f('#e9eff4', hill(-320, 176, -80, 150, 140, 184, 320, 158));
    f('#f7f3ea', 'M-124 40H124V176H-124Z'); f('#f0b44c', 'M-36 76H36V176H-36Z'); s('#7a5230', 6, 'M0 76V176M-36 126H36M-36 76H36V176H-36Z');
    f('#44546a', 'M-196 58C-140 44 -72 -4 -46 -62H46C72 -4 140 44 196 58L176 72H-176Z'); f('#ffffff', 'M-190 50C-140 36 -74 -10 -48 -70H48C74 -10 140 36 190 50C120 46 74 16 46 -28C16 -14 -20 -14 -46 -28C-74 16 -120 46 -190 50Z');
    f('#ffffff', snow(34, 58, 3, 4, 8, 130));
  } },
  大雪: { bg: '#2f4257', ink: CREAM, win: '#67809a', art: ({ f }) => {
    f('#c3d1de', 'M-320 130L-190 -60L-120 20L10 -170L130 0L190 -70L320 90V320H-320Z'); f('#ffffff', 'M10 -170L-46 -88L-20 -100L4 -72L30 -100L62 -96ZM-190 -60L-232 2L-204 -10L-186 12L-160 -26ZM190 -70L152 -22L176 -30L194 -10L228 -26Z');
    f('#eef3f7', hill(-320, 140, -90, 104, 120, 160, 320, 110));
    const pine = (x: number, y: number, k: number) => [0, 1, 2].map((i) => { const w = (44 + i * 22) * k, t = y - (190 - i * 48) * k; return `M${x} ${n1(t)}L${n1(x + w)} ${n1(t + 82 * k)}H${n1(x - w)}Z`; }).join('') + `M${n1(x - 8 * k)} ${n1(y - 14 * k)}h${n1(16 * k)}v${n1(30 * k)}h${n1(-16 * k)}Z`;
    f('#28454a', pine(-150, 200, 1.05) + pine(-34, 214, 0.74) + pine(178, 210, 1.2)); f('#ffffff', hill(-320, 214, -40, 196, 140, 220, 320, 200));
    f('#ffffff', snow(70, 40, 7, 4, 10, 200));
  } },
  冬至: { bg: '#e7dac2', ink: '#2e241c', win: '#f9f3e6', art: ({ f, s }) => {
    // 九九消寒图：九朵梅，一朵九瓣，冬至起一天染一瓣
    s('#4a3b30', 15, 'M-300 236C-190 210 -130 130 -40 90S120 10 170 -100'); s('#4a3b30', 9, 'M-140 146C-170 60 -150 0 -178 -80M-40 90C-46 10 -20 -60 -40 -150M60 44C120 70 170 74 226 60M130 -30C96 -90 110 -150 96 -210M56 42C46 14 42 -10 38 -40M4 68C24 86 44 98 62 122');
    const at = [[-178, -96], [-196, 40], [-86, -40], [-40, -180], [36, -70], [100, -214], [184, -118], [236, 50], [70, 130]] as const;
    for (const [i, [x, y]] of at.entries()) {
      const petals = Array.from({ length: 9 }, (_, k) => O(x + Math.sin(k * 40 * DEG) * 34, y - Math.cos(k * 40 * DEG) * 34, 14)).join('');
      s('#b8372c', 9, petals); f('#f9f3e6', petals + O(x, y, 34)); // 只留外沿一圈边，里头再画瓣与瓣之间的线
      if (!i) f('#b8372c', O(x, y - 34, 14) + `M${x - 13} ${y - 32}L${x} ${y - 6}L${x + 13} ${y - 32}Z`);
      s('#b8372c', 3.5, rays(x, y, 9, 17, 38, 20)); f('#d9a441', O(x, y, 10));
    }
  } },
  小寒: { bg: '#c9d7dc', ink: '#1b2f36', win: '#e9f1f2', art: ({ f, s }) => {
    f('#5f9168', leaf(-30, 180, 360, 17, -16) + leaf(-10, 180, 400, 17, 3) + leaf(24, 180, 350, 17, 24) + leaf(-50, 180, 270, 16, -38)); f('#7fae7d', leaf(8, 180, 330, 15, -7) + leaf(40, 180, 260, 15, 42) + leaf(10, 180, 340, 15, 13));
    s('#4f7f59', 7, 'M-14 180C-40 60 -70 0 -100 -60M12 180C24 60 40 -40 60 -120M30 180C70 90 110 50 160 10');
    for (const [x, y, k] of [[-104, -76, 1], [62, -138, 1.1], [168, -4, 0.92]]) { const d = bloom(x, y, 6, 66 * k, 21 * k, 12); f('#ffffff', d); s('#9db3ba', 3.5, d); f('#f0ae2e', O(x, y, 18 * k)); s('#cf8a17', 3.5, O(x, y, 9 * k)); }
    f('#47688a', 'M-150 166H150C146 226 96 262 0 262S-146 226 -150 166Z'); s('#b9cde0', 5, 'M-128 190H128M-104 214H104'); f('#8a9aa3', O(-60, 160, 26, 14) + O(0, 156, 30, 16) + O(62, 160, 26, 14));
  } },
  大寒: { bg: '#1f3a5c', ink: CREAM, win: '#3f6d9c', art: ({ f, s }) => {
    // 冰梅纹
    const [cuts, joints] = ice(14, 15000); s('#dfeaf3', 7, cuts);
    const seen: [number, number][] = []; for (const p of joints) if (Math.hypot(...p) < 236 && seen.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 176)) seen.push(p);
    for (const [i, [x, y]] of seen.entries()) { const r = i % 2 ? 46 : 58; f('#ffffff', round(x, y, 5, r, i * 25) + O(x, y, r * 0.4)); s('#c9504a', 3.5, rays(x, y, 5, 4, n1(r * 0.42), i * 25 + 36)); f('#c9504a', O(x, y, 6)); }
  } },
};

/** 节日。二月初二撕页上写「龙头」。 */
const FESTS: Record<string, Scene> = {
  元旦: { bg: '#bf3a22', ink: '#fff2d8', win: '#f7c97e', glad: true, art: ({ f, s }) => {
    s('#fff1cf', 9, rays(0, 60, 15, 190, 268, -90, 180)); s('#fff1cf', 6, rays(0, 60, 14, 190, 226, -83.5, 167)); f('#fff1cf', O(0, 60, 152)); f('#e2572f', O(0, 60, 126));
    f('#8f2a18', hill(-320, 72, 320, 72)); s('#f7c97e', 6, 'M-96 108H96M-150 152H-40M20 152H138M-70 198H66M-190 198H-120M112 198H196M-40 244H44');
  } },
  腊八: { bg: '#86372b', ink: CREAM, win: '#f3dfba', glad: true, art: ({ f, s }) => {
    s('#d0ac7e', 9, 'M-80 -84C-124 -126 -40 -160 -84 -214M0 -100C-44 -144 40 -182 0 -240M80 -84C36 -126 122 -160 80 -214');
    f('#2f5d6b', 'M-216 -6H216C212 120 116 190 0 190S-212 120 -216 -6ZM-78 184H78L66 222H-66Z'); f('#e8d9b4', O(0, -6, 216, 52)); f('#a94f35', O(0, -4, 192, 42));
    const beans: [number, number, string][] = [[-126, -6, '#f3dfba'], [-86, 12, '#5d2c1e'], [-60, -20, '#e2a63c'], [-20, 6, '#f3dfba'], [22, -20, '#7c9a4c'], [48, 14, '#e2a63c'], [90, -10, '#5d2c1e'], [130, 4, '#f3dfba'], [-8, -28, '#5d2c1e'], [70, -28, '#f3dfba'], [-112, 14, '#7c9a4c'], [110, 16, '#7c9a4c']];
    for (const [x, y, c] of beans) f(c, O(x, y, 14, 9)); s('#e8d9b4', 6, 'M-190 60C-110 104 110 104 190 60M-172 90C-96 130 96 130 172 90');
  } },
  小年: { bg: '#f0dfc0', ink: '#5a1a12', win: '#b92e20', glad: true, art: ({ f, s }) => {
    // 窗花
    const c = '#f7e6c4'; s(c, 7, O(0, 0, 262)); f(c, bloom(0, 0, 8, 96, 30, 0, 20)); f('#b92e20', bloom(0, 0, 8, 46, 11, 0, 52)); f('#b92e20', O(0, 0, 26)); f(c, O(0, 0, 13));
    f(c, bloom(0, 0, 8, 86, 26, 22.5, 112)); f('#b92e20', bloom(0, 0, 8, 42, 10, 22.5, 136)); f(c, Array.from({ length: 8 }, (_, i) => heart(Math.sin(i * 45 * DEG) * 180, -Math.cos(i * 45 * DEG) * 180 + 6, 0.62)).join(''));
    f(c, Array.from({ length: 16 }, (_, i) => O(Math.sin((i * 22.5 + 11.25) * DEG) * 232, -Math.cos((i * 22.5 + 11.25) * DEG) * 232, 10)).join(''));
  } },
  除夕: { bg: '#7a1712', ink: '#fdeac0', win: '#3a0f1c', glad: true, art: ({ f, s }) => {
    const boom = (x: number, y: number, r: number, c: string, n: number, t = 0) => { s(c, 6, rays(x, y, n, r * 0.34, r * 0.8, t)); f(c, Array.from({ length: n }, (_, i) => { const a = (t + (i * 360) / n) * DEG; return O(x + Math.sin(a) * r, y - Math.cos(a) * r, 7); }).join('')); f(c, O(x, y, 8)); };
    boom(-84, -98, 146, '#f6c65b', 16); boom(126, -146, 96, '#f0715a', 12, 9); boom(160, 30, 64, '#f3a5b0', 10); boom(-206, 40, 52, '#f0715a', 10, 12);
    f('#17060d', 'M-320 178C-260 172 -214 146 -196 112H-40C-22 146 24 172 60 178L48 192H40V320H-320ZM60 230C110 222 140 200 152 172H262C274 200 300 220 330 226V320H60Z'); f('#f6c65b', 'M-204 214H-150V268H-204ZM-92 214H-38V268H-92ZM170 250H214V292H170Z'); s('#17060d', 5, 'M-177 214V268M-204 241H-150M-65 214V268M-92 241H-38M192 250V292');
  } },
  春节: { bg: '#b3241a', ink: '#ffefcf', win: '#f9e4b6', glad: true, art: ({ f, s }) => {
    s('#5a2a1e', 14, 'M-330 -150C-250 -170 -190 -150 -130 -190S20 -250 90 -300'); s('#5a2a1e', 8, 'M-190 -158C-180 -110 -200 -70 -190 -20M-60 -222C-40 -190 -44 -170 -34 -140');
    for (const [x, y, r] of [[-190, -8, 40], [-236, -170, 44], [-120, -204, 48], [-34, -130, 40], [-6, -262, 40]]) { f('#e0584a', round(x, y, 5, r, 10) + O(x, y, r * 0.4)); f('#f9e4b6', O(x, y, r * 0.16)); }
    const l = lantern(76, 40, 138); s('#8f1f14', 6, l.cord); f('#c8301f', l.body); s('#f0b84e', 5, l.ribs); f('#e2a63c', l.caps); s('#c8301f', 7, l.tassel);
    s('#e2a63c', 6, 'M-262 180c0 -30 44 -30 44 0c0 -46 64 -46 64 0c0 -26 40 -26 40 0c0 20 -20 20 -28 10M-300 220H-120');
  } },
  元宵: { bg: '#4a1e3c', ink: '#fcecd0', win: '#2a1132', glad: true, art: ({ f, s }) => {
    f('#f8e3a8', O(0, -76, 132)); s('#f1cf80', 5, 'M-60 -120a22 22 0 1 0 1 0M44 -50a30 30 0 1 0 1 0M-24 -10a14 14 0 1 0 1 0');
    s('#c99b5a', 5, 'M-320 -40C-160 90 160 90 320 -40');
    for (const [x, y, r, c] of [[-214, 78, 50, '#f0a03c'], [-108, 128, 60, '#e5533c'], [18, 146, 68, '#f0a03c'], [146, 118, 58, '#e5533c'], [244, 58, 44, '#f0a03c']] as const) { const l = lantern(x, y, r); s('#c99b5a', 4, l.cord); f(c, l.body); s('#fbe6b4', 3.5, l.ribs); f('#fbe6b4', l.caps); s('#fbe6b4', 4, l.tassel); }
    f('#f8e3a8', snow(14, 90, 31, 3, 5, -40));
  } },
  龙抬头: { bg: '#2b5a50', ink: CREAM, win: '#f0e4bf', glad: true, art: ({ f, s }) => {
    // 鳞纹托一颗珠
    f('#dc6a3c', O(0, -120, 74)); s('#dc6a3c', 7, O(0, -120, 100)); s('#c79a45', 7, 'M-270 -60c0 -36 54 -36 54 0c0 -54 78 -54 78 0c0 -30 46 -30 46 0c0 24 -24 24 -32 12M270 -120c0 -30 -46 -30 -46 0c0 -46 -66 -46 -66 0c0 -26 -38 -26 -38 0c0 20 20 20 26 10');
    for (let r = 0; r < 6; r++) for (let i = -4; i <= 4; i++) { const x = i * 100 + (r % 2 ? 50 : 0), y = 70 + r * 50; f('#2f6f61', O(x, y, 56)); s('#e3c26e', 5, O(x, y, 54) + O(x, y, 36) + O(x, y, 18)); }
  } },
  端午: { bg: '#3a6845', ink: CREAM, win: '#e4edcf', glad: true, art: ({ f, s }) => {
    s('#6f8f52', 8, 'M200 -310C196 -200 214 -120 190 -20'); f('#86a565', [[206, -250, 60], [204, -200, -64], [206, -150, 58], [204, -100, -62], [198, -50, 60]].map(([x, y, a]) => leaf(x, y, 100, 17, 180 - a) + leaf(x, y, 66, 12, 180 - a * 0.4)).join(''));
    const zong = (x: number, y: number, k: number, c: string, d: string, e: string) => { const p = (a: number, b: number) => `${n1(x + a * k)} ${n1(y + b * k)}`; s('#d9694a', 6, `M${p(0, -106)}V-320`); f(c, `M${p(0, -116)}C${p(20, -116)} ${p(32, -102)} ${p(44, -80)}L${p(132, 70)}C${p(148, 98)} ${p(134, 120)} ${p(104, 120)}H${n1(x - 104 * k)}C${p(-134, 120)} ${p(-148, 98)} ${p(-132, 70)}L${p(-44, -80)}C${p(-32, -102)} ${p(-20, -116)} ${p(0, -116)}Z`); s(d, 5, `M${p(0, -110)}L${p(-40, 118)}M${p(0, -110)}L${p(60, 118)}`); for (const [i, h] of ['#d9402f', '#f0b83e', '#f7f3ea'].entries()) s(h, 7, `M${p(-86 - i * 15, -8 + i * 26)}C${p(-30, 14 + i * 26)} ${p(30, 14 + i * 26)} ${p(86 + i * 15, -8 + i * 26)}`); f(e, O(x, n1(y + 24 * k), n1(9 * k))); };
    zong(-120, 26, 0.94, '#6f9f4f', '#4f7c3a', '#d9402f'); zong(76, 128, 1.04, '#4f8447', '#366233', '#d9402f');
  } },
  七夕: { bg: '#2c2b5e', ink: CREAM, win: '#1b1a42', glad: true, art: ({ f }) => {
    f('#8c89c9', snow(110, 20, 17, 2, 4)); f('#35346e', 'M-340 60C-200 0 -60 40 60 -20S260 -120 340 -150V-60C240 -30 180 40 60 90S-200 110 -340 170Z'); f('#c9c6ee', scatter(60, 24, 23, -150, 150).filter(([x, y]) => Math.abs(y + x * 0.32 - 10) < 44).map(([x, y, k]) => O(x, y, n1(2 + k * 4))).join(''));
    const star = (x: number, y: number, r: number) => `M${x} ${y - r}Q${n1(x + r * 0.12)} ${n1(y - r * 0.12)} ${x + r} ${y}Q${n1(x + r * 0.12)} ${n1(y + r * 0.12)} ${x} ${y + r}Q${n1(x - r * 0.12)} ${n1(y + r * 0.12)} ${x - r} ${y}Q${n1(x - r * 0.12)} ${n1(y - r * 0.12)} ${x} ${y - r}Z`;
    f('#fbe3a0', star(-176, -104, 62) + star(184, 130, 62)); // 喜鹊搭的桥：七只，从这颗星弯到那颗星
    f('#fbe3a0', Array.from({ length: 7 }, (_, i) => { const t = 0.15 + i * 0.117, x = -176 + 360 * t, y = -104 + 234 * t - Math.sin(t * Math.PI) * 104; return `M${n1(x)} ${n1(y)}m-29 -9q15 -9 29 9q14 -18 29 -9q-15 2 -26 17l-3 7l-3 -7q-11 -15 -26 -17Z`; }).join(''));
  } },
  中元: { bg: '#55626a', ink: '#eff1ec', win: '#3d4a53', art: ({ f, s }) => {
    s('#6f7f88', 5, wave(20, 6, 140, 0) + wave(110, 6, 140, 70) + wave(236, 6, 140, 20));
    const lamp = (x: number, y: number, k: number) => { f('#e9ddbb22', O(x, y - 20 * k, 120 * k)); f('#e9ddbb33', O(x, y - 20 * k, 76 * k)); f('#f0e2b4', leaf(x, y - 12 * k, 66 * k, 15 * k, 0)); f('#d5dbd4', leaf(x, y + 22 * k, 92 * k, 22 * k, -58) + leaf(x, y + 22 * k, 92 * k, 22 * k, 58)); f('#eef0ea', leaf(x, y + 24 * k, 74 * k, 22 * k, -26) + leaf(x, y + 24 * k, 74 * k, 22 * k, 26)); f('#7d9187', O(x, y + 26 * k, 74 * k, 13 * k)); s('#9fb0b2', 4, `M${n1(x - 60 * k)} ${n1(y + 54 * k)}h${n1(120 * k)}M${n1(x - 34 * k)} ${n1(y + 72 * k)}h${n1(68 * k)}`); };
    lamp(110, -110, 0.66); lamp(-120, -10, 0.94); lamp(60, 122, 1.3);
  } },
  中秋: { bg: '#21334b', ink: CREAM, win: '#34506f', glad: true, art: ({ f, s }) => {
    f('#f6dc92', O(-10, -6, 214));
    // 玉兔
    f('#e3bd62', O(20, 110, 78, 60) + O(-58, 62, 42, 37) + leaf(-66, 40, 100, 15, -6) + leaf(-44, 36, 98, 15, 20) + O(98, 100, 17) + O(-30, 160, 30, 13) + O(54, 162, 40, 13)); f('#7a5a22', O(-72, 58, 5));
    s('#3f5f4a', 9, 'M320 -190C220 -170 160 -190 80 -150M210 -176C196 -130 170 -110 150 -70'); f('#6f9b78', leaf(80, -150, 92, 25, -104) + leaf(130, -166, 84, 23, -36) + leaf(204, -178, 84, 23, 12) + leaf(150, -72, 86, 23, 202) + leaf(180, -112, 80, 22, 112) + leaf(250, -180, 80, 22, 156));
    const osm = (x: number, y: number) => [[0, 0], [22, 10], [6, 24], [-16, 14]].map(([a, b]) => round(x + a, y + b, 4, 11, 0, 0.6)).join(''); f('#f2a73b', osm(108, -128) + osm(196, -134) + osm(232, -210) + osm(150, -196));
    s('#8fa9c4', 6, 'M-300 206H-70M-250 236H40M60 206H280');
  } },
  重阳: { bg: '#e3a944', ink: '#2e1a06', win: '#fae7b8', glad: true, art: ({ f, s }) => {
    f('#e07a2c', bloom(52, -70, 22, 142, 12)); f('#f0a03c', bloom(52, -70, 18, 104, 11, 10)); f('#f7c65e', bloom(52, -70, 12, 64, 10, 4)); f('#b8571c', O(52, -70, 13));
    f('#c39a5b', hill(-320, 90, -190, 24, -40, 110, 160, 70, 320, 116)); f('#94713c', hill(-320, 190, -150, 74, 30, 190, 200, 150, 320, 196)); f('#5e5230', hill(-320, 250, -40, 214, 170, 254, 320, 226));
    // 山顶一座亭
    f('#4a2f1c', 'M-208 46C-180 40 -162 22 -150 0C-138 22 -120 40 -92 46L-100 54H-200Z'); s('#4a2f1c', 7, 'M-184 54V88M-116 54V88M-192 90H-108');
  } },
  情人节: { bg: '#efc0bc', ink: '#4a1420', win: '#fceae4', glad: true, art: ({ f, s }) => {
    f('#f3b9b6', heart(-160, -150, 0.7) + heart(150, -196, 0.5) + heart(196, -96, 0.86)); f('#d43d51', heart(-6, -150, 1.15));
    f('#ffffff', 'M-200 -40H200V190H-200Z'); s('#d98a90', 7, 'M-200 -40H200V190H-200ZM-200 -40L0 100L200 -40M-200 190L-62 58M200 190L62 58'); f('#d43d51', O(0, 92, 34)); f('#ffffff', heart(0, 98, 0.44));
  } },
  母亲节: { bg: '#f2cfc2', ink: '#4a1f1c', win: '#fdf1e9', glad: true, art: ({ f, s }) => {
    s('#5e8a5a', 9, 'M-104 -60C-90 60 -30 130 -6 290M6 -130C8 20 4 140 0 290M118 -40C100 70 34 140 8 290'); f('#7ba674', leaf(-54, 90, 104, 15, -64) + leaf(48, 100, 104, 15, 66) + leaf(3, 60, 92, 14, 34));
    const flower = (x: number, y: number, r: number, a: string, b: string, c: string) => { f('#6d9a66', `M${n1(x - r * 0.34)} ${n1(y + r * 0.6)}L${n1(x - r * 0.2)} ${n1(y + r * 1.36)}H${n1(x + r * 0.2)}L${n1(x + r * 0.34)} ${n1(y + r * 0.6)}Z`); f(a, frill(x, y, r, 14)); f(b, frill(x, n1(y - r * 0.06), r * 0.72, 12, 9)); f(c, frill(x, n1(y - r * 0.1), r * 0.42, 9)); };
    flower(-122, -84, 82, '#e98a97', '#dc6379', '#c9475f'); flower(136, -66, 78, '#f3b0a6', '#ea8a80', '#d9685f'); flower(6, -150, 94, '#dc5a70', '#c9405a', '#a82c45');
    f('#c9475f', leaf(2, 214, 86, 24, -72) + leaf(2, 214, 86, 24, 72) + O(2, 214, 14)); s('#c9475f', 9, 'M-4 220C-20 250 -34 262 -44 290M8 220C22 250 36 262 46 290');
  } },
  父亲节: { bg: '#3d5569', ink: CREAM, win: '#d3dfe3', glad: true, art: ({ f, s }) => {
    f('#f0b44c', O(140, -130, 62)); f('#a9c1bb', hill(-320, 110, -100, 60, 120, 120, 320, 70)); f('#7fa294', hill(-320, 200, 0, 170, 320, 206));
    s('#4a3a30', 22, 'M-86 200V20'); s('#4a3a30', 10, 'M-86 90L-140 36M-86 70L-40 24'); f('#2f5d55', O(-86, -80, 128, 118) + O(-170, -20, 70, 62) + O(0, -20, 70, 62)); f('#477a6d', O(-116, -110, 58, 48) + O(-34, -66, 44, 36));
    s('#4a3a30', 11, 'M150 200V128'); f('#5e8c7a', O(150, 100, 52, 50)); s('#e4ecec', 5, 'M-250 236H-60M10 246H230');
  } },
  圣诞节: { bg: '#1e4b3d', ink: CREAM, win: '#2f6b57', glad: true, art: ({ f, s }) => {
    f('#eef3ee', hill(-320, 206, -60, 184, 140, 214, 320, 190));
    f('#5a3a26', 'M-20 160H20V214H-20Z'); for (const [t, w, h, c] of [[-10, 172, 178, '#17392e'], [-96, 136, 156, '#1c4537'], [-176, 98, 134, '#225241']] as const) f(c, `M0 ${t}C${n1(w * 0.3)} ${n1(t + h * 0.5)} ${n1(w * 0.66)} ${n1(t + h * 0.8)} ${w} ${t + h}C${n1(w * 0.5)} ${n1(t + h * 1.1)} ${n1(-w * 0.5)} ${n1(t + h * 1.1)} ${-w} ${t + h}C${n1(-w * 0.66)} ${n1(t + h * 0.8)} ${n1(-w * 0.3)} ${n1(t + h * 0.5)} 0 ${t}Z`);
    s('#f1e4bf', 5, 'M-52 -72C-20 -56 30 -60 60 -84M-82 20C-30 44 50 36 92 -2M-118 118C-50 146 70 138 132 96');
    for (const [x, y, c] of [[-34, -96, '#e0584a'], [38, -52, '#f6c65b'], [-60, 0, '#f6c65b'], [22, 14, '#e0584a'], [84, 60, '#f6c65b'], [-104, 92, '#e0584a'], [-22, 100, '#f6c65b'], [58, 120, '#e0584a']] as const) f(c, O(x, y, 13));
    f('#f6c65b', Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 17 : 40, a = i * 36 * DEG; return `${i ? 'L' : 'M'}${n1(Math.sin(a) * r)} ${n1(-186 - Math.cos(a) * r)}`; }).join('') + 'Z'); f('#ffffff', snow(34, 60, 13, 4, 8, 180));
  } },
};
/** 哪天有小景：名字（撕页上的写法）→ 小景。小年写作「小年」。 */
export const SCENES: Record<string, Scene> = { ...TERMS, ...FESTS };

/** 平常日子：当月的底色，窗里是那天的月亮（农历初几就是几分圆）。一月排到十二月；挨着的两个月一眼分得开。 */
export const MONTHS: { bg: string; ink: string; moon: string; dark: string }[] = [
  { bg: '#2f4560', ink: CREAM, moon: '#f3ead2', dark: '#3d5674' },
  { bg: '#e6c3bb', ink: '#43201f', moon: '#fff6ea', dark: '#d6aaa1' },
  { bg: '#cbd9a6', ink: '#28361c', moon: '#fdfae6', dark: '#b4c68a' },
  { bg: '#a9c6c9', ink: '#17323a', moon: '#fbf9ec', dark: '#8fb1b5' },
  { bg: '#efd9a2', ink: '#3a2c10', moon: '#fffaea', dark: '#dfc37f' },
  { bg: '#2f6668', ink: CREAM, moon: '#f5efd8', dark: '#3f7a7b' },
  { bg: '#e8b45c', ink: '#3a240a', moon: '#fff5dc', dark: '#d69c3f' },
  { bg: '#46396a', ink: CREAM, moon: '#f7ecd0', dark: '#594b81' },
  { bg: '#c3cfdd', ink: '#1c2b3f', moon: '#fffdf2', dark: '#a7b8cb' },
  { bg: '#964c2a', ink: CREAM, moon: '#f8e6c0', dark: '#ab5f3b' },
  { bg: '#d5c9b4', ink: '#332a1e', moon: '#fffaec', dark: '#bfb096' },
  { bg: '#23404a', ink: CREAM, moon: '#f3ecd6', dark: '#31535f' },
];
/** 农历初几（「冬月十六」「腊月初八」「六月二十」）。 */
export const lunarNo = (lunar: string) => { const [a, b] = [...lunar.slice(-2)]; return b === '十' ? { 初: 10, 二: 20, 三: 30 }[a] ?? 0 : ({ 初: 0, 十: 10, 廿: 20 }[a] ?? 0) + ' 一二三四五六七八九'.indexOf(b); };
/** 初几的月亮暗着哪一块：初一全暗，十五十六圆；上半月亮在右，下半月亮在左（北半球）。 */
export function moonDark(day: number, R: number): string {
  const p = (day - 1) / 29.53, wax = p < 0.5;
  return day <= 1 ? O(0, 0, R) : `M0 ${-R}A${R} ${R} 0 0 ${wax ? 0 : 1} 0 ${R}A${n1(R * Math.abs(Math.cos(p * 2 * Math.PI)))} ${R} 0 0 ${wax ? (p < 0.25 ? 0 : 1) : p > 0.75 ? 1 : 0} 0 ${-R}Z`;
}
/** 月面上那几片影子，照真月亮的位置：雨海、澄海、静海、危海、丰富海、酒海、风暴洋、知海、云海、湿海。 */
const MARIA = O(-66, -150, 88) + O(80, -134, 58) + O(150, -44, 72) + O(236, -88, 25, 35) + O(218, 38, 38, 58) + O(162, 80, 26) + O(-196, -46, 60, 116) + O(-126, -30, 70, 48) + O(-104, 48, 42) + O(-74, 106, 58, 46) + O(-172, 122, 31) + O(20, -66, 32);
/** 当月那款：一轮月亮。 */
export function moonArt({ f, s }: Pen, m: (typeof MONTHS)[number], day: number) {
  f(m.moon, O(0, 0, 298)); f(`${m.dark}26`, MARIA);
  f(m.dark, moonDark(day, 298)); f(`${m.moon}1c`, MARIA); s(m.moon, 4, O(0, 0, 298)); // 暗的那半也看得见一点月影，初一不是一个空圈
}
