/**
 * 官网介绍页 site/huangli/index.html 上的数字、说法、图、链接、排版，一样一样对着 App 的代码核（2026-12-24 介绍页重排）。
 * 件数、典籍部数在 site-count.test.ts，示例那天的等级在 site-examples.test.ts；这里管其余的。
 * 页面改了话，这里跟着改；App 改了数，这里会红，再去改页面。
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listQuoteOf } from '../server/almanac';
import { EVENTS, dayFacts } from '../server/yuxiaji';
import { EVENT_GROUPS, EVENT_LIST, HIDDEN_EVENTS, MAX_DAY, MIN_DAY, RATING_BOOKS } from '../src/domain/almanacShared';
import { DAILY_COUNT, REDO_TOOLS } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { HUANGLI_PRODUCTS } from '../src/domain/products';
import { TOOLS } from '../src/ui/dianji/DianjiView';

const dir = resolve(__dirname, '../../../site/huangli');
const raw = readFileSync(resolve(dir, 'index.html'), 'utf8').replace(/\r/g, '');
const page = raw.replace(/&nbsp;/g, ' ');
const body = page.slice(page.indexOf('<body>'), page.indexOf('<script>\n// 试过一次的账号'));
const text = (html: string) => html.replace(/<[^>]+>/g, '');
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const [monthly, yearly] = HUANGLI_PRODUCTS;
const usd = (p: { price: string }) => Number(/[\d.]+/.exec(p.price)![0]);

describe('数字', () => {
  it('价钱：包月、包年、折合每月、省多少，页面、英文段、给搜索引擎的数据都是 App 的数', () => {
    expect([usd(monthly), usd(yearly)]).toEqual([5.99, 29.99]);
    for (const p of [monthly, yearly]) expect(body).toContain(`<p class="p">${usd(p)} 美元 <small>/ ${p === monthly ? '月' : '年'}</small></p>`);
    expect(body).toContain(`约合每月 ${(usd(yearly) / 12).toFixed(2)} 美元`);
    expect(body).toContain(`比按月付一年约省 ${Math.round((1 - usd(yearly) / (usd(monthly) * 12)) * 100)}%`);
    expect(body).toContain(`US$${usd(monthly)} a month or US$${usd(yearly)} a year`);
    expect(body).toContain(`Each account gets one free ${monthly.trialDays}-day trial: you add a payment method first, you are charged on day ${monthly.trialDays + 1}`);
    const ld = JSON.parse(/<script type="application\/ld\+json">\n([^\n]+)\n<\/script>/.exec(page)![1]);
    expect(ld.name).toBe('问卦•黄历');
    expect(ld.offers.map((o: { price: string }) => o.price)).toEqual(['0', String(usd(monthly)), String(usd(yearly))]);
    expect(Object.keys(ld).filter((k) => /^(aggregateRating|review)/.test(k))).toEqual([]); // 没有的评分不写
  });
  it('推算项数、能查多少天', () => {
    const ns = [...page.matchAll(/(\d+) 项「?推算/g)].map((m) => Number(m[1]));
    expect(ns.length).toBeGreaterThan(1);
    expect(new Set(ns)).toEqual(new Set([TOOLS.length]));
    const days = Math.round((Date.parse(MAX_DAY) - Date.parse(MIN_DAY)) / 864e5) + 1;
    const said = [...page.matchAll(/共 ([\d,]+) 天/g)].map((m) => m[1]);
    expect(said.length).toBe(2);
    for (const s of said) expect(s).toBe(days.toLocaleString('en-US'));
    expect(body).toContain(`${Number(MIN_DAY.slice(0, 4))} 年 ${Number(MIN_DAY.slice(5, 7))} 月 ${Number(MIN_DAY.slice(8))} 日至 ${Number(MAX_DAY.slice(0, 4))} 年 12 月 31 日`);
    expect(page).toMatch(new RegExp(`<meta name="description" content="[^"]*${TOOLS.length} 项推算，${Object.keys(BOOKS).length} 部典籍`));
  });
  it('选日子分哪几类：名字、次序和 App 一样', () => {
    const groups = EVENT_GROUPS.filter((g) => g.label !== '常用').map((g) => g.label);
    expect(text(body)).toContain(`${groups.length} 类是：${groups.join('、')}。`);
  });
  it('推算免费几次：和 App 里记次数的同一份', () => {
    expect(body).toContain(`<div><dt><a class="ml" href="/huangli/app/#/tuisuan/jiemeng">解梦 ›</a></dt><dd>每天免费 ${DAILY_COUNT.jiemeng} 个梦</dd></div>`);
    expect(body).toContain(`<div><dt><a class="ml" href="/huangli/app/#/tuisuan/xiaoliuren">小六壬 ›</a></dt><dd>每天免费 ${DAILY_COUNT.xiaoliuren} 次</dd></div>`);
    const row = text(/<div><dt>((?:(?!<\/dt>).)*)<\/dt><dd>天天免费<\/dd><\/div>/.exec(body)![1]).split('、');
    const label = (id: string) => TOOLS.find((t) => t.id === id)!.label;
    expect(new Set(row)).toEqual(new Set([...REDO_TOOLS].map(label)));
    expect(body).toContain(`${'零一二三四五六七八九'[REDO_TOOLS.size]}项天天免费`);
    expect(body).toContain(`每天免费 ${DAILY_COUNT.jiemeng} 个梦</i>`);
    expect(body).not.toMatch(/做七排期两天内/); // 做七排期早已天天免费
  });
});

describe('每个结论都有出处', () => {
  it('引的那一串，就是 App 里「入宅移居吉日」那一格；示例那天在名单里', () => {
    const rule = EVENTS.find((e) => e.id === 'banjia')!;
    expect(rule.section).toBe('入宅移居吉日');
    // 第三十三批：排成老书的一页，竖行、不加句读，去掉标点再比
    const quote = listQuoteOf(rule.listQuote!, 'banjia');
    expect(text(/<blockquote class="shu">(.*?)<\/blockquote>/.exec(body)![1])).toBe(rule.section + quote.replace(/[，。、：\s]/g, '').replace(rule.section!, ''));
    const gz = dayFacts('2027-04-17').ganzhi;
    expect(body).toContain(`<mark>${gz}</mark>`);
    expect(text(body)).toContain(`列了 ${quote.match(/[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/g)!.length} 个好日子，${gz}在里头`);
    expect(rule.listQuote).toContain(gz);
  });
  it('八部书：名字、次序同评级用的那八部；年代照典籍书目', () => {
    const list = /<ol class="books8">[\s\S]*?<\/ol>/.exec(body)![0]; // 第三十三批：全表收进「方法与依据」，前面摆的是书封
    const names = [...list.matchAll(/<li><b>《([^》]+)》<\/b>/g)].map((m) => m[1].replace('钦定', ''));
    expect(names).toEqual([...RATING_BOOKS]);
    for (const [id, name] of [['B018', '玉匣记'], ['B007', '协纪辨方书'], ['B066', '诹吉便览'], ['B013', '鳌头通书'], ['B079', '臞仙肘后神枢'], ['B015', '董公选择日要览'], ['B050', '剋择讲义']]) {
      const li = list.split('<li>').find((x) => x.includes(name))!;
      expect(BOOKS[id].title, id).toContain(name);
      expect(li, id).toContain(BOOKS[id].era);
    }
    // 《历学会通》收在《选择》（B085）卷五里
    expect(list).toContain('清初，薛凤祚著');
    expect(readFileSync(resolve(__dirname, '../../../docs/dianji/B085.md'), 'utf8')).toContain('清初薛凤祚《历学会通》');
  });
});

describe('「日子定了，替你记着」每句对的是 App 哪里', () => {
  it('定好的日子、家里的日子、订日历、这一周、今天对你、我们家的一年、过年安排', () => {
    expect(src('src/ui/MineView.tsx')).toContain('挑到合适的一天，点「就定这天」，这里替你倒数。');
    const family = src('src/ui/FamilyDays.tsx');
    expect(family).toContain('记多少个都免费');
    expect(family).toContain('一次加到日历，往后 5 年');
    expect(body).toContain('加一次日历，往后 5 年都有');
    expect(family).toMatch(/链接里有称呼、日期和属相[^']*没有出生年份/);
    const remind = src('src/ui/RemindView.tsx');
    expect(remind).toContain("['moon', '初一、十五', '前一晚提醒']");
    expect(remind).toContain("['jie', '节气和节日', '只标在日历上，不响']");
    expect(remind).toContain('神诞前一晚提醒');
    expect(remind).toContain('订一次就行，以后自己更新，不想要了在日历里删掉。');
    expect(src('server/ical.ts')).not.toMatch(/公共假日|公众假期/); // 订的日历里没有各地公共假日，页面不能说有
    expect(body).not.toMatch(/公共假日/);
    expect(src('src/ui/WeekView.tsx')).toContain('往后 7 天每天一行。7 天以内免费');
    expect(src('src/ui/ForMe.tsx')).toContain('免费：今天、明天四件，往后 7 天每天四个词；别的日子一句。会员：往后 30 天、家里每个人。');
    expect(src('src/domain/forMe.ts')).toContain("{ ren: '和人', shi: '办事', qian: '花钱', men: '出门' }");
    expect(src('src/ui/GuonianView.tsx')).toContain('腊八到元宵每天做什么、年前哪几天宜办事');
    const app = src('src/ui/App.tsx');
    for (const [, r] of body.matchAll(/href="\/huangli\/app\/#\/(\w+)/g)) expect(app, r).toMatch(new RegExp(`path === '/${r}'|page: '${r}'`));
  });
});

describe('链接、图', () => {
  it('本页的 # 链接都有落点；选日子的链接都是选得到的事', () => {
    const ids = new Set([...body.matchAll(/\sid="([\w-]+)"/g)].map((m) => m[1]));
    for (const [, id] of body.matchAll(/href="#([\w-]+)"/g)) expect(ids.has(id), id).toBe(true);
    const can = new Set(EVENT_LIST.map((e) => e.id).filter((e) => !HIDDEN_EVENTS.includes(e)));
    const asked = [...body.matchAll(/#\/pick\?e=(\w+)/g)].map((m) => m[1]);
    expect(asked.length).toBeGreaterThan(10); // 2026-12-30 起多数事直接指到「按事看吉日」那一页
    for (const e of asked) expect(can.has(e as never), e).toBe(true);
    // 顶栏的次序同各节的次序
    const nav = [...body.slice(0, body.indexOf('</nav>')).matchAll(/<a href="#(\w+)"/g)].map((m) => m[1]);
    const order = [...body.matchAll(/<(?:section|details)[^>]* id="(\w+)"/g)].map((m) => m[1]).filter((id) => nav.includes(id));
    expect(nav).toEqual(order);
  });
  it('每张图都在，简体繁体、浅色深色各一张；页面上写的宽高和图一个比例；不在首屏的都晚点再取', () => {
    const size = (f: string): [number, number] => {
      const b = readFileSync(resolve(dir, 'img', f));
      if (f.endsWith('.png')) return [b.readUInt32BE(16), b.readUInt32BE(20)];
      const kind = b.toString('latin1', 12, 16);
      if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (kind === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
      const v = b.readUInt32LE(21); // VP8L
      return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
    };
    const imgs = [...body.matchAll(/<img ([^>]+)>/g)].map((m) => m[1]).filter((a) => a.includes('src=')); // 看大图那个空框点开才填
    expect(imgs.length).toBe(8); // 2026-12-30 加客户单、核对单两张样张
    for (const a of imgs) {
      const name = /src="\/huangli\/img\/([\w-]+)\.webp"/.exec(a)![1];
      const [w, h] = [Number(/width="(\d+)"/.exec(a)![1]), Number(/height="(\d+)"/.exec(a)![1])];
      const dark = body.includes(`srcset="/huangli/img/${name}-dark.webp"`);
      for (const f of [name, `${name}-fan`, ...(dark ? [`${name}-dark`, `${name}-fan-dark`] : [])]) {
        expect(existsSync(resolve(dir, 'img', `${f}.webp`)), f).toBe(true);
        const [rw, rh] = size(`${f}.webp`);
        expect(Math.abs(rw / rh - w / h), f).toBeLessThan(f.includes('fan') ? 0.02 : 0.005); // 繁体那张高度会差几个像素
        expect(rw, f).toBeLessThanOrEqual(f.startsWith('la') ? 900 : 800); // 页面上最宽显示 390（时辰盘 440），两倍屏够了
      }
      expect(a).toMatch(/alt="[^"]{12,}"/);
      expect(a.includes('loading="lazy"'), name).toBe(name !== 'hero');
    }
    expect(size('og.png')).toEqual([1200, 630]);
    for (const f of raw.match(/\/huangli\/app\/intro\/[\w-]+\.woff2/g)!) expect(existsSync(resolve(dir, f.split('/').pop()!)), f).toBe(true);
  });
});

describe('不该有的话', () => {
  it('没有内部话、没有编的战绩、没有 D-0038 不做的卖点；iPhone 版只说快上架', () => {
    const words = text(body);
    expect(words).not.toMatch(/规则集|yuxiaji|AI 录入|审定|底本待核|docs\/|src\/|server\//);
    expect(words).not.toMatch(/签到|积分|运势|幸运色|好评|万用户|位用户|下载量|获奖|媒体报道|已上架|已经上架/);
    expect(words).not.toMatch(/功能一样|都一样/); // App Store 首版的推算比网页版少三项（D-0038 第 12 条），不说「一样」
    expect(words).toContain('iPhone 版快上架了');
    expect(words).not.toMatch(/安卓版/); // 没有安卓版的安排，只说安卓手机用网页版
  });
});

/** 排版只有一套（D-0046 第七节，页面样式开头那段注释）：样式里写出来的字号、字重、行距、字距、圆角，不在表里的就红。真机上量见 docs/site/intro-audit.cjs。 */
describe('排版一套', () => {
  const css = [...raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/([\d.]+)rem\b/g, (_, n) => `${Math.round(n * 1600) / 100}px`); // 字号写成 rem：浏览器调大默认字号时跟着变；这里折回 px 查
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]] as const).filter(([s]) => !s.startsWith('@font-face'));
  const only = (found: Map<string, string[]>, allowed: string[], odd: Record<string, RegExp> = {}) => {
    for (const [v, where] of found) {
      if (allowed.includes(v)) continue;
      expect(odd[v], `${v}（${where[0]}）`).toBeTruthy();
      for (const s of where) expect(s, v).toMatch(odd[v]);
    }
  };
  const collect = (re: RegExp) => {
    const found = new Map<string, string[]>();
    for (const [sel, decl] of rules) for (const m of decl.matchAll(re)) found.set(m[1], [...(found.get(m[1]) ?? []), sel]);
    return found;
  };
  it('字号：和官网首页同一套——黑体 13／14／16／17，宋体 16／17／20／24，标题 28／36，大标题 34／44／48；例外只有标志和大日期数字', () => {
    only(collect(/font(?:-size)?:[^;]*?\b(\d+)px(?=[\s/;]|$)/g), ['13', '14', '16', '17', '20', '24', '28', '34', '36', '44', '48'], { 18: /\.sn-brand b|\.fb b/, 72: /\.ri b/ });
    for (const [sel, decl] of rules) for (const m of decl.matchAll(/font:[^;]*?\b(\d+)px[^;]*?var\(--(song|sans)\)/g)) {
      if (/sn-brand|\.fb b|\.ri b/.test(sel) || /clamp\(/.test(m[0])) continue; // clamp 的上限在上面那条查过
      expect(m[2] === 'sans' ? ['13', '14', '16', '17', '20', '24'] : ['16', '17', '20', '24', '28', '34', '36', '44', '48'], `${sel} ${m[0]}`).toContain(m[1]); // 黑体 20、24 只有「+」「›」两个记号
    }
  });
  it('字重只有 400、600；行距、字距、圆角各只有那几种', () => {
    only(collect(/font(?:-weight)?:\s*(?:normal\s+)?(\d{3})\b/g), ['400', '600']);
    only(collect(/font:[^;]*?px\/([\d.]+(?:px)?)/g), ['1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.8'], { '1.7': /\.gfoot|\.fb b/, '42px': /\.pro-zoom > span/ /* 加上下边线共 44 */ });
    only(collect(/line-height:\s*([\d.]+)/g), ['1.3'], { '1.25': /\.hero h1/ /* 矮屏的大标题 */ });
    only(collect(/letter-spacing:\s*([^;]+);/g), ['0', '.04em', '.08em'], { '.18em': /\.fb b/, '.06em': /\.fb b::after/ /* 和页头同一套标志 */, '-.035em': /\.ri b/, '.02em': /\.hero h1/ /* 宽屏大字 */, '-.5em': /^\.pq-r$/, normal: /^\.shu \.pq-r$/ });
    const radius = new Map<string, string[]>();
    for (const [sel, decl] of rules) for (const m of decl.matchAll(/border-radius:\s*([^;]+);/g)) for (const v of m[1].split(/\s+/)) radius.set(v, [...(radius.get(v) ?? []), sel]);
    only(radius, ['0', '4px', '10px', '12px', '16px', '999px'], { '8px': /\.sample-switch button/, '30px': /\.phone/, '50%': /^\.tui h3 i$/ });
  });
  it('能点的不小于 44：按钮、整格的链接、折叠标题都写了最小高度', () => {
    for (const sel of ['.btn', '.links > *', '.ask-list a', '.more a', '.sn-links a', '.gfoot a', '.fold > summary', '.faq summary', '.sample-switch button', '.ask-season a', '#currency']) {
      const decl = rules.find(([s]) => s === sel)?.[1] ?? '';
      expect(Number(/min-height:\s*(\d+)px/.exec(decl)?.[1] ?? 0), sel).toBeGreaterThanOrEqual(44);
    }
    expect(raw).toMatch(/\na\.ml \{[^}]*min-height: 44px/);
    // 会动的只写在「没开减弱动态效果」那一块里
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    let end = css.indexOf('{', at) + 1;
    for (let depth = 1; depth; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    expect(at).toBeGreaterThan(0);
    expect(css.slice(0, at) + css.slice(end)).not.toMatch(/\b(transition|animation)\s*:/);
  });
});
