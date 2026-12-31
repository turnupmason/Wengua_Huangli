/**
 * 服务器出的网页（按事看吉日、更新记录、分享落地）的中文排字，和 App、官网介绍页同一套（D-0046）：
 * 词不从中间断、段尾不剩一两个字、相邻标点收半个字、折到行首的开括号顶到左边线。
 * 出页时就排好：没有脚本也一样，打开不跳。只加 span，复制、读屏、搜索引擎看到的文字不变。
 */
import { toFanFor } from '../src/domain/fanti';

// 词表、虚字表照抄介绍页「词不从中间断」那段脚本（site/huangli/index.html 的 T、F），tests/round40-7.test.ts 核两边一个字不差
export const TERMS = '([\\u3400-\\u9fff])[不没]\\1|是好是坏|「[^「」]{1,6}」|《[^《》]{1,8}》|\\d{1,2}[ \\u00a0]?月[ \\u00a0]?\\d{1,2}[ \\u00a0]?日|\\d[\\d.,:–—-]*[ \\u00a0]?[\\u3400-\\u9fff]'
  + '|\\d+[–—]\\d+|[甲乙丙丁戊己庚辛壬癸](?:[子丑寅卯辰巳午未申酉戌亥][年月日时]?|日)|(?:[这那哪某每各][一几两]?|[一二两三四五六七八九十百几头])[部个件天年月日条项张本种类票等位次处篇屏样家边卷岁七方]|摆在一起看|按你当地时间|钦定协纪辨方书|协纪辨方书|协纪|玉匣记|鳌头通书|鳌头|诹吉便览'
  + '|诹吉|臞仙肘后神枢|臞仙|董公|历学会通|剋择讲义|剋择|地母经|宿曜经|宿曜|造命宗镜集|周髀算经|开元占经|梦林玄解|滴天髓|罗经解定|择日通书|通书|小六壬|六壬|奇门|许真君|熊宗立|朱权|薛凤祚|洪潮和|沈筠馨|沈桐萱|沈楠媛|问卦|梅花易数|易数|微信|腊八|小年|黄历|宜忌|上吉'
  + '|次吉|大凶|小凶|大忌|小忌|入宅|合婚|领证|日课单|日课|冲煞|出殡|入殓|扣款|续费|账号|签约|提车|出处|古书|老书|合看|安床|安门|安灶|百日宴|营造|眼跳|神诞|斋日|详解|修房|动土|丧事|白事|筛日|选日|定日|生年|剃头|天贼|拜师|上梁|还愿|丧葬|修坟|寿材|做七|迎亲'
  + '|属相|婚床|小儿关煞|关煞|太岁|流年|节令|月相|年景|兆头|择日师|择日|馆号|留档|四柱|判语|红单|竖排|横排|写明|约合|为准|说宜|说忌|忌票|吉时|怪梦|建房|开店|起房|纸本|序本|速查本|存成|点开|出单|定出|正冲|朝向|本命宿|文昌位|满月酒|剃胎头|嫁娶|纳采|搬家|安葬'
  + '|装修|开业|婚嫁|结婚|解梦|典籍|宝宝|白话|日子|时辰|什么|可用|选填|一样|会员|首篇|月历|说法|我们家|你家|人话|书目|月费|年费|月付|年付|月度|年度|包月|包年|本月|年年|天数|神名|定为|标为|传为|黄道日';
export const FUNC = '的了是和与在也都就还或而及把被对给从到向往按照比跟让叫用有没不别这那哪每各某几一二两三四五六七八九十百千个只先再又才很更最太等时里上下中内外前后看查选挑算填点写说读去来要能会可好多少大小你我他她它们谁吗呢吧为以且所将着请做共事人书日月年天家版';

const HAN = /[\u3400-\u9fff]/;
const PUN = /^[，。、；：！？]$/;
const SEP = /[，。、；：！？（）,;:!?()\n]/;
const TAIL = /^[，。、；：！？）」』》]+/;
const CLOSE = '）」』》〉】，。、；：', OPEN = '（「『《〈【';
/** 没有分词的环境只按词表，标点照收。 */
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
const cfg = (s: string) => ({ terms: new RegExp(s, 'g'), func: FUNC });
const jian = cfg(TERMS), fan = (() => { const f = toFanFor(''); return { terms: new RegExp(f(TERMS), 'g'), func: f(FUNC) }; })();

type Range = [number, number];
/** 搭着的并成一块；并起来过长（十个字）的不并，后一块从前一块末尾起；后面紧跟的标点一起带上。 */
function merge(a: Range[], s: string): Range[] {
  const out: Range[] = [];
  for (let r of a.sort((p, q) => p[0] - q[0] || q[1] - p[1])) {
    const l = out[out.length - 1];
    if (l && r[0] < l[1]) {
      if (r[1] <= l[1]) continue;
      if (r[1] - l[0] <= 10) { l[1] = r[1]; continue; }
      r = [l[1], r[1]];
    }
    if (r[1] - r[0] > 1) out.push([r[0], r[1]]);
  }
  for (const r of out) r[1] += TAIL.exec(s.slice(r[1]))?.[0].length ?? 0;
  return out;
}
/** 一段话里哪几截不拆：同介绍页 keepRanges。 */
export function words(s: string, hant = false): Range[] {
  const { terms, func } = hant ? fan : jian, a: Range[] = [];
  let run: Range | null = null;
  if (seg) for (const { segment: t, index } of seg.segment(s)) {
    if (t.length > 1 && HAN.test(t)) a.push([index, index + t.length]);
    // 单字里不是虚字的两三个挨在一起，多半是它不认得的一个词（神名、扣钱），也并成一块
    if (t.length !== 1 || !HAN.test(t) || func.includes(t)) run = null;
    else if (run && run[1] === index && index - run[0] < 4) run[1]++;
    else a.push(run = [index, index + 1]);
  }
  for (const m of s.matchAll(terms)) a.push([m.index!, m.index! + m[0].length]);
  for (let i = 0; i < s.length; i++) {
    const next = s[i + 1] ?? '';
    if (/[不没别沒別]/.test(s[i]) && HAN.test(next)) a.push([i, i + 2]);
    if (i && PUN.test(next) && HAN.test(s[i]) && HAN.test(s[i - 1])) a.push([i - 1, i + 1]); // 一句最后一个字不单独甩到下一行
    if (i && next && PUN.test(s[i - 1]) && HAN.test(s[i]) && /[\u3400-\u9fff「《（]/.test(next)) a.push([i, i + 2]); // 头一个字也不单独留在上一行末
  }
  return merge(a, s);
}
/** 八个字以内的短项不拆：清单、表格里顿号逗号分开的每一项，正文里只管顿号并列的。同介绍页 keepItems。 */
function items(s: string, list: boolean): Range[] {
  const a: Range[] = [];
  for (let i = 0, j = 0; i < s.length; i = j + 1) {
    for (j = i; j < s.length && !(SEP.test(s[j]) && !(/[,:]/.test(s[j]) && /\d/.test(s[j + 1] ?? ''))); j++);
    let lo = i, hi = j;
    while (lo < hi && /\s/.test(s[lo])) lo++;
    while (hi > lo && /\s/.test(s[hi - 1])) hi--;
    if (hi - lo > 1 && hi - lo < 9 && (list || s[i - 1] === '、' || s[j] === '、')) a.push([lo, hi]);
  }
  return a;
}
/** 段尾三个字（连标点、箭头）不拆，切在词中间的从整词算起。 */
function tail(s: string, ws: Range[]): Range[] {
  const m = /[^\s](?:[「『《（]?[\u3400-\u9fff][，。、；：！？）」』》]{0,2}){3}[\s.,;:!?)›]*$/.exec(s) ?? /[^\s][\u3400-\u9fff]{2}[\s，。、；：！？）」』》.,;:!?)›]*$/.exec(s);
  if (!m) return [];
  const at = m.index + 1, w = ws.find((r) => r[0] < at && at < r[1]);
  return [[w ? w[0] : at, s.length]];
}
/** 标点挤压：同 App 的 sqMarks、介绍页的 squeeze。l 收左半，r 收右半（m：句读，繁体只收四分之一），h 先补半格再收。 */
function marks(s: string): Map<number, string> {
  const m = new Map<number, string>();
  for (let i = 0, p = ''; i < s.length; i++) {
    const c = s[i];
    if (!p && /\s/.test(c)) continue; // 段首的空白不算字
    if (OPEN.includes(c) && !(p && OPEN.includes(p))) {
      if (!p || CLOSE.includes(p)) m.set(i, 'pq-l');
      else if (!/\s/.test(p) && !(c === '（' && i > 2 && /[ \u00a0]/.test(s[i - 2]) && /\d/.test(s[i - 3]))) m.set(i, 'h');
    } else if (p && (CLOSE + OPEN).includes(p) && (CLOSE + OPEN).includes(c)) {
      if (CLOSE.includes(p)) m.set(i - 1, /[，。、；：]/.test(p) ? 'pq-r pq-m' : 'pq-r');
      else if (OPEN.includes(c)) m.set(i, 'pq-l');
    }
    p = c;
  }
  return m;
}

// 一段话到哪里为止：看标签；写成 display:block 的行内标签看类名（各页样式里另起一行的那几种，加了新的要补）
const BLOCK = /^(?:address|article|aside|blockquote|body|br|dd|details|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|input|li|main|nav|ol|p|section|summary|t(?:able|body|d|h|head|r)|ul)$/;
const BLOCKISH = /\sclass="(?:[^"]*\s)?(?:sub|only|lab|day|yd|nm|desc|at|btn)[\s"]/;
/** 本来就不折行的：只收标点。 */
const NOWRAP = /\sclass="(?:[^"]*\s)?(?:nw|seal|shu|brand|lang|go|ml)[\s"]/;
const SKIP = /^(?:script|style|svg|title|noscript|select|textarea)$/;

/** 整页（或一段）网页排一遍。 */
export function typeset(html: string): string {
  const hant = /<html lang="zh-Hant"/.test(html), body = html.indexOf('<body');
  const out: string[] = body > 0 ? [html.slice(0, body)] : [];
  let run: { at: number; s: string; box: number; list: boolean }[] = [];
  const stack: { block: boolean; box: number; list: boolean }[] = [];
  const flush = () => {
    const s = run.map((x) => x.s).join('');
    if (HAN.test(s)) {
      const m = marks(s), ws = words(s, hant), keep = merge([...items(s, run[0].list), ...ws, ...tail(s, ws)], s);
      let from = 0;
      for (const { at, s: t, box } of run) {
        if (!/\S/.test(t)) { from += t.length; continue; } // 标签之间的空白
        let o = '', open = -1;
        for (let i = 0; i < t.length; i++) {
          const p = from + i, r = box < 0 ? keep.find((x) => x[0] <= p && p < x[1]) : undefined, k = m.get(p);
          if (open >= 0 && (!r || r[0] !== open)) { o += '</span>'; open = -1; }
          const fresh = r && open < 0;
          if (k === 'h') {
            // 折得到行首的才补半格：在不拆的一块中间的不动；一块的头一个字，半格补在块外面
            if (box >= 0 ? i === 0 && p > 0 : !r || fresh) { if (box >= 0) out[box] = `<span class="zh"></span>${out[box]}`; else o += '<span class="zh"></span>'; }
          }
          if (fresh) { o += '<span class="w">'; open = r[0]; }
          o += k && (k !== 'h' || (box >= 0 ? i === 0 && p > 0 : !r || fresh)) ? `<span class="${k === 'h' ? 'pq-l' : k}">${t[i]}</span>` : t[i];
        }
        out[at] = o + (open >= 0 ? '</span>' : '');
        from += t.length;
      }
    }
    run = [];
  };
  for (const t of (body > 0 ? html.slice(body) : html).match(/<!--[\s\S]*?-->|<(script|style|svg|title|noscript|select|textarea)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g) ?? []) {
    if (t[0] !== '<') {
      const { box = -1, list = false } = stack[stack.length - 1] ?? {};
      run.push({ at: out.length, s: t.replace(/&nbsp;/g, '\u00a0'), box, list });
      out.push(t);
      continue;
    }
    const [, end, tag = ''] = /^<(\/?)([a-z][a-z0-9]*)/i.exec(t) ?? [];
    if (!tag || SKIP.test(tag)) { if (tag) flush(); out.push(t); continue; }
    if (end) {
      const top = stack.pop();
      if (top?.block) flush();
    } else {
      const block = BLOCK.test(tag) || BLOCKISH.test(t);
      if (block) flush();
      if (!/^(?:br|hr|img|input|meta|link|wbr)$/.test(tag)) {
        const up = stack[stack.length - 1];
        stack.push({ block, box: NOWRAP.test(t) ? out.length : up?.box ?? -1, list: BLOCK.test(tag) ? /^(?:li|dd|dt|td|th)$/.test(tag) : up?.list ?? false });
      }
    }
    out.push(t);
  }
  flush();
  return out.join('');
}
