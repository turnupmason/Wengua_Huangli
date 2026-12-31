// @vitest-environment jsdom
/** 盲审第三轮「推算页和选日子、今日对不上」（t28m）与出行结果页那句（t22m 低 10）。资料虚构。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAlmanacRequest, basisOf } from '../server/almanac';
import { leadReason } from '../src/domain/decisive';
import type { AlmanacJudgedData } from '../src/domain/almanacShared';
import { xiufang } from '../src/domain/xiufang';
import { aheadDay } from '../src/services/ahead';
import { yearGz } from '../src/services/jia';
import { RankCard } from '../src/ui/common';
import Tools from '../src/ui/dianji/Tools';
import { drafts } from '../src/ui/dianji/toolKit';
import { lichunSay, otherYear, shuExtra } from '../src/ui/dianji/toolBase';

const DOCS = resolve(__dirname, '../../../docs');
const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
const jia = (x: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', ...x }] }));
const bare = (s?: string | null) => (s ?? '').replace(/[\s\u200b\u2060\ufeff]/g, '');
const page = () => bare(document.body.textContent);
const result = () => bare(document.querySelector('.dj-result')?.textContent);
const open = (id: string) => render(<Tools id={id as Parameters<typeof Tools>[0]['id']} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const until = (s: string | RegExp) => waitFor(() => expect(result()).toMatch(s), { timeout: 20000 });
const box = (type: string, i = 0) => waitFor(() => { const x = document.querySelectorAll<HTMLInputElement>(`input[type=${type}]`)[i]; expect(x).toBeTruthy(); return x!; }, { timeout: 20000 });
const set = (el: Element, value: string) => fireEvent.change(el, { target: { value } });

beforeEach(() => {
  localStorage.clear();
  drafts.clear();
  Element.prototype.scrollIntoView = vi.fn();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x'), m = /\/api\/knowledge\/data\?p=(.+)$/.exec(decodeURIComponent(String(u)));
    if (m) return json({ path: m[1], text: readFileSync(resolve(DOCS, m[1]!), 'utf8') });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); location.hash = ''; });

describe('属相：填了时刻的跟时刻走，和平常说的不一样当场说清', () => {
  it('起名按生肖用字：立春当天、交节前仍属上一年，和四柱同一个（t28m-1）', async () => {
    open('qiming');
    set(await waitFor(() => screen.getByLabelText(/^姓/), { timeout: 20000 }), '张');
    set(await box('date'), '2026-02-04');
    await waitFor(() => expect(page()).toContain('孩子的生日正好是立春那天：几点出生会影响属相'), { timeout: 20000 });
    set(await box('time'), '03:00');
    expect(page()).not.toContain('几点出生会影响属相');
    set([...document.querySelectorAll('select')].find((x) => x.querySelector('option[value="都"]'))!, '都');
    await press(/^(看名字|看结果|起名|选名字)/);
    await until(/按生肖用字（属/);
    expect(result()).toContain('按生肖用字（属蛇）');
    expect(result()).toContain('乙巳');
    expect(result()).not.toContain('属马');
  }, 60000);
  it('立春和正月初一之间生的（t28m-7）', () => {
    const say = (d: string) => shuExtra(d, yearGz(d));
    expect(say('1990-02-01')).toBe('，属蛇（立春前出生，老黄历按立春换年，算上一年；平常按正月初一算是属马）');
    expect(say('1979-02-03')).toBe('，属马（立春前出生，老黄历按立春换年，算上一年；平常按正月初一算是属羊）');
    expect(say('1990-06-15')).toBe('，属马');
    expect(lichunSay('2027-02-05', yearGz('2027-02-05')!, otherYear('2027-02-05', yearGz('2027-02-05'))!)).toMatch(/^立春后出生.*平常按正月初一算是属马$/);
    expect(shuExtra('', undefined)).toBe('');
  });
  it('合婚：结果里说清两人为什么属这个', async () => {
    open('hehun');
    set(await box('date', 0), '1986-02-07'); set(await box('date', 1), '1990-02-01');
    await press('看结果');
    await until(/女方立春前出生，老黄历按立春换年，算上一年；平常按正月初一算是属马/);
    expect(result()).toContain('男方立春后出生，老黄历按立春换年，算新的一年；平常按正月初一算是属牛');
  }, 60000);
});

describe('修房动土：说「能动」的那一边碰上五黄、房子坐向（t28m-2）', () => {
  it('五黄到、又是房子背靠的那边：当场说，不写「没有凶神」就完', async () => {
    jia({ single: true, birth: '1979-02-03', shan: '壬' });
    expect(xiufang(2027, '坎宫', {} as never).zibai.五黄).toBe('坎');
    open('xiufang');
    set(await waitFor(() => screen.getByLabelText(/^哪一年/), { timeout: 20000 }), '2027');
    await act(async () => { fireEvent.click([...document.querySelectorAll('[aria-label="要动工的方位"] button')].find((x) => x.textContent === '北')!); });
    await press('看方位');
    await until(/北边/);
    const card = bare(document.querySelector('.dj-ans')?.textContent);
    if (!/能动|可以动|宜动/.test(card)) throw new Error(card); // 例子要是能动的那一方才算数
    expect(card).toContain('2027年五黄也到这一边');
    expect(card).toMatch(/还要看大门朝向.*以修房子的一面里的日子为准/);
    expect(card).not.toMatch(/(?<!》，)没有吉神，?也没有凶神/);
  }, 60000);
});

describe('朝向配日子（t28m-3、4）', () => {
  const run = async (date: string) => {
    jia({ single: true, birth: '1979-02-03', shan: '壬' });
    open('zuoxiang');
    await waitFor(() => screen.getByLabelText('要办的事'), { timeout: 20000 });
    set(screen.getByLabelText('要办的事'), 'banjia');
    set([...document.querySelectorAll('input[type=date]')].at(-1)!, date);
    await press('看结果');
    await until(/看的是/);
  };
  it('不推除夕到初三；这个月最好只是「平」的，说的那天和选日子一样', async () => {
    await run('2027-02-10');
    const near = await aheadDay('2026-12-30', 'banjia', { single: true, birth: '1979-02-03', shan: '壬' }, '2027-02-01');
    const cn = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
    expect(near).toBeTruthy();
    const todo = bare(document.querySelector('.dj-todo')?.textContent) || result();
    expect(todo).toContain(cn(near!.d));
    if (near!.best) expect(todo).toContain(cn(near!.best.d));
    expect(result()).not.toMatch(/换成2027年2月6日|2月6日（平）/);
  }, 60000);
  it('那天和人相破也写，不说「没有冲克」；避开的时辰说清算的是哪些', async () => {
    await run('2027-02-17');
    expect(result()).toContain('这天和你（属马）相破');
    expect(result()).toContain('你立春前出生，老黄历按立春换年，算上一年；平常按正月初一算是属羊');
    expect(result()).not.toMatch(/合不合没有冲克/);
    cleanup(); drafts.clear();
    await run('2027-04-17');
    expect(result()).toMatch(/另有\d+个时辰要避开（(和你不合的，加上)?[\d–]+点里本身不好的）/);
    expect(result()).toMatch(/未时和房子朝向相害，不碍事/);
  }, 60000);
});

it.each([['壬', '南（正南除外）', '这一方'], ['子', '东（正东除外）', '这两方']])('大门水路：列出来的好方位，每一格都真是好的（t28m-5、t24m-19、20）：坐%s', async (shan, want, fang) => {
  jia({ single: true, birth: '1979-02-03', shan });
  const { MenshuiTool } = await import('../src/ui/dianji/tools/MenshuiTool');
  render(<MenshuiTool />);
  await press('看方位');
  await until(/路和河从哪边来好/);
  const dd = [...document.querySelectorAll('.dj-ans dt')].find((x) => bare(x.textContent) === '路和河从哪边来好')!.nextElementSibling!;
  const names = bare(dd.textContent).replace(/河、沟、路.*/, '').split('、');
  for (const n of names) {
    const [, d, no] = /^([东南西北]+)(?:（(正[东南西北]+|偏[东南西北])除外）)?$/.exec(n)!;
    await act(async () => { fireEvent.click([...document.querySelectorAll('.dj-ask .alm-jia-eight button')].find((x) => bare(x.textContent) === d)!); });
    expect(bare(document.querySelector('.dj-ask-a')?.textContent), n).toMatch(no ? new RegExp(`河、路从这边来：.*${no.replace(/^正.+/, '正中')}：不太好`) : /河、路从这边来：好。/);
  }
  expect(names).toContain(want);
  expect(result()).toContain(`${fang}不宜有路、河冲着来`);
}, 60000);

it('朝向配日子：下面写着和房子朝向相冲，上一行不说「没有冲克」（t24m-9）', async () => {
  jia({ single: true, birth: '1985-06-14', shan: '子' });
  open('zuoxiang');
  await waitFor(() => screen.getByLabelText('要办的事'), { timeout: 20000 });
  set(screen.getByLabelText('要办的事'), 'banjia');
  set([...document.querySelectorAll('input[type=date]')].at(-1)!, '2027-01-15');
  await press('看结果');
  await until(/看的是/);
  expect(result()).toMatch(/和人不冲，和房子朝向相冲.*这天和房子朝向相冲/);
  expect(result()).not.toMatch(/合不合没有冲克/); // 展开里「年」那一行没冲的照写
}, 60000);

it('动工：能动的只剩一个月就说是哪个月，稍差也写（t24m-10）', async () => {
  jia({ birth: '1994-06-15', nvBirth: '1996-03-03', shan: '子' });
  open('donggong');
  await press(await waitFor(() => screen.getByRole('button', { name: '看年月' }), { timeout: 20000 }).then(() => '看年月'));
  await until(/2027年/);
  expect(result()).toContain('多半月份不宜，只有四月（5月6日起）能动，也稍差');
  expect(result()).not.toContain('只有几个月');
}, 60000);

it('神诞：有不是生日的那条，行名不叫「神佛生日」（t24m-18）；繁体九宫格正中也转（t24m-15）', async () => {
  const { shendanDay } = await import('../src/domain/shendan');
  expect(shendanDay('2026-12-31').shen.map((s) => s.text).join('')).toMatch(/南斗下降。张仙圣诞/);
  open('shendan');
  await waitFor(() => expect(document.querySelector('input[type=date]')).toBeTruthy(), { timeout: 20000 });
  set(document.querySelector('input[type=date]')!, '2026-12-31');
  await press(/查一查/);
  await until(/农历/);
  expect(result()).not.toMatch(/神佛生日南斗下降/);
  expect(result()).not.toContain('南斗下降。张仙圣诞');
  expect(readFileSync(resolve(__dirname, '../src/domain/fanti.ts'), 'utf8')).toMatch(/const ATTRS = \[[^\]]*'data-at'/);
}, 60000);

it('合看的理由：三个等级按先后说，不两个「本来」（t28m-10）', () => {
  let n = 0;
  for (let d = 1; d <= 28; d++) for (const shan of ['壬', '卯']) for (const e of ['banjia', 'xiuzao'] as const) {
    const j = basisOf(`2027-02-${String(d).padStart(2, '0')}`, e, undefined, { gz: '戊午', shan, who: ['你'] } as never).judged as AlmanacJudgedData;
    const t = leadReason(j, { single: true, jiaWord: '你' } as never);
    if (!t.includes('算上这天的讲究')) continue;
    n++;
    expect(t).toMatch(/本来是「[^」]+」，算上这天的讲究是「[^」]+」，(虽然.+，)?再看你的情况，就只算「[^」]+」$/);
    expect(t).not.toMatch(/不看你的情况/);
  }
  expect(n).toBeGreaterThan(0);
});

it('折叠标题：这个月最好只是「平」时，不说「为什么先推」（t28m-12）', () => {
  const day = (tier: string) => ({ date: '2027-02-06', ganzhi: '甲子', lunarLabel: '正月初一', level: '平', reasons: [], ji: [], cautions: [], zonghe: { tier, yes: [], no: [], why: [] } }) as unknown as AlmanacJudgedData;
  const t = (tier: string) => { cleanup(); render(<RankCard folds rank={{ best: [day(tier)], behind: [], worst: [] } as never} label="搬家入宅" scope="2 月" onPick={() => {}} />); return bare(document.querySelector('summary')?.textContent); };
  expect(t('平')).toMatch(/^2月相对好一点的是/);
  expect(t('上吉')).toMatch(/^为什么先推/);
});

it('出行：不叫人「在上面选方向」，说清点「改」（t22m 低 10）', () => {
  const s = readFileSync(resolve(__dirname, '../src/ui/dianji/tools/ChuxingTool.tsx'), 'utf8');
  expect(s).not.toMatch(/在上面选了?方向/);
  expect(s.match(/点最上面的「改」，填上往哪边去/g)).toHaveLength(2);
});
