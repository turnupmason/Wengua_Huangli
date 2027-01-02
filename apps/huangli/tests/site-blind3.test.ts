// 官网第三轮盲审（2026-12-30）
import { Blob as NodeBlob } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { cardAt } from '../server/shareCard';
import { describe, expect, it, vi } from 'vitest';
import { duizhaoOf } from '../server/duizhao';
import { answerTeaser, eventMonth, publicTopicMonth, teaserOf } from '../server/almanac';
import { ZODIAC } from '../src/domain/almanacShared';
import { bookRows, bookTally, bookOnly } from '../src/domain/booksSay';
import { ziliaoOf } from '../server/b050';
import { dayFacts } from '../server/yuxiaji';
import { shanText, zhouTang } from '../src/domain/pro';
import { bookFree, dayCard, judged, weddingPick, zhouSay } from '../server/zeriMonth';
import { typeset } from '../server/typeset';
import { answerAt, introFan, whoSay, zeriPage, type TopicPreview } from '../server/zeri';
import { ALIAS, searchEvents } from '../src/domain/eventSearch';

const html = (p: string) => zeriPage(`/zeri/${p}`, false, new Date('2026-12-30T04:00:00Z')).html;

describe('没说到这件事的书，照写它给这天的总评', () => {
  it('《董公》总断不好的，不说「没有说忌的」；《臞仙》天和地和人和照书上写中吉', () => {
    const h = html('banjia/2027-08'); // 8 月 11 日壬戌：搬家上吉，《董公》七月壬戌大凶
    expect(h).toContain('董公选择日要览</b><i class="shu">大凶</i>');
    expect(html('banjia/2027-09')).toContain('臞仙肘后神枢</b><i class="shu">中吉</i>');
    expect(h).toContain('《董公选择日要览》说这天「大凶」，没提这件事，不算票');
    expect(h).not.toContain('没有说忌的');
  });
  it('总评只照写不记票：点了名的不带总评', () => {
    const dong = (d: string, e: 'banjia') => duizhaoOf(d, e).books.find((b) => b.id === 'dong')!;
    expect(dong('2027-08-11', 'banjia')).toMatchObject({ verdict: '未提', zd: '大凶' });
    expect(dong('2027-04-02', 'banjia').verdict).toBe('宜');
    expect(dong('2027-04-02', 'banjia').zd).toBeUndefined();
  });
});
it('领证、结婚按月页：列了要避开的属相，就不说「其他属鸡的影响小」', () => {
  for (const p of ['lingzheng/2027-05', 'jiaqu/2027-01']) expect(html(p), p).not.toContain('影响小');
});
it('总表、按月页：除夕、正月初一写出来；夜里十点才能用的不当「赶时间也能办」', () => {
  expect(html('jiaqu/2027-02')).toContain('没有');
  expect(html('banjia/2027-02').replace(/<[^>]+>/g, '')).toContain('介意的用2月21日（平）'); // 和 App 同一天，大年初一写明介意的用哪天（第五轮）
  expect(html('')).not.toMatch(/赶时间，1月5日也能办/); // 出行 1 月 5 日夜里才有吉时，写「也能走」，不写成能办事
});
it('介绍页繁体网址：标题、简介、分享卡在服务端就是繁体，正文不动', () => {
  const src = readFileSync('../../site/huangli/index.html', 'utf8'), out = introFan(src);
  expect(out).toMatch(/<title data-jian="问卦•黄历：[^"]*">問卦•黃曆：/);
  expect(out).toMatch(/property="og:title" content="問卦•黃曆/);
  expect(out).toContain('<link rel="canonical" href="https://wengualabs.com/huangli/?lang=zh-Hant">');
  expect(out).toContain('og:locale" content="zh_TW"');
  const body = out.slice(out.indexOf('<style'));
  expect(body).toContain('src="/huangli/img/hero-fan.webp"');
  expect(body).toContain('srcset="/huangli/img/hero-fan-dark.webp"');
  expect(body.replace(/-fan(-dark)?\.webp"/g, '$1.webp"')).toBe(src.slice(src.indexOf('<style')));
});

describe('第四轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  it('新娘属相：行嫁月、相害的按等级分行，老书的讲究写在「各生肖为什么不一样」里', () => {
    const h = html('jiaqu/2027-01');
    expect(h).toMatch(/新娘属[^<：]+：<\/dt><dd><b class="seal top">上吉/);
    expect(h).toMatch(/新娘属[^<：]+：<\/dt><dd><b class="seal ji">次吉/);
    expect(h).toMatch(/行嫁月表[^。]*所以降一等/);
    expect(html('jiaqu/2027-05')).toMatch(/生肖相害，不过不降等级/);
  });
  it('正好相冲的出生年按农历年算，不写还没到的年份', () => {
    for (const p of ['banjia/2027-04', 'kaiye', 'lingzheng/2027-02']) expect(html(p), p).not.toMatch(/2028\s*年(?:出)?生/);
  });
  it('《协纪》忌「立券交易」的日子，买房照写，不说没提', () => {
    const b = duizhaoOf('2027-01-04', 'maifang').books.find((x) => x.id === 'xieji')!;
    expect(b.verdict).toBeNull();
    expect(bookRows(duizhaoOf('2027-01-04', 'maifang'), judged('maifang', '2027-01-04'), 'maifang', '').find((x) => x.name === '《协纪辨方书》')?.day).toBe('忌立券交易');
  });
  it('签约、考试、领证的预告、总表、全年一览是同一天（同样好的挑最早）', async () => {
    const say = async (e: string, m: string) => { const p: Record<string, string> = { e, m, from: '2026-12-30', scope: 'month' }; const r = await answerTeaser((k) => p[k] ?? null, now) as unknown as { body?: unknown }; const x = (r.body ?? r) as { lead?: { date: string }; best?: { date: string } }; return (x.lead ?? x.best)!.date; };
    for (const m of ['2027-04', '2027-06']) { const d = await say('banjia', m); expect(html(`banjia/${m}`), m).toContain(d); }
  });
  it('「打开黄历」带着这个月；领证、结婚在没有立春的农历年写一句', () => {
    expect(html('banjia/2027-04')).toMatch(/class="go"[^>]*m=2027-04/);
    expect(html('jiaqu/2027-10')).toContain('没有立春的年份');
    expect(html('jiaqu/2027-01')).not.toContain('没有立春的年份'); // 丙午年有立春
  });
});
it('官网两类页的内嵌脚本都解析得通（行尾注释吞掉括号，整页按钮就全不动）', () => {
  for (const [name, h] of [['介绍页', readFileSync('../../site/huangli/index.html', 'utf8')], ['总表', html('')], ['搬家', html('banjia/2027-04')], ['结婚', html('jiaqu')]]) {
    const js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(js.length, name).toBeGreaterThan(0);
    for (const x of js) expect(() => new Function(x), name).not.toThrow();
  }
});

describe('第五轮盲审', () => {
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('一件事一个日子：总表、事项页头一张卡同一天；赶时间的「平」另起一行', () => {
    const t = '2026-12-30', evs = ['chuxing', 'qiyue', 'yangzi', 'banjia', 'kaiye', 'kaoshi', 'zhuangxiu', 'maifang'] as const, all: Record<string, TopicPreview> = {};
    for (const e of evs) { const r = ['2026-12', '2027-01', '2027-02'].map((m) => publicTopicMonth(m, e)(t)), months = r.map((x) => x.preview); all[e] = { day: r[0].day!, months, ans: answerAt(e, t, months) }; }
    const idx = zeriPage('/zeri/', false, new Date('2026-12-30T04:00:00Z'), undefined, all).html;
    for (const e of evs) {
      const li = text(new RegExp(`<a href="/huangli/zeri/${e}"><b class="nm">[\\s\\S]*?</a>`).exec(idx)![0]), at = li.match(/\d+月\d+日/g)!.at(-1)!;
      const h = zeriPage(`/zeri/${e}`, false, new Date('2026-12-30T04:00:00Z'), all[e]).html, top = /\d+月\d+日/.exec(text(h.slice(h.indexOf('class="d"'))))![0];
      expect(at === top || text(h).includes(`工作日${at}`), `${e} ${at} ${top}`).toBe(true);
      expect(li, e).not.toMatch(/1月1日周五，工作日/);
    }
    expect(text(zeriPage('/zeri/chuxing', false, new Date('2026-12-30T04:00:00Z'), all.chuxing).html)).toMatch(/1月5日（周二）不好不坏，照常走/);
  });
  it('介绍页首屏和事项页：八件事一整年里哪天看都是同一个日子', () => {
    // 首屏的取法（site/huangli/index.html ask）：这个月有就用这个月的，没有问 scope=year；考试面试取工作日；签约和事项页一样取等级最高的
    expect(readFileSync('../../site/huangli/index.html', 'utf8')).toMatch(/d = region \? y\.office : y\.lead \|\| y\.near/);
    const ask = (e: string, d: string, o: Record<string, string>) => { const p: Record<string, string> = { e, m: d.slice(0, 7), from: d, ...o }; return (answerTeaser((k) => p[k] ?? null, new Date(`${d}T04:00:00Z`)) as unknown as { body: ReturnType<typeof teaserOf> }).body; };
    for (const d of ['2026-12-30', '2027-01-20', '2027-03-25', '2027-06-10', '2027-07-16', '2027-09-17', '2027-11-10']) for (const e of ['banjia', 'kaiye', 'qiyue', 'kaoshi', 'chuxing', 'zhuangxiu', 'titou'] as const) {
      const W = e === 'kaoshi', m0 = ask(e, d, { scope: 'month', ...(W ? { wd: 'cn' } : {}) }) as { top: number; lead?: { date: string }; best?: { date: string } }, y = m0.top ? undefined : ask(e, d, { scope: 'year', ...(W ? { wo: 'cn' } : {}) }).year;
      const hero = m0.top ? (m0.lead ?? m0.best)!.date : (W ? y!.office : y!.lead ?? y!.near)?.date;
      const z = answerAt(e, d, [0, 1, 2].map((k) => { const x = new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1 + k, 1)).toISOString().slice(0, 7); return publicTopicMonth(x, e)(d).preview; }));
      expect(hero, `${d} ${e}`).toBe(z?.date);
    }
  });
  it('《剋择讲义》有小忌的写出是哪几样，不写「没有说忌的」「没提」', () => {
    const j = judged('banjia', '2027-01-23'), rows = bookRows(duizhaoOf(j.date, 'banjia'), bookOnly(j), 'banjia', '');
    expect(rows.at(-1)!.day).toBe('有小忌');
    expect(bookTally(rows, j)).toContain('《剋择讲义》有小忌（地贼日、朱雀中、入宅周堂值「离」），不降等级');
    expect(bookTally(rows)).not.toContain('没有说忌的');
  });
  it('冲的是过世的人、宝宝，不列大人的出生年；眼下满月、百日的宝宝没有这个属相的，不叫人换', () => {
    const chu = text(html('chubin'));
    expect(chu).not.toMatch(/参宿，古书说吉利/);
    expect(chu).toContain('过世的人属');
    expect(chu).not.toContain('出生的正好相冲');
    expect(text(html('manyue'))).toContain('冲猴。满月、百日前后的宝宝都不属猴，不用管'); // 2026 年底满月的只会属马
    expect(text(zeriPage('/zeri/bairi', false, new Date('2027-05-10T04:00:00Z')).html)).toMatch(/冲.。满月、百日前后的宝宝都不属./); // 冲到的那天已经让开，不再推
  });
  it('只因白天没有好钟点的属相：领证另挑、接亲单列，不说成「冲到」', () => {
    const lz = text(html('lingzheng/2027-02'));
    expect(lz).toContain('女方属兔、马：别用这天');
    expect(text(html('jiaqu/2027-01'))).toContain('新娘属鸡：白天没有好钟点');
  });
  it('首屏的面试、签约写明几点能用', async () => {
    const p: Record<string, string> = { e: 'kaoshi', m: '2027-03', from: '2027-03-01', wd: 'cn', scope: 'month' };
    const r = answerTeaser((k) => p[k] ?? null, new Date('2027-03-01T04:00:00Z')) as { body: { best: { date: string; late?: string } } };
    expect(judged('kaoshi', r.body.best.date)).toBeTruthy();
    expect(r.body.best.late).toMatch(/点能用/);
  });
});

describe('第六轮盲审', () => {
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('领证、结婚按月页：说能办的生肖，下面十二格里不会写「这个月没有」', () => {
    for (const [k, she] of [['lingzheng', '女方'], ['jiaqu', '新娘']]) for (const m of ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-08', '2027-11']) {
      const t = text(html(`${k}/${m}`)), none = [...t.matchAll(new RegExp(`${she}属(.)这个月没有`, 'g'))].map((x) => x[1]);
      const moved = t.includes('往后最近的'), can = moved ? (new RegExp(`非得\\d+月办的：[^属]*属([^的]*)的${she}`).exec(t)?.[1] ?? '') : [...t.matchAll(new RegExp(`${she}属((?:.、)*.)：(?:上吉|次吉|平，可以考虑)`, 'g'))].map((x) => x[1]).join('');
      expect(none.filter((z) => can.includes(z)), `${k} ${m}`).toEqual([]);
      if (!moved) expect(can, `${k} ${m}`).not.toBe('');
    }
  });
  it('扫墓逢寅日说一声；买房、养狗写明《协纪》忌的那样怎么办；两票就上吉的写明为什么', () => {
    expect(text(html('saomu'))).toMatch(/《协纪》说这天忌「祭祀」，老口诀也说寅日不宜祭拜，说的是祭祀，没单说扫墓：介意的用1月\d+日（[上次]吉）/);
    expect(html('maifang')).toMatch(/当天要签合同、交定金的，另看<a class="ml il" href="\/huangli\/zeri\/qiyue">/);
    expect(text(html('naquan'))).toContain('忌「纳畜」，说的是领牲口进门，没点名猫狗：介意的用');
    expect(text(html('baochu'))).toContain('又把这天评为上吉，就定为上吉');
    expect(text(html('banjia'))).not.toContain('又把这天评为上吉，就定为上吉');
  });
  it('只有夜里能走的出行日写出从几点起；元旦的写一声；相亲搜得到', () => {
    expect(text(html('chuxing'))).toMatch(/照常走；想挑钟点的，要到晚上22:10以后/);
    expect(text(html('shangshu'))).toMatch(/1月1日（周五）元旦/);
    expect(html('')).toContain('相亲');
  });
  it('总表搜索：名字对上的排最前，只有按月页的提车、领证同分时排前', () => {
    const h = html(''), js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((x) => x.includes('f.q'))!;
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(h)![1].replace(/<script[\s\S]*?<\/script>/g, '');
    const f = document.querySelector('.find') as HTMLFormElement & { q: HTMLInputElement }; if (!f.q) Object.defineProperty(f, 'q', { value: f.querySelector('input') });
    vi.stubGlobal('wgOver', () => {}); new Function(js)();
    const first = (v: string) => { f.q.value = v; f.q.dispatchEvent(new Event('input')); return [...document.querySelectorAll<HTMLElement>('.grp')].filter((g) => !g.hidden).flatMap((g) => [...g.querySelectorAll<HTMLElement>('li')].filter((l) => !l.hidden).map((l) => [Number(g.style.order), Number(l.style.order), l.querySelector('.nm')!.textContent!] as const)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2]; };
    expect(['面试', '买车', '扫墓', '过生日', '开网店', '领证'].map(first)).toEqual(['考试面试', '提车', '扫墓祭墓', '宴客开席', '开业开张', '领证']);
    // 第九轮：过年前后两页搜得到、排第一；正主排在顺带指过来的前面
    expect(['开工吉日', '年后开工', '正月出行', '年后返程', '清明扫墓', '上坟', '注册结婚', '升学宴', '养鸡', '贴砖', '结婚'].map(first)).toEqual(['开工吉日', '开工吉日', '过年哪天出行', '过年哪天出行', '扫墓祭墓', '扫墓祭墓', '领证', '宴客开席', '买鸡鸭鹅', '室内装修', '结婚（婚嫁）']);
  });
});

describe('第七轮盲审', () => {
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('人不在东八区：排过版的页面上，当地日子那句换的是整句，不是「北京」两个字', async () => {
    const h = typeset(html('kaiye'));
    document.body.innerHTML = /<p class="bj"[\s\S]*?<\/p>/.exec(h)![0];
    const js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((x) => x.includes("querySelector('.bj')"))!;
    const tz = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ top: 1, lead: { date: '2027-04-05', tier: '上吉', late: '只有 7–9 点能用' } }) }));
    new Function(js)(); await new Promise((r) => setTimeout(r, 20));
    const p = document.querySelector<HTMLElement>('.bj')!;
    expect(p.hidden).toBe(false);
    expect(p.textContent).toMatch(/^这页的日期按北京时间算，北京今天是\d+月\d+日；几点办，看办事当地的钟。按你当地时间，最近的上吉日子是 4月5日（周一），只有 7–9 点能用。在当地办，看这天；替国内家人办，看下面那张卡。看4月5日 ›$/);
    tz.mockRestore(); vi.unstubAllGlobals();
  });
  it('海外那句和头一张卡同一天：同在一个时区时逐件一样（安葬、收养、受封原来不同）', async () => {
    const tz = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    for (const [e, d] of [['anzang', '2026-12-30'], ['yangzi', '2026-12-30'], ['shoufeng', '2027-04-10'], ['kaoshi', '2026-12-30'], ['rulian', '2027-02-24'], ['banjia', '2026-12-30']] as const) {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${d}T04:00:00Z`) });
      const h = zeriPage(`/zeri/${e}`, false, new Date()).html, js = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((x) => x.includes("querySelector('.bj')"))!;
      document.body.innerHTML = /<p class="bj"[\s\S]*?<\/p>/.exec(h)![0];
      vi.stubGlobal('fetch', async (u: string) => { const q = new URLSearchParams(u.split('?')[1]); q.delete('tzn'); return { ok: true, json: async () => (answerTeaser((k) => q.get(k), new Date()) as { body: unknown }).body }; });
      new Function(js)(); for (let i = 0; i < 12; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r, 5));
      expect(/&d=([\d-]+)/.exec(document.querySelector<HTMLAnchorElement>('.bj a')!.href)?.[1], e).toBe(/class="btn" href="[^"]*[&;]d=([\d-]+)/.exec(h)![1]);
      vi.useRealTimers(); vi.unstubAllGlobals();
    }
    tz.mockRestore();
  });
  it('有书另说这天不宜的，不写「没有说忌的」：全部事项、一整年', () => {
    const say = (e: Parameters<typeof judged>[0], d: string) => { const j = judged(e, d); return bookTally(bookRows(duizhaoOf(d, e), bookOnly(j), e, ''), j); };
    expect(say('shezhai', '2027-01-17')).toBe('2 部书说可以；《臞仙肘后神枢》另说这天不宜建醮，没算进等级');
    expect(say('saomu', '2026-12-30')).toContain('说这天「忌祭祀」');
    expect(text(html('fuzang'))).not.toMatch(/差在虚宿值日.*虚宿，老说法不吉/);
  });
  it('《董公》给这天的总评，哪件事都照写', () => {
    for (const [e, d, z] of [['zaochuan', '2027-01-01', '凶'], ['zhuanglian', '2027-02-17', '凶']] as const) expect(bookRows(duizhaoOf(d, e), bookOnly(judged(e, d)), e, '').find((r) => r.name.includes('董公'))?.day, e).toContain(z);
  });
  it('杨公忌、调休、岁破、元宵写出来；宝宝的冲煞说得明白', () => {
    expect(text(html('kaoshi'))).toContain('这天逢杨公忌，老说法只避大事，这件事照常');
    expect(text(html('chuxing'))).toContain('2月14日大陆调休上班');
    expect(text(html('rulian'))).toContain('1月9日（岁破，复日）');
    expect(text(html('banjia/2027-02'))).toContain('介意的用2月21日（平）');
    expect(text(html('manyue'))).toMatch(/满月、百日前后的宝宝都不属.，不用管|宝宝属.的，换一天好/);
    expect(text(html('duanru'))).toMatch(/两岁以内的宝宝都不属.，不用管|宝宝属.的，换一天好/);
  });
});

describe('第八轮盲审', () => {
  const text = (h: string) => h.replace(/<[^>]+>/g, '');
  const why = (p: string) => /<\/ol>\s*<p>(.*?)<\/p>/.exec(html(p))![1].replace(/<[^>]+>/g, '');
  it('两票就上吉的，写实际说宜的那部；母仓只说算吉神', () => {
    expect(why('jiebai')).toContain('《鳌头通书》说宜，《臞仙》又把这天评为上吉');
    expect(why('fuzang')).toContain('逢吉神「母仓」');
  });
  it('几条旧讲究叠起来降一等的，写出是哪几条，不和「不降等级」打架', () => {
    expect(why('dingsang')).toMatch(/有 2 条旧讲究说这天不太好（日干休囚、朱雀中），加在一起，降一等/);
    expect(why('dingsang')).not.toContain('不降等级');
  });
  it('书上另说不宜、可不算票的，给一天没有这一条的', () => {
    expect(text(/<section class="card ans">[\s\S]*?<\/section>/.exec(html('shezhai'))![0])).not.toContain('另说这天不宜建醮'); // 同级里先给没有这一条的（第十五轮）；下面几行的日子有这一条的照写
    expect(text(html('saomu'))).toMatch(/介意的用\d+月\d+日（[上次]吉）(?:；\d+月\d+日也是[上次]吉[^；。]*)?；清明、冬至照习俗扫墓的不用理会/);
    expect(text(html('xingfan'))).toContain('《协纪》说这天忌「出行」');
  });
  it('结婚写明周末有没有；正月理发、调休上班写一声', () => {
    expect(text(html('jiaqu/2027-05'))).toContain('这个月的周末和假日没有上吉、次吉');
    expect(text(html('titou'))).toMatch(/2月2月2日（周二）冲马/); // 理发加了全年一览：2 月给年前那天，不给正月里的
    expect(text(html('chunjie-chuxing'))).toMatch(/2月14日（周日）.{0,20}大陆调休上班/);
  });
});

describe('第九轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  const page = (p: string) => zeriPage(p ? `/zeri/${p}` : '/zeri/', false, now).html;
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('介意清明的，另给的那天带等级；扫墓写出清明是哪天', () => {
    expect(text(page(''))).toMatch(/介意清明的，用\d+月\d+日（[上次]吉）/);
    expect(text(page('kaiye'))).toMatch(/介意的用\d+月\d+日（周.，[上次]吉）/);
    expect(text(page('saomu'))).toContain('2027年清明是4月5日（周一）');
    expect(text(zeriPage('/zeri/saomu', false, new Date('2027-05-01T04:00:00Z')).html)).toMatch(/2028年清明是4月[45]日/);
  });
  it('伏断日写一声，不写「没有说忌的」；断奶、筑墙本来宜伏断，写成正该用', () => {
    expect(text(page('chuxing/2027-02'))).toContain('这天是伏断日，有的书说诸事难成，《协纪》不认，不影响等级');
    const k = text(page('kaiye/2027-08'));
    expect(k).toContain('这天是伏断日');
    expect(k).not.toContain('没有说忌的');
    for (const p of ['duanru', 'zhuqiang']) expect(text(page(p)), p).not.toContain('诸事难成');
    expect(text(page('duanru'))).toContain('《玉匣记》说断奶正该用它');
  });
  it('说宜的章里只写「宜」，另说的写在下面；修造不说昴宿不吉；更早那天等级不同不写「也是」', () => {
    expect(page('diaoyu')).not.toMatch(/<i[^>]*>另说不宜/);
    expect(text(dayCard('diaoyu', judged('diaoyu', '2027-01-02'), '', ''))).toContain('《玉匣记》另说这天不宜渔猎');
    expect(text(page('xiuzao'))).not.toContain('昴宿，老说法不吉');
    expect(text(page('chuxing'))).toMatch(/2月5日（周五）更早，是「次吉」/);
  });
  it('台湾、香港的浏览器打开简体网址自动换繁体；选过简体的不换', () => {
    const js = /try\{var z=[\s\S]*?catch\(e\)\{\}/.exec(page('kaiye'))![0];
    const go = (saved: string | null, lang: string, search = '') => { let to = ''; new Function('localStorage', 'navigator', 'location', js)({ getItem: () => saved }, { language: lang }, { search, pathname: '/huangli/zeri/kaiye', hash: '', replace: (u: string) => { to = u; } }); return to; };
    expect(go(null, 'zh-TW')).toBe('/huangli/zeri/kaiye?lang=zh-Hant');
    expect(go('fan', 'en-US')).toBe('/huangli/zeri/kaiye?lang=zh-Hant');
    expect([go('jian', 'zh-TW'), go(null, 'zh-CN'), go(null, 'zh-HK', '?lang=zh-Hant')]).toEqual(['', '', '']);
  });
  it('点进去就能定下、加到日历；考试面试写出更早的周末', () => {
    expect(page('banjia')).toMatch(/<a class="ml" href="\/huangli\/app\/#\/pick\?e=banjia[^"]*d=2027-01-23[^"]*">定下这天、加到日历/);
    expect(text(page('kaoshi'))).toMatch(/早一点\s*1月17日（周日）[^]{0,40}次吉/);
  });
  it('月底剩下的日子连「平」都没有的，不写「只有平」；中间没有网址的一级不进面包屑数据', () => {
    expect(text(page('chuxing/2026-12'))).toContain('这个月（今天起）没有合适的日子');
    expect(text(page('qiyue/2026-12'))).toContain('只有「平」');
    for (const x of JSON.parse(/ld\+json">(\{.*?BreadcrumbList.*?)<\/script>/.exec(page('lingzheng/2027-02'))![1]).itemListElement.slice(0, -1)) expect(x.item).toMatch(/^https/);
  });
});

describe('第十轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  const page = (p: string) => zeriPage(`/zeri/${p}`, false, now).html;
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('日子卡写日干支、建除，黄道写哪一神', () => {
    const t = text(page('banjia'));
    expect(t).toContain('农历腊月十六（壬寅日，除日，金匮黄道，煞北），冲猴');
    expect(t).toContain('当天是黄道日（金匮）');
  });
  it('婚嫁算「平」的生肖写出原因；相害的写明等级没改；几点能用只写一次', () => {
    const t = text(page('jiaqu/2027-08'));
    expect(t).toMatch(/属鸡的新娘，这天只算「平」：《玉匣记》说是她的「当梁日」/);
    const f = text(page('jiaqu/2027-02'));
    expect(f).toContain('这天还和她的生肖相害，这一条不影响等级');
    expect(f.split('只有5–7点能用').length).toBe(2);
  });
  it('只有《剋择讲义》一部提的写出书名；两票定上吉再降的写明', () => {
    const t = text(dayCard('anling', judged('anling', '2027-07-07'), '', '')); // 7 月 7 日逢重日，页面上已排到后面（第十六轮盲审），这句照旧要写对
    expect(t).toMatch(/本来定为上吉；.*《剋择讲义》说这天逢「大重日」（巳日、亥日，老讲究办丧事避开），只有它这么说，所以只降一等，定为次吉/);
    expect(t).not.toContain('老通书说这天逢');
  });
  it('最近的好日子要等几个月的，先给一个近的；别的月的工作日写明是几月', () => {
    expect(text(page('kaiye'))).toMatch(/赶时间1月11日（周一）[^。]*平/);
    expect(text(page('tiche/2027-07'))).toContain('工作日8月3日');
  });
});

describe('第十一轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  const page = (p: string) => zeriPage(`/zeri/${p}`, false, now).html;
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('婚嫁卡：比几部书合看低一等的生肖，个个写出原因（属鼠 2 月 21 日漏过）', async () => {
    for (let k = 1; k <= 12; k++) {
      const m = `2027-${String(k).padStart(2, '0')}`, w = weddingPick(m, null), why = /各生肖几点接亲、为什么不一样<\/summary>([\s\S]*?)<\/details>/.exec(page(`jiaqu/${m}`))?.[1] ?? '';
      const told = [...text(why.replace(/<dl[\s\S]*?<\/dl>/g, '')).matchAll(/属([^的]+)的新娘[^。]*降(?:成|一等)/g)].flatMap((x) => x[1].split('、'));
      for (const z of w.good ?? []) {
        const d = eventMonth(m, 'jiaqu', { bride: z }).days.find((x) => x.date === w.date)!;
        if (d.zonghe!.base !== d.zonghe!.tier) expect(told, `${w.date} ${z}`).toContain(ZODIAC.find((x) => x.zhi === z)!.animal);
      }
    }
  }, 120000);
  it('领证不拿接亲钟点说「没有」；洗头先说照洗；祭灶不另给当地的好日子', () => {
    const t = text(page('lingzheng/2027-02'));
    expect(t).toMatch(/女方属猪：平只登记的，照样能用/);
    expect(t).toContain('只去登记、不接亲的，照样可以用');
    expect(text(page('muyu'))).toContain('平常照洗，不用挑');
    expect(page('jizao')).not.toContain('class="bj" data-e');
    expect(page('banjia')).toContain('class="bj" data-e');
  });
  it('「为什么日子少」照实说「平」「凶」怎么来；《臞仙》两头都算票', () => {
    const t = text(page('banjia/2026-12'));
    expect(t).toContain('或者没有一部说宜，标「凶」');
    expect(t).not.toContain('多半只标');
    expect(text(page('banjia'))).toContain('说凶的算忌');
  });
  it('签约全年一览：最好那天逢长假的写放假，另给上班日', () => {
    expect(text(page('qiyue'))).toMatch(/5月3日（周一）冲鼠大陆放假；要工作日，用5月24日（上吉）/);
    expect(page('qiyue/2027-05')).not.toContain('劳动假期');
  });
});

describe('第十二轮盲审', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  const page = (p: string) => zeriPage(`/zeri/${p}`, false, now).html;
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('婚嫁卡：要避开的生肖个个写出原因，不用笼统话', () => {
    for (const [m, cert] of [...Array.from({ length: 12 }, (_, i): [string, boolean] => [`2027-${String(i + 1).padStart(2, '0')}`, false]), ['2027-02', true] as [string, boolean]]) {
      const w = weddingPick(m, null, cert), t = text(page(`${cert ? 'lingzheng' : 'jiaqu'}/${m}`)), say = /别用这天的：(属[^。]*)。/.exec(t)?.[1] ?? '';
      if (!w.good?.length) continue; // 换到别的月份的，那个月自己也查
      for (const z of [...w.bad, ...w.groomBad]) expect(say, `${m} ${z}`).toMatch(new RegExp(`属([^的]、)*${ZODIAC.find((x) => x.zhi === z)!.animal}(、[^的])*的`));
      expect(say).not.toContain('几部书合看不宜');
    }
  }, 120000);
  it('领证：排不出接亲钟点的，生肖格照那天写「平」，点得进去的说法和卡片一致', () => {
    expect(text(page('lingzheng/2027-02'))).toContain('女方属猪2月26日周五平');
  });
  it('丧事：每月领头那天逢岁破也写明；周末没有的写清是哪个月', () => {
    expect(text(page('chubin'))).toContain('2月2日（周二）逢岁破');
    expect(text(page('jiaqu/2027-04'))).toContain('这个月的周末和假日没有上吉、次吉');
  });
  it('按月页有十二生肖那张表，上面按等级各写一行；每部书的小字收进「这些字怎么看」', () => {
    const h = page('lingzheng/2027-02'), top = h.slice(0, h.indexOf('<details class="why"'));
    expect(text(top)).toMatch(/女方属[^：]+：别用这天/);
    expect(text(top)).toMatch(/女方属[^：]+：次吉/);
    expect(page('banjia')).toContain('<summary>这些字怎么看</summary>');
    expect(text(page('gaiwu'))).toContain('这天冲当年太岁（岁破）');
  });
});

describe('第十三轮盲审（30 位）', () => {
  const now = new Date('2026-12-30T04:00:00Z');
  const page = (p: string, at = now) => zeriPage(`/zeri/${p}`, false, at).html;
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('结婚的链接都带 lz=0，领证的都带 lz=1，黄历里记着的「只是去领证」不串过来', () => {
    for (const p of ['jiaqu', 'jiaqu/2027-09', 'lingzheng/2027-02', '']) for (const [, u] of page(p).matchAll(/href="([^"]*#\/pick\?e=jiaqu[^"]*)"/g)) expect(u, p).toMatch(p.startsWith('lingzheng') ? /^(?!.*lz=0).*lz=1/ : /^(?!.*lz=1).*lz=0/);
  });
  it('成服、入殓：先说照礼办，不当面说今天是凶', () => {
    const t = text(page('chengfu'));
    expect(t).toContain('照礼办，一般在第三天（过世那天算第一天），不用挑日子');
    expect(t).toContain('各有礼制，不问阴阳');
    expect(t).not.toMatch(/今天12月30日（周三）[大]?凶/);
  });
  it('领证 2026-12 借用 2 月的生肖格，属猪和 2027-02 那页一样', () => {
    for (const m of ['2026-12', '2027-02']) expect(text(page(`lingzheng/${m}`)), m).toContain('女方属猪2月26日周五平');
  });
  it('婚嫁按月页的描述只点当天「上吉」的生肖', () => {
    expect(/<meta name="description" content="([^"]*)/.exec(page('jiaqu/2027-02'))![1]).toMatch(/新娘生肖最多，属兔、马、鸡的最好/);
  });
  it('不逢民间忌讳的给一天；岁破说一声；清明要同一等的给一天', () => {
    expect(text(page('lingzheng/2027-02'))).toMatch(/这天逢[^。]*披麻[^。]*[，；](介意的用\d+月\d+日（\d+个生肖合适）|2月工作日里的好日子(?:都逢上|只有这天)，介意的换个月)/);
    expect(text(page('zuoce'))).toContain('逢岁破，讲究的人家另挑'); // 第二十五轮起同级先给不逢岁破的，只剩这天的月份才写
    expect(text(page('kaiye'))).toMatch(/介意的用6月10日（周四，上吉）/);
  });
  it('丧事写过世的人、坟的坐向，店写店面，宝宝写宝宝', () => {
    expect(text(page('anzang'))).toContain('还能按过世的人的出生年、坟的坐向筛日子');
    expect(text(page('chubin'))).toContain('按过世的人的出生年筛日子');
    expect(text(page('kaiye'))).toContain('按你和合伙人的出生年、店面朝向筛日子');
    expect(text(page('manyue'))).toContain('按宝宝的出生年筛日子');
  });
  it('日期、金额整段不拆行；搜得到做七、起名、过年', () => {
    const body = page('banjia').replace(/<(script|style)[^]*?<\/\1>/g, '');
    expect([...body.slice(body.indexOf('<body')).matchAll(/(.{0,20})\d+月\d+日/g)].filter((m) => !/class="(nw|d)">(?:\d{4}年)?$|<\/small>$/.test(m[1]) && !/^[^<]*$/.test(m[1])).map((m) => m[0])).toEqual([]);
    for (const w of ['头七', '取名', '除夕', '提新车', '买猫', '骨灰']) expect(page(''), w).toMatch(new RegExp(`data-k="[^"]*${w}`));
  });
});

describe('第十六轮盲审', () => {
  const text = (h: string) => h.replace(/<(script|style)[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
  const row = (h: string, lab: string) => text(new RegExp(`<li><a href="[^"]*"><b class="lab">${lab}</b>[^]*?</li>`).exec(h)?.[0] ?? '');
  it('给在世老人备的几件，冲的年份列到一百来岁，不列年轻人', () => {
    expect(text(html('shoumu'))).toMatch(/冲鼠。1936年出生的正好相冲/);
    expect(text(html('caishouyi'))).not.toMatch(/(200|201)\d年出生的|年出生的.*2014/);
  });
  it('安灵：逢大重日的排后面，写明为什么；除灵、安灵不拿过年那几天当头', () => {
    const t = text(html('anling'));
    expect(t).toMatch(/1月15日（周五）次吉/);
    expect(t).toMatch(/1月8日，亥日，老讲究叫「重日」/);
    expect(row(html('chuling'), '2月')).not.toMatch(/除夕|2月5日|2月8日/);
    expect(row(html('chuling'), '2月')).toContain('2月2日（次吉，岁破）');
  });
  it('安葬、出殡的日子写明伏断日；没写钟点的说一声', () => {
    const t = text(html('anzang'));
    expect(row(html('anzang'), '2月')).toContain('伏断日');
    expect(t).toContain('2月23日（次吉，伏断日）安葬');
    expect(t).toContain('没写钟点的，白天多数时辰都能用');
  });
  it('备选日先给别的书也没说不好的', () => expect(text(html('namao'))).toContain('介意的用2月20日（次吉）'));
  it('提车翻到后面的月份，不插眼下的日子', () => {
    for (const m of ['2027-04', '2027-12']) expect(text(html(`tiche/${m}`)), m).not.toMatch(/更早的2月5日|赶时间的(?!可以办)/);
  });
  it('全年一览：只有「平」的和一天都没有的分开数', () => {
    const h = /<section class="card list" id="year">[^]*?<\/section>/.exec(html('chuhuo'))![0], li = h.match(/<li>[^]*?<\/li>/g)!;
    const say = (re: RegExp) => { const ms = li.filter((x) => re.test(x)).map((x) => `${/(\d+)月/.exec(text(x))![1]}\\s*月`); return ms.length < 5 ? ms.join('、') : `有 ${ms.length} 个月`; };
    expect(text(h)).toMatch(new RegExp(`${say(/平<\/b>/)}最好的一天只到「平」`));
    expect(text(h)).toMatch(new RegExp(`${say(/class="yd none"/)}没有合适的日子`));
  });
  it('考试页：日子的链接直接当「自己挑」打开', () => {
    const h = html('kaoshi').replace(/<script[^]*?<\/script>/g, '');
    const plain = [...h.matchAll(/<a [^>]*e=kaoshi[^>]*>[^<]*/g)].map((m) => m[0]).filter((a) => !/zx=1|join/.test(a));
    for (const a of plain) expect(a).toMatch(/class="go"|日子已经定了/); // 只有这两处不指明哪天，照旧先问哪天考
    expect(text(h)).toContain('每个月最好的一天，还能看每部书怎么说'); // 黄历里真的给：见 pick 的 examBest
    for (const d of ['2027-01-17', '2027-03-18']) expect(bookFree('kaoshi', d, '2026-12-30'), d).toBe(true);
    expect(teaserOf('2027-02', 'banjia', undefined, null, undefined, undefined, false, undefined, undefined, 'now').best!.date).toBe('2027-02-21'); // 只有「平」的月份，不先推大年初一
  });
  it('玄武不写避讳字；写明煞哪一方；搜得到竖造、圆坟、杨公忌', () => {
    for (const p of ['banjia/2027-04', 'banjia', 'anzang']) { expect(text(html(p)), p).not.toContain('元武'); expect(text(html(p)), p).toMatch(/煞[东南西北]）/); }
    for (const w of ['竖造', '归火', '移灵', '圆坟', '杨公忌', '养鱼', '做旗袍', '绝育']) expect(html(''), w).toMatch(new RegExp(`data-k="[^"]*${w}`));
  });
});

describe('第十六轮盲审', () => {
  it('房子朝向只写在真看朝向的事上；倒数带日期给当地的今天改；修房搜得到', () => {
    expect(whoSay('qiuyi')).toBe('家人出生年');
    expect(whoSay('titou')).toBe('家人出生年');
    expect(whoSay('dongtu')).toBe('家人出生年和房子朝向');
    expect(html('banjia')).toMatch(/<small data-cd="\d{4}-\d\d-\d\d">，(还有|明天|就是今天)/);
    for (const w of ['修房', '老家修房', '维修']) expect(ALIAS.find((a) => a.words.includes(w))?.to).toContain('xiuzao');
    for (const q of ['下葬，哪天吉利', '我们家下葬，哪天吉利']) expect(searchEvents(q, new Date('2026-12-30T04:00:00Z')).hits[0]?.id, q).toBe('anzang'); // 原来把「吉利」当成要办的事，给出理发
  });
});

describe('第十七轮盲审', () => {
  const no = (p: string) => html(p).replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
  it('嫁娶周堂值翁、姑和 App 同一算法；行嫁月说明按节气算', () => {
    for (let t = Date.parse('2027-01-01'); t < Date.parse('2027-04-01'); t += 864e5) {
      const d = new Date(t).toISOString().slice(0, 10), pos = zhouTang(d).pos;
      expect(/值「(.)」/.exec(zhouSay(dayFacts(d)))?.[1] ?? '', d).toBe(/[翁姑]/.test(pos) ? pos : '');
    }
    expect(no('jiaqu/2027-10')).toContain('这天农历是十月，按节气还算九月'); // 10 月 30 日，立冬前
    expect(no('jiaqu/2027-05')).not.toContain('按节气还算');
  });
  it('《剋择讲义》的小忌，App 和官网同一句、写出名字', () => {
    const d = eventMonth('2027-01', 'banjia').days.find((x) => x.date === '2027-01-23')!;
    const kz = bookRows(duizhaoOf(d.date, 'banjia'), bookOnly(d), 'banjia', '').find((r) => r.name === '《剋择讲义》')!;
    expect(kz.day).toBe('有小忌');
    expect(kz.tips?.length).toBeGreaterThan(0);
    for (const t of kz.tips!) expect(no('banjia/2027-01')).toContain(t);
  });
  it('做寿是寿宴，做寿衣、寿材是后事：目录搜索不串；换寿衣先给入殓', () => {
    const h = html(''), cut = (id: string) => new RegExp(new RegExp(`<li[^>]*data-no="([^"]+)"[^>]*><a href="[^"]*/${id}[?"]`).exec(h)![1]);
    expect(cut('yanke').test('给妈妈做寿衣')).toBe(true);
    expect(cut('yanke').test('做寿')).toBe(false);
    expect(cut('shoumu').test('做寿')).toBe(true);
    expect(cut('shoumu').test('做寿材')).toBe(false);
    expect(searchEvents('换寿衣', new Date('2026-12-30T04:00:00Z')).hits[0]?.id).toBe('rulian');
    expect(h).toMatch(/data-k="[^"]*墓碑刻字/);
  });
  it('修房页接上自家的方位推算，不叫人另找师傅；成服逢重丧日写明', () => {
    expect(html('xiufang')).toContain('#/tuisuan/xiufang');
    expect(no('xiufang')).not.toContain('请师傅看');
    const say = (d: string) => ziliaoOf('chengfu', dayFacts(d)).some((x) => x.includes('重丧日')); // 子月癸日
    expect([say('2026-12-25'), say('2026-12-24')]).toEqual([true, false]);
  });
});
describe('第十八轮盲审', () => {
  const text = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
  it('装修：三部说可以、没有说忌的，为什么还不到上吉写明', () => {
    expect(text(html('zhuangxiu'))).toContain('《玉匣记》只讲了动土，动土的好日子里没有这天，所以评不到「上吉」');
  });
  it('结婚按月：长假、周末能考虑的「平」列出来，格子里也写休息日', () => {
    const t = text(html('jiaqu/2027-10'));
    expect(t).toMatch(/别的休息日，可以考虑（平）：10月5日（周二，大陆国庆放假）/);
    expect(text(html('jiaqu/2027-12'))).toMatch(/12月3日 ?周五平周末有12月12日/);
  });
  it('调休上班的周六写明；全年一览说清工作日按大陆算', () => {
    expect(text(html('caishouyi'))).toContain('10月9日（周六）冲兔大陆调休上班');
    expect(text(html('maifang'))).toContain('人在海外的，看当地哪天办公');
  });
  it('摆酒不挑钟点写一句；满月、百日近几个月多列几天，逢赤口、清明写明', () => {
    for (const e of ['yanke', 'manyue', 'bairi']) expect(text(html(e)), e).toContain('摆酒不挑钟点');
    expect(text(html('manyue'))).toMatch(/另有[^。]*4月5日（周一，清明，上吉）/);
    expect(text(html('manyue'))).toMatch(/周末1月23日（周六）逢赤口日，老讲究忌请客/); // 第二十五轮起周末让开赤口日；这个月只剩这个周末，照列写明
  });
  it('入宅、安神位互相指过去，给同一天', () => {
    const both = (e: string) => /同一天办(?:的)?，可以看([^（]+)/.exec(text(html(e)))?.[1];
    expect(both('banjia')).toBeTruthy();
    expect(both('chuhuo')).toBe(both('banjia'));
  });
  it('祭祀页：除夕、初一、拜天公写日期和钟点', () => {
    const t = text(html('jisi'));
    for (const x of [/除夕2月5日（周五）[^›]*13–15 点/, /大年初一2月6日（周六）[^›]*点/, /拜天公2月14日（周日）[^›]*点正月初九/]) expect(t).toMatch(x);
  });
  it('搜得到：离职、招员工、断母乳、interview', () => {
    const h = html('');
    for (const w of ['离职', '招员工', '断母乳', 'interview']) expect(h, w).toContain(w);
  });
});

globalThis.Blob = NodeBlob as unknown as typeof Blob; // jsdom 的 Blob 没有 stream，画不了分享图

describe('第十九轮盲审', () => {
  it('修墓、旧房改造搜得到，领到修坟改葬、室内装修', () => {
    const li = (id: string) => new RegExp(`<li data-k="([^"]*)"[^>]*><a href="/huangli/zeri/${id}"`).exec(html(''))![1].split(' ');
    for (const w of ['修墓', '修祖坟', '修墓地']) expect(li('gaizang')).toContain(w);
    for (const w of ['旧房改造', '老房改造']) expect(li('zhuangxiu')).toContain(w);
  });
  it('按月页的分享图地址，出图的都认得（领证也是）', async () => {
    for (const p of ['lingzheng/2027-02', 'jiaqu/2027-02', 'banjia/2027-02']) {
      const img = /og:image" content="https:\/\/wengualabs\.com\/huangli\/app(\/s\/card\/[^"]+)/.exec(html(p))?.[1];
      expect(img, p).toBeTruthy();
      expect((await cardAt(img!)!).length, p).toBeGreaterThan(5000);
    }
  });
  it('页头收窄的规则管到 384 以下（375 宽原来折成两行，第二十轮盲审；逐宽实量用 docs/site/header-width.cjs）', () => {
    const em = /@container almanac-nav \(max-width: ([\d.]+)em\) \{ \.sn-in \{ gap: 0/.exec(readFileSync('../../site/huangli/index.html', 'utf8'))![1];
    expect(Number(em) * 16).toBeGreaterThanOrEqual(384);
    expect(Number(/@media \(max-width:([\d.]+)em\)\{\.sn \.in\{gap:0/.exec(html(''))![1]) * 16).toBeGreaterThanOrEqual(384);
  });
  it('只去登记的不看钟点，不解释「只有几点能用」', () => {
    expect(html('lingzheng/2027-02')).toContain('怎么说');
    expect(html('lingzheng/2027-02')).not.toContain('写「只有几点能用」');
  });
  it('介绍页写明：预产期会发给服务器；日子已定的，那天也免费给一个钟点', () => {
    const p = readFileSync('../../site/huangli/index.html', 'utf8');
    expect(p).toContain('会发送这个选项和填了的预产期');
    expect(p).toContain('日子定了改不了的，点那天，也告诉你几点办合适');
  });
  it('总评不算票的，读屏也听得出来；出殡安葬只有同一个时辰的，写明要在那两小时里办完', () => {
    expect(html('kaoshi')).toMatch(/<li class="mu"><b class="shu">[^<]+<\/b><i class="shu">(?:大吉|上吉|次吉|小事可用|大凶|凶)<\/i><span class="vh">，没提这件事，不算票<\/span>/);
    if (/出殡 (\d+–\d+ 点)；安葬 \1</.test(html('anzang').replace(/<\/?span[^>]*>|\u2060/g, ''))) expect(html('anzang')).toContain('要在那两小时里办完');
  });
  it('办白事几页的「周末」和黄历里免费预告是同一天', () => {
    for (const e of ['chubin', 'rulian', 'anzang'] as const) {
      const w = ['2026-12', '2027-01'].map((m) => teaserOf(m, e, undefined, '2026-12-31', undefined, undefined, false, '2026-12-31', undefined, 'now').weekend).find(Boolean)!;
      const row = /<b class="lab">周末<\/b>[\s\S]*?<\/li>/.exec(zeriPage(`/zeri/${e}`, false, new Date('2026-12-31T04:00:00Z'))!.html)?.[0];
      expect(row?.replace(/<[^>]+>|\u2060|\s/g, ''), e).toContain(`${Number(w.date.slice(5, 7))}月${Number(w.date.slice(8))}日`);
    }
  });
  it('「定下这天」直接带到「就定这天」那里；日子已经定了的，各页都有入口；单子写「某山某向」', () => {
    const kaiye = zeriPage('/zeri/kaiye', false, new Date('2026-12-31T04:00:00Z'))!.html;
    expect(kaiye).toMatch(/&amp;ding=1">定下/);
    expect(kaiye + zeriPage('/zeri/banjia', false, new Date('2026-12-31T04:00:00Z'))!.html).toContain('&amp;to=cal">日子已经定了，到月历上点那天');
    expect(readFileSync('src/ui/PickView.tsx', 'utf8')).toContain("hashParam('ding') === '1' ? '.pick-this'");
    expect(shanText({ shan: '艮', jian: '正向' })).toBe('坐艮山坤向（不兼）');
    expect(shanText({ shan: '子', jian: '' })).toBe('坐子山午向');
  });
  it('提车、领证各月页的分享图写自己的名字，不写借来的那件事', async () => {
    for (const x of ['tiche', 'lingzheng']) {
      const url = zeriPage(`/zeri/${x}/2027-03`, false, new Date('2026-12-31T04:00:00Z'))!.html.match(/og:image" content="[^"]*?app(\/s\/card\/[^"]*)/)![1];
      expect(url).toContain(`-${x}.png`);
      expect((await cardAt(url)!).length, url).toBeGreaterThan(5000);
    }
  });
  it('结婚月页的「婚期定了」带着那个月；没选生肖进来，先停在两个生肖框；深色只管屏幕，打印照浅色（第二十四轮）', () => {
    expect(html('jiaqu/2027-10')).toMatch(/#\/pick\?e=jiaqu&lz=0&m=2027-10">婚期定了/);
    expect(readFileSync('src/ui/PickView.tsx', 'utf8')).toContain('jumpTo.current && landing.current && needCouple && !why1');
    for (const x of [html('banjia'), readFileSync('../../site/huangli/index.html', 'utf8')]) { expect(x).toContain('id="night" media="screen and (prefers-color-scheme: dark)"'); expect(x).not.toContain("'all'"); }
  });
});
