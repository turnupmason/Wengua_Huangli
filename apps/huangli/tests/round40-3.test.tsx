/** 第四十轮第 3 组：推算二十样逐样走到结果页时改的，各留一条。 */
import { onlyBest } from '../src/domain/rank';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import { dreamText } from '../src/domain/dream';
import { dreamThemes, lastSame, lastSay } from '../src/domain/dreamPlain';
import { XIU27, dayFor, jiaoSay, personOf, relation } from '../src/domain/suyao';
import { CHONG, dayGz } from '../src/domain/ganzhi';
import { aheadDay } from '../src/services/ahead';
import { yearGz } from '../src/services/jia';
import { fetchOften } from '../src/services/api';
import { loadStore } from '../src/services/jia';
import { pickDefaults } from '../src/services/pickArgs';
import { askKindOf } from '../src/domain/xiaoliuren';
import { bookLinks } from '../src/ui/dianji/answer';
import Tools from '../src/ui/dianji/Tools';
import { drafts } from '../src/ui/dianji/toolKit';
import { ShunCard } from '../src/ui/ShunCard';
import { tidy } from '../src/ui/tidy';
import { menglinRes } from './menglinStub';
import { toolsSrc } from './toolsSrc';

const DOCS = resolve(__dirname, '../../../docs');
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
const at = (t: string) => vi.setSystemTime(new Date(`${t}:00+08:00`));
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const TWO = { birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' };
const bare = (s: string) => s.replace(/[\s\u200b\u2060\ufeff]/g, '');
const result = () => bare(document.querySelector('.dj-result')?.textContent ?? '');
const open = (id: string) => render(<Tools id={id as Parameters<typeof Tools>[0]['id']} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const until = (s: string | RegExp) => waitFor(() => expect(result()).toMatch(s), { timeout: 15000 });

beforeEach(() => {
  localStorage.clear();
  drafts.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  at('2026-12-24T10:05');
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), full = decodeURIComponent(String(u));
    const ml = menglinRes(full);
    if (ml) return ml;
    if (full.includes('/api/knowledge/dream')) return json({ symbols: [{ name: '水', theme: '自然', text: '情绪、感情的象征。' }] });
    const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(full);
    if (m) return json({ path: m[1], text: readFileSync(resolve(DOCS, m[1]), 'utf8') });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); location.hash = ''; });

describe('解梦：不改意思的字去掉前后，结论一字不差（r21h-5）', () => {
  // 右边是对书用的那几个字：两句归成一样的，后面每一步（大字、说明、好不好、老书原话）用的就是同一份
  const DREAMS = ['水', '大水', '下雨', '蛇', '一条蛇', '掉牙', '掉头发', '考试', '考试没考好', '下楼梯', '狗咬我', '猫', '鱼', '一只鸟', '飞', '坐飞机', '从高处掉下来', '被人追', '死去的外婆', '前男友', '他', '老板骂我', '迟到', '找不到厕所', '钱丢了', '手机丢了', '着火', '地震', '结婚', '怀孕', '生孩子', '棺材', '血', '老虎', '孩子', '搬家', '吵架', '开车', '打架', '买房'];
  const WRAP: [string, (w: string) => string][] = [
    ['又…了', (w) => `又梦见${w}了`], ['又又', (w) => `又又梦见${w}`], ['老是', (w) => `老是梦见${w}`], ['总是', (w) => `我总是梦见${w}`], ['昨晚', (w) => `昨晚梦见${w}`], ['昨天晚上又', (w) => `昨天晚上又梦见${w}了`],
    ['刚刚', (w) => `刚刚梦见${w}`], ['啊', (w) => `梦见${w}啊`], ['梦到', (w) => `梦到${w}`], ['做了个梦', (w) => `昨晚做了个梦，梦见${w}`], ['句号', (w) => `梦见${w}。`], ['感叹', (w) => `又梦见${w}了！`],
  ];
  it.each(WRAP)('%s', (_, f) => {
    for (const w of DREAMS) expect(dreamText(f(w)).replace(/^我/, ''), f(w)).toBe(dreamText(`梦见${w}`));
  });
  it('改意思的「了」留着：人死了、东西丢了、牙掉了', () => {
    for (const w of ['手机丢了', '杯子碎了', '他死了']) expect(dreamText(`又梦见${w}`)).toContain('了');
  });
  const ask = async (t: string) => {
    open('jiemeng');
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: t } });
    await press('解梦');
    await until(/算好还是不好.*老书/);
    await waitFor(() => expect(result()).not.toContain('正在翻老书'), { timeout: 15000 });
    const out = [...document.querySelectorAll('.dj-ans')].map((x) => bare(x.textContent ?? '')).join();
    cleanup();
    return out;
  };
  it('页面上走一遍：「梦见水」和「又梦见水了」结论卡一字不差', async () => {
    const a = await ask('梦见水');
    localStorage.clear();
    expect(await ask('又梦见水了')).toBe(a);
  }, 40000);
});

describe('解梦：梦见他（r21h-6）', () => {
  it.each(['梦见他', '又梦见他了', '梦见他来找我', '梦见他跟我说话', '昨晚梦见他回来了'])('「%s」都算梦见惦着的人', (t) => {
    expect(dreamThemes(dreamText(t))[0].word).toBe('惦着的人');
  });
  it('「他打我」说的是被打', () => { expect(dreamThemes(dreamText('梦见他打我'))[0].word).not.toBe('惦着的人'); });
});

describe('解梦：只记着、上回是哪天（r21）', () => {
  const D = (q: string, date: string, head = '') => ({ q, date, head });
  it('认得出是同一个梦：说法一样、头一样东西一样、只差「又、昨晚、了」', () => {
    const l = [D('又梦见他了', '2026-12-20'), D('梦见他', '2026-12-05'), D('梦见水', '2026-12-22')];
    expect(lastSame(l, '昨晚梦见他来找我', '2026-12-24')?.date).toBe('2026-12-20'); // 最近的一回
    expect(lastSame(l, '又梦见水了', '2026-12-24')?.date).toBe('2026-12-22');
    expect(lastSame(l, '梦见掉牙', '2026-12-24')).toBeUndefined();
    expect(lastSame(l, '梦见他', '2026-12-05')).toBeUndefined(); // 当天和以后的不算
  });
  it('说一句：哪天、那天记的顺不顺；隔年带年份；写得长的不照抄', () => {
    expect(lastSay(D('又梦见他了', '2027-01-05'), '2027-02-01', 1)).toBe('上次梦见他是1月5日，那天你记的是顺。');
    expect(lastSay(D('梦见他', '2026-12-05'), '2027-02-01')).toBe('上次梦见他是2026年12月5日。');
    expect(lastSay(D('梦见我在老房子里找钥匙，怎么也找不到', '2027-01-05'), '2027-02-01', -1)).toBe('上次做差不多的梦是1月5日，那天你记的是不顺。');
  });
  it('点「先不解，只记着」：存进「我的梦」、不出结果；下回再解时说上次是哪天', async () => {
    localStorage.setItem('huangli.shun.v1', JSON.stringify({ '2026-12-24': { v: 1 } }));
    open('jiemeng');
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '梦见他' } });
    await press(/只记着/);
    expect(JSON.parse(localStorage.getItem('huangli.dreams')!)).toEqual([{ q: '梦见他', date: '2026-12-24', head: '' }]);
    expect(document.querySelector('.dj-ans')).toBeNull();
    expect(bare(document.querySelector('.xl-asks')!.textContent!)).toContain('只记着，没解');
    cleanup();
    at('2026-12-28T09:00');
    open('jiemeng');
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '又梦见他了' } });
    await press('解梦');
    await until(/上次梦见他是12月24日，那天你记的是顺。/);
  }, 30000);
  it('求助的话不当成梦存下来', async () => {
    open('jiemeng');
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '活着没意思，想死' } });
    await press(/只记着/);
    await until(/别一个人扛着/);
    expect(localStorage.getItem('huangli.dreams')).toBeNull();
  });
});

it('解梦：朋友发来的那句在结果框里，点开就滚到它（38h-3：原来在框外，被顶栏切掉半行）', async () => {
  location.hash = '#/tuisuan/jiemeng?from=1&q=%E8%80%83%E8%AF%95';
  open('jiemeng');
  await until(/原话写得更细/);
  expect(document.querySelector('.dj-result [role=note]')!.textContent).toMatch(/原话写得更细/);
  expect(document.querySelector('.pro-card.is-shut .dj-sum')).toBeTruthy(); // 朋友的那条先看到，空表单收着
}, 30000);

describe('八字合婚：定好的婚礼按两人的生日说（r12h-4）', () => {
  const see = async (date: string) => {
    jia({ ...TWO, engaged: true });
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ jiaqu: [date] }));
    open('hehun');
    await press('看结果');
    await until(/你们的婚礼定在/);
    await until(/按你们两人的生日/);
    return result();
  };
  it('写出那天按两人生日是什么等级，和「选日子」同一处算；不再一句「不用再挑」', async () => {
    const t = await see('2027-05-24');
    const tier = /按你们两人的生日，这天是(上吉|次吉|平|凶|大凶)/.exec(t)?.[1];
    const { couple, zhu } = pickDefaults('jiaqu', loadStore().sets[0], '2026-12-24');
    expect(tier).toBe((await fetchOften('2027-05-24', 1, [{ e: 'jiaqu', couple, zhu }])).days[0].tiers[0].tier); // 首页「定好的日子变了」就是这样算的
    if (tier !== '上吉') expect(t).not.toContain('不用再挑');
  }, 30000);
});

describe('只有几个时辰能用的，说出最好的那段', () => {
  it('onlyBest', () => {
    expect(onlyBest('只有早上 7–9 点能用', '早上 7–9 点')).toMatch(/最好|能用/);
  });
});

describe('本命与流年：值年星按岁数排（r24h-3）', () => {
  const see = async (birth: string) => {
    open('benming');
    fireEvent.change(screen.getByLabelText('生日'), { target: { value: birth } });
    fireEvent.click(screen.getByRole('button', { name: '男' }));
    await press('看本命');
    await until(/老书说这一年/);
    return result();
  };
  it('立春前、正月初一后生的：那一格说清岁数从正月初一算', async () => {
    expect(await see('1998-02-01')).toMatch(/这一格按岁数排，岁数从正月初一算，虚岁\d+/);
  });
  it('两种算法一样的人不多说', async () => { expect(await see('1998-03-01')).not.toContain('这一格按岁数排'); });
});

it('宿曜：对方是另一半、家里人的，不说交朋友的话（N23h-8）', () => {
  for (const a of XIU27) for (const b of XIU27) expect(jiaoSay(relation(a, b), true), `${a}${b}`).not.toMatch(/结交|来往|交往|朋友/);
});

it('「除夕」两个字不从中间拆开（r24h-P2）', () => {
  const { container: c } = render(<p>{tidy('最近2月5日（周五）除夕，更好的2月12日（周五）')}</p>);
  expect([...c.querySelectorAll('.alm-nw')].some((x) => x.textContent!.includes('除夕'))).toBe(true);
});

it('出处一行：书名点开就是那本，线只画在书名字底下', () => {
  const { container: c } = render(<p>{bookLinks('出处：《玉匣记》《宿曜经》《没有登记的书》。')}</p>);
  const as = [...c.querySelectorAll('a')];
  expect(as.map((a) => a.textContent)).toEqual(['《玉匣记》', '《宿曜经》']);
  for (const a of as) { expect(a.getAttribute('href')).toMatch(/^#\/dianji\/book\?b=B\d{3}/); expect(a.querySelector('u')!.textContent).not.toMatch(/[《》]/); }
  expect(c.textContent).toBe('出处：《玉匣记》《宿曜经》《没有登记的书》。');
});

describe('宿曜：冲本人的那天不算「对你顺」（r25h-1）；从「这一周哪天对你顺」来的先答哪天（r25h-3）', () => {
  const JI = ['荣', '安', '成', '友', '亲'];
  /** 马年生、12月28日（丙子）落在宿曜说顺的那几位：首页这天写「冲你」。 */
  const her = Array.from({ length: 300 }, (_, i) => new Date(Date.UTC(2002, 2, 1 + i)).toISOString().slice(0, 10)).find((b) => JI.includes(dayFor(personOf(b).xiu, '2026-12-28').pos.name) && JI.includes(dayFor(personOf(b).xiu, '2026-12-26').pos.name))!;
  const todo = () => [...document.querySelectorAll('.dj-todo li')].map((x) => bare(x.textContent ?? ''));
  it('那天从「顺的日子」里拿出来单说一句，一周表里也不标「宜」', async () => {
    expect(CHONG(yearGz(her)![1])).toBe(dayGz('2026-12-28')[1]);
    at('2026-12-25T10:05');
    jia({ single: true, birth: her });
    open('suyao');
    await press('看本命宿');
    await waitFor(() => expect(todo().join()).toContain('顺的日子'), { timeout: 15000 });
    expect(todo()[0]).not.toContain('28日');
    expect(todo()[1]).toBe('12月28日宿曜说顺，可黄历说冲你，要紧的事别放那天。');
    const row = [...document.querySelectorAll('.dj-tt li')].find((x) => x.textContent!.includes('12月28日'))!;
    expect(row.firstElementChild!.textContent).toBe('平');
    expect(bare(row.textContent!)).toContain('可黄历说冲你');
  });
  it('存过生日的打开就出结果，大字先写哪几天顺；上次一起看的那个人带着，删掉了的不带', async () => {
    at('2026-12-25T10:05');
    jia({ single: true, birth: her });
    localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '小宇', birth: '1995-03-12' }));
    localStorage.setItem('huangli.suyao.last', '1995-03-12');
    location.hash = '#/tuisuan/suyao?week=1';
    open('suyao');
    await until(/^这一周对你顺：/);
    await waitFor(() => expect(result()).toMatch(/12月28日宿曜说顺，可黄历说冲你/), { timeout: 15000 });
    expect(result()).toContain('你们两人');
    cleanup();
    drafts.clear(); history.replaceState(null, ''); // 重新点进来，不是返回
    localStorage.removeItem('huangli.ta.v1');
    open('suyao');
    await until(/^这一周对你顺：/);
    expect(result()).not.toContain('你们两人');
  });
});

describe('房子朝向配日子：这个月没有的，当场给往后最近的（r17h-4）', () => {
  it('和选日子同一处算；不合的全在人身上，也说一声大门没事', async () => {
    jia({ single: true, birth: '1991-08-15', shan: '子' });
    open('zuoxiang');
    fireEvent.change(screen.getByLabelText('要办的事'), { target: { value: 'anchuang' } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: '2026-12-26' } });
    await press('看结果');
    await until(/12月剩下的日子里没有合适的/);
    const near = (await aheadDay('2026-12-24', 'anchuang', loadStore().sets[0], '2026-12-24'))!, md = (d: string) => `${d < '2027' ? '' : `${d.slice(0, 4)}年`}${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
    expect(document.querySelector('.dj-todo a')!.getAttribute('href')).toBe(`#/pick?e=anchuang&m=${near.d.slice(0, 7)}&d=${near.d}`);
    expect(result()).toContain(near.best ? `最近${md(near.d)}` : `最近的好日子是${md(near.d)}`);
    expect(result()).toContain('这天有三处不合，都在人身上，和房子没有不合');
  });
  it('光看房子是「平」、把人算上才成「凶」的，照实说，不说「合得来，是这天本身不好」（v28m 中3）', async () => {
    jia({ single: true, birth: '1971-03-08', shan: '子' });
    open('zuoxiang');
    fireEvent.change(screen.getByLabelText('要办的事'), { target: { value: 'xiuzao' } });
    fireEvent.change(document.querySelectorAll('input[type=date]')[1], { target: { value: '2028-05-15' } });
    await press('看结果');
    await until(/2028年5月15日：凶/);
    expect(result()).toMatch(/和房子朝向相合，和.{1,3}没有相合，这个月还相冲。光看房子是「平」，把.{1,3}也算上就是「凶」/);
    expect(result()).not.toContain('是这天本身不好');
  });
});

describe('出行（p04-N6）', () => {
  it('8 点走正赶上 7–11 点，午时又是凶时：叫人过了 13 点再走（v28m-4）', async () => {
    open('chuxing');
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2027-01-02' } });
    fireEvent.change(document.querySelector('input[type=time]')!, { target: { value: '08:00' } });
    await press('看出行');
    await waitFor(() => expect(result()).toMatch(/过了 ?13 ?点再走/), { timeout: 15000 });
  });
  it('一打开就填好今天，直接点就出结果', async () => {
    open('chuxing');
    await press('看出行');
    await until(/12月24日/);
    expect(bare(document.body.textContent!)).not.toContain('先选出门的日子');
  });
});

describe('古书论日：四离、四绝分开说，和今日页同一句（第 9 组交来）', () => {
  it.each([['2026-12-21', '冬至的前一天叫「四离」', '四绝'], ['2027-02-03', '立冬的前一天叫「四绝」', '四离']])('%s', async (d, say, no) => {
    open('riqi');
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: d } });
    await press('看结果');
    await until(/大忌日/);
    const row = [...document.querySelectorAll('.dj-ans dt')].find((x) => x.textContent === '大忌日')!.nextElementSibling!.textContent!;
    expect(bare(row)).toContain(say);
    expect(row).not.toContain(no);
  });
});

describe('搜「书桌」进来（r17h-5）', () => {
  it('先答书桌放哪边；考试的日子收起来，不出「可以这样用」；分享只说书桌', async () => {
    jia({ single: true, birth: '1991-08-15' });
    location.hash = '#/tuisuan/wenchang?desk=1';
    open('wenchang');
    await until(/书桌放正北那一边/); // 1991 辛未年，文昌在子
    expect(document.querySelector('.dj-ans-say')!.textContent).toMatch(/^站在家里或自己房间正中/);
    expect(document.querySelector('.dj-todo')).toBeNull();
    expect(bare(document.querySelector('.dj-ans')!.textContent!)).not.toMatch(/挑日子|考试那天/);
    location.hash = '';
  });
});

describe('出行：往后荐的好日子躲开冲你的那天（D-0047 第 130 条）', () => {
  it('荐的那天的日支不冲本人生年', async () => {
    jia({ single: true, birth: '1996-06-15' }); // 属鼠，冲午
    open('chuxing');
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-27' } });
    await press('看出行');
    await until(/能改就改到/);
    const days = [...bare(document.querySelector('.dj-ans-head')!.textContent!).split('能改就改到')[1].matchAll(/(\d+)月(\d+)日/g)].map((m) => `${m[1] === '12' ? 2026 : 2027}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`);
    expect(days.length).toBeGreaterThan(0);
    for (const d of days) expect(dayGz(d)[1], d).not.toBe('午');
  });
});

it('真 iPhone 上没填的日期框自己没宽度：小六壬「哪天出结果」那格给了宽（19 项空日期框里只有它靠框撑）', () => {
  expect(src('src/ui/dianji/toolResults.css')).toMatch(/\.xl-when \.zh-in \{ flex: 1 1 calc\(/);
});

it('合婚：折叠里各法的叫法、次序和结论表一样', async () => {
  jia({ ...TWO, wed: true });
  open('hehun');
  await press('看结果');
  await until(/各种合婚法怎么说/);
  const rows = [...document.querySelectorAll('.dj-ans dt')].map((x) => bare(x.textContent!));
  const heads = [...document.querySelectorAll('.dj-plan-item h4')].map((x) => bare(x.textContent!).split(/[（：]/)[0]);
  expect(heads.slice(0, 5)).toEqual(rows.slice(0, 5));
});

describe('同一类东西说得一样、次序一样（C13、G7）', () => {
  it('解梦复制的末句用全站同一句，不另写一份', () => {
    expect(toolsSrc()).not.toContain('只作民俗文化参考');
  });
  it('安灶：大字只说灶口朝哪；放哪边、避开哪边各一行，两边不重', async () => {
    jia({ ...TWO, shan: '子' });
    open('anzao');
    await press('看灶位');
    await until(/灶放哪边/);
    expect(bare(document.querySelector('.dj-ans-head')!.textContent!)).toMatch(/^\d{4}年安灶：灶口朝[西南]$/);
    const row = (k: string) => bare([...document.querySelectorAll('.dj-ans dt')].find((x) => x.textContent === k)!.nextElementSibling!.textContent!);
    expect(row('灶放哪边')).toMatch(/^北、东南、南、西、西北/);
    expect(row('灶别放在')).toMatch(/^东北、东、西南/);
  });
  it('大门：没选来龙时不列没内容的「五鬼运财」一行，大字说过的不再列一行', async () => {
    jia({ ...TWO, shan: '子' });
    open('menshui');
    await press('看方位');
    await until(/别开门/);
    expect([...document.querySelectorAll('.dj-ans dt')].map((x) => bare(x.textContent!))).toEqual(['怕路和河冲来', '路和河从哪边来好'] /* 盲审三 t24m-20：「来得好」读不通，改了行名 */);
  });
  it('动工：没有大忌的年份并成一行', async () => {
    jia({ single: true, birth: '1975-08-08', shan: '卯' });
    open('donggong');
    await press('看年月');
    await until(/没有整年的大忌/);
    expect(document.querySelector('.dj-ans')!.textContent!.match(/没有整年的大忌/g)).toHaveLength(1);
  });
  it('小六壬：「办不办」「买不买」和「要不要」一样答', () => {
    for (const q of ['这件事办不办', '这房子买不买', '工作辞不辞']) expect(askKindOf(q), q).toBe('do');
    expect(askKindOf('他来不来')).toBe('wait');
  });
});

describe('窄屏、说重的话（第 3 组，看 320 宽超大字和复制文字时改的）', () => {
  const blocks = (t: string) => { const { container } = render(<div>{tidy(t)}</div>); return [...container.querySelectorAll('.alm-nw')].filter((x) => !x.parentElement!.closest('.alm-nw')).map((x) => bare(x.textContent!)); };
  it('长块后面的标点跟着长块走，不单独掉到行首；文字一个不少', () => {
    expect(blocks('巳时（9–11 点，上午）：大凶')[0]).toMatch(/）：$/);
    const { container } = render(<div>{tidy('头七 2027年12月28日，七七 2028年2月8日')}</div>);
    expect(container.textContent!.replace(/\u200b/g, '')).toBe('头七 2027年12月28日，七七 2028年2月8日');
    expect([...container.querySelectorAll('.alm-nw')].some((x) => /^[，：。]/.test(bare(x.textContent!)))).toBe(false);
  });
  it('做七：今年的日子不带年份，跨到明年的带', async () => {
    open('zuoqi');
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-22' } });
    await press('排日期');
    await until(/头七/);
    expect(bare(document.querySelector('.dj-ans-head')!.textContent!)).toBe('头七：12月28日（周一），七七：2月8日（周一）');
  });
  it('动工复制的话：同一个日子只说一遍，没有大忌的年份并成一条', async () => {
    let copied = '';
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { copied = t; } } });
    jia({ single: true, birth: '1975-08-08', shan: '卯' });
    open('donggong');
    await press('看年月');
    await until(/没有整年的大忌/);
    await press('复制文字');
    await waitFor(() => expect(copied).toContain('最近能动工'));
    expect(copied.match(/最近能动工/g)).toHaveLength(1);
    expect(copied.match(/没有整年的大忌/g)).toHaveLength(1);
  });
  it('合婚「两人生日」相合的，说是哪一样相合', () => {
    expect(src('src/domain/hehun.ts')).not.toContain('两人的生日相合，是好的');
  });
});

describe('从结果点出去再返回（第 3 组：原来填的还在、结果没了，要再点一次）', () => {
  it('返回来结果还在；改过没重算的只留填的；重新点进来不自动出结果', async () => {
    location.hash = '#/tuisuan/anzao';
    jia({ single: true, birth: '1975-08-08', shan: '子' });
    open('anzao');
    await press('看灶位');
    await until(/年安灶：/);
    expect(history.state?.ran).toBe('anzao'); // 历史记录上只记出过结果，不记填的内容
    expect(JSON.stringify(history.state)).not.toContain('1975');
    cleanup();
    open('anzao');
    await until(/年安灶：/);
    const box = document.querySelector<HTMLInputElement>('.dj-tool input[inputmode=numeric], .dj-tool input[type=number]')!;
    fireEvent.change(box, { target: { value: '1980' } });
    cleanup();
    open('anzao');
    expect(document.querySelector('.dj-ans')).toBeNull();
    cleanup();
    history.replaceState(null, '');
    open('anzao');
    expect(document.querySelector('.dj-ans')).toBeNull();
  }, 30000);
});

it('过得顺不顺点过以后，给一行记梦；停在写梦的框，不跳过它', async () => {
  at('2026-12-25T02:30'); // 测试按 UTC 走：24 日傍晚，问的是今天
  localStorage.setItem('huangli.shun.v1', JSON.stringify({ '2026-12-24': { v: 1 } }));
  const { container: c } = render(<ShunCard />);
  const a = [...c.querySelectorAll('a')].find((x) => /昨晚做了梦/.test(x.textContent!))!;
  expect(a.getAttribute('href')).toBe('#/tuisuan/jiemeng'); // 带 my=1 的会滚到「我的梦」清单，越过写的那一格
  localStorage.clear();
  cleanup();
  expect(render(<ShunCard />).container.textContent).not.toContain('昨晚做了梦');
});

it('括号前的半格跟着前一块；按钮以「）」收尾、后面接逗号的，右半格也收', () => {
  const { container: c } = render(<p>{tidy('这一周对你顺的日子：今天、12月26日、28日、29日（落在「安」「成」位）；今天宜收拾屋子。')}<i>{tidy(['最好的是', <button key="b">1月1日（周五，次吉）</button>, '，那天签约挑巳时。'])}</i></p>);
  const pad = [...c.querySelectorAll('.pq-l')].find((x) => x.textContent === '（')!.previousElementSibling!;
  expect(pad.className).toBe('alm-nw'); // 单放的话半格折到下一行行首，括号顶不到左边线
  expect(pad.lastElementChild!.className).toBe('zw zh');
  expect(c.querySelector('button')!.lastElementChild!.lastElementChild!.className).toBe('pq-r');
  expect(c.querySelector('button')!.textContent).toBe('1月1日（周五，次吉）');
});

it('合婚保存或打印：纸上顺着排，不用格子（Chrome 跨页算错高度，标题盖住上一段）', () => {
  const print = src('src/ui/dianji/toolResults.css').split('@media print').slice(1).join('');
  expect(print).toContain('.app :is(.dj-toolpage, .dj-tool, .dj-tool .dj-result) { display: block; }');
  expect(print).toContain('.app .dj-more2[open] > summary::after { content: none; }');
});
