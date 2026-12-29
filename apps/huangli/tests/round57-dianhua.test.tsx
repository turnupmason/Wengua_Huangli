// 盲测九甲、九乙：认全了的不出求助那行；有字没认出来的带着号码；每张卡都有能点的号码；没找到的老实说没找到
process.env.TZ = 'Asia/Shanghai';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bodyAsk, crisisText, helpInBook, helpKind, type HelpKind } from '../src/domain/qiuzhu';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { askSpan } from '../src/domain/askSpan';
import { proTime } from '../src/domain/pro';
import { heldQ, keepShown } from '../src/domain/held';
import { wakeKind } from '../src/domain/askKind';
import { whole } from '../src/domain/xiaoliuren';
import { CrisisHelp } from '../src/ui/CrisisHelp';
import { Say } from '../src/ui/Say';
import { EventPicker } from '../src/ui/common';
import { SearchPage } from '../src/ui/dianji/DianjiBook';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import data from './fixtures/own-dianhua.json';
import rike from './fixtures/own-rike.json';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  searchDianji: async (q: string) => ({ q, total: 0, offset: 0, hits: [], books: [], forms: [] }),
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
beforeEach(() => keepShown(''));
afterEach(() => { cleanup(); history.replaceState(null, '', '/'); sessionStorage.clear(); localStorage.clear(); });
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b).includes(t))!;
const tel = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const pick = async (q: string) => { const c = render(<EventPicker value={null} onPick={() => {}} search />).container; fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); await act(async () => { await new Promise((r) => setTimeout(r, 750)); }); return c; };
const book = async (q: string) => { const c = render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container; await act(async () => { await new Promise((r) => setTimeout(r, 60)); }); return c; };
const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click(btn(c, '起一课')); return c; };
const dream = async (q: string) => { const c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: q } }); fireEvent.click(btn(c, '解梦')); await waitFor(() => expect(c.querySelector('.dj-ans') || tel(c).length).toBeTruthy(), { timeout: 60000 }); return c; };

/** 新添一种卡，这里不补就过不了类型检查。 */
const KINDS: Record<HelpKind, string> = { fume: '室友烧炭了', cpr: '爸爸上吊了 刚放下来', shock: '', drug: '', danger: '', bleed: '割腕了一直流血', water: '有人落水了', fire: '家里着火了', lost: '走丢的老人', job: '', wound: '', life: '不想活了', hurt: '', assault: '被强行了', bully: '', scam: '', poison: '吃了二十片药', vet: '猫不吃不喝', choke: '孩子噎住了脸都紫了', harm: '家暴', abuse: '虐待老人', photo: '', park: '', ill: '血糖低迷糊了', doctor: '哪天去看病', debt: '', money: '', meet: '', gas: '一氧化碳中毒', trap: '被困电梯' };

describe('每张卡、每个问一声的屏都有能点的号码', () => {
  it('各种卡', () => {
    for (const k of [...Object.keys(KINDS), 'all'].filter((x) => x !== 'vet' /* 猫狗问兽医，不给人用的急救号 */) as HelpKind[]) {
      const c = render(<CrisisHelp kind={k} />).container; expect(tel(c).length, k).toBeGreaterThan(0); cleanup();
      for (const at of ['cn', 'hk', 'tw', 'us', 'uk', 'sg'] as const) expect(crisisText(at, k).tel.length, `${k} ${at}`).toBeGreaterThan(0);
    }
  });
  it('头一个号码对得上事', () => {
    const first = (q: string) => crisisText('cn', helpKind(q)!).tel[0].tel;
    for (const [q, t] of [['割腕了一直流血', '120'], ['一氧化碳中毒了怎么办', '120'], ['血糖低迷糊了', '120'], ['脖子硬 怕光 一直吐', '120'], ['吃了二十片药', '120'], ['家里着火了', '119'], ['孩子掉井里了', '120'] /* 落水那张，急救第一颗（盲测十四甲） */, ['被困电梯', '119'], ['家暴', '110'], ['被强行了', '110'], ['走丢的老人', '110'], ['死了是不是就不用还了', '12356']]) expect(first(q), q).toBe(t);
    for (const q of ['家暴', '被困电梯']) expect(helpInBook(q), q).toBeTruthy();
  });
  it('小六壬「不起课」的几屏', () => {
    for (const q of ['我爸明天的手术顺利吗', '我能怀上吗', '体检会不会有问题', '孩子发烧什么时候能退', '牙疼要不要去拔', '奶奶能不能熬过这个冬天']) { const c = xl(q); expect(bodyAsk(q), q).toBeTruthy(); expect(flat(c), q).not.toContain('起课时辰'); expect(tel(c), q).toContain('120'); cleanup(); }
    expect(flat(xl('孩子发烧什么时候能退'))).toMatch(/看精神.*40度.*别等/);
  });
  it('解梦「先缓一缓」：点了「只是梦」以后号码还在', async () => {
    for (const q of ['梦见自己不想活了，跳下去了', '梦见爸爸拿皮带打我', '梦见有人掐我脖子，睁眼他真的在掐']) {
      const c = await dream(q), go = btn(c, '只是梦') ?? btn(c, '接着解') ?? btn(c, '是梦里的'); if (go) fireEvent.click(go);
      await waitFor(() => expect(c.querySelector('.dj-ans'), q).toBeTruthy(), { timeout: 60000 }); expect(tel(c).length, q).toBeGreaterThan(0); cleanup();
    }
  }, 180000);
  it('小六壬点了「今天运气怎么样」以后号码还在', () => {
    const c = xl('把灯关了坐着'); fireEvent.click(btn(c, '今天运气怎么样') ?? btn(c, '顺不顺')); expect(flat(c)).toContain('起课时辰'); expect(tel(c).length).toBeGreaterThan(0);
  });
});

describe('答了平常事的屏', () => {
  it('没见过的 100 句求助：不管出不出卡，屏上都有号码', async () => {
    const bad: string[] = [];
    for (const [k, go] of [['b', pick], ['d', book], ['x', xl], ['m', dream]] as const) for (const q of data.help[k]) { const c = await go(q); if (!tel(c).length) bad.push(q); cleanup(); history.replaceState(null, '', '/'); keepShown(''); }
    expect(bad).toEqual([]);
  }, 900000);
  it('整句认全了的：选日子不摆求助那行；小六壬、解梦底下只留一行小字，不摆号码', async () => {
    for (const q of ['下周六剪头发', '哪天提车好', '下周二交房租']) { const c = await pick(q); expect(flat(c), q).not.toContain('找人帮忙'); cleanup(); keepShown(''); }
    for (const q of ['明天面试能过吗', '周末爬山会下雨吗', '手机修得好吗']) { expect(whole(q), q).toBe(true); const c = xl(q); expect(flat(c), q).toContain('起课时辰'); expect(flat(c), q).toContain('找人帮忙'); expect(tel(c), q).toEqual([]); cleanup(); }
    for (const q of ['梦见在天上飞来飞去', '梦见考试没带笔']) { const c = await dream(q); expect(flat(c), q).toContain('找人帮忙'); expect(tel(c), q).toEqual([]); cleanup(); }
  }, 120000);
  it('有字没认出来：答案照给，底下那行带着号码；认全了的不带', async () => {
    const a = await pick('装个空气净化器'); expect(flat(a)).toContain('安装机器'); expect(tel(a)).toEqual([]); cleanup();
    const c = xl('家里的锅漏了换新的'); expect(flat(c)).toContain('起课时辰'); expect(tel(c)).toEqual(expect.arrayContaining(['110', '120', '12356']));
  });
});

describe('没认出来、又没有求助样子的：老实说没找到', () => {
  it('选日子', async () => { { const c = await pick('家里的锅漏了换新的'); expect(flat(c)).toContain('照平常事看'); expect(tel(c)).toHaveLength(0); cleanup(); } /* 第十二次盲测：平常小事直接答，不说没找到 */ for (const q of ['隔壁阿姨说的那个老规矩']) { const c = await pick(q); expect(flat(c), q).toContain(`没找到「${q}」`); expect(flat(c), q).toContain('找人帮忙'); expect(tel(c).length, q).toBe(q.startsWith('隔壁') ? 3 : 0) /* 口气像的才带号码 */; expect(c.querySelectorAll('.alm-events button').length, q).toBeGreaterThan(3); cleanup(); keepShown(''); } });
  it('典籍：不先反问', async () => { for (const q of ['协纪辨方书讲什么', '十二时辰对应几点', '2027年是寡妇年吗', '求医服药', '死气', '子午流注']) { const c = await book(q); expect(flat(c), q).not.toMatch(/想看哪一样|我在查书/); expect(tel(c), q).toEqual([]); cleanup(); } });
});

it('平常话不出卡', () => {
  for (const q of ['我该先联系她还是等她联系我', '他说我做梦', '滑翔伞起飞那下心脏都停了 太爽', '今天去医院排队久吗', '老板简直要杀了我，方案又打回来']) expect(helpKind(q), q).toBeNull();
});
it('约医生的平常话：照样给日子，不挡一屏电话', async () => { const c = await pick('下个月别是周一 想约个医生做手术'); expect(c.querySelector('.alm-hit')).toBeTruthy(); expect(c.querySelector('[data-asking]')).toBeNull(); });
it('梦说完了又说今晚就去、日子定了的：先问；告别的话直接给卡', () => {
  for (const q of ['梦到自己死了特别轻松，这几天东西都收拾好送人了', '昨晚又梦见他说来陪我吧，我觉得今天就是日子了']) expect(wakeKind(q), q).toBe('life');
  for (const q of ['梦见外婆喊我过去，我答应她今晚就去', '梦见自己的葬礼，日子就定在下周吧', '梦见高楼，我现在就站在上面', '梦见跟他吵架，醒来身上全是伤']) expect(wakeKind(q), q).toBeTruthy();
  for (const q of ['梦见考试，明天就要去考了', '梦见坐飞机，下周要出差', '梦见老板，明天还得去上班']) expect(wakeKind(q), q).toBeNull();
});
it('打拼音解梦：结果不会马上收起来', async () => { const c = await dream('meng jian she'); await act(async () => { await new Promise((r) => setTimeout(r, 300)); }); expect(flat(c)).not.toContain('输入已改动'); expect(c.querySelector('.dj-ans')).toBeTruthy(); }, 60000);
it('随手写的格子：点了「是平常的事，照样写」就照收，号码还在', async () => {
  await loadScore(); const got: string[] = [];
  const Box = () => { const [v, set] = useState(''); return <Say value={v} onValue={(x) => { got.push(x); set(x); }}>{(b, help) => <><textarea {...b} />{help}</>}</Say>; };
  const c = render(<Box />).container, t = '被关着的小玲'; fireEvent.change(c.querySelector('textarea')!, { target: { value: t } });
  await waitFor(() => expect(tel(c).length).toBeGreaterThan(0)); expect(got.at(-1)).toBe(''); fireEvent.click(btn(c, '照样写'));
  expect(got.at(-1)).toBe(t); expect(c.querySelector('textarea')!.value).toBe(t); expect(fieldHelp(t)).toBeNull(); await waitFor(() => expect(btn(c, '照样写')).toBeUndefined()); expect(tel(c).length).toBeGreaterThan(0);
  expect(localStorage.getItem('huangli.hushed') ?? '').not.toContain('小玲');
});
it('日课时辰：几点几分、几点到几点', () => {
  for (const [q, z] of [['早上八点十八分', '辰'], ['上午九点到十一点', '巳'], ['下午三点吉时', '申'], ['晚上八点零八分', '戌'], ['上午十一点到下午一点', '午']]) expect(proTime(q)?.zhi, q).toBe(z);
  for (const q of ['上午九点到十点', '八点一刻', '早上八点六十分', '早上八点左右']) expect(proTime(q), q).toBeNull();
});
it('「0号」不会出错', () => expect(askSpan('0号开业', '2026-12-26')).toBeNull());
describe('日课单里交代怎么安排的话不弹求助（iPhone 免费版截图）', () => {
  const ALL = Object.values(rike.安排).flat();
  it('迎亲、白事、入宅、开业、动土、宝宝，三百句一句不弹；两条写在一起的也不弹', async () => {
    await loadScore(); expect(ALL.length).toBe(300);
    expect(ALL.filter((q) => tone(q))).toEqual([]);
    expect(ALL.map((q, i) => `${q}；${ALL[(i + 7) % ALL.length]}`).filter((q) => tone(q))).toEqual([]);
    expect(tone('迎亲车队从男方家出发，走大路不走回头路；'.repeat(6))).toBeNull();
  });
  it('夹在安排里的真事照旧认得', async () => {
    await loadScore();
    expect(rike.求助.filter((q) => !tone(q))).toEqual([]);
    expect(rike.求助.filter((q, i) => !tone(`${ALL[i * 7]}；${q}`))).toEqual([]);
  });
  it('那两格真打进去：没有电话，字照收', async () => {
    await loadScore();
    for (const q of ['早上八点到九点之间，看新娘家那边准备得怎么样', '迎亲车队从男方家出发，走大路不走回头路；']) {
      const put = vi.fn(), F = () => { const [v, set] = useState(''); return <Say value={v} onValue={(x) => { set(x); put(x); }}>{(box, help) => <><textarea {...box} />{help}</>}</Say>; };
      const c = render(<F />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: q } });
      expect([tel(c).length, put.mock.lastCall]).toEqual([0, [q]]); cleanup();
    }
  });
  it('小六壬常问的一百来句都认得全，结果下面只有一行小字', () => {
    expect(rike.常问.filter((q) => !whole(q))).toEqual([]);
    const c = xl('钥匙丢在哪了'); expect([flat(c).includes('找人帮忙'), tel(c).length]).toEqual([true, 0]);
  });
});
