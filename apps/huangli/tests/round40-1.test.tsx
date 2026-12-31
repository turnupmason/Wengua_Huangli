/**
 * 第三十三批第 1 组（今日页）：每条一句屏上看得见的话，照试用的人报的原样复现后改的。
 */
process.env.TZ = 'Asia/Shanghai';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { leafTags } from '../src/domain/plain';
import { SAY_IN, sayHref } from '../src/domain/dianji';
import { whyAsk } from '../src/domain/whyAsk';
import { App } from '../src/ui/App';
import type { Jia } from '../src/services/jia';
import { duoAhead } from '../src/domain/duo';
import { holdBiz, hourLead } from '../src/domain/goodHours';
import { WEEK_TIP } from '../src/domain/talk';
import { laoSay } from '../src/domain/whyDay';
import { see, settle, setup, store, tick, type Look } from './one-voice/kit';

beforeAll(setup);
afterEach(cleanup);
const at = (t: string) => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${t}:00+08:00`)); };
const Z = (s?: string | null) => (s ?? '').replace(/[\u200b\u2060\u00a0]/g, '');

/** 从空开始打开一页，记下首句出现过的每一种说法（占位不算）。slow：哪个接口最后才回来（别的都到了，再过 0.3 秒）。 */
async function leads(o: Look & { slow?: RegExp } = {}): Promise<string[]> {
  store(o);
  history.replaceState(null, '', '#/today');
  const real = globalThis.fetch, out: string[] = [];
  let busy = 0;
  vi.stubGlobal('fetch', async (u: string, i?: RequestInit) => {
    const last = o.slow?.test(String(u));
    if (last) { for (let n = 0; n < 200 && busy; n++) await tick(20); await tick(300); return real(u, i); }
    busy++;
    try { return await real(u, i); } finally { busy--; }
  });
  try {
    const r = render(<App />);
    const see = () => { const p = r.container.querySelector('.leaf-sum'); if (!p) return; const c = p.cloneNode(true) as Element; c.querySelectorAll('small').forEach((x) => x.remove()); const t = Z(c.textContent).replace(/\s*为什么.*$/, '').trim(); if (t && !/正在(看|按你排)/.test(t) /* 过节那天先出节日那半句，后半句是占位 */ && out.at(-1) !== t) out.push(t); };
    const ob = new MutationObserver(see); ob.observe(r.container, { childList: true, subtree: true, characterData: true });
    await settle(r.container); await tick(700); await settle(r.container); see(); ob.disconnect();
    return out;
  } finally { vi.stubGlobal('fetch', real); cleanup(); }
}

describe('头一句出现以后不再改口（r32h-5）', () => {
  // 每条换一天：取过的那天留在内存里，再开就不慢了。头四条是成品上真改过口的那几天：等级最后到，好钟点过了的半秒后没了（装修、理发），理发几点去、改到哪天后补上
  for (const [t, slow, jia] of [['2027-01-01T18:30', /often/], ['2026-12-30T18:30', /often/], ['2026-12-27T18:30', /often/], ['2026-12-26T18:30', /often/], ['2027-01-29T18:30', /often/, '只填生日'], ['2027-01-14T09:00', /day\?/], ['2027-01-15T09:00', /digest/], ['2027-01-23T10:00', undefined, '只填生日']] as [string, RegExp | undefined, '只填生日'?][])
    it(`${t} ${jia ?? '什么都没填'}，${slow ? `${slow.source} 最后到` : '都不慢'}`, async () => { at(t); const xs = await leads({ jia, slow }); expect(xs, xs.join(' → ')).toHaveLength(1); }, 60000);
});

describe('日期卡的标签', () => {
  it('破日一枚说完；黑道日逢危日、闭日和没有宜的那种同一句，都短得放得进一行', () => {
    expect(leafTags({ huangHei: '黄道', jianchu: '破', yi: ['祈福还愿'], ji: [] })).toEqual([{ text: '逢破日：大事不宜', good: false }]);
    for (const j of ['危', '闭']) expect(leafTags({ huangHei: '黑道', jianchu: j, yi: ['理发'], ji: [] })).toEqual(leafTags({ huangHei: '黑道', jianchu: j, yi: [], ji: [] }));
    for (const h of ['黄道', '黑道']) for (const j of '建除满平定执破危成收开闭') for (const yi of [[], ['理发']]) for (const t of leafTags({ huangHei: h, jianchu: j, yi, ji: [] })) expect(t.text.length, t.text).toBeLessThanOrEqual(14);
  });
});

describe('「为什么」里的书名点得进去（r26h）', () => {
  it('落到的那一节书里都有；没收的书不给链', () => {
    for (const [b, , head] of SAY_IN) expect(readFileSync(`../../docs/dianji/${b}.md`, 'utf8').split('\n').map((l) => l.replace(/^#+\s*/, '').trim()), `${b} ${head}`).toContain(head);
    const s = (n: string, near: string) => new URLSearchParams(sayHref(n, near)!.split('?')[1]).get('s');
    expect(s('《宿曜经》', '「理发」照的是《宿曜经》今天宜「剃头」')).toBe('各曜当值日的宜忌');
    expect(s('《宿曜经》', '出处：今天落在你的「危」位，《宿曜经》卷上说「宜结交」')).toMatch(/^第三步/);
    expect(s('《协纪辨方书》', '《协纪辨方书》把今天排在最末一等')).toMatch(/^宜忌等第/);
    expect(sayHref('《齐东野语》', '')).toBeNull();
    // 锁屏问的那几句，答案里提到《协纪》的都落到讲它的那一节，不落到封面
    for (const [l, b] of [['腊月初五', '建'], ['腊月十四', '满'], ['冬月廿三', '破'], ['正月十三', '定'], ['二月十一', '定']] as const) for (const x of (whyAsk(l, '', '', b)?.a ?? '').split(/[。；]/).filter((v) => /《协纪/.test(v) && !/辨方书》$/.test(v))) expect(sayHref('《协纪辨方书》', x), x).toContain('&s=');
  });
});

describe('今日页一张卡只讲一件事（主线定的 1.33 次序）', () => {
  it('日子牌、自己的事、时辰、老讲究、分享；同一个去处只出现一次', async () => {
    const { el } = await see('#/today', { jia: '只填生日' });
    const at = [':scope .leaf-yiji', '.today-own', '.today-hours', '.today-lore', '.today-share'].map((s) => el.querySelector(s.replace(':scope ', ''))!);
    for (const [i, x] of at.entries()) { expect(x, `第 ${i + 1} 张`).toBeTruthy(); if (i) expect(at[i - 1].compareDocumentPosition(x) & 4, `第 ${i + 1} 张在后面`).toBeTruthy(); }
    // 牌里紧跟着宜忌的是「其余 N 件事」，牌底才是说明
    const t = Z(el.textContent);
    expect(t.indexOf('其余')).toBeGreaterThan(t.indexOf('看全部'));
    expect(t.indexOf('宜忌对照了')).toBeGreaterThan(t.indexOf('其余'));
    const seen = new Map<string, number>();
    for (const a of el.querySelectorAll('.today-page a[href^="#/"]')) if (!a.closest('details:not([open]), [hidden], .leaf-yiji')) seen.set(a.getAttribute('href')!, (seen.get(a.getAttribute('href')!) ?? 0) + 1);
    expect([...seen].filter(([, n]) => n > 1)).toEqual([]);
  }, 60000);
  it('时辰盘点一格，盘下面出那个时辰的说明；冲家里人的写「避开」，不写「很好」，和格子上一致', async () => {
    at('2026-12-24T10:05');
    const tapCell = (z: string) => (c: HTMLElement) => { fireEvent.click([...c.querySelectorAll('.today-hours .zl-clock > li')].find((x) => x.querySelector('b')!.textContent === z)!); };
    const jia = { name: '我家', birth: '1988-02-20', nvBirth: '1990-07-15', lead: '丈夫', self: '男' } as Jia;
    const open = async (z: string) => { const { el } = await see('#/today', { jia, tag: `格${z}`, act: tapCell(z) }); return [...el.querySelectorAll('.zl-clock + .zl-hit > .zl-hours > li')].map((x) => Z(x.textContent)); };
    const zi = await open('子时'); expect(zi).toHaveLength(1); expect(zi[0]).toMatch(/^子时前一天 23–1 点避开冲妻子，避开；不冲的人照「大吉」用/); expect(zi[0]).not.toContain('很好');
    expect((await open('巳时'))[0]).toMatch(/^巳时9–11 点大吉上午 9–11 点很好/);
  }, 60000);
  it('翻到去年：「最近的一天」不给已经过去的日子', async () => {
    at('2026-12-24T10:05');
    const { el } = await see('#/today?d=2025-12-24', { member: true });
    const days = [...el.querySelectorAll('.today-quick .is-often b')].map((x) => Z(x.textContent));
    expect(days).toHaveLength(3);
    for (const x of days) expect(x).toMatch(/^(2026年)?\d+月\d+日/); // 去年十二月里的只写「26日」，今年往后的才带月份
  }, 60000);
  it('别组加的都在老讲究里：晚上写明天的财神方，常问的排在日期怎么算前面；过节那几天是古书里的一句，点得进那一屏', async () => {
    at('2027-02-05T21:30'); // 除夕晚上
    const { el } = await see('#/today', { jia: '只填生日', tag: '除夕晚' });
    const t = Z(el.querySelector('.today-lore')!.textContent);
    expect(t).toMatch(/今天 ?2月5日：求财的事.*明天 ?2月6日财神(还在|换到)正?[东西南北]/);
    expect(t).toMatch(/古书里的除夕 ?《/); /* 那天自己的节候那行照样留着（盲审六 x49f-6） */
    expect(el.querySelector('.today-lore a[href^="#/dianji/jie?k="]')).toBeTruthy();
    expect(t.indexOf('常问的')).toBeGreaterThan(0); expect(t.indexOf('日期、时辰怎么算')).toBeGreaterThan(t.indexOf('常问的'));
  }, 60000);
});

describe('忌里有理发的那天，讲月忌、杨公忌不再说「理发不在内」（N36）', () => {
  it('农历一整年每一天', () => {
    const M = '正二三四五六七八九十冬腊', D = (n: number) => ['初', '十', '廿'][Math.floor((n - 1) / 10)] + '一二三四五六七八九十'[(n - 1) % 10];
    for (const m of M) for (let n = 1; n <= 29; n++) for (const s of laoSay(['理发剃头'], `${m}月${D(n).replace('廿十', '二十')}`, '今天', true)) expect(s, `${m}月${n}`).not.toMatch(/理发[^。；]*(不在内|照常|不受)/);
  });
});

describe('一句一个说法', () => {
  it('办事那一格要缓的，几点好写「要办事就挑」；没填生日的看宜忌', () => {
    expect([holdBiz('缓一缓', false), holdBiz('顺', true), holdBiz(undefined, true), holdBiz(undefined, false)]).toEqual([true, false, true, false]);
    expect(hourLead(true)).toBe('要办事就挑'); expect(hourLead(false)).toBe('平常办事挑');
  });
  it('往后几天约：好的在前，别的在后', () => {
    expect(duoAhead([{ d: '2026-12-25', best: false }, { d: '2026-12-26', best: true }], (d) => (d.endsWith('26') ? '周六' : '明天'))).toBe('往后几天约，周六最好，明天也行');
  });
  it('周末的小事是出门、见人、吃饭，不叫人翻旧照、擦屏幕', () => {
    for (const { t, s } of WEEK_TIP) { expect(t + s).toMatch(/走|朋友|吃|逛|公园|书店|菜/); expect(t + s).not.toMatch(/旧照|屏幕|柜子/); }
  });
});

describe('窄屏、大字不拆字（e2e/today-lines.cjs 逐天量；这里钉样式）', () => {
  it('四格的高跟着字走；忌和宜左边对齐；月历那颗不压标签', () => {
    expect(readFileSync('src/ui/ForMe.css', 'utf8')).toMatch(/max-width: 359px\) \{[^\n]*html \.app\.app \.fm-four > \* \{[^}]*height: auto/);
    expect(readFileSync('src/ui/feel.css', 'utf8')).toMatch(/\[data-fs='3'\]\) \.app \.today-page \.leaf-yiji > \.is-ji \{ padding-left: 16px/);
    expect(readFileSync('src/ui/r10-today.css', 'utf8')).toContain('.app.app .today-page .leaf-tags .leaf-cal > span { padding: 0;');
  });
});

describe('财神、喜神那行（D-0047 第 150 条）', () => {
  const open = async (coarse: boolean) => {
    const mm = window.matchMedia;
    vi.stubGlobal('DeviceOrientationEvent', class extends Event {});
    window.matchMedia = ((q: string) => (q === '(pointer: coarse)' ? { matches: coarse, addEventListener() {}, removeEventListener() {} } : mm?.(q) ?? { matches: false, addEventListener() {}, removeEventListener() {} })) as typeof mm;
    at('2026-12-24T10:05'); store({}); history.replaceState(null, '', '#/today');
    const r = render(<App />); await settle(r.container); await tick(700); await settle(r.container);
    const go = r.container.querySelector('.leaf-yiji > .leaf-fang')!;
    expect(Z(go.textContent)).toMatch(/^财神正南/);
    fireEvent.click(go); await tick(800);
    return { lore: () => (document.getElementById('lore-fang') as HTMLDetailsElement).open, back: () => { cleanup(); window.matchMedia = mm; Reflect.deleteProperty(globalThis, 'DeviceOrientationEvent'); } };
  };
  it('手机上点了开罗盘；底下「看方位怎么来的」关掉罗盘、打开方位那行', async () => {
    const { lore, back } = await open(true);
    try {
      const link = document.querySelector('.luo .luo-from')!;
      expect(Z(link.textContent)).toBe('看方位怎么来的 ›'); expect(lore()).toBe(false);
      fireEvent.click(link); await tick(400);
      expect(document.querySelector('.luo')).toBeNull(); expect(lore()).toBe(true); expect(history.state?.luopan).toBeUndefined();
    } finally { back(); }
  }, 60000);
  it('电脑上直接到方位那行', async () => { const { lore, back } = await open(false); try { expect(document.querySelector('.luo')).toBeNull(); expect(lore()).toBe(true); } finally { back(); } }, 60000);
});

describe('在国外的首页：下次给谁打电话', () => {
  const row = async (tz: string, fam: boolean) => {
    process.env.TZ = tz;
    try {
      vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2027-03-20T10:05:00Z'));
      store({});
      if (fam) localStorage.setItem('huangli.family.v1', JSON.stringify([{ id: 'm', kind: 'birth', name: '妈妈', m: 3, d: 8, year: 1966 }]));
      history.replaceState(null, '', '#/today');
      const r = render(<App />); await settle(r.container); await tick(700); await settle(r.container);
      expect(Z(r.container.querySelector('.leaf-sum')?.textContent)).toBeTruthy(); // 首页出得来
      return Z(r.container.querySelector('.today-own nav')?.textContent);
    } finally { process.env.TZ = 'Asia/Shanghai'; cleanup(); }
  };
  it('伦敦、记了妈妈：写给妈妈打电话；没记的、在国内的照旧', async () => {
    expect(await row('Europe/London', true)).toMatch(/^下次给妈妈打电话4月1\d日（周.）/);
    expect(await row('Europe/London', false)).toMatch(/^家里的日子/);
    expect(await row('Asia/Shanghai', true)).not.toMatch(/打电话/);
  }, 60000);
});

describe('母亲节、父亲节（D-0047 第 156 条）', () => {
  it('当天星期那行写节日名，头一天「明天」那行也写；平常周日不写', async () => {
    const week = async (d: string) => { at(`${d}T10:00`); const { el } = await see('#/today', { tag: `west${d}` }); return [Z(el.querySelector('.leaf-week-fest')?.textContent), Z(el.textContent)]; };
    expect((await week('2027-05-09'))[0]).toBe('母亲节');
    expect((await week('2027-06-20'))[0]).toBe('父亲节');
    expect((await week('2027-05-08'))[1]).toMatch(/明天 ?[^›]{0,8}母亲节/);
    expect((await week('2027-05-16'))[1]).not.toMatch(/母亲节|父亲节/);
  }, 60000);
});

describe('约 TA 那行', () => {
  it('名字只说一遍；点开才有换人、放日历', async () => {
    at('2026-12-26T10:00');
    const { el } = await see('#/today', { jia: { name: '我', single: true, birth: '2007-06-20' } as never, ls: { 'huangli.ta.v1': { name: '学长', birth: '2006-10-05' } }, tag: 'ta1' });
    const line = Z(el.querySelector('.ta-line')?.textContent);
    expect(line).toMatch(/^今天/); expect(line.match(/学长/g)).toHaveLength(1); expect(line).not.toMatch(/换人/);
  }, 60000);
});

describe('日历里带着属相点进来', () => {
  it('先照属相说，不摊开生日表；没带属相、手机里什么都没存的照旧摊开', async () => {
    at('2027-02-20T20:05');
    const a = await see('#/today?d=2027-02-21&sx=%E4%B8%91&from=cal', { tag: 'sx1' });
    expect(Z(a.el.textContent)).toMatch(/按属牛看的，填了生日更准/); expect(Z(a.el.textContent)).not.toMatch(/生日只存在这台设备上/);
  }, 60000);
});

it('首句里「晒一晒」「记一记」整块不拆行', async () => {
  const { tidyWords } = await import('../src/ui/tidy');
  const c = render(<p>{tidyWords('今天适合晒晒被褥：小被子、小衣服拿去晒一晒，宝宝几点吃、几点睡，记一记，都不急。')}</p>).container;
  const nw = [...c.querySelectorAll('.alm-nw')].map((x) => Z(x.textContent));
  for (const w of ['晒一晒', '记一记']) expect(nw.some((x) => x.includes(w)), w).toBe(true);
});

describe('过节那天四格不和首句唱反调（D-0047 第 173 条）', () => {
  // 首句说的事落在哪几格，照首句的字手写，不从代码里取
  const FEST: [string, string, RegExp][] = [
    ['2027-02-05', 'ren,qian', /团年饭.*红包/], ['2027-02-06', 'ren,qian', /拜年、派红包/], ['2027-02-07', 'ren,men', /走亲戚/], ['2027-02-08', 'ren', /陪家里人/],
    ['2027-06-09', 'ren', /吃粽子/], ['2027-09-15', 'ren,men', /一家团圆/],
  ];
  const births = Array.from({ length: 27 }, (_, i) => new Date(Date.UTC(1995, 2, 1 + i)).toISOString().slice(0, 10)); // 二十七宿各一位
  it('除夕到初三、端午、中秋：首句说到的那几格不写「缓一缓」；四件都缓的合成一句，不写「缓」', async () => {
    const { festive, forMe, wordsLine, forMeLine, forMeCard } = await import('../src/domain/forMe');
    let all = 0, some = 0;
    for (const [d, ks] of FEST) for (const b of births) {
      const raw = forMe(b, d, {})!, f = festive(raw), slow = raw.items.filter((x) => x.word === '缓一缓');
      for (const x of f.items) if (ks.split(',').includes(x.kind)) expect(`${d} ${b} ${x.name}${x.word}`).not.toMatch(/缓/);
      if (slow.length === 4) { all++; expect(wordsLine(f)).toBe('过节照常走动，不赶办事'); expect(JSON.stringify([forMeLine(f), forMeCard(f).big, forMeCard(f).lines])).not.toMatch(/缓|慢慢来/); }
      else { some++; f.items.forEach((x, i) => { if (!ks.split(',').includes(x.kind)) expect(x).toEqual(raw.items[i]); }); }
      expect(f.items.map((x) => x.open)).toEqual(raw.items.map((x) => x.open));
    }
    expect([all > 0, some > 0]).toEqual([true, true]);
    const p = forMe(births[0], '2027-02-15', {})!; expect(festive(p)).toBe(p); // 平常日子一字不动
  });
  it('家里有白事的头一年：过年不提拜年、红包；自己那天另有大事的照那件事说', async () => {
    const { festive, forMe } = await import('../src/domain/forMe');
    for (const [d] of FEST.slice(0, 4)) for (const b of births) {
      const raw = forMe(b, d, {})!; expect(festive(raw, {}, true).items.filter((x, i) => x !== raw.items[i]).map((x) => x.say).join()).not.toMatch(/新年好|红包|亲戚|过节/);
      const own = { fix: { name: '手术', event: 'qiuyi' as const } }, o = forMe(b, d, {}, own)!; expect(festive(o, own)).toBe(o);
    }
  });
  it('首页、每天那句、分享图同一份', async () => {
    const { forMe } = await import('../src/domain/forMe');
    for (const [d, ks, say] of FEST) {
      const b = births.find((x) => forMe(x, d, {})!.items.every((i) => i.word === '缓一缓')) ?? births.find((x) => forMe(x, d, {})!.items.some((i) => i.word === '缓一缓' && ks.includes(i.kind)))!;
      at(`${d}T08:00`);
      const v = await see('#/today', { jia: { single: true, birth: b }, tag: `过节${d}` });
      const four = v.el.querySelector('.leaf-foryou')!, t = Z(four.textContent);
      expect(`${d} ${t}`).not.toMatch(/四件都(缓|不急|慢)/);
      for (const btn of four.querySelectorAll('.fm-four button')) if (ks.split(',').some((k) => btn.textContent!.startsWith({ ren: '和人', qian: '花钱', men: '出门' }[k]!))) expect(`${d} ${btn.textContent}`).not.toMatch(/缓/);
      const { forMeCardOn, forMeDays } = await import('../src/services/forMe'), { myTalks } = await import('../src/services/talk'), { myDigest } = await import('../src/services/digest');
      const f = (await forMeDays(b, d, 1))[0], card = await forMeCardOn(d);
      for (const x of f.items) if (x.word !== '缓一缓') expect(card!.lines.find((l) => l.startsWith(x.name))).not.toMatch(/缓/);
      const x = (await myDigest()).find((y) => y.d === d)!; const [talk] = await myTalks([x]);
      expect(talk.say).toMatch(say);
      if (f.fest) expect(talk.say).not.toMatch(/缓/);
      cleanup();
    }
  }, 180000);
});

describe('「今天常看」一格都不空', () => {
  it('结婚没填两人生肖的写「看日子」', async () => {
    at('2026-12-29T09:00');
    for (const jia of ['没填', '只填生日'] as const) {
      const v = await see('#/today', { jia, ls: { 'huangli.couple': null, 'huangli.often': ['jiaqu', 'titou', 'qiyue', 'chuxing'] }, tag: '常看不空' }), bs = [...v.el.querySelectorAll('.today-quick button')];
      expect(bs.length).toBeGreaterThan(2);
      for (const b of bs) expect(Z(b.querySelector('b')?.textContent), Z(b.textContent)).toMatch(/\S/);
      expect(bs.map((b) => Z(b.textContent))).toContain('结婚看日子');
      cleanup();
    }
  }, 60000);
});

it('往下滑过以后，上面的块晚到变高：看着的那一行留在原处；手指按着、停在页首的不动（e2e/load-shift.cjs 在真浏览器里量）', async () => {
  const { useStay } = await import('../src/ui/stay'), { useRef } = await import('react');
  vi.useRealTimers();
  let fire = () => {}, top = 100; const moved: number[] = [];
  vi.stubGlobal('ResizeObserver', class { constructor(f: () => void) { fire = f; } observe() {} disconnect() {} });
  vi.stubGlobal('scrollBy', (o: { top: number }) => { moved.push(o.top); window.scrollY += o.top; top -= o.top; });
  const doc = document as unknown as { elementFromPoint?: unknown };
  const was = doc.elementFromPoint, y0 = window.scrollY;
  try {
    const T = () => { const r = useRef<HTMLDivElement>(null); useStay(r); return <div ref={r}><p>看着的这一行</p></div>; };
    const row = render(<T />).container.querySelector('p')!;
    row.getBoundingClientRect = () => ({ top }) as DOMRect; doc.elementFromPoint = () => row;
    const scroll = async (y: number) => { window.scrollY = y; window.dispatchEvent(new Event('scroll')); await tick(200); };
    await scroll(0); fire(); top += 48; fire(); expect(moved).toEqual([]);
    await scroll(1400); top += 48; fire(); expect(moved).toEqual([48]);
    window.dispatchEvent(new Event('touchstart')); top += 30; fire(); expect(moved).toEqual([48]);
    // 正在打字：下面那行再怎么变，盯的是打字的那一格（iPhone 键盘把页面推上去一截以后）
    window.dispatchEvent(new Event('touchend')); moved.length = 0;
    const box = row.parentElement!.appendChild(document.createElement('input')); box.getBoundingClientRect = () => ({ top: 60 }) as DOMRect; box.focus();
    await scroll(1500); top += 90; fire(); expect(moved).toEqual([]);
  } finally { vi.unstubAllGlobals(); doc.elementFromPoint = was; window.scrollY = y0; await setup(); }
});

describe('宜忌「看全部」（主线追加）', () => {
  it('点开后多出来的接在钮下面，钮还是那一颗、前几件还在它上面，忌栏次序照书；再点收回', async () => {
    at('2026-12-24T10:00');
    store({ jia: '没填' }); history.replaceState(null, '', '#/today');
    const el = render(<App />).container; await settle(el);
    for (const k of ['is-yi', 'is-ji']) {
      const box = el.querySelector(`.leaf-yiji .${k}`)!, b = box.querySelector<HTMLButtonElement>('.leaf-more[aria-expanded]')!, names = () => [...box.querySelectorAll('li a')].map((x) => Z(x.textContent)), n = names().length, was = box.textContent;
      const above = () => [...box.querySelectorAll('li a')].filter((x) => x.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING).length;
      fireEvent.click(b); await tick(50);
      expect(box.querySelector('.leaf-more[aria-expanded]')).toBe(b); expect(b.textContent).toBe('收起');
      expect(above()).toBe(n); expect(names().length).toBeGreaterThan(n);
      fireEvent.click(b); await tick(50);
      expect(box.textContent).toBe(was);
    }
  }, 60000);
  it('不用 <wbr>：iPhone 上折行处的字会画两遍（tidy.tsx 开头）', () => { expect(readFileSync('src/ui/AlmanacLeaf.tsx', 'utf8')).not.toContain('<wbr'); });
});
