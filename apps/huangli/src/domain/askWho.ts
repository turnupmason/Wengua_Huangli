/**
 * 话里说到的属相、哪年生的：「搬家 我属猴」「别冲属虎的」「儿子96年的 女方99年属兔」。说了就避开冲他的那几天；婚事说得出两边的，替他把新人的生肖填上。
 * 只认得出属相，不记生日（只有年份的，按那年大多数日子的属相算，写明是照属什么避开的）。
 */
import { CHONG, dayGz, ZHI } from './ganzhi';
import type { Off } from './spanParts';

const SX = '鼠牛虎兔龙蛇马羊猴鸡狗猪', A = `[${SX}]`;
export interface Who { /** 拿掉这些以后的话 */ rest: string; off: Off | null; groom?: string; bride?: string }
const BOY = /(?:男方|新郎|儿子|老公|男友|男朋友|弟弟?|哥哥?|他)[^，。属女她]{0,4}$/, GIRL = /(?:女方|新娘|女儿|老婆|女友|女朋友|妹妹?|姐姐?|闺女|儿媳妇?|她)[^，。属男他]{0,4}$/;
const zhiOf = (x: string) => ZHI[SX.indexOf(x)];
/** 「96年的」「1996年生」：哪年生的；二十岁以内的要写明是生的，免得把「27年的春天」当生年 */
const YEARS = /(^|[^\d])((?:19|20)\d\d|[3-9]\d|[012]\d(?=年(?:出?生|属)))年(?:出?生(?:的|人)?|的(?=$|，|属|和|跟|女|男|她|他)|(?=属))/g;
export function askWho(q: string, today: string): Who {
  const hits: { z: string; at: number; end: number }[] = [], take = (r: RegExp, z: (m: RegExpExecArray) => string, skip = (_: RegExpExecArray) => 0) => { for (let m; (m = r.exec(q)); ) { const x = z(m); if (x) hits.push({ z: x, at: m.index + skip(m), end: m.index + m[0].length }); } };
  take(new RegExp(`(?:不要|不能|不可以?|不想|别|避开|躲开|不)(?:跟|和)?(?:日子)?(?:相?冲(?:到|了|着)?|犯冲?)(?:我|他|她|爸|妈)?(?:属)?(?:的)?(${A})(?:的?人?的?(?:日子|那天)?)`, 'g'), (m) => zhiOf(m[1]));
  take(new RegExp(`(?:(?:19|20)?\\d\\d年(?:出?生)?的?，*)?(?:都|也|是|生肖|属相)*属(?:相是?|的是)?(${A})的?|(?:生肖|属相)(?:是)?(${A})的?`, 'g'), (m) => (hits.some((h) => m.index >= h.at && m.index < h.end) ? '' : zhiOf(m[1] ?? m[2])));
  take(new RegExp(`(${A})年(?:出?生)(?:的|人)?`, 'g'), (m) => zhiOf(m[1])); // 「我是鸡年生的」
  take(YEARS, (m) => { const y = m[2].length === 4 ? Number(m[2]) : Number(m[2]) + (Number(m[2]) > Number(today.slice(2, 4)) ? 1900 : 2000); return y > Number(today.slice(0, 4)) || y < 1901 || /^，*属/.test(q.slice(m.index + m[0].length)) ? '' : ZHI[(y - 4) % 12]; }, (m) => m[1].length);
  take(/(男方|女方|新郎|新娘|老公|老婆|男朋友|女朋友|儿子|女儿|[我他她])(?:是|，)?((?:19)?[6-9]\d|(?:20)?0\d)年(?=$|，|女|男|她|他|我|和|跟)/g, (m) => (hits.some((h) => m.index + m[0].length > h.at && m.index < h.end) ? '' : ZHI[(Number(m[2].length === 4 ? m[2] : (Number(m[2]) > 50 ? '19' : '20') + m[2]) - 4) % 12]), (m) => m[1].length); // 「男方94年 女方97年」
  if (!hits.length) return { rest: q, off: null };
  hits.sort((a, b) => a.at - b.at);
  const zs = [...new Set(hits.map((h) => h.z))], bad = new Set(zs.map((z) => CHONG(z)));
  let groom: string | undefined, bride: string | undefined, from = 0;
  if (/(?:两个?人|我们俩|俩人?|俩|双方|新人)(?:都|也)/.test(q) && zs.length === 1) groom = bride = zs[0];
  else for (const h of hits) { const pre = q.slice(from, h.at).replace(/[，。]+$/, '').replace(/(?:19|20)?\d\d年的?$/, ''); if (GIRL.test(pre)) bride ??= h.z; else if (BOY.test(pre)) groom ??= h.z; else if (/我$/.test(pre)) { if (/她属|女方|老婆|女朋友|女友|新娘/.test(q)) groom ??= h.z; else if (/他属|男方|老公|男朋友|男友|新郎/.test(q)) bride ??= h.z; } from = h.end; }
  // 办婚事的，说得出一边、另一边也说了属相：剩下那个就是
  if (hits.length === 2 && zs.length === 2 && !groom !== !bride) { const left = zs.find((z) => z !== (groom ?? bride))!; if (groom) bride = left; else groom = left; }
  const rest = hits.reduceRight((s, h) => `${s.slice(0, h.at)}，${s.slice(h.end)}`, q).replace(/(^|，)(?:我们?|他|她|男方|女方|新郎|新娘|老公|老婆|也|都|是|，)*(?=，|$)/g, '$1').replace(/，{2,}/g, '，').replace(/^，|，$/g, ''), names = zs.map((z) => SX[ZHI.indexOf(z)]).join('、').replace(/、(?=[^、]$)/, '和');
  return { rest, off: { ok: (d) => !bad.has(dayGz(d)[1]), say: `属${names}`, list: `冲${names}的日子不推` }, ...(groom ? { groom } : {}), ...(bride ? { bride } : {}) };
}
