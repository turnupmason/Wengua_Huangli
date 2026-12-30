/** 「我家九宫格」分享出去的图和文字：一张平面图，写到哪天为止。不带生日、不带地址；「你」换成「我」。 */
import { shareBase } from '../../../domain/shareBase';
import { menXiang } from '../../../domain/almanacShared';
import { BAND, PAD, footH, paintFooter, paintLeaf, qrOf, sharePng } from '../../../domain/shareImage';
import { digOf, md, type Wojia } from '../../../domain/wojia';
import { GONG8 } from '../answer';
import { CARD_NOTE } from '../../../domain/shareLimit';

const W = 1080;
const SERIF = `'Noto Serif SC', 'Songti SC', 'STSong', 'SimSun', serif`;
const SANS = `'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif`;
const me = (s: string) => s.replace(/你/g, '我');
const url = () => `${shareBase()}#/tuisuan/wojia`;
const when = (w: Wojia, year: string) => `${w.a.slice(0, 4) === year ? '' : `${w.a.slice(0, 4)}年`}${md(w.a)}–${md(w.b)}`;

/** 复制的文字：最多五条。 */
export function wojiaText(w: Wojia, shan: string, date: string): string {
  const find = (key: string) => w.cells.flatMap((c) => c.says.filter((s) => s.key === key).map((s) => ({ s, dir: c.dir })));
  const [no, ok] = [digOf(w, 'no'), digOf(w, 'ok')], desk = find('desk'), hun = find('hun')[0];
  const lines = [
    desk.map(({ s, dir }) => (s.short === '书桌放这边' ? `书桌放${dir}边` : `${me(s.short)}放${dir}边`)).join('，'),
    hun ? `婚床床头靠${hun.dir}边` : `睡觉头朝${w.bed}`,
    `坐着办事朝${w.sit}`,
    `上香、挂画选${w.altar}边`,
    [no.length && `动工避开${no.join('、')}`, ok.length && `${ok.join('、')}可以动`].filter(Boolean).join('，'),
  ].filter(Boolean);
  return ['我家九宫格（问卦•黄历）', `大门朝${menXiang(shan).dir}，${date}`, ...lines, `（${CARD_NOTE}）`, url()].join('\n');
}

/** 图上一格写哪几句；一句没有的写「照常住」。 */
const saysOf = (c: Wojia['cells'][number]): { short: string; no?: true; plain?: true }[] => ((xs) => (xs.length ? xs : [{ short: '照常住', plain: true as const }]))([...c.says, ...(c.mark ? [{ ...c.mark, ...(c.mark.no ? {} : { plain: true as const }) }] : [])]);

export function drawWojia(canvas: HTMLCanvasElement, w: Wojia, shan: string, year: string) {
  const L = PAD + 54, side = (W - L * 2) / 3, top = PAD + BAND + 76;
  const cells = GONG8.map(([name, , k]) => ({ k, name, c: w.cells.find((x) => x.dir === (name || '正中'))! }));
  // 一排里话最多的那格定这一排多高
  const rows = [0, 1, 2].map((r) => Math.max(230, 118 + 52 * Math.max(...cells.slice(r * 3, r * 3 + 3).map(({ c }) => saysOf(c).length))));
  const tall = rows.reduce((a, b) => a + b, 0), qr = qrOf(url());
  canvas.width = W;
  canvas.height = top + tall + 116 + footH(!!qr) + PAD;
  const ctx = canvas.getContext('2d')!;
  const [ink, main, sub, line, good, bad, wash] = ['#1d2c28', '#1f1c17', '#6b6457', 'rgba(31,28,23,.18)', '#2f6b4a', '#9e382c', 'rgba(39,106,63,.10)'];
  paintLeaf(ctx, canvas.height, { left: '我家九宫格', right: when(w, year) });
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  let y = top;
  cells.forEach(({ name, c }, i) => {
    const x = L + (i % 3) * side, h = rows[Math.floor(i / 3)];
    if (i && i % 3 === 0) y += rows[i / 3 - 1];
    if (c.says.some((s) => !s.no)) { ctx.fillStyle = wash; ctx.fillRect(x, y, side, h); }
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    if (i % 3) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.stroke(); }
    if (i > 2) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side, y); ctx.stroke(); }
    ctx.fillStyle = main;
    ctx.font = `700 ${name ? 46 : 44}px ${SERIF}`;
    ctx.fillText(name || '房子正中', x + 24, y + 66, side - 40);
    saysOf(c).forEach((s, n) => {
      ctx.font = `${s.plain || s.no ? '' : '600 '}36px ${SANS}`;
      ctx.fillStyle = s.plain ? sub : s.no ? bad : good;
      ctx.fillText(me(s.short), x + 24, y + 126 + n * 52, side - 40);
    });
  });
  // 外墙，大门那一边开个口
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.strokeRect(L, top, side * 3, tall);
  const door = cells.find(({ c }) => c.gong === w.door)!.k, s = door.includes('e') ? 1 : door.includes('w') ? -1 : 0;
  ctx.font = `600 34px ${SANS}`;
  ctx.textAlign = 'center';
  const upright = door === 'e' || door === 'w', [dw, dh] = upright ? [48, 124] : [124, 48];
  const cx = upright ? (door === 'e' ? L + side * 3 : L) : W / 2 + s * side, cy = upright ? top + rows[0] + rows[1] / 2 : door.startsWith('n') ? top : top + tall;
  ctx.fillStyle = '#fffcf4';
  ctx.fillRect(cx - dw / 2, cy - dh / 2, dw, dh);
  ctx.fillStyle = ink;
  for (const e of [-1, 1]) if (upright) ctx.fillRect(cx - 18, cy + (e * dh) / 2 - 5, 36, 10); else ctx.fillRect(cx + (e * dw) / 2 - 5, cy - 18, 10, 36);
  if (upright) { ctx.fillText('大', cx, cy - 6); ctx.fillText('门', cx, cy + 34); } else ctx.fillText('大门', cx, cy + 12);
  ctx.fillStyle = sub;
  ctx.font = `32px ${SANS}`;
  ctx.fillText(`大门朝${menXiang(shan).dir}。上北下南，人站在房子正中看`, W / 2, top + tall + 78);
  paintFooter(ctx, canvas.height, { qr, caption: '扫码看看你家这张图', note: CARD_NOTE, accent: ink });
}
export const shareWojia = (w: Wojia, shan: string, year: string) => sharePng((c: HTMLCanvasElement) => drawWojia(c, w, shan, year), '问卦黄历-我家九宫格.png');
