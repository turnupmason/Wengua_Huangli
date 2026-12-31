/** 盲审第五轮：推算各项（w37m、w40f、w44m）。同一屏只留一个说法。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { handleAlmanacRequest } from '../server/almanac';
import Tools from '../src/ui/dianji/Tools';
import { drafts } from '../src/ui/dianji/toolKit';

const bare = (s: string | null | undefined) => (s ?? '').replace(/[\s\u200b\u2060\ufeff]/g, '');
const result = () => bare(document.querySelector('.dj-result')?.textContent);
const open = (id: string) => render(<Tools id={id as Parameters<typeof Tools>[0]['id']} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
const until = (s: string | RegExp) => waitFor(() => expect(result()).toMatch(s), { timeout: 20000 });
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getAllByLabelText(label)[0], { target: { value } });
const dates = () => [...document.querySelectorAll<HTMLInputElement>('input[type=date]')];
let copied = '';
const copy = async () => { copied = ''; await press('复制文字'); await waitFor(() => expect(copied).not.toBe('')); return copied; };
const ask = async (d: string) => { await act(async () => { fireEvent.click([...document.querySelectorAll('.dj-ask button')].find((b) => bare(b.textContent) === d)!); }); return bare(document.querySelector('.dj-ask-a')?.textContent); };

beforeEach(() => {
  localStorage.clear(); sessionStorage.clear(); drafts.clear();
  Element.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { copied = t; } } });
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-30T10:05:00+08:00'));
  vi.stubGlobal('fetch', vi.fn(async (u: string, init?: RequestInit) => {
    const url = new URL(String(u), 'http://x');
    const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(decodeURIComponent(String(u)));
    if (m) return new Response(JSON.stringify({ path: m[1], text: readFileSync(resolve('../../docs', m[1]), 'utf8') }), { status: 200, headers: { 'content-type': 'application/json' } });
    const a = await handleAlmanacRequest({ method: init?.method ?? 'GET', path: url.pathname, params: url.searchParams, authorization: null, json: async () => JSON.parse(String(init?.body ?? 'null')) }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => true });
    return new Response(JSON.stringify(a.body), { status: a.status, headers: { 'content-type': 'application/json' } });
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); location.hash = ''; });

it('大门水路：大字忌的是正中那一段，点那一边先说正中别开，不挂「多半可以开」', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', shan: '子' }] }));
  open('menshui'); await press('看方位'); await until(/正东南、正西南：别开门/);
  for (const d of ['东南', '西南']) { const a = await ask(d); expect(a).toMatch(/^正中别开/); expect(a).not.toContain('多半'); }
  expect(await ask('北')).toMatch(/^可以开/);
  expect(await copy()).toContain('正东南、正西南：别开门');
}, 30000);

it('安灶：两说的方位说「说法不一，避开更稳妥」', async () => {
  localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', shan: '子' }] }));
  open('anzao'); await press('看灶位'); await until(/灶口朝/);
  const says: string[] = []; for (const d of ['北', '东北', '东', '东南', '南', '西南', '西', '西北']) says.push(await ask(d));
  expect(says.join()).not.toContain('多半两说');
  expect(says.some((s) => /^说法不一.*避开更稳妥。$/.test(s))).toBe(true);
}, 30000);

it('出行：最顺的那边逢煞方，大字、罗盘、分享都说两边都不犯的那一边', async () => {
  open('chuxing'); fireEvent.change(dates()[0], { target: { value: '2026-12-30' } }); fireEvent.change(document.querySelector('input[type=time]')!, { target: { value: '14:00' } }); await press('看出行');
  await until(/往哪边走西北最稳/);
  expect(result()).toContain('正北也顺，只是这天煞北'); expect(result()).not.toContain('正北最顺');
  expect(await copy()).toContain('往西北最稳');
}, 30000);

it('出行：这天往那边不看好的，不说哪个时辰「更合适」；分享同一个口气', async () => {
  open('chuxing'); fireEvent.change(dates()[0], { target: { value: '2027-02-10' } }); fill(/往哪边去/, '东南'); await press('看出行');
  await until(/往东南这天哪个钟点都不太顺，目的地改不了的挑巳时/);
  expect(result()).toContain('书上不看好这一边'); expect(result()).not.toContain('更合适'); expect(result()).not.toContain('有好有坏');
  const t = await copy(); expect(t).toContain('2027年2月10日：出行'); expect(t).toContain('往东南：书上不看好这一边'); expect(t).toMatch(/能改就改到2027年2月\d+日（.吉）；日子定了的照常去/); expect(t).toMatch(/往东南去，几点出发好：/);
}, 30000);

it('宿曜两个人：推荐见面的日子，不又列进「要缓一缓」', async () => {
  open('suyao'); fill('本人生日', '1995-05-20'); fill('对方生日', '1997-08-15'); await press('看本命宿');
  await until(/见面合适的日子：/);
  const li = [...document.querySelectorAll('.dj-todo li')].map((x) => bare(x.textContent)), meet = li.find((x) => x.includes('见面合适'))!;
  expect(meet).toMatch(/^这一周你们两人见面合适的日子：今天、1月1日。宿曜说今天、1月1日不宜的只是出远门.*不碍见面。$/);
  const slow = li.find((x) => x.includes('要缓一缓')); expect(slow).toMatch(/^1月5日要缓一缓/);
}, 30000);

it('神诞：图例只解释单子里有的牌', async () => {
  open('shendan'); await press(/看这一天|查/); await until(/接下来的日子/);
  const box = document.querySelector('[aria-label="接下来的神佛生日和斋日"]')!, tags = [...box.querySelectorAll('.dj-t2')].map((x) => bare(x.textContent)), say = bare(box.previousElementSibling?.textContent);
  for (const t of ['神诞', '神佛', '十斋']) expect(say.includes(`「${t}」`), t).toBe(tags.includes(t));
}, 30000);

it('没选朝向就点看结果：错话紧挨在八颗按钮上面，标的是整组，不单把「北」加粗', async () => {
  for (const [id, run, say] of [['menshui', '看方位', '先选房子大门朝向'], ['xiufang', '看方位', '先选要动工的是哪一方']] as const) {
    open(id); await press(run);
    const g = await waitFor(() => { const x = document.querySelector('.alm-jia-eight[aria-invalid=true]'); expect(x).toBeTruthy(); return x!; });
    expect(g.previousElementSibling?.getAttribute('role')).toBe('alert'); expect(bare(g.previousElementSibling!.textContent)).toContain(say);
    expect(g.querySelector('[aria-invalid]')).toBeNull(); cleanup(); drafts.clear();
  }
}, 30000);

const put = (o: object) => localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [o] }));
const cur = () => JSON.parse(localStorage.getItem('huangli.jia.v2') ?? 'null')?.sets?.[0];
const benming = async (d?: string) => { open('benming'); if (d) fill('生日', d); await press('看本命'); await waitFor(() => expect(document.querySelector('.bm-result .dj-ans-head')).toBeTruthy(), { timeout: 20000 }); return document.querySelector('.dj-save[aria-label^="存进"]'); };

it('存进「我家」：孩子、长辈、过世的人的生日不再问；没有的先问是谁的，不默认写成自己（w12m-1）', async () => {
  put({ name: '我家', kids: [{ name: '宝宝', birth: '2026-11-06' }], elders: [{ name: '奶奶', year: 1950, lunar: '3-5' }, { name: '爷爷', year: 1948 }] });
  localStorage.setItem('huangli.wang', '"1930-02-03"');
  expect(await benming()).toBeNull();
  for (const d of ['1950-04-21', '1948-09-09', '1930-02-03']) { cleanup(); drafts.clear(); expect(await benming(d), d).toBeNull(); }
  // 家里填了孩子、没说男女：两个位子分开问；存成孩子的，不动大人那一格
  cleanup(); drafts.clear(); const box = await benming('2010-05-06');
  expect([...box!.querySelectorAll('button')].map((b) => bare(b.textContent))).toEqual(['我自己的（男）', '我自己的（女）', '孩子的', '不用']);
  await press('孩子的'); expect(cur().birth).toBeUndefined(); expect(cur().kids.map((k: { birth: string }) => k.birth)).toEqual(['2026-11-06', '2010-05-06']);
}, 60000);

it('存进「我家」：小宝宝的不问是不是自己；中年往上的问是自己还是长辈，长辈记农历生日', async () => {
  expect([...(await benming('2026-11-06'))!.querySelectorAll('button')].map((b) => bare(b.textContent))).toEqual(['孩子的', '不用']);
  cleanup(); drafts.clear();
  expect([...(await benming('1950-04-21'))!.querySelectorAll('button')].map((b) => bare(b.textContent))).toEqual(['我自己的', '长辈的', '不用']);
  await press('长辈的'); expect(cur().birth).toBeUndefined(); expect(cur().elders).toEqual([{ name: '长辈', year: 1950, lunar: '3-5' }]);
}, 60000);

it('宿曜两个人有一方没满 18 岁：和合婚同一句提醒，不催见面、不叫存下；自己家的孩子照看（w14f-5）', async () => {
  const two = async (a: string, b: string) => { open('suyao'); fill('本人生日', a); fill('对方生日', b); await press('看本命宿'); await until(/宿曜说宜不宜/); await waitFor(() => expect(result()).not.toContain('正在对照'), { timeout: 20000 }); return result(); };
  const say = '要是有大人想和孩子谈恋爱、还叫孩子瞒着，告诉家里人或老师。';
  const t = await two('2012-05-03', '1997-03-08');
  expect(t).toContain(`本人还没满18岁，哪天适合见面，等成年以后再看。${say}`); expect(t).not.toMatch(/存下TA|见面合适的日子/);
  cleanup(); drafts.clear(); open('hehun'); await press('准备结婚'); fireEvent.change(dates()[0], { target: { value: '1997-03-08' } }); fireEvent.change(dates()[1], { target: { value: '2012-05-03' } }); await press('看结果');
  expect(bare(document.querySelector('.dj-field-err')?.textContent)).toBe(`女方还没满18岁，合婚等成年以后再看。${say}`);
  cleanup(); drafts.clear(); put({ name: '我家', nvBirth: '1985-03-08', birth: '1984-02-02', kids: [{ name: '小明', birth: '2012-05-03' }] });
  expect(await two('1985-03-08', '2012-05-03')).not.toContain(say);
}, 90000);

it('分享出去的说全：本命从最近的日子列起、说另有几天；宿曜选了谁写谁；迎亲带婚期和属相；做七不叫人扫空表（w48m-4～7）', async () => {
  put({ name: '我家', engaged: true, birth: '2000-08-12', nvBirth: '1995-03-20' });
  open('benming'); await press('新郎'); await press('看本命'); await waitFor(() => expect(document.querySelector('.bm-result .dj-ans-head')).toBeTruthy(), { timeout: 20000 });
  expect(await copy()).toMatch(/大事避开的日子：1月7日（最正）、1月19日、1月31日，冲得最正的还有\d+月\d+日、\d+月\d+日、\d+月\d+日等 \d+ 天/);
  cleanup(); drafts.clear(); open('suyao'); await press('新娘'); await press('看本命宿'); await until(/宿曜说宜不宜/);
  const t = await copy(); expect(t).toMatch(/新娘的本命宿是.宿/); expect(t).not.toMatch(/我的|朋友|from=1/);
  cleanup(); drafts.clear(); open('yingqin'); fireEvent.change(document.querySelector('.dj-tool form select')!, { target: { value: '亥' } }); fireEvent.change(dates()[0], { target: { value: '2027-05-24' } }); await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await until(/新娘上下车面朝/);
  expect(await copy()).toMatch(/面朝[^\n]*\n婚期 2027年5月24日，新娘属猪\n/);
  const src = (f: string) => readFileSync(`src/ui/dianji/${f}`, 'utf8');
  expect(src('toolShare.ts')).not.toContain('扫码打开这一页'); expect(src('tools/ShendanTool.tsx')).not.toContain('就是今天');
  expect(src('tools/YingqinTool.tsx')).toContain('sub={`婚期');
}, 90000);

it('「怎么用」里点名的按钮、栏目都真在屏上；「我家」填过的能带入就带入（w24m）', async () => {
  const { INTROS } = await import('../src/ui/dianji/toolIntro');
  put({ name: '我家', self: '女', shan: '子', birth: '1990-03-10', nvBirth: '1996-10-02', kids: [{ name: '小明', birth: '2018-05-03' }] });
  for (const [id, it0] of Object.entries(INTROS)) {
    const named = it0.how.flatMap((x) => [...x.matchAll(/「([^」]+)」/g)].map((m) => m[1])).filter((x) => !['我家', '选日子', '婚嫁', '梦见蛇追我，咬了我的手', '用手机量大门朝向'].includes(x)); // 前三个是别的页，再是举的例子，最后一个只有手机上才有（步骤里写明「手机上」）
    if (!named.length) continue;
    const { container } = open(id); await waitFor(() => expect(container.querySelector('.dj-tool')).toBeTruthy(), { timeout: 20000 });
    await waitFor(() => { const t = bare(container.textContent); for (const x of named) expect(t, `${id} ${x}`).toContain(bare(x)); }, { timeout: 5000 });
    cleanup(); drafts.clear();
  }
  open('suyao'); expect(dates()[0].value).toBe('1996-10-02'); cleanup(); drafts.clear(); // 说了自己是女方的，打开就是她的
  open('hehun'); expect(dates().slice(0, 2).map((x) => x.value)).toEqual(['1990-03-10', '1996-10-02']);
}, 120000);

it('接亲交节那天「只有几点能用」不列时辰盘上「不推荐」的（w28m-1）', async () => {
  const { onlyHours } = await import('../src/domain/rank');
  const { fetchYear } = await import('../src/services/api');
  const y = await fetchYear('2027-05', 'jiaqu', { groom: '子', groomGz: '甲子', bride: '辰', brideGz: '戊辰' }), d = y.days.find((x) => x.date === '2027-05-06')!;
  expect(onlyHours(d, 'jiaqu')).toBe('接亲只有 15–17 点能用');
}, 60000);

it('大门正朝东北偏北：说清和「正东北别开门」不是同一段（w28m-3）', async () => {
  put({ name: '我家', shan: '未' }); open('menshui'); await press('看方位'); await until(/正东北：别开门|别开门/);
  if (/正东北/.test(result().split('别开门')[0])) expect(result()).toMatch(/你家大门是东北偏北，和正东北不同，照常用/);
}, 30000);

it('安灶看还没立春的那一年：写明立春起才算、以前装的朝另一边，挑日子从那个月开始（w28m-4）', async () => {
  put({ name: '我家', shan: '子' }); open('anzao'); fill(/哪一年安灶/, '2027'); await press('看灶位'); await until(/2027年安灶：灶口朝南/);
  expect(result()).toContain('2027年2月4日（立春）起才算；在那以前装的，灶口朝西'); expect(result()).toContain('挑2月4日以后的：');
  expect(document.querySelector('.dj-todo a')?.getAttribute('href')).toContain('m=2027-02'); expect(await copy()).toContain('灶口朝南从2027年2月4日管到');
  cleanup(); drafts.clear(); open('anzao'); fill(/哪一年安灶/, '2026'); await press('看灶位'); await until(/2026年安灶：灶口朝西/); expect(result()).not.toContain('起才算');
}, 30000);

it('量的度数压在两个朝向交界：提醒再量，另一边点一下就换（w28m-9）', async () => {
  const { edgeOf } = await import('../src/domain/compass');
  expect(edgeOf(22.4)).toEqual(edgeOf(22.5)); expect(edgeOf(22.5)).toHaveLength(2); expect(edgeOf(30)).toBeUndefined(); expect(edgeOf(359)).toBeUndefined();
  open('anzao'); fill('大门朝向度数', '22.5'); const tip = () => bare([...document.querySelectorAll('.dj-face [role=status]')].map((x) => x.textContent).join(''));
  expect(tip()).toContain('量的度数压在「北偏东」和「东北偏北」的交界'); const v = () => (document.querySelector('.dj-face select') as HTMLSelectElement).value, a = v();
  await press('换成北偏东'); expect(v()).not.toBe(a); expect(tip()).toContain('换成东北偏北');
  fill('大门朝向度数', '30'); expect(tip()).toBe('');
}, 30000);

it('动工：「最好等到」给的是那个月里头一个次吉、上吉，最早能用的另说（w28m-8）', async () => {
  put({ name: '我家', shan: '未', birth: '1979-02-04' }); open('donggong'); fill('从哪一年看起', '2027'); await press('看年月'); await until(/最好等到2029年2月21日动工起房/);
  expect(result()).toContain('2月10日起就有能用的日子，2月21日更好'); expect([...document.querySelectorAll('.dj-todo a')].map((x) => x.getAttribute('href')).join()).toContain('d=2029-02-21');
  expect(await copy()).toContain('2029年2月21日');
}, 90000);

it('胎神 14 天表：现代家里没有的写「屋外」；填了预产期，不叫人等到预产期以后很久（w56m-8、9）', async () => {
  const { default: Days, taishenRoom } = await import('../src/ui/TaishenDays');
  expect(taishenRoom('2027-01-01').place).toBe('屋外');
  put({ name: '我家', pregnant: true, kids: [{ name: '宝宝', birth: '2027-01-20' }] });
  const a = render(<Days />); expect(bare(a.container.textContent)).toContain('拆床、挪床等到预产期（1月20日）以后'); expect(a.container.textContent).not.toMatch(/石磨|鸡窝|仓库|3月8日/); a.unmount();
  put({ name: '我家', pregnant: true }); expect(bare(render(<Days />).container.textContent)).toContain('拆床、挪床等到3月8日');
});

it('修房方位、我家九宫格：砸墙去室内装修、挖土去破土动工；能动的地方列全；不催「挑个好日子就动」（w57m-1、2、3、6）', async () => {
  vi.setSystemTime(new Date('2027-08-20T19:30:00+08:00')); put({ name: '我家', shan: '子' });
  const go = async (d: string) => { cleanup(); drafts.clear(); open('xiufang'); await act(async () => { fireEvent.click([...document.querySelectorAll('[aria-label=要动工的方位] button')].find((b) => bare(b.textContent) === d)!); }); await press('看方位'); await until(/可以这样用/); return result(); };
  const n = await go('北'); expect(n).toContain('方位上可以动；这边是房子背靠的一边，哪天动以下面「修房子的一面」里的日子为准'); expect(n).not.toMatch(/挑个好日子就/);
  const href = () => [...document.querySelectorAll('.dj-todo a')].map((x) => x.getAttribute('href')).join();
  expect(href()).toMatch(/e=zhuangxiu.*e=dongtu/); expect(n).toContain('刷墙也不用看方位');
  const e = await go('东'); expect(e).toMatch(/屋里别的能动的地方：北边、房子正中；另外[^。]*南偏东[^。]*南偏西[^。]*段也行/); expect(e).toContain('北边是房子背靠的一边，以「修房子的一面」里的日子为准');
  cleanup(); drafts.clear(); open('wojia'); await waitFor(() => expect(document.querySelector('.wj-grid')).toBeTruthy(), { timeout: 20000 });
  await press('自己的'); await act(async () => { fireEvent.click(document.querySelector('.wj-grid .is-mid')!); }); const go2 = [...document.querySelectorAll('.wj-go a')].map((x) => bare(x.textContent)).join();
  expect(go2).toContain('屋里砸墙、装修：去挑室内装修的日子'); expect(go2).toContain('挖土、打地基：去挑破土动工的日子');
}, 60000);

it('发出去的带上页面那半句：出行凶日照常去、关煞没填时刻、董公只是一部书、出行图的章（w58f-4、6、9、13）', async () => {
  open('chuxing'); fireEvent.change(dates()[0], { target: { value: '2026-12-30' } }); await press('看出行'); await until(/出行凶/); await waitFor(() => expect(result()).toContain('能改就改到'), { timeout: 20000 });
  expect(await copy()).toMatch(/2026年12月30日：出行凶\n能改就改到2027年1月5日（平）；日子定了的照常去/);
  cleanup(); drafts.clear(); open('guansha'); fireEvent.change(dates()[0], { target: { value: '2026-12-20' } }); await press('查关煞'); await until(/都没犯；填上出生时刻才看得全/); const t = await copy();
  expect(t).toMatch(/按出生日期看，孩子没犯关\n没填出生时刻，还没看全/);
  cleanup(); drafts.clear(); open('riqi'); fireEvent.change(dates()[0], { target: { value: '2026-12-30' } }); await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await until(/以最上面那句为准/);
  expect(await copy()).toContain('（这是一部书的说法，以最上面那句为准）');
  const { sealOf } = await import('../src/domain/shareImage'); expect(sealOf('平', false, '', { fixed: '行程定了的' }).sub).toBe('定了照常走；还能挑日子的：平');
}, 90000);

it('低条：文昌立春那天生的当场能填时刻；合婚写海外出生地；论年大字带《地母经》（w28m-11～13、w58f-17）', async () => {
  open('wenchang'); fireEvent.change(dates()[0], { target: { value: '2010-02-04' } }); expect(document.querySelector('.dj-tool form input[type=time]')).toBeTruthy();
  await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await until(/点最上面的「改」，填上出生时刻会更准/);
  cleanup(); drafts.clear(); open('wenchang'); fireEvent.change(dates()[0], { target: { value: '2010-02-04' } }); fireEvent.change(document.querySelector('.dj-tool form input[type=time]')!, { target: { value: '03:00' } });
  await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await until(/可以这样用/); expect(result()).not.toContain('填上出生时刻会更准');
  cleanup(); drafts.clear(); open('hehun'); await press('准备结婚'); fireEvent.change(dates()[0], { target: { value: '1984-02-04' } }); fireEvent.change(dates()[1], { target: { value: '1988-02-04' } });
  fireEvent.change(document.querySelectorAll('.dj-tool form input[type=time]')[1], { target: { value: '06:50' } }); const at = [...document.querySelectorAll<HTMLSelectElement>('.dj-tool form select')].at(-1)!; fireEvent.change(at, { target: { value: 'America/Los_Angeles' } });
  await press('看结果'); await waitFor(() => expect(bare(document.querySelector('.dj-sum')?.textContent)).toMatch(/女1988年2月4日06:50生（美国[^）]*）/), { timeout: 20000 });
  cleanup(); drafts.clear(); open('nianjing'); fill(/公历年份/, '2027'); await act(async () => { fireEvent.submit(document.querySelector('.dj-tool form')!); }); await until(/地母经/); expect(await copy()).toMatch(/2027年：丁未羊年\n《地母经》说/);
}, 90000);

it('手机上没填就看结果：焦点落在那一格的红字上，不掉回页首（w20m-9）', async () => {
  const mm = window.matchMedia; window.matchMedia = ((q: string) => ({ matches: /coarse/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof mm;
  try { open('hehun'); await press('准备结婚'); await press('看结果'); await waitFor(() => expect(document.activeElement?.classList.contains('dj-field-err')).toBe(true)); } finally { window.matchMedia = mm; }
}, 30000);
