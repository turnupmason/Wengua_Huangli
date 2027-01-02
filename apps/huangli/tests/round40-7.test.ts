/** 第三十三批第 7 组：官网介绍页、择吉专页、分享落地页、更新记录。 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Solar } from 'lunar-javascript';
import { describe, expect, it } from 'vitest';
import { eventMonth, teaserOf } from '../server/almanac';
import { duizhaoOf } from '../server/duizhao';
import { gengxinPage } from '../server/gengxin';
import { appPage } from '../server/sharePage';
import { FUNC, TERMS, typeset } from '../server/typeset';
import { nextDay, zeriPage } from '../server/zeri';
import { RATING_BOOKS, TIERS, type AlmanacDuizhao, type AlmanacJudgedData, type EventId } from '../src/domain/almanacShared';
import { bookRows, bookTallyShort } from '../src/domain/booksSay';
import { BOOKS } from '../src/domain/dianjiBooks';
import { toFanFor } from '../src/domain/fanti';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/\r/g, '').replace(/&nbsp;/g, ' ').replace(/<span class="vh">[^<]*<\/span>/g, '') /* 只给读屏念的不算印章 */;

describe('介绍页「从头推一遍」：每一格都是程序算的', () => {
  const covers = [...page.matchAll(/<span class="tome"><b class="shu">([^<]+)<\/b>((?:<i class="[\w ]+">[^<]+<\/i>)+)<\/span><small>([^<]+)(?:<small>([^<]+)<\/small>)?</g)];
  it('八本书封：名字、次序同评级用的那八部，朝代照典籍书目', () => {
    expect(covers.map((m) => m[1])).toEqual([...RATING_BOOKS]);
    const era: Record<string, string> = { 玉匣记: 'B018', 协纪辨方书: 'B007', 诹吉便览: 'B066', 鳌头通书: 'B013', 臞仙肘后神枢: 'B079', 董公选择日要览: 'B015', 剋择讲义: 'B050' };
    for (const [, name, , a, b] of covers) for (const said of [a, b]) if (era[name] && said && /\d{4}|[晋唐宋元明清]/.test(said)) expect(BOOKS[era[name]].era.replace(/[为，]/g, ''), name).toContain(/\d{4}/.exec(said)?.[0] ?? said.replace('官修', '').replace('为', ''));
  });
  it('搬家、开业、祭祀三件，八部书各盖什么章，和「每部书怎么说」一格不差', () => {
    ([['banjia', '搬家'], ['kaiye', '开业'], ['jisi', '祭祀']] as [EventId, string][]).forEach(([e, label], i) => {
      const day = eventMonth('2027-04', e).days[16] as AlmanacJudgedData;
      const rows = bookRows(duizhaoOf('2027-04-17', e) as AlmanacDuizhao, day, e, label);
      const says = new Map(rows.map((r) => [r.name.replace(/[《》]/g, ''), r]));
      for (const [, name, stamps] of covers) {
        const stamp = [...stamps.matchAll(/<i class="(\w+)(?: shu)?">([^<]+)<\/i>/g)][i];
        const want = { yes: '宜', no: '忌', mute: (name === '玉匣记' && /^不宜/.test(says.get(name)!.also ?? '') ? '另说不宜' : says.get(name)!.day)?.split('，')[0] ?? (name === '剋择讲义' ? '没说忌' : '没提') /* 《剋择讲义》只查忌，和 App、各事项页同一说法 */, same: '同协纪' }[says.get(name)!.says];
        expect(stamp[2], `${label}·${name}`).toBe(want);
        expect(stamp[1]).toBe(({ 宜: 'yi', 忌: 'ji' } as Record<string, string>)[want] ?? 'mu');
      }
      // 下面逐条写的，正好是说了话的那几部
      const list = page.split(`<div class="verdict" id="${['move', 'open-shop', 'worship'][i]}"`)[1].split('</ul>')[0];
      for (const r of rows) if (r.says === 'yes' || r.says === 'no') expect(list, r.name).toContain(r.name.replace('《协纪辨方书》', '《协纪》').replace('《臞仙肘后神枢》', '《臞仙》'));
      expect((list.match(/<i class="yi">/g) ?? []).length, label).toBe(day.zonghe!.yes.length);
      expect((list.match(/<i class="ji">/g) ?? []).length, label).toBe(day.zonghe!.no.length);
    });
  });
  it('农历、三柱照历法算', () => {
    const l = Solar.fromYmd(2027, 4, 17).getLunar();
    expect(page).toContain(`<div>农历${l.getMonthInChinese()}月${l.getDayInChinese()}<div class="gz shu"><span>${l.getYearInGanZhi()}年</span><span>${l.getMonthInGanZhi()}月</span><mark>${l.getDayInGanZhi()}日</mark></div></div>`);
  });
});

describe('首屏答案卡「几部书说可以」：和点进去看到的同一个数', () => {
  it('官网那份预告（scope=month）的 say 就是 App「每部书怎么说」头一句；App 自己那份照旧给全文、不带 say', () => {
    for (const [e, m] of [['banjia', '2027-01'], ['kaiye', '2027-04'], ['titou', '2027-01'], ['chuxing', '2027-02']] as [EventId, string][]) {
      const site = teaserOf(m, e, undefined, null, undefined, undefined, false, undefined, undefined, 'month');
      const app = teaserOf(m, e, undefined, null, undefined, undefined, false, undefined, undefined, 'now');
      const open = app.lead?.books ? app.lead : app.best!;
      const books = open.books!;
      const tally = bookTallyShort(bookRows(books.duizhao, books.judged, e, ''));
      expect([site.best!.date, site.lead?.date].includes(open.date), e).toBe(true);
      expect(site.lead?.date === open.date ? site.lead.say : site.best!.say, e).toBe(tally);
      expect(open.say).toBeUndefined();
      if (site.spring) expect(site.spring.before!.say).toMatch(/^(?:这天是(?:除夕|大年初一)；)?(?:《|几部书)/);
    }
  });
  it('页面把这句单放一行，没有的（结婚、领证、出错）空着', () => {
    expect(page).toContain('<span class="ask-b"></span>');
    expect(page).toContain("el('b').textContent = b || ''");
  });
});

describe('择吉专页（第三十三批重做）', () => {
  const NOW = new Date('2026-12-25T02:00:00Z'), strip = (h: string) => h.replace(/<(style|script)[\s\S]*?<\/\1>|<[^>]+>/g, '');
  const html = zeriPage('/zeri/banjia', false, NOW).html;
  it('不拆的词两张表和介绍页一字不差；排字只加标签，不改字', () => {
    const at = (k: string) => new Function(`return ${new RegExp(`var ${k} = ('[\\s\\S]*?');\\n`).exec(page)![1]}`)() as string;
    expect(TERMS).toBe(at('T'));
    expect(FUNC).toBe(at('F'));
    for (const h of [html, gengxinPage(false), zeriPage('/zeri/', false, NOW).html]) expect(strip(typeset(h))).toBe(strip(h));
  });
  it('盖「宜」的章数就是下面说的几部书；大日期和等级同一个答案', () => {
    const card = html.split('class="card ans"')[1].split('</section>')[0];
    expect(card.match(/<i>宜<\/i>|臞仙肘后神枢<\/b><i class="shu">上吉/g) /* 《臞仙》写「上吉」，算一票宜 */).toHaveLength(Number(/(\d) 部书说可以/.exec(card)![1]));
    expect(card).toContain('1月23日（周六）');
  });
  it('字号、圆角只用定好的几种；繁体不用 PMingLiU', () => {
    const css = /<style>([\s\S]*?)<\/style>/.exec(html)![1];
    expect([...new Set([...css.matchAll(/font(?:-size)?:[^;}]*?(\d+)px/g)].map((m) => Number(m[1])))].filter((n) => ![13, 14, 16, 17, 18, 20, 24, 28, 34, 44, 48].includes(n))).toEqual([]);
    expect([...new Set([...css.matchAll(/border-radius:(\d+)px/g)].map((m) => Number(m[1])))].filter((n) => ![4, 10, 12, 16].includes(n))).toEqual([]);
    expect(css).not.toContain('PMingLiU');
  });
  it('日子改不了的先说照常去，不当面写今天凶；祭灶先说小年', () => {
    for (const [e, say] of [['kaoshi', '照常去考'], ['qiuyi', '照常去'], ['shangren', '照常去报到'], ['chuxing', '照常走']]) {
      const t = strip(zeriPage(`/zeri/${e}`, false, NOW).html);
      expect(t.indexOf(say), e).toBeGreaterThan(0);
      expect(t.indexOf(say), e).toBeLessThan(t.indexOf('八部书怎么说'));
      expect(t, e).not.toMatch(/今天12月25日（周五）大?凶/);
    }
    const j = strip(zeriPage('/zeri/jizao', false, NOW).html);
    expect(j.indexOf('小年祭灶')).toBeLessThan(j.indexOf('八部书怎么说'));
  });
});

describe('朋友点开的分享链接：黄历没下载完、没有脚本时也看得懂', () => {
  it('写哪天、什么事、好不好，一个主按钮，再给一页不用脚本的', () => {
    const h = appPage(new URL('https://x/s/kaiye/2026-12-25'))!.html, body = h.split('<body>')[1];
    for (const x of ['朋友发给你的日子：开业', '2026年12月25日（周五）', '>大凶<' /* 原拿正月初四当例子：那天照习俗开工，不再先说大凶（round40-7b） */, '/huangli/app/#/pick?e=kaiye&amp;m=2026-12&amp;d=2026-12-25', '/huangli/zeri/kaiye']) expect(body).toContain(x);
    expect(body.match(/class="btn"/g)).toHaveLength(1);
    expect(appPage(new URL('https://x/s/today/2026-12-25'))!.html).toContain('朋友发给你的黄历');
  });
});

describe('专页发到微信里的小图（7.04）', () => {
  const card = (u: string) => /og:image" content="([^"]*)"/.exec(zeriPage(u, false, new Date('2026-12-24T04:00:00Z')).html)![1];
  it('写的就是标题里那一天、那一等；目录页、写错的地址用总图', () => {
    for (const u of ['/zeri/banjia', '/zeri/banjia/2027-02', '/zeri/jiaqu/2027-01']) {
      const h = zeriPage(u, false, new Date('2026-12-24T04:00:00Z')).html, [, m, d, t] = /\/s\/card\/\d{4}-(\d\d)-(\d\d)-(\d|x)(?:-\w+)?\.png$/.exec(card(u))!;
      expect(h, u).toContain(`${+m}月${+d}日`);
      if (u.includes('jiaqu')) expect(t).toBe('x'); else expect(h, u).toContain(`>${TIERS[+t]}<`);
    }
    for (const u of ['/zeri/', '/zeri/nope']) expect(card(u)).toBe('https://wengualabs.com/huangli/img/og.png');
  });
});

describe('过节那天分享「今日」（7.07，走查 r38h）', () => {
  const title = (d: string) => /<title>([^<]*?)｜问卦/.exec(appPage(new URL(`https://x/s/today/${d}`))!.html)![1].split('黄历：')[1];
  it('标题先说节日，不拿「大事另挑日子」去发；平常日子照旧', () => {
    expect(title('2026-12-25')).toBe('圣诞节，和家里人、朋友聚一聚');
    expect(title('2027-02-06')).toBe('大年初一，拜年、派红包，见面说句吉利话'); // 和今日页首句同一句（1b27881e 起）
    expect(title('2027-02-07')).toMatch(/^正月初二，走亲戚、回娘家/);
    expect(title('2027-09-15')).toBe('中秋，赏月、吃月饼、一家团圆');
    expect(title('2026-12-31')).toBe('大事另挑日子，平常事照常');
  });
});

describe('按事看吉日目录右边那个日子（7.05）', () => {
  const T = { tier: '上吉' as const, date: '2027-01-02' }, none = { top: 0, flat: 0 }, day = { tier: '平' as const };
  it('快照另存的那天先用；三个月里没有好日子又没存的不乱写；祭灶照小年', () => {
    const months = [none, none, { ...none, flat: 1, best: { date: '2027-02-17', tier: '平' } }] as never;
    expect(nextDay('dongtu', { day, months, ans: { date: '2027-03-06', tier: '次吉' } })).toEqual({ date: '2027-03-06', tier: '次吉' });
    const all = { jizao: { day, months, ans: T }, dongtu: { day, months, ans: { date: '2027-03-06', tier: '次吉' as const } } };
    const t = zeriPage('/zeri/', false, new Date('2026-12-24T04:00:00Z'), undefined, all).html.replace(/<style>[^]*?<\/style>/, '').replace(/<[^>]+>/g, '');
    expect(t).toMatch(/1月30日周六小年/);
    expect(t).toMatch(/3月6日周六次吉/);
  });
  it('最上面几件标题就写着「最近挑哪天」：没有预先算好的也在服务端写出日子、星期和等级，和点进去同一天；北京时间过了零点，昨天的不留', () => {
    const top = (at: string) => [...zeriPage('/zeri/', false, new Date(at)).html.split('最近挑哪天</h2>')[1].split('</ul>')[0].matchAll(/href="[^"]*\/(\w+)">[^]*?<\/li>/g)].map((m) => [m[1], /class="nw">(\d+月\d+日)<\/span><span class="nw"><span class="desc">(周.|清明|大年初一)(?:<span class="cnh">，工作日<\/span>)?<\/span><b class="seal/.exec(m[0])?.slice(1).join('（') + '）'] as const);
    const dated = (at: string) => top(at).filter(([e]) => e !== 'jiaqu' && e !== 'lingzheng'); // 结婚、领证要看生肖，不给一个日子（第十二轮盲审加的两行）
    const before = dated('2026-12-27T15:59:00Z'), after = dated('2026-12-27T16:01:00Z');
    expect(zeriPage('/zeri/', false).html.split('最近挑哪天</h2>')[1].split('</ul>')[0].match(/按生肖看 ›/g)).toHaveLength(2);
    expect(before).toHaveLength(6);
    for (const [e, d] of before) expect(zeriPage(`/zeri/${e}`, false, new Date('2026-12-27T15:59:00Z')).html.replace(/<[^>]+>/g, ''), e).toContain(d.split('（')[0]);
    expect(before.find(([e]) => e === 'titou')![1]).toBe('12月27日（周日）');
    expect(after.map(([, d]) => d).join()).not.toMatch(/undefined|12月27日/);
  }, 60_000);
});

describe('官网繁体标题的宋体：和网页版同一份，看简体的不下', () => {
  const names = (t: string) => [...new Set(t.match(/fan-\d00-[0-9a-f]{8}\.woff2/g) ?? [])].sort();
  const app = names(readFileSync('src/serif-fan.css', 'utf8'));
  const fanPage = zeriPage('/zeri/jiaqu', true).html;
  it('三处写的是同一个文件，文件在', () => {
    expect(app).toHaveLength(2);
    for (const f of app) expect(existsSync(`public/assets/${f}`), f).toBe(true);
    expect(names(page)).toEqual([app[1]]);
    expect(names(fanPage)).toEqual([app[1]]);
    expect(gengxinPage(true)).toContain(app[1]);
  });
  it('专页简体一个字都不提；介绍页只写在繁体那一条里，省流量、网慢的那一条不写', () => {
    expect(zeriPage('/zeri/jiaqu', false).html).not.toMatch(/WG Fan|fan-\d00/);
    const rules = [...page.split('</style>')[0].replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel, b]) => b.includes('WG Fan') && !sel.includes('@font-face'));
    expect(rules.map(([, sel]) => sel.trim())).toEqual([':root:lang(zh-Hant)']);
    expect(fanPage).toContain(":root:lang(zh-Hant):not([data-local-fonts]){--song:'WenguaDot'");
    expect(fanPage).toContain('saveData');
  });
  it('两处用宋体写的字，转成繁体都在这份字体里（缺了照 scripts/fan-rare-chars.ts 头上那行重建）', () => {
    let out = '';
    try { out = execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-X', 'utf8', '-c', "from glob import glob\nfrom fontTools.ttLib import TTFont\nfor g in ('public/assets/fan-400-*','public/assets/fan-600-*','public/assets/topic-*','../../site/huangli/heading-*'): print(''.join(chr(c) for c in sorted(TTFont(glob(g)[0]).getBestCmap()) if c>32), '竖' if 'vmtx' in TTFont(glob(g)[0]) else '缺竖排格高', sep='\\t')"], { encoding: 'utf8' }); } catch { return; } // 没装 fonttools 的机器（云端）跳过
    const rows = out.trim().split(/\r?\n/).map((r) => r.split('\t'));
    expect(rows.map((r) => r[1])).toEqual(rows.map(() => '竖')); // 书封竖排：没有格高，Chrome 按 1.45 字一格排，书名冲出书封
    const [a, b, ...site] = rows.map((r) => r[0]);
    expect(a).toBe(b);
    const heads = [page, fanPage].flatMap((t) => [...t.matchAll(/<h[1-3][^>]*>([^]*?)<\/h[1-3]>/g)].map((m) => m[1].replace(/<[^>]+>/g, '')));
    expect([...new Set(toFanFor('')(site.join('') + heads.join('')))].filter((c) => /[\u3001-\u9fff]/.test(c) && !a.includes(c)).join('')).toBe('');
  });
});
