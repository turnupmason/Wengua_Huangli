import { RULESET_TAG, TIERS } from '../src/domain/almanacShared';
import { typeset } from '../server/typeset';
import type { WedYear } from '../server/zeriMonth';
import { beijingToday, nextMonth, topicEvents, zeriPage, type TopicPreview } from '../server/zeri';

type Assets = { fetch(input: Request | string): Promise<Response> };
type Context = { waitUntil(task: Promise<unknown>): void };
type DailyTopics = { date: string; rules: string; events: Record<string, TopicPreview>; wed?: WedYear };
const eligible = new Set<string>(topicEvents);
// 只保留一份已解析的公开数据，不在请求间传递未完成的网络请求。
let last: { source: Assets; data: DailyTopics } | undefined;

async function readDay(source: Assets, date: string): Promise<DailyTopics | undefined> {
  if (last?.source === source && last.data.date === date) return last.data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);
  try {
    const r = await source.fetch(new Request('https://assets.local/kb/zeri/' + date + '.json', { signal: controller.signal }));
    // 超过预计算窗口时，静态资源绑定也可能回 200 的 SPA 入口。
    if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) return;
    const data = await r.json() as DailyTopics;
    if (data?.date !== date || data.rules !== RULESET_TAG || !data.events) return;
    last = { source, data };
    return data;
  } catch {
    return;
  } finally {
    clearTimeout(timer);
  }
}

export function validTopic(p: TopicPreview | undefined, date: string): p is TopicPreview {
  if (p?.ans && (!(p.ans.date >= date) || !TIERS.includes(p.ans.tier))) return false;
  if (!p?.day || !TIERS.includes(p.day.tier) || !Array.isArray(p.months) || p.months.length !== 3) return false;
  let month = date.slice(0, 7);
  const inMonth = (s: string) => typeof s === 'string' && s.slice(0, 7) === month && s >= date && /^\d{4}-\d{2}-\d{2}$/.test(s);
  for (const r of p.months) {
    if (!r || !Number.isInteger(r.top) || !Number.isInteger(r.flat) || r.top < 0 || r.flat < 0 || !!r.best !== !!(r.top + r.flat)) return false;
    if (r.best && (!inMonth(r.best.date) || !TIERS.includes(r.best.tier))) return false;
    if (r.weekend && (!inMonth(r.weekend.date) || !TIERS.includes(r.weekend.tier))) return false;
    if (r.sang && (!Array.isArray(r.sang) || !r.sang.every(inMonth))) return false;
    month = nextMonth(month);
  }
  return true;
}

export async function serveTopic(url: URL, source: Assets, ctx?: Context, ver = ''): Promise<Response> {
  const hant = url.searchParams.get('lang') === 'zh-Hant';
  if (url.pathname === '/zeri') return Response.redirect(url.origin + '/huangli/zeri/' + (hant ? '?lang=zh-Hant' : ''), 301);
  const now = new Date();
  const today = beijingToday(now);
  const key = new Request(url.origin + url.pathname + '?v=12&lang=' + (hant ? 'hant' : 'hans') + '&d=' + today + '&rules=' + encodeURIComponent(RULESET_TAG) + '&b=' + ver);
  const cache = (globalThis as unknown as { caches?: { default: Cache } }).caches?.default;
  const hit = await cache?.match(key).catch(error => {
    console.warn('zeri cache read failed', error);
    return undefined;
  });
  if (hit) return hit;

  const id = url.pathname.slice('/zeri/'.length).replace(/\/$/, '');
  const wedding = /^(jiaqu|lingzheng)(\/|$)/.test(id), file = !id || wedding || eligible.has(id) ? await readDay(source, today) : undefined, events = wedding ? undefined : file?.events, wed = file?.wed;
  const preview = validTopic(events?.[id], today) ? events![id] : undefined;
  // 目录页每件事右边写最近哪天好；坏的那几条不写，别的照写
  const all = events && (!id || /^(anzang|chubin)$/.test(id) /* 两样都能用的日子，对着看 */) ? Object.fromEntries(Object.entries(events).filter(([, p]) => validTopic(p, today))) : undefined;
  let result = zeriPage(url.pathname, hant, now, preview, all, wed);
  // 即使预计算文件中某一条损坏，也只让这一页回到实时计算。
  if (preview && result.status !== 200) result = zeriPage(url.pathname, hant, now);
  const { status, html, to } = result;
  if (to) return Response.redirect(url.origin + to, status);
  const midnight = Date.parse(today + 'T00:00:00+08:00') + 86400000;
  const left = Math.max(0, Math.floor((midnight - Date.now()) / 1000)), ttl = Math.min(3600, left);
  const res = new Response(typeset(html), { status, headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': status === 200 && ttl ? 'public, max-age=' + ttl + ', s-maxage=' + left /* 页面一天一换：边缘上存到北京半夜，不每小时重算；发新版换 ver */ : 'no-store',
  } });
  if (status === 200 && ttl && cache) {
    const copy = res.clone();
    const save = async () => {
      try { await cache.put(key, copy); }
      catch (error) { console.warn('zeri cache write failed', error); }
    };
    if (ctx) ctx.waitUntil(save());
    else await save();
  }
  return res;
}
