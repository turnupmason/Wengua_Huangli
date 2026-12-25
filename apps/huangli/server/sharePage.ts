/**
 * App 网址下由服务器出的两种网页（官网把 /huangli/app/… 去掉前缀转来）：
 * - /s/<事>/<日期>：分享落地（src/domain/shareLink.ts）。给抓取卡片的程序一个标题、一句说明，人点开马上进 App 那一天。
 * - /gengxin：更新记录与媒体素材（gengxin.ts）。
 * 等级只取现有判定；标题里从不照抄网址里的字。
 */
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, MAX_DAY, MIN_DAY, TIERS, ZODIAC, showLabel, tierOf, type Couple, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { chongZhi, dateLabel, goAnyway } from '../src/domain/calendarShare';
import { toFanFor } from '../src/domain/fanti';
import { full } from '../src/domain/shareLink';
import { todayShare } from '../src/domain/todayShare';
import { leafAnswer, oftenOf } from './almanac';
import { gengxinPage } from './gengxin';
import { cardPath } from './shareCard';
import { esc, md, wk } from './zeri';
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
  const { title, desc, tier } = ev ? eventCard(ev.id, date, url.searchParams) : { ...dayCard(date), tier: undefined };
  const path = kind === 'today' ? `#/today?d=${date}` : `#/pick?${ev ? `e=${ev.id}&` : ''}m=${date.slice(0, 7)}&d=${date}`;
  const html = landing(`${title} · 问卦•黄历`, desc, `s/${kind}/${date}`, path, hant, `${SITE}${APP}${cardPath(date, tier)}`);
  return { status: 200, html: hant ? toFanFor('')(html) : html };
}

function dayCard(date: string) {
  const s = todayShare(leafAnswer(date));
  return { title: `${dateLabel(date)}黄历：${s.yi.length ? `宜${s.yi.slice(0, 3).join('、')}` : '大事另挑日子，平常事照常'}`, desc: `${s.lunar.replace(/ · /g, '，')}。${s.summary}` };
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
  // 对方已经定了的：写「已定」，不报这里只按生肖算的等级，更不叫人换日子（r12h-1：卡片上写「结婚：平」，他那边是次吉）
  if (fixed) return { title: `${dateLabel(date)}${name}：已定`, desc: `农历${leaf.lunarLabel}，冲${chong}（属${chong}的人避开）。点开看${cert ? '还有几天' : '几点合适、还有几天'}。`, tier: undefined };
  // 第十一轮 r38-1：免费打开的人看得到的才写（各书理由是会员的）
  const tail = !tier ? '点开看这一天的黄历。' : got!.none ? `这天没有合适的时辰，${better(ev, date)}。` : /凶/.test(tier) && goAnyway(ev) ? `${goAnyway(ev, tier)}。点开看几点合适、要留意什么。` /* 日子定死的事，和复制文字第一行同一句，不催人改日子 */ : /凶/.test(tier) ? `这天不宜${name}，${better(ev, date)}。` : said && !/^(qiuyi|yanke|manyue|bairi)$/.test(ev) ? '点开看几点合适、要留意什么。' : '点开看这一天的黄历。';
  return { title: `${dateLabel(date)}${name}${tier ? `：${tier}` : ''}`, desc: `${facts}。${tail}`, tier };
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

/** 人点开：参数（? 和 # 后面的）原样接到 App 地址的 # 后面。没有脚本时给一个链接。 */
function landing(title: string, desc: string, own: string, path: string, hant: boolean, image: string): string {
  const to = `${APP}${path}`;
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
  location.replace(location.pathname.replace(/\\/s\\/.*$/, '/') + ${JSON.stringify(path)} + (q.length ? '&' + q.join('&') : '') + (h ? '&' + h : ''));
})();
</script>
<style>body{margin:0;padding:48px 24px;background:#f8f5ec;color:#211f1a;font:17px/1.7 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}@media (prefers-color-scheme:dark){body{background:#171f1d;color:#f1ebdd}}h1{font-size:22px}a{color:inherit}</style>
</head>
<body><h1>${esc(title)}</h1><p>${esc(desc)}</p><p><a href="${esc(to)}">打开问卦•黄历 ›</a></p></body>
</html>
`;
}
