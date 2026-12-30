/**
 * App 网址下由服务器出的两种网页（官网把 /huangli/app/… 去掉前缀转来）：
 * - /s/<事>/<日期>：分享落地（src/domain/shareLink.ts）。给抓取卡片的程序一个标题、一句说明，人点开马上进 App 那一天。
 * - /gengxin：更新记录与媒体素材（gengxin.ts）。
 * 等级只取现有判定；标题里从不照抄网址里的字。
 */
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, MAX_DAY, MIN_DAY, TIERS, ZODIAC, showLabel, tierOf, type Couple, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { chongZhi, dateLabel, fixedDay, folkGo, goAnyway } from '../src/domain/calendarShare';
import { toFanFor } from '../src/domain/fanti';
import { setGo } from '../src/domain/errand';
import { full } from '../src/domain/shareLink';
import { festOpen, todayShare } from '../src/domain/todayShare';
import { basisOf, leafAnswer, oftenOf, openAt } from './almanac';
import { gengxinPage } from './gengxin';
import { cardPath } from './shareCard';
import { CAL_LOGO, esc, md, seal, wk } from './zeri';
import { qingDay } from '../src/domain/decisive';
import { nearestGood } from './zeriMonth';

const APP = '/huangli/app/';
const SITE = 'https://wengualabs.com';
export type AppPage = { status: number; html: string; to?: string };

export const validDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= MIN_DAY && d <= MAX_DAY && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
/** 不认识的事、不对的日期：回 App 首页，不报错。 */
const HOME: AppPage = { status: 302, html: '', to: APP };

/** 路径不归这里管时给 null。 */
export function appPage(url: URL): AppPage | null {
  const hant = url.searchParams.get('lang') === 'zh-Hant';
  if (/^\/gengxin\/?$/.test(url.pathname)) return { status: 200, html: gengxinPage(hant) };
  if (url.pathname !== '/s' && !url.pathname.startsWith('/s/')) return null;
  const [kind, date, more] = url.pathname.slice(3).replace(/\/$/, '').split('/');
  const ev = EVENT_LIST.find((e) => e.id === kind && !HIDDEN_EVENTS.includes(e.id));
  if (!date || more !== undefined || !validDay(date) || !(ev || kind === 'today' || kind === 'all')) return HOME;
  const { title, desc, tier, name } = ev ? eventCard(ev.id, date, url.searchParams) : { ...dayCard(date), tier: undefined, name: '' };
  const path = kind === 'today' ? `#/today?d=${date}` : `#/pick?${ev ? `e=${ev.id}&` : ''}m=${date.slice(0, 7)}&d=${date}`;
  // 网速慢、没有脚本时看到的这一屏：哪天、什么事、好不好，再给一页不用脚本也能看的（按事看吉日）
  const body = `<h1>朋友发给你的${name ? `日子：${name}` : '黄历'}</h1>
<p class="day"><b>${dateLabel(date)}</b>${tier ? seal(tier) : ''}</p>
${name && (tier || !title.includes('：')) ? '' : `<p class="yi">${esc(title.split('：')[1])}。</p>`}
<p>${esc(desc)}</p>
<p><a class="btn" href="${esc(APP + path)}">看这天怎么样 ›</a></p>
<p><a href="/huangli/zeri/${ev ? ev.id : ''}${hant ? '?lang=zh-Hant' : ''}">${name ? `${name}还有哪几天好` : '搬家、开业、理发，最近哪天好'} ›</a></p>`;
  const html = landing(`${title} · 问卦•黄历`, desc, `s/${kind}/${date}`, path, hant, `${SITE}${APP}${cardPath(date, tier)}`, body);
  return { status: 200, html: hant ? toFanFor('')(html) : html };
}

function dayCard(date: string) {
  const leaf = leafAnswer(date), s0 = todayShare(leaf), bare = (t: string) => t.replace(/^[母父]亲节，祝天下..节日快乐。/, '') /* 服务器不知道发的人家里有没有忌日，链接卡片只留节日名（D-0047 第 156 条） */, s = { ...s0, summary: bare(s0.summary) }, lunar = s.lunar.replace(/ · /g, '，');
  // 过节的先说节日，和发出去的图、文字同一句（festOpen）；说明里就不再说一遍（第三十三批 7.07；除夕到初三跟着今日页那句「大年初一：拜年……」）
  const fest = /^[^；。]+/.exec(bare(festOpen(leaf)))?.[0];
  if (fest) return { title: `${dateLabel(date)}黄历：${fest.replace('：', '，')}`, desc: `${lunar}。${(s.summary.startsWith(fest) && s.summary.slice(fest.length + 1)) || s.summary}` };
  return { title: `${dateLabel(date)}黄历：${s.yi.length ? `宜${s.yi.slice(0, 3).join('、')}` : '大事另挑日子，平常事照常'}`, desc: `${lunar}。${s.summary}` };
}

function eventCard(ev: EventId, date: string, q: URLSearchParams) {
  const cert = ev === 'jiaqu' && q.get('lz') === '1', fixed = q.get('fx') === '1';
  const name = cert ? '领证' : { jiaqu: '结婚', banjia: '搬家', chuxing: '出行', kaiye: '开业', qiyue: '签约' }[ev as string] ?? showLabel(EVENT_LIST.find((e) => e.id === ev)!.label);
  const zhi = (k: string) => { const z = full(k, q.get(k) ?? ''); return ZODIAC.some((x) => x.zhi === z) ? z : undefined; };
  const couple: Couple | undefined = zhi('b') || zhi('g') ? { ...(zhi('b') ? { bride: zhi('b') } : {}), ...(zhi('g') ? { groom: zhi('g') } : {}) } : undefined;
  const off = /^-?\d{1,3}$/.test(q.get('off') ?? '') && Math.abs(Number(q.get('off'))) <= 840 ? Number(q.get('off')) - 480 : 0;
  // 婚嫁规则要至少一方生肖才能判
  const got = cert || (ev === 'jiaqu' && !couple) ? undefined : oftenOf(date, 1, [{ e: ev, couple }], off ? () => off : undefined).days[0].tiers[0];
  // 分享人按自己家算的等级和通用的不同：不照抄网址里那一等（谁都能改），也不拿通用的去打架，标题只写日子和事
  const said = full('v', q.get('v') ?? '');
  const tier: ZongTier | undefined = got && (!said || said === got.tier) && TIERS.includes(got.tier) ? got.tier : undefined;
  const leaf = leafAnswer(date);
  const chong = ZODIAC.find((z) => z.zhi === chongZhi(leaf.ganzhi))!.animal;
  // 黄道、黑道和这件事的等级不一致时不写，免得「上吉」后面跟着「黑道日」
  const facts = `农历${leaf.lunarLabel}，${leaf.huangHei === '黄道' && !/凶/.test(tier ?? '') ? '黄道日，' : ''}冲${chong}（属${chong}的人避开）`;
  // 日子别人定的（考试、面试、看病、入职、开庭）：和发出去的图、文字同一句（errand.ts setGo），不写冲谁、不写不宜
  const word = ({ m: '面试', t: '开庭', z: '仲裁', j: '调解' } as Record<string, string>)[q.get('go') ?? ''] ?? '', go = setGo(ev, word, q.get('go') === '0' && !fixed), good = /吉/.test(tier ?? '');
  if (go.length) return { title: `${dateLabel(date)}${word || name}：${fixed ? '已定' : good ? tier : (goAnyway(ev, '', word).split('，').pop() || '照常去').replace('照定好的时间去', '照常去') /* 下一行就是这句 */}`, desc: `${go.join('。')}。农历${leaf.lunarLabel}。`, tier: good && !fixed ? tier : undefined, name: word || name };
  // 对方已经定了的：写「已定」，不报这里只按生肖算的等级，更不叫人换日子（r12h-1：卡片上写「结婚：平」，他那边是次吉）
  if (fixed) return { title: `${dateLabel(date)}${name}：已定`, desc: `农历${leaf.lunarLabel}，冲${chong}（属${chong}的人避开）。点开看${cert ? '还有几天' : '几点合适、还有几天'}。`, tier: undefined, name };
  // 日子是定的（照习俗的、考试看病这些），不拿「大凶」当头一句：先说照办、几点好，标题、小图、印章都不写等级（第三十三批 7.10）
  const b = basisOf(date, ev, couple, undefined, off), folk = fixedDay(b.judged?.cautions ?? []).slice(3);
  if (folk) return { title: `${dateLabel(date)}${name}：${folkGo(ev, folk)}`, desc: `${openAt(b.hours, b.judged!.cautions, ev)}。农历${leaf.lunarLabel}，冲${chong}（属${chong}的人避开）。点开看这一天的黄历。`, tier: /吉/.test(tier ?? '') ? tier : undefined, name };
  if (tier && !/吉/.test(tier) && goAnyway(ev)) return { title: `${dateLabel(date)}${name}：${ev === 'chuxing' ? goAnyway(ev, tier) : goAnyway(ev).split('，').pop()}`, desc: `${facts}。点开看几点合适、要留意什么。`, tier: undefined, name };
  // 第十一轮 r38-1：免费打开的人看得到的才写（各书理由是会员的）
  const tail = !tier ? '点开看这一天的黄历。' : got!.none ? `这天没有合适的时辰，${better(ev, date)}。` : /凶/.test(tier) ? `这天不宜${name}，${better(ev, date)}。` : said && !/^(qiuyi|yanke|manyue|bairi)$/.test(ev) ? '点开看几点合适、要留意什么。' : '点开看这一天的黄历。';
  return { title: `${dateLabel(date)}${name}${tier ? `：${tier}` : ''}`, desc: `${facts}。${tail}`, tier, name };
}

/** D-0038 第五节：坏日子同一眼给出路。婚嫁、订婚要看生肖，丧事不催人改日子，都只说点开看。 */
function better(ev: EventId, date: string): string {
  const g = ['jiaqu', 'dinghun'].includes(ev) || EVENT_GROUPS.some((x) => /丧/.test(x.label) && x.ids.includes(ev)) ? undefined : pick(ev, date);
  return g ? `往后最近的${g.word}是${g.date.slice(0, 4) === date.slice(0, 4) ? '' : `${g.date.slice(0, 4)}年`}${md(g.date)}（${wk(g.date)}${qingDay(g) ? '，逢清明' : ''}）` : '点开看最近哪天好';
}
function pick(ev: EventId, date: string) {
  const j = nearestGood(ev, date);
  return j && /吉/.test(tierOf(j)) ? j : undefined;
}

/** 人点开：参数（? 和 # 后面的）原样接到 App 地址的 # 后面。黄历还没下载完、或没有脚本时，先看到 body 那张卡；字体用系统的，不跟黄历抢网速。 */
const CARD_CSS = `:root{--xuan:#f8f5ec;--card:#fffdf7;--mo:#211f1a;--mo-2:#4a453c;--rule:rgba(31,28,23,.18);--ji:#226243;--xiong:#9e382c;--jin:#805713;--zhu:#1d2c28;--on:#f8f5ec}
@media (prefers-color-scheme:dark){:root{--xuan:#171f1d;--card:#232e29;--mo:#f1ebdd;--mo-2:#d9d1c0;--rule:rgba(237,227,200,.22);--ji:#83cda1;--xiong:#ff9181;--jin:#c9a86a;--zhu:#f1ebdd;--on:#171f1d}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--xuan);color:var(--mo);font:15px/1.6 -apple-system,BlinkMacSystemFont,'PingFang SC','PingFang TC','Noto Sans SC','Microsoft YaHei',sans-serif;text-spacing-trim:space-all}
h1,p{margin:0}a{color:inherit;text-underline-offset:4px}a:focus-visible{outline:3px solid var(--jin);outline-offset:2px}
header{display:flex;align-items:center;gap:8px;padding:18px max(16px,50vw - 224px) 72px;background:linear-gradient(160deg,#24362f,#1d2c28 60%);color:#f1ebdd;font:18px/1.3 'Songti SC','Noto Serif SC',serif;letter-spacing:.04em}header b{font-weight:400}
header svg{width:22px;height:24px;fill:#d8bd86}
main{max-width:480px;margin:-52px auto 48px;padding:0 16px}
.card{display:grid;gap:12px;padding:16px;border:1px solid var(--rule);border-radius:16px;background:var(--card)}
h1{font-size:15px;font-weight:400;color:var(--mo-2)}
.day{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}
.day b:first-child{font:400 24px/1.4 'Songti SC','Noto Serif SC',serif;white-space:nowrap}
.yi{font:400 17px/1.5 'Songti SC','Noto Serif SC',serif}
.seal{padding:0 8px;border:1px solid;border-radius:4px;color:var(--jin)}.ji,.top{color:var(--ji)}.xiong,.worst{color:var(--xiong)}
.top{background:var(--ji);border-color:var(--ji);color:var(--card)}.worst{background:var(--xiong);border-color:var(--xiong);color:var(--card)}
.btn{display:block;padding:13px 16px;border-radius:10px;background:var(--zhu);color:var(--on);font-size:17px;line-height:1.5;font-weight:600;text-align:center;text-decoration:none}
.card p:last-child a{display:inline-block;padding:10px 0}
.w,.nw{white-space:nowrap}.pq-r{letter-spacing:-.5em}:lang(zh-Hant) .pq-m{letter-spacing:-.25em}.pq-l{margin-inline-start:-.5em}.zh{padding-inline-start:.5em}.zh::before{content:'\\200B'}`;
function landing(title: string, desc: string, own: string, path: string, hant: boolean, image: string, body: string): string {
  return `<!doctype html>
<html lang="${hant ? 'zh-Hant' : 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<link rel="canonical" href="${SITE}${APP}${own}">
<link rel="icon" href="/huangli/img/icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="问卦•黄历">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${APP}${own}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script>
(function () {
  // 短代号换回原来的字（src/domain/shareLink.ts 的 full，同一套）；旧链接里是整字的，原样过
  var Z = '子丑寅卯辰巳午未申酉戌亥', T = ['', '上吉', '次吉', '平', '凶', '大凶'];
  function full(x) {
    var i = x.indexOf('='), k = x.slice(0, i), v = x.slice(i + 1), w = v;
    if (/^v0?$/.test(k) && T[+v]) w = T[+v];
    else if (/^(hs|b|g|w)$/.test(k) && /^[a-l]+[2-9]?$/.test(v) && v !== 'self') w = v.replace(/[a-l]/g, function (c) { return Z['abcdefghijkl'.indexOf(c)]; });
    return w === v ? x : k + '=' + encodeURIComponent(w);
  }
  var q = location.search.slice(1).split('&').filter(function (x) { return x && !/^(lang|e|m|d)=/.test(x); }).map(full);
  var h = location.hash.slice(1).split('&').map(full).join('&');
  // 网址前面有没有 /huangli 都回到同一个 App（本机预览没有前缀）
  var app = location.pathname.replace(/\\/s\\/.*$/, '/'), to = app + ${JSON.stringify(path)} + (q.length ? '&' + q.join('&') : '') + (h ? '&' + h : ''), gone, asked;
  function go() { if (!gone) { gone = 1; location.replace(to); } }
  // 头一回来的：这一屏先看着（好不好已经写在上面），App 要的文件下齐了再过去，不对着空架子等十几秒（清单 go.js 由 vite.config.ts 写）。装过离线外壳的、取不到清单的马上过去
  if (navigator.serviceWorker && navigator.serviceWorker.controller) return go();
  window.__go = function (files) {
    var list = files[/#\\/today/.test(to) ? 'today' : 'pick'], left = list.length;
    asked = 1;
    function one() { if (!--left) go(); }
    list.forEach(function (f) { var l = document.createElement('link'); l.rel = 'preload'; l.as = /css$/.test(f) ? 'style' : 'script'; l.crossOrigin = 'anonymous'; l.onload = l.onerror = one; l.href = app + 'assets/' + f; document.head.appendChild(l); });
  };
  var s = document.createElement('script');
  s.src = app + 'go.js'; s.onerror = go; s.onload = function () { if (!asked) go(); };
  document.head.appendChild(s);
  setTimeout(go, 25000);
})();
</script>
<style>${CARD_CSS}</style>
</head>
<body>
<header>${CAL_LOGO}<b>问卦•黄历</b></header>
<main><section class="card">
${body}
</section></main>
</body>
</html>
`;
}
