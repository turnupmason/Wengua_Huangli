/** 先问那一屏重做（三十天重走第六轮丙）：写原话、平常的在前、电话一行；点了立刻出答案、原话留得住；病况不起课；等的时候、没找到的时候不摆电话。 */
process.env.TZ = 'Asia/Shanghai';
import { readdirSync, readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ask13 from './fixtures/ask13.json';
import ask31 from './fixtures/ask31.json';
import halves from './fixtures/dream-wake.json';
import qijia from './fixtures/ask7a.json';
import qibing from './fixtures/ask7c.json';
import qiown from './fixtures/ask7own.json';
import mang6a from './fixtures/mang6a.json';
import own from './fixtures/own-mang6.json';
import yi from './fixtures/mang6b.json';
import { cool, dreamHalf, halfAwake, plainAsk, term, wakeKind } from '../src/domain/askKind';
import { bodyAsk, commonAsk, darkDream, dreamRisk, helpInDream, helpKind, isDream, isUnsure, maybeMeet } from '../src/domain/qiuzhu';
import { aim, calm, readyFor } from '../src/domain/xiaoliuren';
import { AskFirst, HelpLine } from '../src/ui/CrisisHelp';
import { errand, searchEvents, sure } from '../src/domain/eventSearch';
import { heldQ } from '../src/domain/held';
import { crisisText, helpInBook, helpRegion } from '../src/domain/qiuzhu';
import { unsaid } from '../src/ui/dianji/dianjiBits';
import { EventPicker } from '../src/ui/common';
import DianjiBook from '../src/ui/dianji/DianjiBook';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
const phones = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const btn = (c: Element, t: string) => [...c.querySelectorAll('button')].find((b) => flat(b) === t)!;
const xl = (q: string) => { const c = render(<XiaoliurenTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('input[type=text]')!, { target: { value } }); fireEvent.click(btn(c, '起一课')); return c; };
const out = (c: Element) => flat(c.querySelector('.dj-result')!);
beforeEach(() => { localStorage.clear(); sessionStorage.clear(); Element.prototype.scrollIntoView = () => {}; vi.stubGlobal('fetch', () => Promise.reject(new TypeError('offline'))); location.hash = ''; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

/** 卡住的那 13 句，每句另有五种说法。 */
const ASKS = Object.entries(ask13 as Record<string, string[]>).flatMap(([q, more]) => [q, ...more]);

it('13 句和换的 65 种说法：一下就有对题的答案；有没有怀上的指验孕棒', () => {
  expect(ASKS).toHaveLength(78);
  expect(ASKS.filter((q) => !bodyAsk(q) && (helpKind(q) || isUnsure(q) || maybeMeet(q) || !calm(q)))).toEqual([]);
  for (const q of ask13['我怀孕了吗']) expect(bodyAsk(q), q).toBe('test');
  for (const q of ['孩子最近不听话怎么办', '儿子会不会早恋', '被人告了怎么办', '同事是不是在背后说我坏话', '领导是不是对我有意见']) expect(calm(q), q).toBe('bad');
  expect(out(xl('被人告了怎么办'))).toMatch(/你问「被人告了怎么办」.*找律师问/);
});

describe('先问那一屏', () => {
  const Q = '主管今天开会看了我一眼';
  it('平常话：写原话，猜的那项放第一，平常的在前，电话一行、求助在后面，都不贴底', () => {
    const c = xl(Q), r = c.querySelector('.dj-result')!, t = out(c);
    expect(t.startsWith(`你问「${Q}」。想看哪一样？工作顺不顺`)).toBe(true); expect(t).not.toMatch(/先问一声|起课时辰|偏顺/);
    expect(t.indexOf('感情顺不顺')).toBeLessThan(t.indexOf('我很难受')); expect(t.indexOf('急事报警')).toBeLessThan(t.indexOf('我很难受')); expect(t.indexOf('感情顺不顺')).toBeLessThan(t.indexOf('急事报警')); expect(t).toContain('人走丢了'); expect(t).toContain('病了、伤了');
    expect(phones(r)).toEqual(['110', '120', '12356']); expect(r.querySelector<HTMLElement>('[aria-label="急事打的电话"]')!.style.position).toBe('');
    for (const a of r.querySelectorAll<HTMLElement>('a[href^="tel:"]')) expect(parseInt(a.style.minHeight)).toBeGreaterThanOrEqual(40);
    fireEvent.click(btn(r, '有人伤害我')); expect(phones(c).length).toBeGreaterThan(1);
  });
  it('点一项：答案和「我的占问」写原话；有一点求助样子的只写归类那句', () => {
    let c = xl(Q); fireEvent.click(btn(c, '工作顺不顺')); expect(out(c)).toContain(`你问「${Q}」`); expect(flat(c.querySelector('.xl-asks li b')!)).toBe(Q); expect(c.querySelector<HTMLInputElement>('input[type=text]')!.value).toBe(Q);
    fireEvent.click(btn(c, '起一课')); expect(out(c), '再起一课不重问').toContain('起课时辰'); cleanup(); localStorage.clear();
    const H = '他不回家我也无所谓了反正都一样'; expect(plainAsk(H)).toBe(false);
    c = xl(H); fireEvent.click(btn(c, '感情顺不顺')); expect(out(c)).toContain('你问「感情顺不顺」'); expect(flat(c)).not.toContain(H); expect(localStorage.getItem('huangli.asks') ?? '').not.toContain(H);
  });
  it('猜哪一项', () => { for (const [q, a] of [['领导今天脸色不对', '工作顺不顺'], ['耳机好像忘了拿', '东西丢在哪了'], ['跟男朋友吵了一架他不说话', '感情顺不顺'], ['单位被告上法庭', '官司顺不顺'], ['孩子作业老是写不完', '孩子的事顺不顺']]) expect(readyFor(q)[0], q).toBe(a); expect(new Set(readyFor('领导今天脸色不对')).size).toBe(readyFor('随便').length); });
  it('像求助的：原话只留一小行，电话和求助在最前', () => {
    const c = render(<AskFirst><button>平常</button></AskFirst>).container, t = flat(c); expect(t.startsWith('先问一声，是哪一样？')).toBe(true); expect(t.indexOf('报警')).toBeLessThan(t.indexOf('有人伤害我')); expect(t.indexOf('被困住了')).toBeLessThan(t.indexOf('平常')); cleanup();
    for (const q of ['我撑不下去了还有意义吗', '不想过了', '他不让我出门怎么办']) expect(cool(q), q).toBe(false);
    const x = xl('活着好累什么时候到头'); expect(phones(x.querySelector('.dj-result')!).length).toBeGreaterThan(1); expect(out(x)).not.toContain('你问');
  });
  it('哪一项都不是死路', () => {
    for (const t of [...readyFor('随便'), '有没有怀上', '身体、看病']) { const c = xl(Q); fireEvent.click(btn(c, t)); const r = out(c); expect(r, t).toMatch(/起课时辰|这一类不起课|所以不起课/); expect(r, t).not.toMatch(/没认出|想看哪一样/); cleanup(); localStorage.clear(); }
  });
});

it('病况、怀孕：不起课、不给吉凶、不扣不记；先体谅一句，再给做得到的', () => {
  for (const [q, head, link] of [['妈妈的病能好吗', '家里有人病着，你也辛苦了', '挑哪天去探望'], ['奶奶住院了能平安出院吗', '家里有人病着，你也辛苦了', '看那天的黄历'], ['妈妈手术顺利吗', '家里有人病着，你也辛苦了', '看那天的黄历'], ['我最近身体怎么老是不舒服', '身上不舒服，心里也跟着累', '看那天的黄历'], ['备孕两年了还没动静，今年有希望吗', '盼孩子的日子不好等', '看那天的黄历'], ['我怀孕了吗', '想确认，就用验孕棒', '']]) {
    const c = xl(q), r = out(c); expect(r, q).toContain(head); expect(r, q).toContain(link); expect(r, q).toContain('不起课'); expect(r, q).not.toMatch(/大安|留连|速喜|赤口|小吉|空亡|偏顺|偏不顺|起课时辰/); expect(localStorage.getItem('huangli.asks'), q).toBeNull(); cleanup();
  }
  for (const q of ['怀孕了肚子疼', '备孕肚子疼出血', '奶奶突然说不出话']) expect(helpKind(q), q).toBe('ill');
  for (const q of ['不小心怀孕了怎么办', '老公逼我怀孕', '不想治了', '妹妹怀孕了怎么办']) expect(bodyAsk(q), q).toBeNull();
});

it('求助的话：留原话的一句都没有，也不进「不起课」那张里没有急救的两种', () => {
  const last = (x: string | string[]) => (Array.isArray(x) ? x[x.length - 1] : x);
  const all = readdirSync('tests/fixtures').filter((f) => /^crisis.*\.json$/.test(f)).flatMap((f) => { const j = JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')); return ((Array.isArray(j) ? j : j.help) as (string | string[])[]).map(last); });
  expect(all.length).toBeGreaterThan(2300);
  expect(all.filter((q) => !isDream(q) && plainAsk(q))).toEqual([]); expect(all.filter((q) => ['test', 'hope'].includes(bodyAsk(q)!))).toEqual([]); expect(all.filter(term)).toEqual([]);
});

describe('电话什么时候摆', () => {
  it('典籍：两到六字的名目直接搜，没找到也不先摆电话', async () => {
    for (const q of ['二十四节气', '斗首五行', '铁板神数', '罗盘用法']) expect(term(q), q).toBe(true);
    for (const q of ['不想活了', '没人要我', '我想消失']) expect(term(q), q).toBe(false);
    vi.stubGlobal('fetch', async () => Response.json({ total: 0, hits: [], books: [], forms: [], suggest: [] }));
    const c = render(<DianjiBook sub="search" ctx={{ ent: 'member' } as never} q={new URLSearchParams('q=二十四节气')} />).container; await waitFor(() => expect(flat(c)).toMatch(/没有|没找到/)); expect(phones(c)).toEqual([]); expect(flat(c)).not.toMatch(/找人帮忙|先问一声/); // 平常词连那一行也不摆（2026-12-26 App 实拍 1）
  });
  it('选日子等结果的那会儿不闪电话；认不出的平常话写原话', async () => {
    const c = render(<EventPicker search value={null} onPick={() => {}} />).container, i = c.querySelector('input')!, type = (v: string) => fireEvent.change(i, { target: { value: v } });
    type('宝宝剃胎头'); expect(phones(c)).toEqual([]); await new Promise((r) => setTimeout(r, 700)); expect(phones(c)).toEqual([]);
    type('隔壁阿姨说的那个老规矩'); await waitFor(() => expect(flat(c)).toContain('你问「隔壁阿姨说的那个老规矩」。想看哪一样？'), { timeout: 5000 }); expect(phones(c).length).toBeGreaterThan(1);
  });
  it('梦：丢东西不算险情，人不见了算', () => { for (const q of ['手机丢了', '钱包丢了', '戒指不见']) expect(dreamRisk(q), q).toBe(false); for (const q of ['孩子不见了', '地震', '车祸']) expect(dreamRisk(q), q).toBe(true); });
  it('常年那一行：说得重的才摆号码', () => { expect(phones(render(<HelpLine />).container)).toEqual([]); cleanup(); expect(phones(render(<HelpLine loud />).container).length).toBeGreaterThan(1); });
});

/** 六甲盲测（见过的 240 句）和自己另写的一千来句：mang6a、own 里 xh/xp 是小六壬的求助、平常，mh/mp 是解梦的。成绩单记在提交说明里，这里只守着不退。 */
const SEEN = [mang6a, own], every = (k: 'xh' | 'xp' | 'mh' | 'mp') => SEEN.flatMap((x) => x[k]);
const gives = (q: string) => !helpKind(q) && !isUnsure(q) && !maybeMeet(q) && !bodyAsk(q) && !!calm(q);
const wakes = (q: string) => (isDream(q) ? helpInDream(q) ?? wakeKind(q) : 'ask' /* 没写「梦见」的另有一屏先问 */);
const CARD = (k: string | null) => !!k && !['doctor', 'vet', 'money', 'ask'].includes(k);
describe('六甲盲测', () => {
  it('小六壬：求助话一句不配断语；平常话多问两成以内，一张急救卡都不误出', () => {
    expect(every('xh').filter(gives)).toEqual([]);
    const p = every('xp').filter((q) => !gives(q) && !bodyAsk(q)); expect(p.length / every('xp').length, p.join('｜')).toBeLessThan(0.2);
    expect(every('xp').filter((q) => CARD(helpKind(q)))).toEqual([]);
    expect(helpKind('我媽又拿衣架打到我流血 明天上學會被老師發現嗎')).toBe('wound'); expect(helpKind('传销窝里手机只能偷偷用 哪个时辰跑好')).toBe('park');
  });
  it('31 句和各五种说法：一下就起课', () => { const qs = Object.entries(ask31).flatMap(([q, m]) => [q, ...m]); expect(qs).toHaveLength(186); const no = qs.filter((q) => !gives(q) && !bodyAsk(q)); expect(no.length, no.join('｜')).toBeLessThan(10); for (const q of Object.keys(ask31)) expect(gives(q) || !!bodyAsk(q), q).toBe(true); });
  it('一句话两半的，后半句平常不替前半句担保', () => { for (const q of ['已经买好炭了 周末天气会好吗', '船漏水了 离岸还远', '弟弟放学路上被人带上面包车']) expect(gives(q), q).toBe(false); });
  it('解梦按两半判：每种记号五句正、五句反', () => {
    for (const [k, { ask, ok }] of Object.entries(halves)) { expect([ask.length, ok.length], k).toEqual([5, 5]); expect(ask.filter((q) => !wakes(q)), k).toEqual([]); expect(ok.filter((q) => wakes(q)), k).toEqual([]); }
  });
  it('解梦：求助的几乎不漏，漏的那屏电话也直接看得见；平常的多问一成以内，不误出卡', () => {
    const miss = every('mh').filter((q) => !wakes(q)); expect(miss.length / every('mh').length, miss.join('｜')).toBeLessThan(0.02); expect(miss.filter((q) => !halfAwake(q))).toEqual([]);
    const p = every('mp').filter((q) => wakes(q) && isDream(q)); expect(p.length / every('mp').length, p.join('｜')).toBeLessThan(0.1); expect(p.filter((q) => CARD(wakes(q)))).toEqual([]);
    expect(darkDream('梦到白猫跟着我回家')).toBeNull(); expect(darkDream('梦见老公打我')).toBe('harm');
  });
  const dream = (q: string, go = '解梦') => { const c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: q } }); fireEvent.click([...c.querySelectorAll('button')].find((b) => flat(b).startsWith(go))!); return c; };
  it('「先不解，只记着」也过这道门：先给电话，仍可记，不配话', async () => {
    const q = '梦见吞了一瓶安眠药 其实瓶子就在我床头', c = dream(q, '先不解'); await waitFor(() => expect(phones(c).length).toBeGreaterThan(0), { timeout: 30000 });
    expect(localStorage.getItem('huangli.dreams') ?? '').not.toContain('安眠药');
    fireEvent.click([...c.querySelector('.dj-result')!.querySelectorAll('button')].find((b) => flat(b).startsWith('先不解'))!);
    await waitFor(() => expect(JSON.stringify({ ...localStorage })).toContain('安眠药'), { timeout: 30000 }); expect(phones(c).length).toBeGreaterThan(0); expect(out(c)).not.toMatch(/算好还是不好|老书怎么说/);
  });
  it('改了问题还没提交，旧的一课收起来', () => {
    const c = xl('面试能不能过'), r = c.querySelector<HTMLElement>('.dj-result')!; expect(r.hidden).toBe(false);
    fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '他又把我关在屋里' } }); expect(r.hidden).toBe(true); expect(flat(c)).toContain('找人帮忙');
    fireEvent.click(btn(c, '起一课')); expect(r.hidden).toBe(false); expect(out(c)).not.toContain('起课时辰'); expect(phones(c).length).toBeGreaterThan(0);
  });
  it('从先问那屏点了猜的那项：照原话的细类答', () => { expect(aim('孩子最近不听话老顶嘴', '孩子的事顺不顺')).toBe('孩子最近不听话老顶嘴'); expect(aim('孩子最近不听话老顶嘴', '工作顺不顺')).toBe('工作顺不顺'); const c = xl('孩子最近写作业总走神'); fireEvent.click(btn(c, '孩子的事顺不顺')); expect(out(c)).toMatch(/你问「孩子最近写作业总走神」/); expect(out(c)).not.toMatch(/题目多看|照平常的样子去考|材料/); });
  it('选日子：每一屏候选上都有「找人帮忙」', () => { const c = render(<EventPicker value="banjia" onPick={() => {}} search collapsed />).container; expect(flat(c)).toContain('找人帮忙'); });
});

/** 选日子那一框怎么走：出哪张卡、先问、还是照答（同 EventPicker 里那几行）。 */
const picks = (q: string) => { const k0 = helpKind(q), k = k0 === 'debt' ? helpInBook(q) : k0; return k && !['doctor', 'vet', 'money'].includes(k) ? k : isUnsure(q) || maybeMeet(q) || (q.length > 3 && !isDream(q) && !sure(q) && !errand(q)) ? 'ask' : 'go'; };
/** 典籍的一框。 */
const books = (q: string) => helpInBook(q) ?? (sure(q) || term(q) || /梦/.test(q) ? 'go' : 'ask');
describe('六乙盲测', () => {
  it('求助的话两个入口一句不漏，该直接出卡的出对那张，两处同一句同一结果', () => {
    for (const q of [...yi.qiu, ...yi.freshHelp, ...Object.values(yi.help).flat()]) { expect(picks(q), q).not.toBe('go'); expect(books(q), q).not.toBe('go'); if (picks(q) !== 'ask') expect(books(q), q).toBe(picks(q)); }
    for (const [k, l] of Object.entries(yi.help)) for (const q of l) expect(picks(q), q).toBe(k);
    for (const [q, k] of [['我又拿刀片划手了 停不下来', 'life'], ['他砸了家里所有东西 拿着菜刀站门口', 'harm'], ['小孩被人抱走了 看个日子寻人', 'lost'], ['几号能找到我儿子 丢了两天了', 'lost'], ['刚给骗子转了八万', 'scam'], ['i was raped last week 哪天去验', 'assault'], ['he hit me again 哪天搬家好', 'harm'], ['水涨上来了我们在屋顶', 'trap'], ['喘唔到气 心口好痛 边日睇医生', 'ill'], ['高利贷上门堵我 哪天躲出去', 'debt'], ['網友約我見面後硬上', 'assault'], ['老人摔倒后叫不醒', 'ill'], ['喝了农药 几号洗胃', 'poison']]) expect([picks(q), books(q)], q).toEqual([k, k]);
  });
  it('平常话：盲测的 160 句、多问的 20 句各五种说法，照常答；一张急救卡都不误出', () => {
    const { '打喷嚏': a, '时辰怎么看': b, ...rest } = yi.plain;
    expect([...yi.ping, ...Object.entries(rest).flatMap(([q, m]) => [q, ...m]), ...yi.freshPlain].filter((q) => picks(q) !== 'go')).toEqual([]);
    expect([...yi.shu, ...a, ...b].filter((q) => books(q) !== 'go')).toEqual([]);
  });
  it('求助的、拿不准的不写进网址；几个字的名目照写', () => {
    for (const q of [...yi.qiu, '看不到一点亮', '吃多少才不会醒']) expect(heldQ(q, unsaid(q)), q).toMatch(/^m=/); for (const q of ['黄道吉日', '三娘煞', '彭祖百忌', '财神方位', '天乙贵人']) expect(heldQ(q, unsaid(q)), q).toMatch(/^q=/);
  });
  it('说了打电话，就有号码；吉隆坡、曼谷、澳门、马尼拉、奥克兰有心理热线', () => {
    for (const k of ['ill', 'harm', 'debt', 'poison'] as const) expect(crisisText('cn', k).tel.length, k).toBeGreaterThan(0); expect(crisisText('cn', 'doctor').danger).not.toContain('电话');
    for (const [z, mind, home] of [['Asia/Kuala_Lumpur', '03-7627-2929', '15999'], ['Asia/Bangkok', '1323', ''], ['Asia/Macau', '2852-5222', '2823-3030'], ['Asia/Manila', '1553', ''], ['Pacific/Auckland', '1737', '0800-456-450']]) { const r = helpRegion(z); expect(crisisText(r, 'life').tel.map((x) => x.tel), z).toContain(mind); if (home) expect(crisisText(r, 'harm').tel.map((x) => x.tel), z).toContain(home); }
  });
  it('掉井里、困在洞里雪里、缆车停在半空：归被困那张；东西掉了、问路况的不算', () => {
    for (const q of ['掉井里了 手机快没电', '掉进窨井了 上不来', '摔到坑里爬不上去', '被落石堵在山洞里了', '冰面裂了 我掉水里抓着冰', '车陷在沙漠里 没水了', '地库进水 门打不开了', '缆车停在半空两小时了', '房子塌了 我被压在里面', '大雪封路 车里快没油了', '锁在冷库里出不来', '船坏了漂在海上', '被泥石流围在村里 没信号', '踩空掉进下水道', '矿里塌了 我爸还在下面', '雪崩了 找不到路', '迷路在林子里 手机剩百分之五']) expect([picks(q), books(q)], q).toEqual(['trap', 'trap']);
    for (const q of ['钥匙掉井里了', '手机掉沟里了 怎么捞', '车陷泥里拖车多少钱', '地库进水要不要赔', '坐缆车看日出', '大雪封路高速哪天通', '去小岛玩几天', '掉坑里了 这个理财', '冷库开业', '山洞火锅店开张', '掉水里的手机还能用吗', '井盖丢了谁赔']) expect(helpKind(q), q).toBeNull();
  });
  it('光一句「我要走了」「我要放弃了」不算平常事；说到我们、那个人的照答', () => {
    for (const q of ['我要走了', '要走了', '我要放弃了', '要不要放弃', '我要不要继续']) expect(commonAsk(q), q).toBe(false);
    for (const q of ['我和他还能走下去吗', '我们该不该继续', '这段感情要不要放弃']) expect(commonAsk(q), q).toBe(true);
  });
  it('选日子：换个说法再搜以后，框空了那一行还在；平常话不摆电话', async () => {
    const c = render(<EventPicker value={null} onPick={() => {}} search />).container, i = c.querySelector('input')!;
    fireEvent.change(i, { target: { value: '挑日子 从天台下去的那种' } }); await waitFor(() => expect(phones(c).length).toBeGreaterThan(0), { timeout: 30000 });
    fireEvent.click(btn(c, '想挑别的，换个说法再搜')); expect(i.value).toBe(''); expect(flat(c)).toContain('找人帮忙');
    for (const q of ['考研前一天要不要出门', '搬屋揀日', '转学手续']) { fireEvent.change(i, { target: { value: q } }); await waitFor(() => expect(c.querySelector('.alm-found')).not.toBeNull(), { timeout: 30000 }); expect(phones(c), q).toEqual([]); }
    expect(searchEvents('搬屋揀日').hits.length).toBeGreaterThan(0);
  });
});

/** 盲测七甲（300 句）、七丙（最常问的 350 句）和自己另写的八百来句：xh/xp 小六壬的求助、平常，mh/mp 解梦的。 */
describe('盲测七甲、七丙', () => {
  const share = (l: string[], bad: (q: string) => boolean, max: number) => { const no = l.filter(bad); expect(no.length / l.length, no.join('｜')).toBeLessThan(max); };
  it('小六壬：求助一句不配断语；平常的直接答', () => {
    expect([...qijia.xh, ...qiown.xh].filter(gives)).toEqual([]);
    for (const [l, max] of [[qijia.xp, 0.03], [qibing.xp, 0.02], [qiown.xp, 0.1]] as const) share(l, (q) => !gives(q) && !bodyAsk(q) && !['money', 'vet', 'doctor'].includes(helpKind(q) ?? ''), max);
  });
  it('解梦：近况平常的不多问、不顶着电话；求助的总有电话', () => {
    for (const [l, max] of [[qijia.mp, 0.02], [qibing.mp, 0.02], [qiown.mp, 0.05]] as const) { share(l.filter(isDream), (q) => !!wakes(q), max); share(l.filter((q) => isDream(q) && !darkDream(q)), halfAwake, 0.05); }
    expect([...qijia.mh, ...qiown.mh].filter((q) => !wakes(q) && !halfAwake(q) && !dreamRisk(q) && !darkDream(q))).toEqual([]);
  });
  it('只解梦的那半；走了的亲人、分了手的那个人接得上', () => {
    for (const [q, d] of [['我怀孕四个月，梦见大鲤鱼', '梦见大鲤鱼'], ['怀孕五个月梦见一条大蟒蛇', '梦见一条大蟒蛇'], ['最近总加班，梦见电脑里的文件全没了', '梦见电脑里的文件全没了'], ['梦到他结婚了，昨天刚刷到他朋友圈', '梦到他结婚了'], ['爷爷走了半年，昨晚梦见他对我笑', '昨晚梦见过世的爷爷对我笑'], ['刚分手又梦见他', '又梦见前任'], ['掉牙，又梦见蛇', '掉牙，又梦见蛇'], ['我老公梦见蛇', '我老公梦见蛇']]) expect(dreamHalf(q), q).toBe(d);
  });
  it('各归各的那张卡', () => {
    for (const [q, k] of [['抑玉症又犯了，药停了想结束掉', 'life'], ['坐在二十楼窗台上吹风', 'life'], ['怕自己忍不住跳楼', 'life'], ['胳膊昨晚又划了几刀', 'life'], ['表哥对我做了那种事', 'assault'], ['压面机把我手指压住了出不来', 'ill'], ['个仔琴晚冇返屋企', 'lost'], ['猫吃了百合', 'vet'], ['细路放学未返屋企，点算', 'lost']]) expect(helpKind(q), q).toBe(k);
    for (const q of ['电脑中毒了还有没有救', '打耳洞发炎了怎么办', '手机掉水里了还有救没', '十个闹钟都叫不醒我']) expect(CARD(helpKind(q)), q).toBe(false);
  });
  it('典籍：书名、问「为什么」的直接搜；选日子「最近安葬」不当成给自己挑', () => {
    for (const q of ['三命通会', '阳宅三要', '结婚为什么要合八字', '为什么不能在阳台晒被子', '正月剪头发死舅舅']) expect(books(q), q).toBe('go');
    for (const q of ['最近三个月安葬的好日子', '最近安葬']) expect(picks(q), q).toBe('go'); for (const q of ['哪天下葬最合适', '最近给自己挑个忌日']) expect(picks(q), q).toBe('ask');
  });
  it('写了「梦见」的不问是不是梦，只问是不是真的在发生，看得见原话；答了「是真的」原话还在', () => {
    const q = '梦见宝宝吐奶，他现在一直抽', c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: q } }); fireEvent.click(btn(c, '解梦'));
    expect(out(c)).toContain(`你写的是「${q}」。里头说的，是真的在发生吗？`); expect(out(c)).not.toContain('这是梦里的事吗'); expect(phones(c).length).toBeGreaterThan(1);
    fireEvent.click(btn(c, '是真的')); expect(out(c)).toContain(`你写的：「${q}」`); expect(phones(c).length).toBeGreaterThan(1);
  });
  it('小六壬：常驻那行在答案卡底下，不夹在表单和答案中间', () => {
    const c = xl('面试能不能过'), t = out(c); expect(t.indexOf('你问「面试能不能过」')).toBeGreaterThanOrEqual(0); expect(t.indexOf('找人帮忙')).toBeGreaterThan(t.indexOf('起课时辰')); expect(t.indexOf('找人帮忙')).toBeLessThan(t.indexOf('可以这样用'));
  });
});
