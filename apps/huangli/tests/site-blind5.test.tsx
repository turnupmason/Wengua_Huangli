import { describe, expect, it } from 'vitest';
import { searchEvents } from '../src/domain/eventSearch';
import { existsSync, readFileSync } from 'node:fs';
import { eventMonth, siteSkip, suiPoOf, teaserOf, yearCount } from '../server/almanac';
import { kidSkip, skipPlain } from '../src/domain/nearBest';
import { approxBoth, fxRegion } from '../src/domain/products';
import { skipDays } from '../src/services/ahead';
import { TU_WANG, isTuWang } from '../server/yuxiaji';
import { URGENT_SANG, compareZonghe, noHourDay, tierOf, type EventId } from '../src/domain/almanacShared';
import { answerOf, zeriPage } from '../server/zeri';
import { MONTH_TOPICS, chiKou, monthPage, monthWindow, weddingPick, wedMonth, type WedYear, oneCount } from '../server/zeriMonth';
import { publishedHoliday } from '../src/domain/holidayTables';
import { WORK_FIRST } from '../src/services/pickArgs';
import { SAMPLES } from '../src/domain/sampleSheet';

const first = (ev: EventId, m: string) => [...eventMonth(m, ev).days].sort(compareZonghe)[0];
/** 官网第二十五轮盲审：同级里先给没忌讳的；逢上的写明，等级不变。 */
describe('同级排后：岁破、土王用事', () => {
  it('同级里有不逢岁破的，不先写逢岁破的', () => {
    for (const [ev, m] of [['xiuchu', '2027-02'], ['zhuangxiu', '2027-06'], ['zuoce', '2027-06'], ['chuhuo', '2027-10']] as [EventId, string][]) expect(suiPoOf(ev, first(ev, m).date), `${ev} ${m}`).toBe(false);
  });
  it('《协纪》点名忌的事，逢土王用事都说一声、同级排后，不改等级', () => {
    for (const ev of Object.keys(TU_WANG) as EventId[]) for (const d of eventMonth('2027-01', ev).days) {
      expect(!!d.cautions.some((c) => c.includes(`《协纪辨方书》说忌${TU_WANG[ev]}`)), `${ev} ${d.date}`).toBe(isTuWang(d.date));
      expect(!!d.zonghe!.back?.some((x) => x.startsWith('土王用事')), `${ev} ${d.date}`).toBe(isTuWang(d.date));
    }
    expect(tierOf(eventMonth('2027-01', 'zaizhong').days.find((d) => d.date === '2027-01-29')!)).toBe('上吉');
  });
  it('没单独立规则的事不带', () => expect(eventMonth('2027-01', 'chuxing').days.some((d) => d.cautions.some((c) => c.includes('土王用事')))).toBe(false));
  it('事项页规则写明岁破', () => expect(zeriPage('/zeri/xiuchu', false, new Date('2026-12-31T04:00:00Z')).html).not.toContain('清明、过年和民间忌讳'));
});

describe('第二十五轮：头几位问到的', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('两人属相相冲：结婚、领证、订婚页都答，目录搜得到', () => {
    for (const p of ['jiaqu', 'lingzheng/2027-02', 'dinghun']) expect(html(p), p).toContain('id="chong"');
    expect(html('')).toContain('兔鸡相冲');
  });
  it('订婚全年表每行写冲谁', () => expect(html('dinghun').match(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g)!.length).toBeGreaterThanOrEqual(11));
  it('拆旧和室内装修分得清；元旦工人不开工，头一个推后面的', () => {
    expect(html('chaiwu')).toContain('href="/huangli/zeri/zhuangxiu">室内装修</a>');
    expect(html('chaiwu')).toContain('那天放假，工人多半不开工');
  });
});

describe('第二十五轮：目录搜得到、先后说得清', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  const keys = (href: string) => new RegExp(`<li data-k="([^"]*)"[^>]*><a href="${href}"`).exec(html(''))![1].split(' ');
  it('各行各业常说的词落到该去的那件', () => {
    for (const [ev, ws] of [['kaoshi', ['教师编', '教师招聘', '特岗']], ['qiyue', ['三方协议', '租厂房', '设备']], ['anji', ['买设备', '买机器']], ['banjia', ['搬工厂', '搬仓库']], ['kaiye', ['投产', '新厂开业']], ['titai', ['理胎发']]] as [string, string[]][]) for (const w of ws) expect(keys(`/huangli/zeri/${ev}`), `${ev} ${w}`).toContain(w);
  });
  it('回国过年指到专页，想问一件事指到小六壬', () => {
    for (const w of ['回国过年', '过年回家', '过年机票']) expect(keys('/huangli/zeri/chunjie-chuxing'), w).toContain(w);
    for (const w of ['算卦', '占卜', '小六壬']) expect(keys('/huangli/app/#/tuisuan/xiaoliuren'), w).toContain(w);
    expect(html('chunjie-chuxing')).toContain('想赶年夜饭的'); expect(html('maifang')).toContain('看<a href="/huangli/zeri/qiyue">签约交易</a>');
  });
  it('月份那一栏不塞年份，免得压到右边的字（第二十六轮盲审）', () => {
    for (const e of ['banjia', 'titou', 'chubin']) for (const [, lab] of html(e).matchAll(/<b class="lab">([\s\S]*?)<\/b>/g)) expect(lab.replace(/<span class="yy">.*?<\/span>/, '').replace(/<[^>]+>/g, '').length, lab).toBeLessThanOrEqual(4);
  });
  it('不合适的生肖合成一句写', () => expect(html('lingzheng/2027-03')).not.toMatch(/的女方、属/));
  it('正月剃头同级排后，写明有这个说法', () => {
    const d = eventMonth('2027-03', 'titai').days.find((x) => x.date === '2027-03-06')!;
    expect(d.zonghe!.back).toContain('正月（民间有正月不剃头的说法）'); expect(first('titai', '2027-03').date).not.toBe(d.date);
  });
  it('请客的周末让开赤口日：给了逢赤口的，十天里一定没有一样好又不逢的', () => {
    for (let m = 1; m <= 12; m++) {
      const ym = `2027-${String(m).padStart(2, '0')}`, w = teaserOf(ym, 'bairi', undefined, '2026-12-31').weekend;
      if (!w || !chiKou('bairi', w.date)) continue;
      const as = ['上吉', '次吉', '平'], near = eventMonth(ym, 'bairi').days.filter((d) => d.date > w.date && Date.parse(d.date) - Date.parse(w.date) <= 10 * 864e5 && [0, 6].includes(new Date(d.date).getUTCDay()) && as.includes(d.zonghe!.tier) && as.indexOf(d.zonghe!.tier) <= as.indexOf(w.tier));
      expect(near.filter((d) => !chiKou('bairi', d.date)).map((d) => d.date), w.date).toEqual([]);
    }
    expect(teaserOf('2027-02', 'bairi', undefined, '2026-12-31').best?.date).toBe('2027-02-21'); // 20 日逢赤口又是元宵，给 21 日
  });
  it('开工五天逐天写等级', () => expect(html('kaigong')).toMatch(/单按择日书看：初[四五六七八、初]+是「(大凶|凶)」/));
});

describe('第二十六轮', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('写了赤口日的页，说清赤口是什么、算没算进等级', () => {
    for (const p of ['yanke', 'manyue', 'bairi']) expect(html(p), p).toContain('所以逢上就降一等');
  });
  it('宴客、拍照有全年一览，搜散伙饭找得到', () => {
    for (const p of ['yanke', 'xiezhen']) expect(html(p), p).toContain('全年一览');
    expect(html('')).toContain('散伙饭');
  });
  it('生肖格换了一天的，写明上面那天也是同一等', () => {
    expect(html('jiaqu/2027-12').replace(/<[^>]+>/g, '')).toMatch(/新娘属羊[^新]*12月3日周五也是平/);
  });
  it('比较要会员、两天各查一次等级免费，都写清', () => { expect(html('jiaqu')).toContain('挑日子、比较、定稿要会员'); expect(html('jiaqu')).toContain('家里给了日子，免费查等级'); });
});

describe('第二十七轮', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('全年一览每行写冲谁；考试也写，说明定好了的照常去', () => {
    for (const p of ['anchuang', 'zhuangxiu', 'manyue', 'yanke']) { const y = html(p).split('id="year"')[1]; expect((y.match(/冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/g) ?? []).length, p).toBeGreaterThanOrEqual(9); expect(y, p).toContain('换一天'); }
    expect(html('kaoshi').split('id="year"')[1].split('</section>')[0]).toMatch(/定好了的照常去考[^]*冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]/); // 第二十九轮 k06、k27：别的页都写，独缺这页
  });
  it('一次排好的几张单，都能先看样单', () => { for (const [p, k] of [['jiaqu', 'marriage'], ['anchuang', 'marriage'], ['zhuangxiu', 'zhuangxiu'], ['kaiye', 'kaidian'], ['manyue', 'baobao'], ['chubin', 'sangshi']]) { expect(html(p), p).toContain(`#/pro?sample=${k}`); expect(Object.keys(SAMPLES), k).toContain(k); } });
  it('搜送日子、请期，指到结婚、订婚', () => {
    for (const w of ['送日子', '请期']) for (const p of ['jiaqu', 'dinghun']) expect(new RegExp(`<li data-k="([^"]*)"[^>]*><a href="/huangli/zeri/${p}"`).exec(html(''))![1].split(' '), `${p} ${w}`).toContain(w);
  });
});
describe('第二十七轮：做牙、土地公、试用取消', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html;
  it('祭祀、祈福写出下两个做牙的日子，腊月十六写尾牙', () => { for (const p of ['jisi', 'qifu']) expect(html(p).replace(/<[^>]+>/g, ''), p).toMatch(/公司、店家初二、十六做牙的，最近是1月9日和1月23日（尾牙），可以设前一晚提醒/); });
  it('搜土地公先指到祭祀和提醒', () => { const dir = html(''); for (const h of ['/huangli/zeri/jisi', '/huangli/app/#/tixing\\?to=moon']) expect(new RegExp(`<li data-k="([^"]*)"[^>]*><a href="${h}"`).exec(dir)![1].split(' '), h).toContain('土地公'); });
});
describe('第二十七轮：择日师、丧家、编审', () => {
  const at = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(`/zeri/${p}`, false, at).html, keys = (h: string) => new RegExp(`<li data-k="([^"]*)"[^>]*><a href="${h}"`).exec(html(''))![1].split(' ');
  it('丧事最近能用哪天：官网和黄历同一天', () => {
    const next = (m: string, k: number) => { const n = Number(m.slice(0, 4)) * 12 + Number(m.slice(5)) - 1 + k; return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`; };
    for (const ev of URGENT_SANG) for (const t of ['2026-12-31', '2027-01-05', '2027-01-30', '2027-02-09', '2027-03-14']) {
      const m = t.slice(0, 7), months = [0, 1, 2].map((k) => teaserOf(next(m, k), ev, undefined, k ? null : t, undefined, undefined, false, t, undefined, 'month'));
      expect(yearCount(m, ev, undefined, t).near?.date, `${ev} ${t}`).toBe(answerOf(ev, t, months).date);
    }
  });
  it('搜起造、入塔、上山、离婚都有着落；离婚不叫小事', () => {
    for (const w of ['起造', '竖造', '造屋']) expect(keys('/huangli/zeri/xiuzao'), w).toContain(w);
    for (const w of ['入塔', '上山']) expect(keys('/huangli/zeri/anzang'), w).toContain(w);
    expect(html('')).toMatch(/离婚、办离婚手续[\s\S]{0,200}照约好的那天去办/);
  });
  it('考试那天自己就是次吉，不说往后这些天里没有', () => { expect(html('kaoshi')).toContain('在这之前没有上吉、次吉的工作日'); });
  it('装修、安门好日子在周末的月份另给工作日；调休上班写明；表里写的是先挑等级最高的，一样高就挑最早的', () => {
    const y = html('zhuangxiu').split('id="year"')[1].replace(/<[^>]+>/g, ''); expect(y).toContain('要工作日，用6月16日（次吉）'); expect(y).toContain('大陆调休上班'); expect(y).toContain('先挑等级最高的；一样高的，先挑白天有好钟点、又没忌讳的，再挑最早的');
    expect(html('anmen').split('id="year"')[1].replace(/<[^>]+>/g, '')).toContain('要工作日，用12月28日（次吉）');
  });
  it('安床和入宅谁先谁后写明，给两样都合适的日子', () => { for (const p of ['banjia', 'anchuang']) { const t = html(p).replace(/<[^>]+>/g, ''); expect(t, p).toContain('安床可以和入宅同一天，也可以早几天先安好，两样都合适的有1月23日（周六）、4月17日（周六）'); expect(t).not.toContain('{{'); } });
  it('搜安财神、财神爷指到安神位；铺面指到签约；收银台有着落', () => { for (const w of ['安财神', '财神爷']) expect(keys('/huangli/zeri/chuhuo'), w).toContain(w); expect(keys('/huangli/zeri/qiyue')).toContain('铺面'); expect(html('')).toContain('摆收银台'); });
  it('海外会不同的不只交节气', () => expect(html('banjia/2027-11')).toContain('交节气、上下弦、初一、十五前后那几天'));
  it('盖房三件能排单、看样单；白事图例不说好日子', () => {
    for (const p of ['xiuzao', 'shangliang', 'shuzhu']) expect(html(p), p).toContain('#/pro?sample=zaozang');
    expect(html('chubin').match(/<p class="legend">.*?<\/p>/)![0]).not.toContain('好日子');
  });
});
/** 官网第二十七轮盲审后半（i17、i25）。 */
describe('冲宝宝的日子不推；官网和 App 没填资料时同一天', () => {
  const html = (p: string) => zeriPage(`/zeri/${p}`, false, new Date('2026-12-31T04:00:00Z')).html;
  it('满月酒、百日宴、剃胎头推的那天，不冲那阵子的宝宝', () => {
    for (const ev of ['manyue', 'bairi', 'titai'] as EventId[]) for (const y of [2027, 2028]) for (let i = 1; i <= 12; i++) {
      const m = `${y}-${String(i).padStart(2, '0')}`, t = teaserOf(m, ev, undefined, null, undefined, undefined, false, undefined, undefined, 'month'), hit = new Set(kidSkip(ev, `${m}-01`, 31));
      for (const d of [t.lead?.date, t.best?.date]) expect(!!d && hit.has(d), `${ev} ${d}`).toBe(false);
    }
    expect(kidSkip('manyue', '2027-10-01', 1)).toEqual(['2027-10-01']); // 冲羊，那阵子满月的全属羊
    expect(kidSkip('banjia', '2027-10-01', 31)).toEqual([]);
  });
  it('过年前后，两边让开的是同一批日子', () => {
    for (const ev of ['anchuang', 'yangzi', 'famu', 'titai', 'jizao'] as EventId[]) expect([...siteSkip(ev, '2027-02')], ev).toEqual(skipPlain(ev, '2027-02-01', () => false));
  });
  it('填了宝宝生日的，按那个生日判，不再按大概的月份让开', () => {
    const off = () => false, one = skipDays('manyue', '2027-10-01', { kids: [{ name: '', birth: '2026-09-01' }] } as never, '2026-12-31', off);
    expect(one).not.toContain('2027-10-01');
    expect(skipDays('manyue', '2027-10-01', {}, '2026-12-31', off)).toContain('2027-10-01');
  });
  it('搬家、安床页答得了「家里有孕妇」；胎神那条点过去就能勾', () => {
    for (const p of ['banjia', 'anchuang']) expect(html(p), p).toContain('#/today?jia=1&yun=1"><span class="nw">勾上「家有孕妇」');
    expect(html('')).toMatch(/#\/today\?jia=1&(?:amp;)?yun=1"[^>]*>(?:<[^>]+>)*胎神在哪/);
  });
  it('按月的结婚页，两张卡直接挨着排，不另套一层（套了就贴在一起）', () => { for (const p of ['lingzheng/2027-02', 'jiaqu/2027-04']) expect(html(p), p).not.toContain('<div id="yue"'); });
  it('更早那天没推的理由各写各的：只有装修说工人不开工', () => { for (const p of ['chuhuo', 'qiyue', 'qiuyi', 'yangzi']) expect(html(p), p).not.toContain('工人多半不开工'); expect(html('chuhuo')).toContain('只是赶上除夕，老辈人多避开'); });
  it('大寿、祖坟找得到对的那件；扫墓写明清明单按书看是什么', () => { const t = html(''), row = (e: string) => t.match(new RegExp(`<li[^>]*data-e="${e}"[^>]*>`))?.[0] ?? t.match(new RegExp(`<li(?:(?!</li>)[\\s\\S])*/zeri/${e}"`))![0]; expect(row('yanke')).toContain('大寿'); expect(row('gaizang')).toContain('祖坟'); expect(html('yanke')).toContain('老人做寿也算'); expect(html('saomu')).toContain('照习俗去的不用理会'); });
  it('欧元区按欧元折算，页面和 App 同一个数', () => { expect(fxRegion(['en-IE'], 'Europe/Dublin')).toBe('EU'); expect(approxBoth('EU')).toBe('约合欧元 €28 / 年、€5.70 / 月'); const t = readFileSync('../../site/huangli/index.html', 'utf8'); expect(t).toContain('data-fx="EU" data-month="€5.70" hidden>约合欧元 €28'); });
  it('比一比那张表三家都有', () => { const t = readFileSync('../../site/huangli/index.html', 'utf8').match(/<table class="cmp">[\s\S]*?<\/table>/)![0]; for (const r of t.match(/<tr>[\s\S]*?<\/tr>/g)!.slice(1)) expect(r.match(/<td/g), r).toHaveLength(3); });
});
/** 第二十七轮盲审 i09、i26。 */
describe('领证：图好记的那天、这个月没有的生肖、各月是哪些生肖', () => {
  const today = '2026-12-31', wed: WedYear = {}, L = MONTH_TOPICS.find((t) => t.slug === 'lingzheng')!;
  for (const m of monthWindow(today)) wed[`${m}c`] = wedMonth(m, true);
  const text = (m: string) => monthPage(L, m, today, wed).body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '');
  it('2 月 14 日、5 月 20 日照实写上不上班、按书看怎么样', () => {
    expect(text('2027-02')).toContain('想2月14日去领的：那天周日，大陆调休上班，去以前先问当地民政局开不开；按书看，对哪个生肖都算不上好日子。图这天好记的，照常去。');
    expect(text('2027-05')).toContain('想5月20日去领的：按书看');
    expect(text('2027-03')).not.toContain('去领的：');
    expect(zeriPage('/zeri/', false, new Date('2026-12-31T04:00:00Z')).html).toMatch(/lingzheng\/2027-02"[^]{0,60}2月14日(?:<[^>]+>)*领证/);
  });
  it('没有的那格写最近哪天有，点过去那天对得上', () => {
    const html = monthPage(L, '2027-02', today, wed).body, m = /<li><a href="([^"]*)"><b class="nm">女方属马<\/b>([^]*?)<\/li>/.exec(html)!;
    expect(m[2].replace(/<[^>]*>/g, '')).toBe('2月没有，最近3月4日平好日子要到6月16日');
    expect(m[1]).toContain('2027-03');
    const b = teaserOf('2027-06', 'jiaqu', { bride: '午' }, null, undefined, undefined, false, undefined, undefined, 'month', (d) => d !== '').best!;
    expect([b.date, b.tier]).toEqual(['2027-06-16', '次吉']);
  });
  it('全年一览写明是哪几个生肖', () => { expect(text('2027-02')).toContain('属兔、马的另挑；属鸡、猪可以考虑'); });
  it('正好相冲的出生年列到一百岁出头，不把 1934 年的说成影响小', () => {
    expect(zeriPage('/zeri/yanke', false, new Date('2026-12-31T04:00:00Z')).html.replace(/<[^>]*>/g, '')).toMatch(/做东的人（做寿看寿星）1934、1946、1994、2006年出生的正好相冲/);
  });
  it('搬家页：供神、孕妇两句在日子下面', () => {
    const h = zeriPage('/zeri/banjia', false, new Date('2026-12-31T04:00:00Z')).html;
    expect(h.indexOf('家里供神的')).toBeGreaterThan(h.indexOf('class="card ans'));
    expect(h.indexOf('看胎神在哪')).toBeGreaterThan(h.indexOf('class="card ans'));
  });
});
/** 第二十七轮盲审 i10、i20、i23。 */
describe('冲到的是谁、放假的不写平日、搜日常词不答非所问', () => {
  const html = (p: string) => zeriPage(`/zeri/${p}`, false, new Date('2026-12-31T04:00:00Z')).html, text = (p: string) => html(p).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, '');
  it('搬家看当家人、安灶看女主人，别人只提醒；签约这类不说「当家人」；入学不列上了年纪的', () => {
    expect(text('banjia')).toMatch(/当家人[\d、]+年出生的正好相冲，换一天好；.*?家里其他人冲到，不要紧，照样能办/);
    expect(text('anzao')).toMatch(/女主人[\d、]+年出生的正好相冲/);
    expect(text('qiyue')).not.toContain('当家人');
    expect(text('ruxue')).not.toMatch(/19[4-7]\d年?[^。]{0,12}出生的正好相冲/);
  });
  it('放假的那天写「放假」；工作日那行写明是上班日里最近的', () => {
    expect(text('kaiye/2027-10')).toMatch(/放假平日10月5日（周二）大陆国庆放假/);
    expect(text('qiyue/2027-02')).toContain('上班日里最近的上吉');
  });
  it('出行一月页：1 月 5 日也说到；养狗更早那天为什么没推', () => {
    expect(text('chuxing/2027-01')).toContain('1月5日（周二）也是「平」，照常走；想挑钟点的，要到晚上 22:10 以后');
    expect(text('naquan')).toContain('1月15日也是次吉，但一样忌「纳畜」');
  });
  it('跑步、走丢、本命年各有着落；劳动合同照常签', () => {
    const h = html('');
    expect(h).toMatch(/<li data-k="跑步 /); expect(h).toMatch(/宠物走丢/); expect(h).toMatch(/tuisuan\/benming/);
    expect(new RegExp(/data-no="([^"]*)"/.exec(/<li data-k="[^"]*领狗[^"]*"[^>]*>/.exec(h)![0])![1]).test('狗狗走丢')).toBe(true);
    expect(text('qiyue')).toContain('对方定了日子、有截止期的，照常签');
  });
});
/** 第二十七轮盲审 i27：日子多由单位定的面试，反而没有「日子定了」的入口。 */
it('介绍页点「面试」也有「日子定了」，考试页同一个去处', () => {
  const home = readFileSync('../../site/huangli/index.html', 'utf8');
  expect(home).toMatch(/id="ask-kao" href="\/huangli\/app\/#\/pick\?e=kaoshi" hidden>日子定了，去倒数/);
  expect(home).toContain("getElementById('ask-kao').hidden = a.dataset.e !== 'kaoshi'");
  expect(zeriPage('/zeri/kaoshi', false, new Date('2026-12-31T04:00:00Z')).html).toMatch(/pick\?e=kaoshi[^"]*">日子已经定了？填上，替你倒数/);
});
/** 第二十八轮盲审 j01（高雄）、j28（梅州择日师）。 */
describe('第二十八轮：农历七月、搜索词、样单', () => {
  const now = new Date('2026-12-31T04:00:00Z'), page = (p: string) => zeriPage(p, false, now).html, plain = (h: string) => h.replace(/<[^>]+>/g, '');
  it('安神位的全年一览也写农历七月', () => { expect(plain(page('/zeri/chuhuo'))).toMatch(/8月3日[^›]{0,60}农历七月，民间有忌讳/); });
  it('尾牙写日子，日课、完婚、起基、春酒搜得到；开工指到开工那页', () => {
    const h = page('/zeri/'), k = (w: string) => [...h.matchAll(/data-k="([^"]*)"/g)].some((m) => m[1].split(' ').includes(w));
    expect(plain(h)).toContain('尾牙是1月23日（周六）');
    for (const w of ['牙祭', '日课', '完婚', '起基', '春酒', '开工动土']) expect(k(w), w).toBe(true);
    expect(plain(h)).toContain('年后开工、复工看「开工吉日」');
  });
  it('拜天公：夜里拜的照旧', () => { expect(plain(page('/zeri/jisi'))).toContain('夜里 11 点到初九凌晨 1 点'); });
  it('几条旧讲究加起来才降等的，《剋择讲义》那条只说一遍', () => {
    expect(oneCount('5 部书说可以；《剋择讲义》有小忌（白虎日），不降等级；差在有 3 条旧讲究说这天不太好（小犯土日等），叠在一起降一等')).toBe('5 部书说可以；差在有 3 条旧讲究说这天不太好（小犯土日、白虎日等），叠在一起降一等');
    expect(oneCount('5 部书说可以；《剋择讲义》有小忌（白虎日），不降等级')).toContain('不降等级');
    expect(plain(page('/zeri/dongtu'))).not.toContain('单这一条不降等级');
  });
  it('活人做寿不出丧事（j03）：目录、黄历两处的搜索都认', () => {
    for (const q of ['做七十大寿', '妈妈做七十大寿', '做七十岁', '老人做七十']) expect(searchEvents(q).hits[0]?.id, q).toBe('yanke');
    expect(searchEvents('做七').hits[0]?.id).not.toBe('yanke');
    const re = page('/zeri/').match(/norm\(q\.value\)\.replace\(\/(.+?)\/,'做寿'\)/)![1]!;
    for (const q of ['做七十大寿', '做七十岁', '过80']) expect(q.replace(new RegExp(re), '做寿'), q).toBe('做寿');
    for (const q of ['做七', '做七的日期', '过二十天']) expect(q.replace(new RegExp(re), '做寿'), q).toBe(q);
  });
  it('只有「平」的月份逐天列全，写冲什么；说了共几天的，没列的写明在哪儿看（j09、j02）', () => {
    const m3 = plain(page('/zeri/banjia/2027-03'));
    expect(m3).toContain('可以考虑的有 4 天');
    for (const d of ['3月6日', '3月8日', '3月9日', '3月29日']) expect(m3.split('这个月只有「平」')[1], d).toContain(d);
    expect(m3).toContain('只有《玉匣记》说不宜；冲蛇');
    expect(plain(page('/zeri/qiyue/2027-05'))).toContain('1 天没列在这里，到月历上一天天点开看，免费');
  });
  it('大陆的放假、调休在海外收起，日子照列（j02）', () => {
    expect(page('/zeri/tiche/2027-05')).toMatch(/cnh">工作日<\/span><span class="abo">另一天/);
    expect(page('/zeri/kaiye/2027-10')).toMatch(/cnh">放假<\/span><span class="abo">平日/);
    expect(plain(page('/zeri/jiaqu/2027-10'))).toContain('大陆国庆放假');
  });
  it('白事（j08）：除灵先指到满七、百日；成服排在入殓后面，不给日期', () => {
    expect(page('/zeri/chuling')).toMatch(/tuisuan\/zuoqi">先算满七、百日是哪天/);
    const g = page('/zeri/').split('丧葬</h2>')[1]!.split('</details>')[0]!, names = [...g.matchAll(/class="nm">([^<]+)/g)].map((x) => x[1]);
    expect(names.slice(0, 5)).toEqual(['入殓', '成服戴孝', '出殡（移柩）', '斩草破土（葬）', '安葬']);
    expect(plain(g.split('class="nm">成服戴孝')[1]!.split('</li>')[0]!)).not.toMatch(/\d月\d/);
  });
  it('养猫：大字是平日的，「周末」那行给 2 月 20 日；相亲是平常小事（j10）', () => {
    expect(plain(page('/zeri/namao'))).toMatch(/周末2月20日（周六）/);
    expect(page('/zeri/')).toMatch(/data-k="跑步 相亲 /);
  });
  it('二月二写公历（j06）', () => { expect(plain(page('/zeri/titou'))).toContain('等二月二（2027年3月9日）'); });
  it('婚嫁样单三天都不刑、不冲新人', () => {
    const m = SAMPLES.marriage, zhi = [m.couple!.groom!, m.couple!.bride!], bad: Record<string, string> = { 巳: '亥寅申', 卯: '酉子' };
    for (const it of m.finals![0].items) expect(zhi.some((z) => bad[z].includes(it.judged!.ganzhi[1])), `${it.itemId} ${it.date}`).toBe(false);
  });
  it('替客户出的单先看婚嫁，丧事两张也点得开', () => {
    const h = readFileSync('../../site/huangli/index.html', 'utf8');
    for (const f of ['sheet-wed-client', 'sheet-wed-master', 'sheet-client-lg', 'sheet-master-lg']) { expect(h).toContain(`/huangli/img/${f}.webp`); expect(existsSync(`../../site/huangli/img/${f}-fan.webp`), f).toBe(true); }
  });
});

describe('第二十八轮盲审 j16、j17', () => {
  it('介绍页：两个主按钮排在答案上面，答案晚到不会把它们往下顶', () => {
    const h = readFileSync('../../site/huangli/index.html', 'utf8');
    expect(h.indexOf('<div class="ctas">')).toBeGreaterThan(0);
    expect(h.indexOf('<div class="ctas">')).toBeLessThan(h.indexOf('class="ask-out"'));
  });
});

describe('第二十八轮盲审 j18、j20', () => {
  const now = new Date('2026-12-31T04:00:00Z');
  const page = (p: string) => zeriPage(`/zeri/${p}`, false, now)!.html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, '');
  it('会员那栏：给孩子办的事写明可以改按那个孩子的出生年', () => {
    expect(page('ruxue')).toContain('也可以改按孩子的出生年筛');
    expect(page('banjia')).not.toContain('给孩子办的');
  });
  it('出行全年一览：只有清早能用的，另给一天同等级、白天能走的', () => {
    expect(page('chuxing')).toMatch(/7月11日（周日）[^上]{0,40}这个钟点赶不上的，用7月23日（周五，也是上吉）/);
  });
  it('没列全的好日子，说清月历上要逐天点', () => { expect(page('chuxing/2027-07')).toContain('其余1天没列在这里，到月历上一天天点开看，免费；会员在月历上一眼就能看到是哪几天'); });
});

describe('第二十八轮盲审 j21、j22、j23', () => {
  const now = new Date('2026-12-31T04:00:00Z');
  const html = (p: string) => zeriPage(`/zeri/${p}`, false, now)!.html;
  const page = (p: string) => html(p).replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>|\u2060/g, '').replace(/\s+/g, '');
  it('要上班办的事：头一张卡「要在工作日办的用」、标题、全年表给同一天', () => {
    let n = 0;
    for (const t of MONTH_TOPICS.filter((x) => WORK_FIRST.has(x.ev))) for (const m of monthWindow('2026-12-31')) {
      const s = page(`${t.slug}/${m}`), title = /<title>([^<]*)/.exec(html(`${t.slug}/${m}`))![1], alt = /工作日看(\d+月\d+日)/.exec(title)?.[1], say = /放假，要在工作日办的用(.*?（.*?）(?:，等得及就用\d+月\d+日（.*?）)?)/.exec(s)?.[1];
      if (!say) continue;
      n++;
      if (alt) expect(say, `${t.slug} ${m}`).toContain(alt);
      const row = page(t.slug).match(/要工作日，用\d+月\d+日/g)?.map((x) => x.slice(6)).find((x) => x.startsWith(`${Number(m.slice(5))}月`));
      if (row) expect(say, `${t.slug} ${m} 全年表`).toContain(row);
    }
    expect(n).toBeGreaterThan(3);
  });
  it('全年一览：周六那天是「平」的，工作日也有「平」就写出来', () => {
    const s = page('shangren');
    expect(s).toContain('要工作日，用2月26日（平）');
    expect(s).not.toContain('这个月工作日没有好日子');
  });
  it('请工人到家里做的，放假那天不当头一个推，官网、App 同一份', () => {
    const off = (d: string) => ((h) => !!h && !h.work)(publishedHoliday(d, 'cn'));
    for (const ev of ['zhuangxiu', 'anmen', 'xiuchu', 'zuoce', 'nibi', 'chaiwu'] as EventId[]) {
      expect(skipPlain(ev, '2026-12-01', off), ev).toEqual(skipDays(ev, '2026-12-01', {}, '2026-12-31', off));
      const d = answerOf(ev, '2026-12-31', monthWindow('2026-12-31').slice(0, 3).map((m, i) => teaserOf(m, ev, undefined, i ? null : '2026-12-31', undefined, undefined, false, '2026-12-31', undefined, 'month'))).date!;
      expect(off(d), `${ev} ${d}`).toBe(false);
    }
  });
  it('学坐、断奶也让开冲这阵子宝宝的日子；列到的写明', () => {
    for (const ev of ['zuolan', 'duanru'] as EventId[]) expect(kidSkip(ev, '2027-01-01', 90).length, ev).toBeGreaterThan(0);
    expect(page('zuolan')).toMatch(/2月26日（次吉，冲[鼠牛虎兔龙蛇马羊猴鸡狗猪]）/);
    expect(page('duanru')).toContain('「冲马」就是冲属马的人，宝宝属马就换一天。2027年立春后生的宝宝属羊，立春前生的属马。');
  });
  it('开业逢清明：大字旁边写，介意的用哪天紧跟着', () => {
    expect(page('kaiye/2027-04')).toMatch(/4月5日（周一）上吉逢清明[^。]{0,20}这天是清明[^。]*介意的用6月10日/);
    expect(page('kaiye/2027-04').match(/这天是清明/g)).toHaveLength(1);
  });
  it('要等晚上交节以后才算「平」的，考试页和出行页都写明', () => {
    expect(page('kaoshi')).not.toContain('赶时间1月5日'); // 白天按上个月算不推荐，整行不列（第二十九轮 k06）
    expect(page('chuxing')).toContain('1月5日（周二）不好不坏，照常走；想挑钟点的，要到晚上22:10以后（那时交小寒）');
  });
  it('只有大陆调休上班的那天：写明周六，海外不显示', () => {
    for (const ev of ['caiyi', 'caishouyi']) expect(html(ev), ev).toMatch(/10月9日（周六）<\/span><small>冲兔<\/small><small class="cnh">大陆调休上班<\/small>/);
  });
  it('「更早的那天也是」只用在同一等级', () => {
    for (const ev of ['anzao', 'zhuanglian', 'anmen', 'xiuchu']) { const m = /<b class="seal[^>]*>(上吉|次吉|平)<\/b>/.exec(html(ev))![1], x = /更早的.{0,14}也是「(..?)」/.exec(page(ev))?.[1]; if (x) expect(x, ev).toBe(m); }
  });
  it('结婚：新郎的生肖让这天再降一等的，页面写的和两人都填上的一样', () => {
    for (const m of ['2027-02', '2027-05', '2027-06', '2027-09']) {
      const w = weddingPick(m, null), solo = Object.fromEntries(w.good!.map((b) => [b, tierOf(eventMonth(m, 'jiaqu', { bride: b }).days.find((d) => d.date === w.date)!)]));
      const him = [...'子丑寅卯辰巳午未申酉戌亥'].filter((g) => !w.groomBad!.includes(g));
      const low = him.filter((g) => w.good!.some((b) => { const j = eventMonth(m, 'jiaqu', { bride: b, groom: g }).days.find((d) => d.date === w.date)!; return tierOf(j) !== solo[b] && !noHourDay(j); }));
      expect(w.lowHim, m).toEqual(low);
    }
    expect(page('jiaqu/2027-02')).toContain('新郎属鼠、龙、猴：先看新娘是哪一等，再降一等');
    expect(page('jiaqu/2027-02')).toContain('填上新郎的生肖，钟点可能变');
  });
});
/** 2026-12-31 自查：117 件事的头一张卡、「再看别的日子」逐页读过，把扫出的几类写成断言。 */
describe('逐页自查：说得出为什么', () => {
  const text = (ev: string) => zeriPage(`/zeri/${ev}`, false, new Date('2026-12-31T04:00:00Z'))!.html.replace(/<[^>]+>/g, '').replace(/\u2060/g, '');
  it('列到除夕、初一到初三的，写明那天是什么日子', () => {
    expect(text('famu')).toMatch(/2月5日（(上吉，)?除夕/);
    expect(text('suxiang')).toMatch(/2月6日（(周六，)?(只有[^，]*能用，)?上吉，大年初一）/);
  });
  it('丧葬的事：同一等里有没讲究的，先写没讲究的', () => expect(text('chuling')).toMatch(/2月26日（周五）[^]{0,30}次吉另有2月2日（次吉，岁破）/));
  it('只列办得了这件事的岁数', () => {
    expect(text('qiusi')).not.toContain('1933');
    expect(text('guanji')).toContain('2010年出生的');
    expect(text('guanji')).not.toContain('1950');
  });
  it('放假的周末也算放假；这个月只有「平」的工作日，照样给', () => {
    expect(text('zuoce')).toContain('1月2日（周六）更早，也是「次吉」，只是那天放假，工人多半不开工');
    expect(text('shangshu')).toContain('要工作日，用1月6日（平）');
  });
});
/** 官网第二十九轮盲审。 */
describe('第二十九轮：周末一行、只有「平」的月份、搜索', () => {
  const text = (u: string) => zeriPage(`/zeri/${u}`, false, new Date('2026-12-31T04:00:00Z'))!.html.replace(/<[^>]+>/g, '').replace(/\u2060/g, '');
  it('周末先给没忌讳的；更早那天只因调休跳过的，说一声', () => {
    expect(text('qiyue')).toMatch(/周末1月23日（周六）平/);
    expect(text('namao')).toMatch(/周末2月20日（周六）更早的2月14日（周日）也是同一等，只是大陆那天调休上班/);
  });
  it('按月页只有「平」的几天照日期排', () => {
    const ds = [...text('qiyue/2027-01').split('这个月只有「平」')[1].split('算不上好日子')[0].matchAll(/1月(\d+)日（/g)].map((m) => +m[1]);
    expect(ds.length).toBeGreaterThan(4);
    expect(ds.slice(1)).toEqual([...ds.slice(1)].sort((a, b) => a - b));
  });
  it('结婚年表：平日那天之外，周末也有「平」的写出来，逢老讲究的写明', () => {
    expect(wedMonth('2027-11', false)).toMatchObject({ d: '2027-11-08', n: 0, k: '2027-11-07', ks: '八节当日' });
    expect(text('jiaqu/2027-11')).toContain('11月7日（周日）是「平」，属牛、龙、羊的新娘可以考虑；当天立冬，老讲究不办喜事，介意的不用');
  });
  it('祭祀页写中元；拜天公写明是哪天夜里', () => {
    expect(text('jisi')).toContain('中元是8月16日（周一）');
    expect(text('jisi')).toContain('初八（2月13日）夜里 11 点');
  });
  it('海外看：钟点照哪边的钟表，哪一页都写着，不收起（k04）', () => {
    expect(zeriPage('/zeri/chunjie-chuxing', false, new Date('2026-12-31T04:00:00Z'))!.html).toMatch(/<span>从哪里出发，日期、钟点就按哪里的算。/);
    for (const u of ['kaigong', 'jizao', '']) expect(zeriPage(`/zeri/${u}`, false, new Date('2026-12-31T04:00:00Z'))!.html).toMatch(/<span>几点办，看办事当地的钟。/);
  });
  it('目录搜得到：敬天公、春节、接财神、送神', () => {
    const html = zeriPage('/zeri/', false, new Date('2026-12-31T04:00:00Z'))!.html;
    for (const [w, to] of [['天公', '/zeri/jisi'], ['春节', '/zeri/chunjie-chuxing'], ['接财神', '#/guonian'], ['佛生日', 'shendan']]) expect([...html.matchAll(/<li[^>]*data-k="([^"]*)"[^>]*>\s*<a href="([^"]*)"/g)].some((m) => m[1].split(' ').includes(w) && m[2].includes(to)), w).toBe(true);
  });
});
describe('第二十九轮盲审（k06、k08）', () => {
  const on = (id: string) => zeriPage(`/zeri/${id}`, false, new Date('2026-12-31T04:00:00Z'))!.html.replace(/<script[\s\S]*?<\/script>|<[^>]+>|\u2060|&nbsp;|\s/g, '');
  it('考试：晚上才交节、白天按上个月算不推荐的，不当「赶时间」；出行写明钟点；只有「平」的月份头一句写钟点', () => {
    expect(on('kaiye/2027-02')).toMatch(/可以考虑的就2月20日（周六，元宵）这一天，是「平」，只有17–19点能用/);
    expect(on('kaoshi')).not.toContain('赶时间1月5日');
    expect(on('')).toMatch(/1月5日也能走（平），不过那天的好钟点要到晚上22:10以后/);
  });
  it('全年一览和头一张卡，相冲说法一样', () => { expect(on('qiyue')).toContain('点进那天，看哪几年出生的要换一天'); });
  it('迁坟、拾骨：几件接得上，写明那天按安葬是什么等级，拾骨有清明和全年', () => {
    const g = on('gaizang'), s = on('shigu');
    expect(g).toContain('1月17日安葬是「平」'); expect(g).toContain('迁坟，先后看哪几件'); expect(s).toContain('迁坟，先后看哪几件');
    expect(s).toContain('清明是4月5日'); expect(s).toContain('2027年拾骨');
  });
});
describe('第二十九轮盲审（k13）：搜到轻生一类的话', () => {
  const html = () => zeriPage('/zeri/', false, new Date('2026-12-31T04:00:00Z'))!.html;
  it('不出日子、不说换种说法，给关心的话和当地电话；梦见的、平常的不算', () => {
    const h = html(), re = /=!\/(.+?)\/i\.test\(v0/.exec(h)![1], life = new RegExp(re, 'i');
    for (const q of ['不想活了', '想死', '轻生', '輕生', '自杀', '自殺', '跳楼', '跳樓', '活着没意思', 'suicide', 'killmyself']) expect(life.test(q), q).toBe(true);
    for (const q of ['想死你了', '搬家', '白事', '安葬', '跳槽', '死人', '丧事', '生日']) expect(life.test(q), q).toBe(false);
    const doc = new DOMParser().parseFromString(h, 'text/html'), box = doc.getElementById('qiuzhu')!;
    expect(box.hidden).toBe(true); expect(box.textContent).toContain('别一个人扛着');
    const t = JSON.parse(box.dataset.t!) as [string, string, [string, string][]][], tel = (tz: string) => (t.find((x) => x[0] && new RegExp(x[0]).test(tz)) ?? t[t.length - 1])[2].map((x) => x[1]);
    expect(tel('Asia/Shanghai')).toEqual(['12356', '120', '110']); expect(tel('America/Los_Angeles')).toEqual(['988', '911']); expect(tel('Mars/Base')).toEqual(['+86-10-12308']);
  });
});
describe('第二十九轮盲审（k16）：找得到、回得去', () => {
  const now = new Date('2026-12-31T04:00:00Z'), html = (p: string) => zeriPage(p, false, now)!.html;
  it('提车页列往后每个月哪天好；提车、领证的面包屑点得动', () => {
    const h = html('/zeri/tiche/2027-03'), y = h.slice(h.indexOf('id="year"'), h.indexOf('</section>', h.indexOf('id="year"')));
    expect((y.match(/<li>/g) ?? []).length).toBeGreaterThanOrEqual(11); expect(y).toContain('class="seal'); expect(y).not.toContain('存成一张长图');
    for (const x of ['tiche', 'lingzheng']) { const p = html(`/zeri/${x}/2027-03`); expect(p).toContain('href="#year"'); expect(p.match(/id="year"/g)).toHaveLength(1); }
  });
  it('开工、过年出行两页回得到那件事和全部；书桌、方位搜得到', () => {
    expect(html('/zeri/kaigong')).toMatch(/href="\/huangli\/zeri\/kaiye">/); expect(html('/zeri/chunjie-chuxing')).toMatch(/href="\/huangli\/zeri\/chuxing">/);
    for (const p of ['/zeri/kaigong', '/zeri/chunjie-chuxing']) expect(html(p)).toContain('全部 117 件事');
    const all = html('/zeri/'); for (const [w, to] of [['文昌', 'wenchang'], ['风水', 'wojia'], ['大门朝向', 'menshui'], ['眼皮跳', 'zhanyan'], ['关煞', 'guansha']]) expect(all, w).toMatch(new RegExp(`#/tuisuan/${to}"[^\\n]*?`)), expect(all, w).toContain(w);
  });
});
describe('第二十九轮盲审（k20）：同一页的话前后一致', () => {
  const html = (p: string) => zeriPage(p, false, new Date('2026-12-31T04:00:00Z'))!.html;
  it('安床页：和孩子出生年正好相冲才换，和下面写的年份同一个说法；入学写明看谁', () => {
    expect(html('/zeri/anchuang')).not.toContain('冲到孩子生肖的，换一天'); expect(html('/zeri/anchuang').replace(/<[^>]+>/g, '')).toMatch(/其他属.的影响小/);
    expect(html('/zeri/ruxue')).toContain('给孩子办的看孩子');
  });
  it('头一天已是周末的，下面不再叫「周末」', () => { expect(html('/zeri/banjia/2027-02')).not.toMatch(/class="lab">周末</); });
});
describe('第二十九轮盲审（k21–k30）：备用日、白事先后、搜索', () => {
  const html = (p: string, at = '2027-01-01T04:00:00Z') => zeriPage(p, false, new Date(at))!.html.replace(/\u2060/g, ''), text = (h: string) => h.replace(/<[^>]+>/g, '');
  it('出殡、入殓：岁破又逢复日的不当头一个，写明为什么排后', () => {
    for (const ev of ['chubin', 'rulian']) { const t = text(html(`/zeri/${ev}`, '2027-01-02T04:00:00Z')); expect(t.indexOf('1月15日'), ev).toBeGreaterThan(0); expect(t).toMatch(/更早也有能用的日子[^。]*1月9日，逢岁破，又逢复日/); }
  });
  it('没有按月页的事也列全年，写出另外几天；提亲、婚车、买婚房、娶媳妇搜得到该去的页', () => {
    for (const ev of ['gaiwu', 'chuanjing', 'cangku']) { const h = html(`/zeri/${ev}`); expect(h, ev).toContain('id="year"'); expect(text(h)).toMatch(/另有\s*\d+月\d+日/); }
    const all = html('/zeri/'), words = (ev: string) => all.split('<li').filter((x) => x.includes(`/zeri/${ev}"`)).join();
    for (const [ev, w] of [['dinghun', '上门提亲'], ['jiaqu', '婚车'], ['maifang', '买婚房'], ['jiaqu', '娶媳妇'], ['kaigou', '下水道'], ['gaiwu', '封顶']]) expect(words(ev), w).toContain(w);
  });
  it('今天和「早一点」不写成同一天；「所以先列上面大字这天」前面讲的是原因', () => {
    for (const ev of ['zhuangxiu', 'anmen', 'nibi']) expect(text(html(`/zeri/${ev}`)), ev).not.toMatch(/早一点\s*1月1日/);
    expect(text(html('/zeri/qiyue'))).toContain('老辈人多避开；不讲究的可以用');
  });
  it('只有「平」的生肖照写最近那天，再说好日子等到哪天', () => {
    const wed = Object.fromEntries([['2027-02c', Array(12).fill('')], ['2027-03c', Array(12).fill('04平')], ['2027-06c', Array(12).fill('16次')]].map(([m, b]) => [m, { b }]));
    const t = text(zeriPage('/zeri/lingzheng/2027-02', false, new Date('2027-01-01T04:00:00Z'), undefined, undefined, wed as never)!.html.replace(/\u2060/g, ''));
    expect(t).toMatch(/2月没有，最近3月4日平好日子要到6月16日/);
  });
});
