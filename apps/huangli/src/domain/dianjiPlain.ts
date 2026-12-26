/**
 * 典籍显示的最后一道：整理时的速记、编号、套话换成给读者看的话（2026-12-25 视觉总监 20）。
 * 书稿不动；一行还是一行（检索命中、上次读到的位置都认行号），只改行里的字。cleanDoc 收尾时调用。
 */
const HAN = '\\u3400-\\u9fff';
/** 干支、方位、五行、数字一类的对应（子→亥、申子辰→巽、初一→乾），照表看更清楚，留着箭头 */
const SHORT = /^[\s\d一二三四五六七八九十初正廿卅甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥乾坤震巽坎離离艮兌兑中宫宮东東西南北春夏秋冬金木水火土年月日时時、＋+*]*$/;
const GZ = /[甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥]/;
/** 整理时替每张表套的查法，和同一节里的「怎么查」说的是一件事 */
const STOCK = /^查法：(?:每行一条|一行一|上行是|先在左栏找|先找左栏的)[^。]*。/;

/** 一小段（两头是标点）里只有一个箭头、一个等号的：「子月→福寿延」→「子月：福寿延」，「父亲＝年干」→「父亲是年干」 */
function clause(s: string, colon: boolean, after = '', pairs = false): string {
  const ar = s.split('→');
  if (ar.length === 2) {
    const [a, b] = [ar[0].trimEnd(), ar[1].trimStart()];
    if (!/[\u3400-\u9fff]/.test(b)) return s;
    if (!a.replace(/[\s*\-+>|]/g, '')) // 前面没有话：「（→父早亡）」去掉箭头；接在括号、引号后面的，后面是一句话才换成冒号，是干支、方位的留着
      return !/[）」』》〕]/.test(after) ? ar[0] + b : SHORT.test(b.slice(0, 2)) ? s : `${ar[0].trimEnd()}${colon ? '，' : '：'}${b}`;
    if (GZ.test(a.slice(-1)) && GZ.test(b[0])) return s; // 「寅→丑十二位」前后都是干支：是从哪到哪
    if (/[=＝≡]/.test(s) || !new RegExp(`[${HAN}*]$`).test(a) || (SHORT.test(b) && b.replace(/[\s*]/g, '').length < 4) || (SHORT.test(a.replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')) && SHORT.test(b))) return s;
    // pairs（冒号后面一连几对）留着箭头：「对照：笋尖→贪，方峰→巨」换成逗号就分不清谁对谁；「斗十五度→十三少度」是从哪到哪
    return pairs || /[度日时時里步]$/.test(a) && a.slice(-1) === b.replace(/[（(].*/, '').trim().slice(-1) ? s : `${a}${colon ? '，' : '：'}${b}`;
  }
  const eq = s.split(/[=＝]/);
  if (eq.length === 2 && !/[\d×÷+＋−－%≡≈→k]/.test(s)) {
    const [a, b] = [eq[0].trimEnd(), eq[1].trimStart()];
    if (new RegExp(`[${HAN}」』*]$`).test(a) && new RegExp(`^[${HAN}「『《*]`).test(b)) return `${a.replace(/([天地]盘) (?=[年月日时]干)/, '$1的')}${/^(?:是|为|即)/.test(b) ? '，' : '是'}${b}`;
  }
  return s;
}
/** 行里的代码、公式不动；按标点分成小段，前面（同一句里）已有冒号的改用逗号 */
function plainLine(l: string): string {
  if (!/[→=＝]/.test(l)) return l;
  let colon = false;
  return l.split(/(`[^`]*`|[。；;，、：:（）()〔〕「」『』《》|]|<br>)/).map((x, i, all) => {
    if (i % 2) { colon = /[：:]/.test(x) || (colon && !/[。；;|]|<br>/.test(x)); return x; }
    if (/^[：:]$/.test(all[i - 1] ?? '') && x.startsWith('→')) return x.slice(1).trimStart();
    const stop = (y: string) => /^(?:[。；;|]|<br>)$/.test(y), end = all.findIndex((y, j) => j > i && stop(y)), from = all.reduce((k, y, j) => (j < i && stop(y) ? j : k), -1);
    return clause(x, colon, all[i - 1], colon && all.slice(from + 1, end < 0 ? undefined : end).filter((y) => y.includes('→')).length > 1);
  }).join('');
}

export function dianjiPlain(out: string[]): void {
  let fenced = false, asked = false;
  const names = new Map<string, string>(); // 去掉的编号 → 那一节的名字：正文里「见 2.4」「见第 3 节」改说名字
  for (let i = 0; i < out.length; i++) {
    if (out[i].startsWith('```')) fenced = !fenced;
    if (fenced || !out[i].trim()) continue;
    let l = out[i];
    if (/^#/.test(l)) {
      asked = false;
      for (let j = i + 1; j < out.length && !/^#/.test(out[j]); j++) if (out[j].includes('怎么查')) { asked = true; break; }
      const no = /^#{1,6}\s+(\d{1,3}(?:\.\d{1,3})*)[.、．]?\s*(?!\d)([^（(：:]{2,})/.exec(l);
      if (no && !names.has(no[1])) names.set(no[1], no[2].trim());
      out[i] = l.replace(/^(#{1,6}\s+)(?:\d{1,3}(?:\.\d{1,3})+[.、．]?\s+|\d{1,3}[.、．]\s*(?!\d))/, '$1')
        .replace(/（(?:始|续|[^（）]*后半|后半及按语|依《[^》]*》订补)）/g, '').replace(/按语末尾/g, '按语').replace(/结尾——(.*)删存说明/, '：$1哪些删、哪些留');
      continue;
    }
    l = l.replace(/^(>\s*)?\*\*白话说明\*\*[\s　：:]*/, '$1').replace('一段「白话说明」', '一段说明');
    // 每张表都套一遍的「表中每行以……例：查……」：上面已有一条怎么查，不再说第二遍；没有的换成人话
    l = asked ? l.replace(/表中每行以「[^」]*」起首，[^。]*各?栏列其所值。(?:例：查[^。]*。)?/, '').replace(/^(\s*(?:[-*+>]\s+)?)表中每行以「[^」]*」起首，.*$/, '').replace(STOCK, '').replace(/^例：[^。]*。$/, STOCK.test(l) ? '' : '$&')
      : l.replace('上行是', '上面一行是').replace(/下行是(?:所值|各自所值)/, '下面一行是对应的内容').replace('右栏即其内容', '右栏就是它的内容');
    l = l.replace(/（(?:【?注：)?\s*(?:原文|书原文|按语原文)如此[^（）\u3400-\u9fff]*）|〔原文如此〕/g, '').replace(/[，；、]\s*原文如此(?:〔\?〕)?(?=[）。])/g, '').replace(/^(\s*-\s+)原文如此[，；、。]\s*/, '$1').replace(/原文如此(?:不改)?/g, '书上这样印').replace(/^\s*- 为白话，\s*为.*说明。$/, '').replace(/ 为落款残行重出。?/, '').replace('按语末尾：', '按语：').replace('评述和删存说明', '评述，说了哪些删、哪些留').replace(/(^|[。；\s])查法：/g, '$1怎么查：')
      .replace(/（[^（）]*(?:疑漏「|疑漏字|疑漏排|疑脱|后缺句断|此处不展开|见 汇总表|此处只列关系|表据)[^（）]*）/g, '');
    // 逐表目录里的「年→方」「月→日支」：按年查方位、按月查日支
    l = l.replace(/(^|\| |「)(年|月|日|季) ?→ ?(方|日支|日干|日|山向|坐山|山|向|九[宮宫]|建除|生[時时])(?= \||」|$)/g, (_, h: string, a: string, b: string) => `${h}按${a}查${b === '方' ? '方位' : b}`)
      .replace(/[“「]查法[”」]怎么对/, '「怎么查」').replace(/[“「]查法[”」]/, '「怎么查」');
    out[i] = plainLine(l);
  }
  if (!names.size) return;
  for (let i = 0; i < out.length; i++)
    if (/[见見参同详詳]\s*(?:第\s*)?\d/.test(out[i]))
      out[i] = out[i].replace(/([见見参同详詳]\s*)(第\s*)?(\d{1,3}(?:\.\d{1,3})*(?:[、，和]\s*\d{1,3}\.\d{1,3})*)(\s*节)?(?![\d%°度])(?: (?=[\u4e00-\u9fff]))?/g, (all: string, see: string, di: string | undefined, nos: string, jie: string | undefined) => {
        const to = nos.split(/[、，和]\s*/).map((n) => names.get(n));
        return to.every(Boolean) && (nos.includes('.') || (di && jie)) ? `${see.trimEnd()}${to.map((t) => `「${t}」`).join('')}` : all;
      });
}
