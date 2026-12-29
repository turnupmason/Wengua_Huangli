/** 第十轮复测 T 组（推算）：解梦两段情节、合婚标题与宜婚日、起名想要的字与名单、业日同句、当天随便改、生日互带、做七带入、修房总句。 */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TRIAL_TOOLS, markToolTried, toolTried } from '../src/domain/dianji';
import { matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { dreamThemes, oldBooks, themeSay, themeTitle } from '../src/domain/dreamPlain';
import { hehun, type HehunTables } from '../src/domain/hehun';
import { matchMenglin, mlOrder, type MenglinData } from '../src/domain/menglin';
import Tools from '../src/ui/dianji/Tools';
import { lastBirth, noteBirth } from '../src/ui/dianji/toolKit';
import { GONG_OFTEN, hehunHead, hunHour, hunPick, type HunNear } from '../src/ui/dianji/tools/HehunTool';

const DATA = resolve(__dirname, '../../../docs/sources/data');
const json = (f: string) => JSON.parse(readFileSync(resolve(DATA, f), 'utf8'));
vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
}));
beforeEach(() => {
  localStorage.clear();
  window.dispatchEvent(new Event('huangli:auth-changed'));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); history.replaceState(null, '', '#/'); });

describe('p21-N1～N3 解梦：两段情节都答到', () => {
  const zg: ZhougongEntry[] = json('B097-zhougong.json').entries;
  const bh = json('B097-zhougong-baihua.json').baihua;
  const ml = json('B102-menglin-jiemeng.json') as MenglinData;
  /** 自拟的梦｜大字里说梦见了什么｜大字后半句（先答揪心的那段）。 */
  const DREAMS: [string, string, string][] = [
  ['梦见地震，房子塌了，我找不到妈妈', '地震、房子塌了、找不到妈妈', '多半是最近变化大'],
  ['梦见捡到好多钱，后来被人抢走', '捡到钱、被抢', '多半是怕失去'],
  ['梦见和不认识的人结婚，新郎跑了', '和陌生人结婚、新郎跑了', '多半是怕被丢下'],
  ['梦见我杀了人，警察在抓我', '杀人、被抓', '多半是心里憋着气'],
  ['梦见考试迟到，进了考场笔写不出字', '迟到、写不出字', '多半是怕误事'],
  ['梦见牙掉了一地，妈妈在旁边哭', '掉牙、哭', '多半是压力大，不用怕'],
  ['梦见被狗追，跑着跑着掉进水里', '被狗追、掉进水里', '多半是有件事想躲'],
  ['梦见和老公吵架，后来他抱着我哭', '吵架、拥抱', '多半是有话没说完'],
  ['梦见去世的奶奶给我做饭，然后她不见了', '过世的奶奶、她不见了', '多半是想念'],
  ['梦见坐飞机，飞机突然掉下来', '飞机掉下来', '多半是心里没底'],
  ['梦见中了彩票，结果彩票丢了', '中奖、丢东西', '多半是心里不踏实'],
  ['梦见怀孕了，孩子却没了', '怀孕、孩子没了', '多半是太担心'],
  ['梦见回到学校，同学都不理我', '学校、没人理', '多半是觉得没人懂'],
  ['梦见开车刹车坏了，撞到人', '车坏了、出车祸', '多半是绷得太紧'],
  ['梦见买了新房子，一进去到处漏水', '新房子、漏水', '多半是有事放心不下'],
  ['梦见前男友来找我，我却跑不动', '前男友、跑不动', '多半是觉得被困住了'],
  ['梦见蛇钻进被子，我一刀砍死了它', '蛇、打死它', '多半是有事让你又怕又在意'],
  ['梦见钓到一条大鱼，后来鱼跑了', '鱼跑了', '多半是怕机会溜走'],
  ['梦见发大水，我抱着孩子往楼上跑', '发大水、孩子', '多半是情绪太满了'],
  ['梦见老板骂我，我当场辞职', '老板、被骂', '多半是有话没说完'],
  ['梦见在天上飞，突然往下掉', '飞起来、往下掉', '多半是心里没底'],
  ['梦见手机丢了，联系不上女朋友', '丢手机、联系不上人', '多半是心里不踏实'],
  ['梦见家里着火，我忙着找猫', '着火、猫', '多半是心里着急'],
  ['梦见参加葬礼，棺材里的人坐起来了', '葬礼、死人活过来', '多半是旧事又想起来了'],
  ['梦见上台演讲忘词，下面的人都在笑', '上台忘词、被人笑', '多半是怕出丑'],
  ['梦见老公出轨，我把他打了一顿', '出轨、打架', '多半是怕失去'],
  ['梦见搬家，搬到一半东西全丢了', '搬家、丢东西', '多半是心里不踏实'],
  ['梦见爬山，快到山顶时摔下来', '爬山、摔下来', '多半是心里没底'],
  ['梦见被鬼压床，喊妈妈没人应', '动不了、没人理', '多半是太累了'],
  ['梦见和明星吃饭，结账时钱不够', '明星、钱不够', '多半是怕吃亏'],
  ['梦见小孩走丢了，最后在河边找到', '找不到小孩、找到了', '多半是怕失去'],
  ['梦见下大雪，我没穿鞋在外面走', '下雪、没穿鞋', '多半是觉得没准备好'],
  ['梦见电梯一直往下掉，门打不开', '电梯往下掉、被困住', '多半是心里没底'],
  ['梦见婚礼上没人来，我一个人哭', '没人来、哭', '多半是怕被丢下'],
  ['梦见钱包被偷，后来小偷还给我了', '被偷、还回来了', '多半是怕失去'],
  ['梦见生了个女儿，她一出生就会说话', '生孩子、女儿', '多半是有新的事在开头'],
  ['梦见海边散步，突然海啸来了', '海啸', '多半是情绪太满了'],
  ['梦见老虎进了家门，坐在我旁边不动', '老虎', '多半是遇到了厉害的人或事'],
  ['梦见理发，结果头发全剪光了', '剪头发、头发剪坏了', '多半是怕改了不满意'],
  ['梦见高考交了白卷，老师说我不及格', '高考、不及格', '多半是怕没准备好'],
  ['梦见被人锁在房间里，电话打不通', '被困住、电话打不通', '多半是觉得被困住了'],
  ['梦见爸爸住院，我赶不上火车回去', '住院、赶不上火车', '多半是怕误事'],
  ['梦见跟闺蜜旅游，半路她丢下我走了', '旅游、被丢下', '多半是怕失去'],
  ['梦见流了好多血，但是一点也不疼', '流血', '多半是累了或情绪大'],
  ['梦见捡到一只小猫，后来猫死了', '小猫、猫死了', '多半是怕失去'],
  ['梦见太阳很亮，忽然天全黑了', '太阳、天黑了', '多半是心里没底'],
  ['梦见领证那天，对象没来', '领证、对象没来', '多半是怕被丢下'],
  ['梦见房子塌了，我被困在里面', '房子塌了、被困住', '多半是最近变化大'],
  ['梦见蟑螂满屋爬，我拿拖鞋打不死', '蟑螂、打不死它', '多半是有小事在烦你'],
  ['梦见自己死了，看见家人在哭', '自己死了、家人哭', '多半是一段日子要翻篇'],
  ['梦见吃大餐，牙齿突然碎了', '吃东西、掉牙', '多半是压力大，不用怕'],
  ['梦见公司倒闭，我失业了', '公司倒闭、失业', '多半是怕没着落'],
  ['梦见穿着婚纱，在路上找不到鞋', '婚纱、找不到鞋', '多半是觉得没准备好'],
  ['梦见打雷下雨，伞被风吹跑了', '打雷、伞', '多半是心里有事压着'],
  ['梦见被朋友骗了钱，跟他吵起来', '被骗、吵架', '多半是怕吃亏'],
  ['梦见家里进贼，我喊不出声', '家里进了贼、喊不出声', '多半是怕失去'],
  ['梦见龙从天上飞过，落到我家院子', '龙', '老话里是很好的梦'],
  ['梦见过世的外公坐在客厅，叫我去吃饭', '过世的外公、吃东西', '多半是想念'],
  ['梦见喜欢的人跟我表白，醒来发现是假的', '喜欢的人跟我表白', '多半是心里有这个人'],
  ['梦见洗澡时没水了，外面还有人看着我', '洗澡、被人看着', '多半是怕被人看见短处'],
  ['梦见蛇', '蛇', '多半是有事让你又怕又在意'],
  ['梦见掉牙', '掉牙', '多半是压力大，不用怕'],
  ['梦见鱼', '鱼', '多半是心里有个盼头'],
  ['梦见钱', '钱', '多半是在为手头的事盘算'],
  ['梦见和同事吃饭，聊得很开心', '同事、吃东西', '多半是想要热闹、有人陪'],
  ['梦见警察抓小偷', '小偷', '多半是怕失去'],
  ['梦见妈妈摔倒了，我扶不起来她', '妈妈摔倒', '多半是放心不下'],
  ['梦见坐火车去旅游，钱包被抢了', '火车、被抢', '多半是怕失去'],
  ['梦见猫抓我，手流血了', '被猫抓、流血', '多半是觉得受了威胁'],
  ['梦见水很清，里面有很多鱼', '水、鱼', '多半是心里有个盼头'],
  ['梦见我在打扫房间，发现一只老鼠', '老鼠', '多半是有小事让你不放心'],
  ['梦见分手了，他又回来找我', '分手', '多半是怕失去'],
  ['梦见家里来了很多客人，我在做饭', '家里来了很多客人、做饭', '多半是想要热闹、有人陪'],
  ];
  it('自拟句子够数', () => expect(DREAMS.filter(([q]) => /[，]/.test(q)).length).toBeGreaterThanOrEqual(60));
  it.each(DREAMS)('%s → %s', (q, title, head) => {
    const l = dreamThemes(q);
    expect([themeTitle(l), l[0].t.head]).toEqual([title, head]);
    if (l.slice(1).some((x) => !/惦记着$|牵挂$/.test(x.t.head))) expect(themeSay(l)).toMatch(/」那段：|是舍不得/);
    // 标题说不踏实的，不给绿条、不说「多半算好」
    const o = oldBooks(q, l, mlOrder(matchMenglin(ml.entries, q, 30), q).hits, matchZhougong(zg, q), bh);
    if (/怕|压力|没底|不踏实|着急|担心|躲|憋|被困|太满|太紧|威胁|出丑|又怕/.test(head)) expect([o.tone === '吉', o.good.includes('多半算好')]).toEqual([false, false]);
  });
});

describe('合婚', () => {
  const tables = { hehun: json('B080-hehun.json'), peihun: json('B080-peihun.json'), nv60: json('B050-60nv.json') } as unknown as HehunTables;
  it('p24-5 「十对里约四对」和命宫表对得上：九个命宫配九个命宫数一遍', () => {
    const n: Record<string, number> = {};
    for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
      const g = /是.?(上等|中等|下等)婚/.exec(JSON.stringify(hehun({ y: 1984 + a, m: 6, d: 10 }, { y: 1984 + b, m: 6, d: 10 }, tables, 2026, '2026-12-22').items.find((i) => i.method.includes('九宫'))!))![1];
      n[g] = (n[g] ?? 0) + 1;
    }
    expect(n).toEqual({ 上等: 31, 中等: 30, 下等: 20 });
    for (const [k, say] of Object.entries(GONG_OFTEN)) {
      const rate = say.startsWith('十对里约有四对') ? 0.4 : 0.25;
      expect(Math.abs(n[k] / 81 - rate), k).toBeLessThan(0.05);
    }
  });
  it('p24-5 相合、要留意的多少不同，标题就不同', () => {
    const heads = [[5, 8, 0], [1, 8, 0], [0, 8, 0], [5, 8, 1], [3, 8, 2], [2, 8, 2], [1, 8, 3], [0, 8, 2], [0, 4, 3]].map(([g, n, b]) => hehunHead(g, n, b, false));
    expect(new Set(heads).size).toBeGreaterThanOrEqual(8);
    expect(hehunHead(5, 8, 0, true)).not.toMatch(/宜婚|结婚/);
  });
  it('p05-N3 p11-N3 没有不利的日子先给；都不利的只说一次', () => {
    const d = (date: string, heed = ''): HunNear => ({ date, tier: '次吉', heed });
    const bad = '这个月对新娘不利';
    const a = hunPick({ days: [d('2027-01-01', bad), d('2027-01-02', bad), d('2027-02-01'), d('2027-02-02'), d('2027-02-03'), d('2027-02-04')], flat: [] });
    expect(a.shown.map((x) => x.date)).toEqual(['2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04']);
    expect([a.same, a.calmFirst]).toEqual(['', true]);
    const b = hunPick({ days: [d('2027-01-01', bad), d('2027-01-02', bad)], flat: [] });
    expect(b.same).toBe(bad);
  });
  it('只有天亮前能用的日子排在最后；够四天就不列', () => {
    const d = (date: string, back = '', heed = ''): HunNear => ({ date, tier: '次吉', heed, ...(back ? { hour: '相刑', back } : {}) });
    const dark = d('2027-01-23', '5–7 点'), four = [d('2027-02-01'), d('2027-02-02', '9–11 点'), d('2027-02-03', '', '这个月对新娘不利'), d('2027-02-04')];
    expect(hunPick({ days: [dark, ...four], flat: [] }).shown).toEqual(four);
    expect(hunPick({ days: [dark, ...four.slice(1)], flat: [] }).shown.at(-1)).toBe(dark);
  });
  it('p24-N2 时辰都和新人相害，认得出来', () => {
    expect(hunHour('＃9–11 点的好时辰都和新人相刑，实在要用就挑它')).toBe('相刑');
    expect(hunHour('这天好时辰只有两个')).toBeUndefined();
  });
});

describe('起名', () => {
  it('字义每条不超过 12 字，字表里常用名字用字都有（p23-N3）', () => {
    const { ziyi } = json('qiming-ziyi.json') as { ziyi: Record<string, string> };
    for (const [k, v] of Object.entries(ziyi)) expect(v.length, k).toBeLessThanOrEqual(12);
    for (const c of '水林婉国强娟丽华艳秋冬梅兰桂珍凤玲珠') expect(ziyi[c], c).toBeTruthy();
  });
  it('p23-N1 y3-N4 y3-N10 想要的字配不上：说清是这个字，去掉它就有；名单写哪个字属什么', async () => {
    render(<Tools id="qiming" />);
    fireEvent.change(screen.getByLabelText('姓'), { target: { value: '林' } });
    fireEvent.change(screen.getByLabelText(/男孩还是女孩/), { target: { value: '女' } });
    fireEvent.change(document.querySelector('input[type=date]')!, { target: { value: '2026-12-15' } });
    fireEvent.change(screen.getByLabelText(/想要的字/), { target: { value: '婉' } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    const less = await screen.findByRole('button', { name: /^去掉「婉」，看 \d+ 个名字$/ }, { timeout: 15000 });
    const n = Number(/看 (\d+) 个/.exec(less.textContent!)![1]);
    expect(document.querySelector('.dj-ans')!.textContent).toContain('带「婉」字的没有配上');
    fireEvent.click(less);
    await waitFor(() => expect(document.querySelector('.dj-ans')!.textContent).toContain(`${n} 个名字`), { timeout: 15000 });
    expect(document.querySelector('.qm-pz .qm-tags')!.textContent).toMatch(/^.属[金木水火土]/);
    expect(document.querySelector('.qm-pz')!.textContent).not.toMatch(/笔画吉|字带/);
  }, 40000);
});

describe('带来带去', () => {
  it('p01-N1 宿曜「业」日和今日页同一句', () => expect(readFileSync(resolve(__dirname, '../src/ui/dianji/tools/SuyaoTool.tsx'), 'utf8')).toContain("daySay('业', () => false)")); // 第十一轮 r02-1：今天那一行直接用今日页同一个 daySay，一周表里「业」也是它
  it('p01-N3 今日页带日子过来，直接出那天的结果；论日同理不用再点', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 22, 4) }); // 例子里的日子别等真钟走过去
    location.hash = '#/tuisuan/shendan?d=2027-02-20';
    render(<Tools id="shendan" trial />);
    await waitFor(() => expect(document.querySelector('.dj-ans')?.textContent).toMatch(/2月20日/), { timeout: 10000 });
  }, 15000);
  it('p02-N3 p20-N1 论日、神诞当天随便换；小六壬一天一次；解梦三个、眼跳当天随便改（D-0039、第十一轮 r01-1）', () => {
    for (const id of TRIAL_TOOLS) markToolTried(id, 'a');
    expect([...TRIAL_TOOLS].filter(toolTried).sort()).toEqual(['xiaoliuren']);
  });
  it('p17-10 填过的生日别处带上，大人小孩分开记，换账号清掉', () => {
    noteBirth({ birth: '1990-05-01', sex: '女' });
    noteBirth({ birth: '2025-05-01', time: '08:00' });
    noteBirth({ birth: '不是日子' });
    expect([lastBirth('me')?.birth, lastBirth('me')?.sex, lastBirth('kid')?.time]).toEqual(['1990-05-01', '女', '08:00']);
    window.dispatchEvent(new Event('huangli:auth-changed'));
    expect(lastBirth('me')).toBeUndefined();
  });
  it('z9-N4 日课单里的过世日带到做七，进来就排好，日子不进网址', async () => {
    localStorage.setItem('huangli.zuoqi', JSON.stringify('2026-12-01'));
    location.hash = '#/tuisuan/zuoqi';
    render(<Tools id="zuoqi" />);
    await waitFor(() => expect(document.querySelector('.dj-result')?.textContent).toMatch(/头七/), { timeout: 10000 });
    expect(location.hash).toBe('#/tuisuan/zuoqi');
  }, 15000);
});

it('p17-N2 修房 2027 年北方：总句不说「没有吉神」又写「有吉神照到」', async () => {
  render(<Tools id="xiufang" />);
  fireEvent.change(screen.getByLabelText(/哪一年/), { target: { value: '2027' } });
  fireEvent.click(document.querySelector('[aria-label="要动工的方位"]')!.querySelector('button')!); // 北
  fireEvent.click(screen.getByRole('button', { name: '看方位' }));
  await waitFor(() => expect(document.querySelector('.dj-ans')).toBeTruthy(), { timeout: 10000 });
  const t = document.querySelector('.dj-ans')!.textContent!;
  expect(t).toContain('有吉神照到');
  expect(t).not.toContain('这一方没有吉神');
}, 15000);
