/**
 * 按事看吉日专题页（官网 wengualabs.com/huangli/zeri/…，2026-12-14 创始人「开始好好做」：搜索来的人先看到干货）。
 * 只给免费那一层：每月最好的一天、好日子几天、最近的周末好日子、今天宜不宜——与 App 免费预告同一个函数（teaserOf、oftenOf），
 * 规则一改这里跟着变；理由、出处、其余候选与推荐时辰留给会员（照现行免费规则，创始人可再定放多少）。
 * 按北京时间、不看「我家」；页面上不出现规则集名称、版本号等内部字样（CLAUDE.md 第四节）。
 * 繁体：同一页 ?lang=zh-Hant，整页逐字转（toFanFor，App 繁体同一份字表），两版互标 hreflang。
 */
import { BOOKS_N, EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, PICK_COUNT, URGENT_SANG, showLabel, tierOf, type EventId, type ZongTier } from '../src/domain/almanacShared';
import { EVENT_PLAIN } from '../src/domain/eventPlain';
import { toFanFor } from '../src/domain/fanti';
import { oftenOf, teaserOf } from './almanac';
import { qingSay } from '../src/domain/decisive';
import { PRICE_SHORT } from '../src/domain/products';
import { ALIAS, EVENT_TERMS } from '../src/domain/eventSearch';
import { lateSay } from '../src/domain/rank';
import { rowCard } from '../src/domain/pickCard';
import { goAnyway } from '../src/domain/calendarShare';
import { MONTH_TOPICS, SEASON, afterYear, aheadLines, jizaoCard, judged, leadOf, monthGrid, monthOnly, monthPage, monthWindow, nearestGood, offHead, officeFirst, onlySay, qingNote, seasonPage, soonDay, springLine, weddingCard, yearCard, type SeasonId } from './zeriMonth';

const SITE = 'https://wengualabs.com';
export const BASE = '/huangli/zeri';
export const APP = '/huangli/app/';
const SHOWN = EVENT_LIST.filter((e) => !HIDDEN_EVENTS.includes(e.id));
const KID = new Set<EventId>(['manyue', 'bairi', 'titai']);
const WEEK = '日一二三四五六';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const labelOf = (e: EventId) => showLabel(EVENT_LIST.find((x) => x.id === e)!.label);
/** 句子里的事名：满月酒、百日宴前加「办」，和 App 选日子一致。 */
const doLabel = (e: EventId) => (e === 'manyue' ? '办满月酒' : e === 'bairi' ? '办百日宴' : labelOf(e));
export const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
export const wk = (d: string) => `周${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
export const ym = (m: string) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`;
export const nextMonth = (m: string) => {
  const [y, n] = m.split('-').map(Number);
  return n === 12 ? `${y + 1}-01` : `${y}-${String(n + 1).padStart(2, '0')}`;
};
/** 北京时间的今天（择日按北京时间，TIME_BASIS）。 */
export const beijingToday = (now: Date) => new Date(now.getTime() + 8 * 3600e3).toISOString().slice(0, 10);
const tierCls = (t: ZongTier) => (t === '上吉' || t === '次吉' ? 'ji' : t === '平' ? 'ping' : 'xiong');
export const seal = (t: ZongTier) => `<b class="seal ${tierCls(t)}">${t}</b>`;
/** 段尾不留单字（同 App 的 tidy）：每段、每项、每个链接最后四个字连在一起不拆行；最后一个短句、末尾引号里的事项名不长的整个不拆（不出「请师｜傅看方位」「请选「签｜约交易」」）；先跑 320、375 宽全页扫过。 */
// 目录按钮、等级图例本身不换行。不要把最后四个字包成独立的 flex 子项。
const tails = (html: string) => html.replace(/<nav class="jump"[^>]*>.*?<\/nav>|<p class="legend">.*?<\/p>|((?<=[，。；：？！）])[^<>，。；：？！]{5,10}|「[^<>「」]{2,6}」[）。]?|[^<>]{4})(<\/(?:p|li|a|span)>)/g,
  (m, t: string | undefined, end: string) => (t && /[一-鿿]/.test(t) ? `<span class="nw">${t}</span>${end}` : m));
export const pickUrl = (e: EventId, m?: string) => `${APP}#/pick?e=${e}${m ? `&m=${m}` : ''}`;

export type TopicPreview = {
  day: { tier: ZongTier; none?: true };
  months: ReturnType<typeof teaserOf>[];
};
export const topicEvents = SHOWN.map(e => e.id).filter(id => id !== 'jiaqu');
/** to：按月页过期、提车不带月份时转去哪里（301、302）。 */
export type ZeriPage = { status: number; html: string; to?: string };

/** 路径是 /zeri、/zeri/、/zeri/<事>、/zeri/<事>/2027-05、/zeri/kaigong、/zeri/chunjie-chuxing（Worker 去掉了 /huangli 前缀）；/zeri/sitemap.xml 另回 XML。 */
export function zeriPage(path: string, hant: boolean, now = new Date(), preview?: TopicPreview): ZeriPage {
  const id = path.replace(/^\/zeri\/?/, '').replace(/\/$/, '');
  const today = beijingToday(now);
  if (!id) return { status: 200, html: page(indexBody(), indexMeta(), '', hant) };
  const lang = hant ? '?lang=zh-Hant' : '';
  if (Object.hasOwn(SEASON, id)) return guard(SEASON[id as SeasonId], `${BASE}/${id}`, id === 'kaigong' ? 'kaiye' : 'chuxing', hant, () => seasonPage(id as SeasonId, today));
  const [slug, month, more] = id.split('/');
  const topic = more === undefined ? MONTH_TOPICS.find((t) => t.slug === slug) : undefined;
  if (topic && (month !== undefined || monthOnly(topic))) {
    if (month === undefined) return { status: 302, html: '', to: `${BASE}/${slug}/${today.slice(0, 7)}${lang}` };
    if (monthWindow(today).includes(month)) return guard(`${ym(month)}${topic.name}吉日`, `${BASE}/${id}`, topic.ev, hant, () => monthPage(topic, month, today));
    // 过去的月份转到这件事现在的页面，搜索里留着的旧网址不落空
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month < today) return { status: 301, html: '', to: `${BASE}/${monthOnly(topic) ? `${slug}/${today.slice(0, 7)}` : slug}${lang}` };
  }
  const ev = SHOWN.find((e) => e.id === id)?.id;
  if (!ev) return { status: 404, html: page(notFoundBody(), { title: '没有这件事 · 问卦•黄历', desc: '这件事不在选日子的列表里。', canon: `${BASE}/` }, '', hant, true) };
  return guard(labelOf(ev), `${BASE}/${ev}`, ev, hant, () => eventPage(ev, today, preview));
}
function guard(name0: string, url: string, ev: EventId, hant: boolean, render: () => { body: string; meta: Meta }): ZeriPage {
  try {
    const { body, meta } = render();
    return { status: 200, html: page(body, meta, ev, hant) };
  } catch (error) {
    console.error('zeri render failed', url, error);
    const name = esc(name0);
    const body = `<h1>${name}</h1><section class="card"><p>暂时没能算出这几个月的日子，请稍后重试。</p><p><a class="btn" href="${url}">重试</a></p><p><a href="${pickUrl(ev)}">进入黄历查看${name}的日子 ›</a></p></section>`;
    return { status: 503, html: page(body, { title: `${name} · 问卦•黄历`, desc: '暂时无法计算', canon: url }, ev, hant, true) };
  }
}

export function zeriSitemap(now = new Date()): string {
  const months = monthWindow(beijingToday(now));
  const urls = [`${BASE}/`, ...SHOWN.map((e) => `${BASE}/${e.id}`), ...MONTH_TOPICS.flatMap((t) => months.map((m) => `${BASE}/${t.slug}/${m}`)), ...Object.keys(SEASON).map((s) => `${BASE}/${s}`), '/huangli/app/gengxin'];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map((u) => `<url><loc>${SITE}${u}</loc>${alt(u).map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${h}"/>`).join('')}</url>`)
    .join('\n')}\n</urlset>\n`;
}
const alt = (u: string): [string, string][] => [['zh-Hans', u], ['zh-Hant', `${u}?lang=zh-Hant`], ['x-default', u]];

export type Meta = { title: string; desc: string; canon: string };

function eventPage(ev: EventId, today: string, preview?: TopicPreview): { body: string; meta: Meta } {
  const name = labelOf(ev);
  const doing = doLabel(ev);
  const months = [today.slice(0, 7), nextMonth(today.slice(0, 7)), nextMonth(nextMonth(today.slice(0, 7)))];
  const couple = ev === 'jiaqu';
  const sang = URGENT_SANG.has(ev);
  let desc = `${name}挑日子：${BOOKS_N}择日古书合看，免费看每月最好的一天。`;
  const parts: string[] = [];
  let previews: TopicPreview['months'] = [];
  if (couple) {
    // 第十轮获客调研 5：打开先有日期，再让人选生肖。一个月要比十二个生肖，约一秒，这页只列两个月，往后的在「按月看」
    months.slice(0, 2).forEach((m, i) => parts.push(weddingCard(m, i === 0 ? today : null, undefined, `${ym(m)}先看这天`).replace(/<\/section>$/, `<p class="more"><a href="${BASE}/jiaqu/${m}">${ym(m)}，十二个生肖各看哪天 ›</a></p></section>`)));
    parts.push(`<section class="card"><h2>选上两人的生肖，看得更准</h2><p>上面是不分生肖先给的日子。选上两位新人的生肖，就能避开冲到新娘或新郎的日子；只知道一方也能先看。</p><p><a class="btn" href="${pickUrl(ev)}">选生肖，看婚嫁好日子 ›</a></p></section>`);
    desc = `结婚挑日子：先看这个月和下个月哪天适合的生肖最多，再选两人生肖看每月最好的一天，免费。${BOOKS_N}择日古书一起看，每天写明理由。`;
  } else {
    if (ev === 'jizao') parts.push(jizaoCard(today));
    const t = preview?.day ?? oftenOf(today, 1, [{ e: ev }]).days[0]?.tiers[0];
    if (t) {
      const good = !t.none && (t.tier === '上吉' || t.tier === '次吉');
      const say = t.none ? `这天没有合适的时辰，${doing}请另挑日子` : good ? `宜${doing}` : t.tier === '平' ? `可以${doing}，也可以看看下面的候选日` : `不宜${doing}，请另挑日子`;
      parts.push(`<p class="today">今天（${md(today)}，${wk(today)}）${seal(t.none ? '平' : t.tier)}<span>${say}。</span></p>`);
    }
    previews = preview?.months ?? months.map((m, i) => teaserOf(m, ev, undefined, i === 0 ? today : null, undefined, undefined, false, today, undefined, 'month'));
    // 逢清明的（开业、搬家等），和选日子同一句，另给介意的人一天（第十轮 p34-N1、p34-5）
    const qing = (b: { date: string; qm?: string }) => (b.qm === undefined ? '' : `<p class="note">${qingSay(b.qm, b.date.slice(0, 4))}。</p>`);
    months.forEach((m, i) => {
      const r = previews[i];
      const head = `<h2>${ym(m)}${i === 0 ? '<small>（今天起）</small>' : ''}</h2>`;
      const lines: string[] = [];
      if (r.top || r.flat) lines.push(`<p>${r.top ? `好日子 <b>${r.top}</b> 天` : '没有好日子'}${r.flat ? `，<span class="nw">另有 ${r.flat} 天可以考虑。</span>` : '。'}</p>`);
      const lead0 = leadOf<{ date: string; tier: ZongTier; late?: string }>(ev, r), off = officeFirst(ev, m, i === 0 ? today : null, (lead0 ?? r.best)?.date);
      const offLine = off ? `<p${r.best ? ' class="best"' : ''}>要上班日办的，最${off.date.startsWith(m) ? '好' : '近'}的是：<span class="nw"><b class="d">${off.date.slice(0, 4) === m.slice(0, 4) ? '' : `${off.date.slice(0, 4)}年`}${md(off.date)}（${wk(off.date)}）</b>${seal(off.tier)}</span>${onlySay(off.late ?? '')}</p>` : '';
      // 和 App 结论卡同序：等级最高里最早的那天、没有好日子时往后最近的（D-0038 第五节），再上班日，再这个月最好的；考试还是先给上班日
      const card = rowCard(ev), lead = lead0 && lead0.date !== r.best?.date ? lead0 : undefined, best: string[] = [];
      const leadLine = lead ? `<p class="best">${off ? offHead(lead.date) : ''}${Number(m.slice(5))}月${afterYear(r.spring, lead.date)}最早的${lead.tier}日子：<span class="nw"><b class="d">${md(lead.date)}（${wk(lead.date)}）</b>${seal(lead.tier)}</span>${onlySay(lead.late ?? lateSay(judged(ev, lead.date), ev))}</p>` : '';
      let far: ReturnType<typeof nearestGood>, farLine = '';
      if (!sang && !r.top) {
        far = nearestGood(ev, i === 0 ? today : `${m}-01`, (x) => previews[months.indexOf(x)]);
        // 往后一年也没有上吉、次吉的，本月已有「平」就不必再给一个「平」
        if (far && !(tierOf(far) === '平' && r.best)) farLine = aheadLines(ev, m, `<p>往后最近的${far.word}：<span class="nw"><b class="d">${far.date.slice(0, 4) === m.slice(0, 4) ? '' : `${far.date.slice(0, 4)}年`}${md(far.date)}（${wk(far.date)}）</b>${seal(tierOf(far))}</span>${onlySay(lateSay(far, ev))}</p>${qingNote(ev, far)}`);
      }
      if (r.best) {
        const at = `${md(r.best.date)}（${wk(r.best.date)}）`;
        const only = r.best.late ?? '';
        const ties = r.best.ties > 1 ? `<small>同样好的还有 ${r.best.ties - 1} 天</small>` : '';
        best.push(`<p class="best">${off && (!card || (!lead && r.top)) ? offHead(r.best.date) : ''}${sang ? '可优先考虑' : r.best.tier === '平' ? '可以考虑的一天' : '最好的一天'}：<span class="nw"><b class="d">${at}</b>${seal(r.best.tier)}</span>${onlySay(only)}${ties}</p>`);
        best.push(qing(r.best));
        // 丧事按离今天近的排（App 同）；更早的几天也能用，但有俗忌或冲过世的人，写明为什么排后
        if (r.best.before?.length) best.push(`<p class="note">更早还有能用的日子，因为有讲究排在后面：${r.best.before.map((b) => `<span class="nw">${md(b.date)}</span>，${esc(b.why)}`).join('；')}。</p>`);
        if (r.best.wg?.length) best.push(`<p class="note">这一天逢${r.best.wg.join('、')}，出门回程的事另挑日子更稳妥。</p>`);
        best.push(springLine(r.spring));
        if (r.weekend) best.push(`<p>最近的周末${/吉/.test(r.weekend.tier) ? '好日子' : '能办的日子'}：<span class="nw"><b class="d">${md(r.weekend.date)}（${wk(r.weekend.date)}）</b>${seal(r.weekend.tier)}</span>${onlySay(oftenOf(r.weekend.date, 1, [{ e: ev }]).days[0]?.tiers[0]?.only)}</p>`);
        if (i === 0) desc = `${ym(m)}宜${doing}的${r.best.tier === '平' ? '可考虑日子' : '最好一天'}是${md(r.best.date)}（${r.best.tier}${only ? `，${only}` : ''}）${r.best.qm === undefined ? '' : '，这天是清明'}${r.top ? `，好日子 ${r.top} 天` : ''}。${BOOKS_N}择日古书合看，免费看每月最好的一天。`;
      } else {
        best.push(`<p>这个月没有宜${doing}的日子。</p>`);
      }
      const soon = i === 0 ? soonDay(ev, today, far) : undefined;
      if (soon) lines.push(`<p class="best">最近能办的一天：<span class="nw"><b class="d">${md(soon)}（${wk(soon)}）</b>${seal('平')}</span>${onlySay(lateSay(judged(ev, soon), ev))}</p>`, farLine, offLine, ...(r.best?.date === soon ? best.slice(1) : best));
      else lines.push(...(!card || !r.best ? [r.best ? offLine : '', ...best, farLine, r.best ? '' : offLine] : lead || !r.top ? [leadLine, farLine, offLine, ...best] : [...best, offLine]));
      const sangHere = sang ? (r.sang ?? []).filter((d) => d.startsWith(m)) : [];
      // 只有上面那一天时不再重复列
      if (sangHere.length && !(sangHere.length === 1 && sangHere[0] === r.best?.date)) lines.push(`<p>这个月能用的日子：${sangHere.map((d) => `<span class="nw">${md(d)}（${wk(d)}）</span>`).join('、')}。</p>`);
      // 这个月一天都没有的，直接去最近那天（p34-N6：原来还叫人去看「全部候选日」）
      lines.push(`<p class="more">${!r.best && far ? `<a href="${pickUrl(ev, far.date.slice(0, 7))}&d=${far.date}">看${md(far.date)}这天为什么 ›</a>` : `<a href="${pickUrl(ev, m)}">看${ym(m)}${r.best ? '全部候选日和理由' : '每天的宜忌'} ›</a>`}</p>`);
      parts.push(`<section class="card month">${head}${lines.join('')}</section>`);
    });
  }
  const kid = KID.has(ev) ? '<li>宝宝的事要看宝宝的出生年。这里没填生日；到黄历里填上宝宝生日，结果更准。</li>' : '';
  const sangLi = sang ? '<li>丧事不宜久等，能用的日子按离今天近的排在前面。</li>' : '';
  const monthly = MONTH_TOPICS.find((t) => t.slug === ev);
  const group = EVENT_GROUPS.find((g) => g.label !== '常用' && g.ids.includes(ev));
  const sibs = (group?.ids ?? []).filter((x) => x !== ev && !HIDDEN_EVENTS.includes(x));
  const body = `<nav class="crumb" aria-label="位置"><a href="/huangli/">问卦•黄历</a> › <a href="${BASE}/">按事看吉日</a> › <span>${esc(name)}</span></nav>
<h1>${esc(name)}<span class="sub">哪天是好日子</span></h1>
<p class="lead">${esc(EVENT_PLAIN[ev])}。${monthly && !couple ? `<a class="nw" href="#year">全年一览 ›</a>` : ''}</p>
${ev === 'kaoshi' || ev === 'qiuyi' ? `<p class="lead"><b>${goAnyway(ev)}。</b>${ev === 'kaoshi' ? '能自己约日子的（驾考、机考）' : '不急、能自己定日子的'}，再看下面。</p>` : ''/* 和 App 同一句（D-0042 L01-6） */}
${couple ? '' : LEGEND}
${parts.join('\n')}
<section class="plain">
<h2>这些日子怎么挑出来的</h2>
<ul>
<li>《玉匣记》《协纪辨方书》等${BOOKS_N}择日古书逐日合看：说宜的越多、说忌的越少，等级越高；《剋择讲义》专查忌日。<a class="nw" href="/huangli/#method">详细说明 ›</a></li>
<li>这里按北京时间，没有看我家的情况。在黄历里填上家人出生年、房子朝向，同一天的等级可能不同。</li>${kid}${sangLi}
</ul>
</section>
${!monthly ? '' : couple ? `<section class="plain"><h2>按月看${monthly.name}吉日</h2>${monthGrid(monthly.slug, monthWindow(today))}<p>只是去领证的，<a href="${BASE}/lingzheng">看领证的日子，只列工作日 ›</a></p></section>` : yearCard(monthly, today, Object.fromEntries(months.map((m, i) => [m, previews[i]])))}
${ctaCard(pickUrl(ev), `打开黄历，挑${esc(name)}的日子`)}
${sibs.length ? `<section class="plain"><h2>${esc(group!.label)}类的其他事</h2><ul class="links">${sibs.map((x) => `<li><a href="${BASE}/${x}">${esc(labelOf(x))}</a></li>`).join('')}</ul><p><a href="${BASE}/">全部 ${PICK_COUNT} 件事 ›</a></p></section>` : ''}`;
  const span = `${ym(months[0])}到${months[2].slice(0, 4) === months[0].slice(0, 4) ? `${Number(months[2].slice(5))}月` : ym(months[2])}`;
  return { body, meta: { title: couple ? `结婚吉日怎么挑：按两人生肖看好日子 · 问卦•黄历` : `${name}吉日：${span}哪天好 · 问卦•黄历`, desc, canon: `${BASE}/${ev}` } };
}

/** 免费、会员各看什么（D-0038 第 2 条：最好那天每部书怎么说免费给）；专题页、按月页同一张。 */
export const ctaCard = (href: string, label: string) => `<section class="card cta">
<h2>想看得更细？</h2>
<p><b>免费</b>：每个月最好的一天和每部书怎么说、最近的周末好日子、每天的宜忌。没有广告，不用登录。</p><p><b>会员</b>：全部候选日和逐日依据；按家人出生年和房子朝向再筛，推荐几点办。</p>
<p class="price">会员 ${PRICE_SHORT}；符合条件的账号可先免费试用 7 天。<a class="nw" href="/huangli/#price">价格说明 ›</a></p>
<p><a class="btn" href="${href}">${label} ›</a></p>
</section>`;

function indexMeta(): Meta {
  return { title: `按事看吉日：${PICK_COUNT} 件事哪天好 · 问卦•黄历`, desc: `结婚、搬家、开业、安葬等 ${PICK_COUNT} 件事，${BOOKS_N}择日古书合看，免费看每月最好的一天。`, canon: `${BASE}/` };
}
function indexBody(): string {
  const gs = EVENT_GROUPS.filter((g) => g.label !== '常用');
  const jump = `<nav class="jump" aria-label="按类别跳转">${gs.map((g, i) => `<a href="#g${i}">${esc(g.label)}</a>`).join('')}</nav>`;
  const groups = gs.map((g, i) => {
    const ids = g.ids.filter((x) => !HIDDEN_EVENTS.includes(x));
    // 城里人少用的几类先收起（r38-9：打开一长条「定磉立柱础」）；搜到、点类别时打开
    return `<details class="plain grp" id="g${i}"${COLD.test(g.label) ? '' : ' open'}><summary><h2>${esc(g.label)}</h2><small>${ids.length} 件</small></summary><ul class="events">${ids.map((x) => `<li data-k="${esc(wordsOf(x))}"><a href="${BASE}/${x}"><b class="nm">${esc(labelOf(x))}</b><span class="desc">${x === 'jiaqu' ? '办婚礼或迎亲；只领证的，点上面「领证，按月看」' : esc(EVENT_PLAIN[x])}</span></a></li>`).join('')}</ul></details>`;
  });
  return `<nav class="crumb" aria-label="位置"><a href="/huangli/">问卦•黄历</a> › <span>按事看吉日</span></nav>
<h1>按事看吉日<span class="sub">${PICK_COUNT} 件事，各自哪天好</span></h1>
<p class="lead">选一件要办的事，看最近三个月里每个月最好的一天，免费。</p>
<form class="find" role="search" hidden><input type="search" name="q" placeholder="搜一件事，如提车、乔迁、面试" aria-label="搜一件事" autocomplete="off" enterkeyhint="search"><p role="status"></p></form>
${indexSeason()}
${jump}
${groups.join('\n')}
<script>${FIND}</script>`;
}
const COLD = /营造工序|修坟寿材|农事|畜牧/;
/** 搜索认的现代说法：和选日子的搜索同一份对照表（乔迁、提车、面试……）。 */
const wordsOf = (id: EventId) => [...new Set([...(EVENT_TERMS[id] ?? []), ...ALIAS.filter((a) => a.to.includes(id)).flatMap((a) => a.words)])].join(' ');
/** 目录页的搜索与开合（r33-9）：只在本页筛，不发给服务器；没有脚本时不显示搜索框。 */
const FIND = `(function(){var f=document.querySelector('.find'),q=f.q,o=f.querySelector('p'),g=[].slice.call(document.querySelectorAll('.grp')),was=g.map(function(d){return d.open}),rest=document.querySelectorAll('.jump,.season');f.hidden=false;
function run(){var v=q.value.trim().toLowerCase(),n=0;rest.forEach(function(x){x.hidden=!!v});g.forEach(function(d,i){var c=0;d.querySelectorAll('li').forEach(function(l){var t=l.textContent.toLowerCase(),k=l.dataset.k.toLowerCase().split(' '),hit=!v||t.indexOf(v)>=0||k.some(function(w){return w&&(w.indexOf(v)>=0||(w.length>1&&v.indexOf(w)>=0))});l.hidden=!hit;c+=hit});d.hidden=!c;d.open=v?!!c:was[i];n+=c});o.textContent=!v?'':n?'找到 '+n+' 件':'没找到，换个说法试试，或打开黄历里的搜索'}
q.addEventListener('input',run);f.addEventListener('submit',function(e){e.preventDefault()});document.querySelectorAll('.jump a').forEach(function(a){a.addEventListener('click',function(){document.querySelector(a.hash).open=true})});if(q.value)run()})()`;
/** 目录页最上面：按月看的几件事和应季两页。 */
const indexSeason = () => `<section class="plain season"><h2>应季和按月看</h2><ul class="links">${Object.entries(SEASON).map(([s, l]) => `<li><a href="${BASE}/${s}">${l}</a></li>`).join('')}${MONTH_TOPICS.map((t) => `<li><a href="${BASE}/${t.slug}/${nextMonth(beijingToday(new Date()).slice(0, 7))}">${t.name}，按月看</a></li>`).join('')}</ul></section>`;
function notFoundBody(): string {
  return `<h1>没有这件事</h1><p class="lead">这件事不在选日子的列表里。</p><p><a class="btn" href="${BASE}/">看全部 ${PICK_COUNT} 件事 ›</a></p>`;
}

export function page(body: string, meta: Meta, ev: string, hant: boolean, noindex = false): string {
  const self = meta.canon;
  const switchTo = hant ? `<a class="lang" href="${self}" lang="zh-CN">简体</a>` : `<a class="lang" href="${self}?lang=zh-Hant" lang="zh-Hant">繁體</a>`;
  // 繁体页里的站内链接（专题页、介绍页）带上 ?lang=zh-Hant，点过去还是繁体
  const keep = (s: string) => (hant ? s.replace(/href="(\/huangli\/(?:zeri\/[^"?#]*|app\/gengxin)?)(#[^"]*)?"/g, (_, u: string, h = '') => `href="${u}?lang=zh-Hant${h}"`) : s);
  const html = `<!doctype html>
<html lang="${hant ? 'zh-Hant' : 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(meta.title)}</title>
<meta name="description" content="${esc(meta.desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${self}${hant ? '?lang=zh-Hant' : ''}">
${alt(self).map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${SITE}${h}">`).join('\n')}`}
<link rel="icon" href="/huangli/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/huangli/img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wengua Labs">
<meta property="og:title" content="${esc(meta.title)}">
<meta property="og:description" content="${esc(meta.desc)}">
<meta property="og:url" content="${SITE}${self}${hant ? '?lang=zh-Hant' : ''}">
<meta property="og:image" content="${SITE}/huangli/img/og.png">
<meta name="theme-color" content="#1d2c28" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1d2c28" media="(prefers-color-scheme: dark)">
<style>${CSS}</style>
<style id="night" media="(prefers-color-scheme: dark)">:root{--xuan:#171f1d;--card:#232e29;--mo:#f1ebdd;--mo-2:#d9d1c0;--mo-3:#bbb3a2;--rule:rgba(237,227,200,.14);--ji:#83cda1;--xiong:#ff9181;--jin:#c9a86a;--zhu:#f1ebdd;--on:#171f1d}</style>
<script>try{var t=localStorage.getItem('wengua.web.theme');if(t==='dark'||t==='light')document.getElementById('night').media=t==='dark'?'all':'not all'}catch(e){}</script>
</head>
<body>
<header class="sn"><div class="in">
${keep('<a class="brand" href="/huangli/">问卦•黄历</a>')}
@@SWITCH@@
<a class="go" href="${ev ? pickUrl(ev as EventId) : APP}">打开黄历</a>
</div></header>
<main>
${keep(tails(body))}
</main>
<footer><div class="in">
<p>问卦•黄历由 Wengua Labs 出品。传统择日是民俗文化，仅供参考。</p>
<p>${keep(`<a href="/huangli/">产品介绍</a> · <a href="${BASE}/">按事看吉日</a> · <a href="/huangli/app/gengxin">更新记录</a>`)} · <a href="/support#almanac">帮助</a> · <a href="/privacy">隐私</a> · <a href="/terms">条款</a></p>
</div></footer>
<script async src="/huangli/app/pick-intent.js"></script>
</body>
</html>
`;
  // 切换链接的「简体」「繁體」各用自己的字，不跟着转
  return (hant ? toFanFor('')(html) : html).replace('@@SWITCH@@', switchTo);
}

/** 等级怎么读：页面上第一次出现印章前先说清。 */
export const LEGEND = `<p class="legend"><span>${seal('上吉')}${seal('次吉')}好日子</span><span>${seal('平')}可以考虑</span><span>${seal('凶')}${seal('大凶')}避开</span></p>`;

// 配色、字体照官网介绍页（site/huangli/index.html）：墨绿顶栏、米白底，绿只给吉、红只给凶；跟随系统深浅色。
const CSS = `
@font-face{font-family:'WenguaSerifHeading';src:url('/huangli/app/assets/topic-510ee898.woff2') format('woff2'),url('/fonts/wengua-serif-heading.woff2') format('woff2');font-weight:600;font-display:optional}
@font-face{font-family:'WenguaDot';src:url('/huangli/app/intro/dot-e3b7af52bf.woff2') format('woff2');font-weight:100 900;font-display:swap;unicode-range:U+2022}
:root{--xuan:#f8f5ec;--card:#fffdf7;--mo:#211f1a;--mo-2:#4a453c;--mo-3:#665f52;--rule:rgba(31,28,23,.12);--ji:#226243;--xiong:#9e382c;--jin:#805713;--zhu:#1d2c28;--on:#f8f5ec;--lu:#1d2c28;--ya:#f1ebdd;
--song:'WenguaDot','WenguaSerifHeading','Noto Serif SC','Songti SC','Source Han Serif SC','STSong',serif;--body:'WenguaSerif','Noto Serif SC','Songti SC','Source Han Serif SC','STSong',serif;
--sans:'WenguaDot',-apple-system,BlinkMacSystemFont,'PingFang SC','Noto Sans SC','Segoe UI','Microsoft YaHei',sans-serif}
:root:lang(zh-Hant){--song:'WenguaDot','Noto Serif TC','Songti TC','Source Han Serif TC','PMingLiU',serif;--body:'Noto Serif TC','Songti TC','Source Han Serif TC','PMingLiU',serif;--sans:'WenguaDot',-apple-system,BlinkMacSystemFont,'PingFang TC','Noto Sans TC','Segoe UI','Microsoft JhengHei',sans-serif}
*{box-sizing:border-box}
body{margin:0;background:var(--xuan);color:var(--mo);font:16px/1.75 var(--sans);-webkit-text-size-adjust:100%}
a{color:inherit;text-underline-offset:3px}
a:focus-visible{outline:2px solid var(--jin);outline-offset:2px;border-radius:4px}
.in,main{max-width:720px;margin:0 auto;padding:0 16px}
.sn{position:sticky;top:0;background:var(--lu);color:var(--ya);z-index:1}
.sn .in{display:flex;align-items:center;gap:12px;min-height:56px;padding-top:env(safe-area-inset-top,0px)}
.brand{font:600 18px/1 var(--song);text-decoration:none;margin-right:auto}
.lang{font-size:15px;min-height:44px;display:inline-flex;align-items:center;padding:0 6px;justify-content:center;min-width:44px}
.go{background:var(--ya);color:var(--lu);text-decoration:none;border-radius:10px;padding:0 14px;min-height:44px;display:inline-flex;align-items:center;font-size:15px}
.crumb{font-size:14px;color:var(--mo-3);margin:20px 0 8px}
.crumb a{color:var(--mo-2)}
h1{font:600 30px/1.3 var(--song);margin:0 0 8px}
h1 .sub{display:block;font-size:20px;color:var(--mo-2);margin-top:4px}
.lead{color:var(--mo-2);margin:0 0 20px;font-size:17px}
h2{font:600 20px/1.4 var(--song);margin:0 0 10px}
h2 small{font:400 14px var(--sans);color:var(--mo-3);margin-left:6px}
.card{background:var(--card);border:1px solid var(--rule);border-radius:16px;padding:18px 18px 8px;margin:0 0 14px}
.card p{margin:0 0 10px}
.today{background:var(--card);border:1px solid var(--rule);border-radius:12px;padding:12px 16px;margin:0 0 16px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.seal{display:inline-block;font:600 14px/1 var(--sans);padding:5px 8px;border-radius:6px;margin:0 6px;vertical-align:2px}
.seal.ji{color:var(--ji);background:color-mix(in srgb,var(--ji) 12%,transparent)}
.seal.xiong{color:var(--xiong);background:color-mix(in srgb,var(--xiong) 12%,transparent)}
.seal.ping{color:var(--mo-2);background:color-mix(in srgb,var(--mo) 8%,transparent)}
.today .seal{margin:0}
.legend{display:flex;flex-wrap:wrap;gap:6px 18px;margin:-8px 0 18px;font-size:14px;color:var(--mo-2)}
.legend span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.legend .seal{margin:0;padding:4px 6px;font-size:13px}
.jump{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}
.jump a{display:inline-flex;white-space:nowrap;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--rule);border-radius:10px;background:var(--card);text-decoration:none;font-size:15px}
.jump a:hover{border-color:var(--mo-3)}
h1{text-wrap:balance}
h1+.legend,h1+.card{margin-top:14px}
h3{font:600 17px/1.5 var(--song);margin:20px 0 6px}
blockquote{margin:0;padding:14px 16px;background:var(--card);border:1px solid var(--rule);border-radius:12px}
.card ul{margin:0 0 10px;padding-left:1.2em}
.card li{margin:0 0 6px}
.logos{display:flex;align-items:center;gap:16px}
.logos img{border-radius:20px}
.logos a{display:inline-block;padding:9px 0}
.shots{list-style:none;padding:0!important;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
.shots img{width:100%;height:auto;border:1px solid var(--rule);border-radius:16px;display:block}
.shots p{font-size:14px;color:var(--mo-2);margin:6px 0}
html{scroll-padding-top:calc(64px + env(safe-area-inset-top,0px))}
.nw{white-space:nowrap}
.best .d,.card .d{font:600 18px var(--song)}
.best small{display:block;font-size:14px;color:var(--mo-3)}
.note{font-size:15px;color:var(--jin)}
.only{display:block;font-size:15px;font-weight:600;color:var(--jin)}
.months{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))}
.months :is(a,span[aria-current]){display:block;padding-inline:2px;text-align:center;white-space:nowrap}
.ylist{list-style:none;padding:0!important}
.card .ylist li{margin:0;border-top:1px solid var(--rule)}
.ylist a{display:grid;grid-template-columns:3em minmax(0,1fr) auto;gap:8px;align-items:center;min-height:44px;padding:4px 0;text-decoration:none}
.ylist .yd{font:600 17px/1.4 var(--song)}
.ylist .flat{font-weight:400;color:var(--mo-2)}
.ylist small{display:block;font:14px/1.4 var(--sans);color:var(--jin)}
.ylist .seal{margin:0}
.src{font-size:13px;color:var(--mo-3)}
.find input{width:100%;min-height:48px;padding:0 14px;font:16px var(--sans);color:var(--mo);background:var(--card);border:1px solid var(--mo-3);border-radius:10px}
.find p{margin:6px 0 0;min-height:1.75em;font-size:15px;color:var(--mo-2)}
.grp summary{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;list-style:none}
.grp summary::-webkit-details-marker{display:none}
.grp summary h2{margin:0}
.grp summary small{color:var(--mo-3)}
.grp summary::after{content:'+';margin-left:auto;font:22px/1 var(--sans);color:var(--mo-3)}
.grp[open] summary::after{content:'−'}
[hidden]{display:none!important}
.books{font-size:15px;color:var(--mo-2)}
.card .d.big{font-size:min(26px,7.4vw)}
.pager{display:flex;justify-content:space-between;margin:0 0 8px}
.pager a{display:inline-flex;align-items:center;min-height:44px}
.links [aria-current]{display:inline-block;padding:10px 14px;line-height:22px;border:1px solid var(--mo-3);border-radius:10px;font-weight:600}
.rows{list-style:none;padding:0!important;margin:12px 0 0!important}
.rows .at{font-weight:600}.rows .at small{font-weight:400}
.card .rows li{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 14px;padding:8px 0;align-items:center;min-height:52px;margin:0;border-top:1px solid var(--rule)}
.rows small{display:block;color:var(--mo-3)}
.rows .seal{margin:0}
.rows a{display:inline-flex;align-items:center;min-height:44px}
.more a{display:inline-block;padding:10px 0;font-weight:600}
.card p.more{margin:0}
.plain{margin:28px 0}
.plain ul{padding-left:1.2em;margin:0}
.plain li{margin:0 0 8px}
.links{list-style:none;padding:0!important;display:flex;flex-wrap:wrap;gap:8px}
.links a{display:inline-block;padding:10px 14px;line-height:22px;border:1px solid var(--rule);border-radius:10px;text-decoration:none;background:var(--card)}
/* 目录：一行一件事，名字一栏对齐，整行可点 */
.events .seal{margin:0 0 0 4px}
.events{list-style:none;padding:0!important;margin:0;border-top:1px solid var(--rule)}
.plain .events li{margin:0}
.events a{display:grid;grid-template-columns:8em minmax(0,1fr) auto;gap:2px 16px;align-items:baseline;padding:12px 4px;border-bottom:1px solid var(--rule);text-decoration:none}
.events a::after{content:'›';color:var(--mo-3)}
.events .nm{font:600 17px/1.5 var(--song);text-wrap:balance}
.events .desc{color:var(--mo-3);font-size:15px;line-height:1.6}
.events a:hover{background:var(--card)}
.events a:hover .nm{text-decoration:underline}
@media (max-width:519px){.events a{grid-template-columns:minmax(0,1fr) auto}.events .desc{grid-column:1}.events a::after{grid-column:2;grid-row:1/3;align-self:center}}
.cta{margin-top:24px}
.price{font-size:15px;color:var(--mo-2)}
.btn{display:inline-block;padding:12px 18px;line-height:24px;border-radius:10px;background:var(--zhu);color:var(--on);text-decoration:none;font-weight:600}
footer{border-top:1px solid var(--rule);margin-top:40px;padding:20px 0 40px;font-size:14px;color:var(--mo-3)}
footer p{margin:0 0 6px}
footer a,.crumb a{display:inline-block;line-height:44px}
footer a{padding:0 2px}
@media (max-width:359px){.sn .in{gap:6px}.go{padding:0 10px}.card{padding-inline:14px}}
@media (max-height:420px){.sn{position:static}html{scroll-padding-top:8px}}
@media (min-width:720px){h1{font-size:36px}}
`;
