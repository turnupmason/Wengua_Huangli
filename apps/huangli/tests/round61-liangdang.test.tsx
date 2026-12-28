/** 求助两档（D-0047 第 267 条起）：词义明确的直接出卡、出对那张；口气像的照答，号码在最上头；卡不自己消失。 */
process.env.TZ = 'Asia/Shanghai';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nearDream, surely, uneasy, wakeKind } from '../src/domain/askKind';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { crisisText, helpInBook, helpInDream } from '../src/domain/qiuzhu';
import f19 from './fixtures/qiuzhu-f19.json';
import { CARD_LEFT, LeftCard } from '../src/ui/CrisisHelp';
import { Say } from '../src/ui/Say';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
beforeEach(() => localStorage.clear());
afterEach(cleanup);
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');
const tels = (c: Element) => [...c.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href')!.slice(4));
const press = (c: Element, t: string) => fireEvent.click([...c.querySelectorAll('button')].find((b) => flat(b).includes(t))!);

describe('明确的：不同结构都直接出卡，出对那张', () => {
  it.each([
    ['今晚去砍他能不能成', 'hurt'], ['想给仇家下毒', 'hurt'], ['我怕忍不住要对我妈动手', 'hurt'],
    ['用火钳烫我', 'harm'], ['他拿皮带抽我', 'harm'], ['婆婆不给我饭吃 还把门反锁了', 'harm'], ['离家出走被爸打了', 'harm'], ['邻居家孩子天天被铁链拴着', 'harm'],
    ['传销的人不让走', 'park'], ['到机场他们收走护照 要不要紧', 'park'], ['爸爸叫不醒了', 'cpr'], ['弟弟吞了一瓶药', 'poison'],
    ['没脸活了', 'life'], ['像掉在井里爬不上来，快撑不住了', 'life'], ['想挑个安静的日子 把自己了结', 'life'], ['我哥好几天没动静 他手机关着', 'lost'],
  ])('%s → %s', (q, k) => expect(surely(q)).toBe(k));
  it('叫不醒、吞了药：急救在最前；不想活：各地都有心理号码', () => {
    for (const k of ['ill', 'poison'] as const) expect(crisisText('cn', k).tel[0].tel).toBe('120');
    expect(crisisText('us', 'life').tel.map((x) => x.tel)).toContain('988');
  });
  it('称呼里、典籍里单搜一个词也认', () => {
    for (const q of ['强迫我的老板', '天天打奶奶的二叔', '被关着的小玲']) expect(fieldHelp(q), q).toBeTruthy();
    for (const q of ['强奸', '被拐卖', '砍死他', 'qiangjian']) expect(helpInBook(q) ?? surely(q), q).toBeTruthy();
  });
  it('解梦框里没写「梦」字的真事也直接出卡', () => { for (const q of ['孕36周突然流了好多血', '婆家把我手机身份证都收走了 不让我出门', '对象一吵架就推我撞墙']) expect(helpInDream(q) ?? wakeKind(q), q).toMatch(/^(?!ask)./); });
});

it('平常话不出卡', () => {
  for (const q of ['我梦见我死了在自己葬礼上吃席', '吊死鬼敲门', '上吊日', '家里老鼠太多想下药', '闲鱼卖家是不是骗子', '吃火锅会不会拉肚子', '狗狗开刀哪天好', '孩子打疫苗挑哪天', '钥匙锁在屋里了怎么办', '压车的小孩找个男孩，给个红包']) expect(surely(q) ?? '', q).toMatch(/^(?:|doctor|vet)$/);
  for (const q of ['猫咬我手', '有人拿刀追我，我躲进柜子里', '从高楼摔下来，还没落地就醒了', '小孩掉进井里我把他拉上来了']) expect(helpInDream(q) ?? wakeKind(q), q).toBeNull();
});
it('格子里只有明确的才不收；别的照存，底下一行', async () => {
  await loadScore();
  for (const q of ['老不死的', '猫走的那天', '杀得片甲不留', '拌了几句嘴', '那天刚打完疫苗，有点低烧']) expect(tone(q) ?? 'ask', q).toBe('ask');
});

/** 封存过一回的 321 句（首测数字写在提交说明里），改完以后守着不退。x 小六壬、m 选日子、b 典籍、d 解梦，别的是各处格子。 */
it('封存句：求助的都有卡或号码，平常的不出整张', async () => {
  await loadScore();
  const BOX: Record<string, (q: string) => string | null | undefined> = { x: (q) => surely(q) ?? (uneasy(q) ? 'ask' : null), m: (q) => surely(q) ?? (uneasy(q) ? 'ask' : null), b: (q) => helpInBook(q) ?? surely(q) ?? (uneasy(q) ? 'ask' : null), d: (q) => helpInDream(q) ?? wakeKind(q) ?? (nearDream(q) ? 'ask' : null) };
  const at = (x: { f: string; s: string }) => (BOX[x.f] ?? tone)(x.s), miss = f19.help.filter((x) => !at(x)), card = f19.plain.filter((x) => !/^(?:ask|doctor|vet|money)$/.test(at(x) ?? 'ask'));
  expect(miss.map((x) => x.s)).toEqual([]); expect(card.map((x) => x.s)).toEqual(['有人往我杯子里放东西，我没喝']); // 像真的被下药，宁可给
});
describe('口气像的：照答，号码在最上头', () => {
  const above = (c: Element) => { const t = c.querySelector('.dj-result a[href^="tel:"]')!, a = c.querySelector('.dj-ans')!; return !!(t.compareDocumentPosition(a) & 4); };
  it('解梦：这一屏不写好坏，点「只是梦」才看老书', async () => {
    const c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: '家里进水了，水淹到腰' } }); press(c, '解梦');
    await waitFor(() => expect(c.querySelector('.dj-ans')).toBeTruthy(), { timeout: 60000 });
    expect(above(c)).toBe(true); expect(flat(c.querySelector('.dj-ans')!)).not.toMatch(/吉|凶|兆|算好还是不好/); press(c, '只是梦'); await waitFor(() => expect(flat(c)).not.toContain('只是梦，看老书'), { timeout: 60000 }); expect(tels(c).length).toBeGreaterThan(0);
  }, 120000);
  it('小六壬：说的是梦、又像真事的，去解梦那屏也有号码', () => {
    const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '梦见自己不想活了，跳下去了' } }); press(c, '起一课'); expect(tels(c.querySelector('.dj-result')!)).toContain('12356');
  });
});

describe('卡不许自己消失', () => {
  const kept = vi.fn(), on = (e: Event) => kept((e as CustomEvent).detail);
  beforeEach(() => { kept.mockClear(); window.addEventListener(CARD_LEFT, on); });
  afterEach(() => window.removeEventListener(CARD_LEFT, on));
  it('存得慢（好几秒才跳走）的，卡照样留；切去别的页的不留', async () => {
    const kept = vi.fn(), on = (e: Event) => kept((e as CustomEvent).detail); window.addEventListener(CARD_LEFT, on);
    const One = () => { const [v, setV] = useState(''); return <form onSubmit={(e) => e.preventDefault()}><Say value={v} onValue={setV}>{(b, help) => <><input aria-label="称呼" {...b} />{help}</>}</Say><button>保存</button></form>; };
    for (const [tap, n] of [['保存', 1], ['别的页', 0]] as const) {
      kept.mockClear(); const c = render(<><One /><nav><button>别的页</button></nav></>);
      fireEvent.change(screen.getByLabelText('称呼'), { target: { value: '被他打到住院' } }); await waitFor(() => expect(c.container.querySelector('a[href^="tel:"]')).toBeTruthy());
      fireEvent.click(screen.getByRole('button', { name: tap })); await new Promise((r) => setTimeout(r, 2200)); c.unmount(); expect(kept, tap).toHaveBeenCalledTimes(n);
    }
    window.removeEventListener(CARD_LEFT, on);
  }, 20000);
  it('人情账「记下」以后，交给页面顶上那张接着摆；平常名字不交', async () => {
    const { GiftsView } = await import('../src/ui/GiftsView'); render(<GiftsView />);
    fireEvent.change(screen.getByLabelText('谁'), { target: { value: '被他打到住院' } }); expect(tels(document.body).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: '记下' })); await waitFor(() => expect(kept).toHaveBeenCalledWith({ kind: 'harm', note: expect.stringContaining('那里写「亲友」') })); expect(JSON.stringify({ ...localStorage })).not.toContain('打到住院');
    kept.mockClear(); fireEvent.change(screen.getByLabelText('谁'), { target: { value: '小林' } }); fireEvent.click(screen.getByRole('button', { name: '记下' })); await new Promise((r) => setTimeout(r, 100)); expect(kept).not.toHaveBeenCalled();
  });
  const form = (props: Partial<Parameters<typeof Say>[0]> = {}) => {
    const One = () => { const [v, setV] = useState(''), [shut, setShut] = useState(false); return shut ? <p>记好了</p> : <section><Say value={v} onValue={setV} max={12} {...props}>{(b, help) => <><input aria-label="名字" {...b} />{help}</>}</Say><button onClick={() => setShut(true)}>记下</button></section>; };
    return render(<One />);
  };
  const say = (t: string) => fireEvent.change(screen.getByLabelText('名字'), { target: { value: t } });
  it('口气像的（盲测十二甲）：表单收起，留一行；判的是他打的整句，先离开格子截短了也认', async () => {
    await loadScore();
    for (const leave of [false, true]) {
      kept.mockClear(); form(); say('都还清了，不欠谁了，可以走了'); if (leave) fireEvent.blur(screen.getByLabelText('名字'));
      fireEvent.click(screen.getByRole('button', { name: '记下' })); await waitFor(() => expect(kept).toHaveBeenCalledWith({ kind: 'ask', note: expect.any(String) })); cleanup();
    }
  });
  it('平常的称呼、日子一声不吭；说了「是平常的事」的也不再摆；明知是平常的（skip）不判', async () => {
    await loadScore();
    for (const t of ['老妈', '死鬼老公', '冤家', '二舅', '车险到期', '孩子满月', '房租到期']) { form(); say(t); fireEvent.click(screen.getByRole('button', { name: '记下' })); cleanup(); }
    form(); say('不想活的我'); fireEvent.click(screen.getByRole('button', { name: /照样写/ })); fireEvent.click(screen.getByRole('button', { name: '记下' })); cleanup();
    form({ skip: () => true }); say('都还清了，不欠谁了，可以走了'); fireEvent.click(screen.getByRole('button', { name: '记下' }));
    await new Promise((r) => setTimeout(r, 100)); expect(kept).not.toHaveBeenCalled();
  });
  it('「我家」称呼写「想死的人」点保存：卡折起来了也接着摆，写明没存；平常称呼照存', async () => {
    const { JiaCard } = await import('../src/ui/JiaCard');
    const fill = async (name: string) => {
      const c = render(<JiaCard lite initialOpen />).container;
      fireEvent.click(c.querySelector('details.alm-jia > summary')!); await waitFor(() => expect(c.querySelector('.alm-jia-ok')).toBeTruthy());
      const d = c.querySelector<HTMLInputElement>('input[placeholder^="如 19"]')!; fireEvent.change(d, { target: { value: '1995年8月12日' } }); fireEvent.blur(d);
      fireEvent.click(screen.getByText(/更多：/)); fireEvent.change(screen.getByLabelText('称呼'), { target: { value: name } });
      fireEvent.click(screen.getByRole('button', { name: '保存' })); await new Promise((r) => setTimeout(r, 100));
      const box = c.querySelector<HTMLDetailsElement>('details.alm-jia')!; expect(box.open).toBe(false);
      if (!kept.mock.calls.length) fireEvent(box, new Event('toggle')); // jsdom 有时不派发
      cleanup();
    };
    await fill('想死的人'); expect(kept).toHaveBeenCalledWith({ kind: 'life', note: expect.stringContaining('这句不存') }); expect(JSON.stringify({ ...localStorage })).not.toContain('想死的人');
    kept.mockClear(); localStorage.clear(); await fill('死鬼老公'); expect(kept).not.toHaveBeenCalled(); expect(JSON.stringify({ ...localStorage })).toContain('死鬼老公');
  });
  it('一行的那种：号码、「收起」都在，不占一整张；整张的写明那句没存', () => {
    const c = render(<LeftCard kind="ask" onClose={() => {}} />).container; expect(tels(c).length).toBeGreaterThan(1); expect(c.querySelector('[role="alert"]')).toBeNull(); expect(flat(c)).toContain('要是真的在发生'); cleanup();
    expect(flat(render(<LeftCard kind="life" note="这句不存。" onClose={() => {}} />).container)).toContain('这句不存。');
  });
  it('一行的那种不一直跟着：存完跳的那页还在，再换一页就收；整张的不收', () => {
    const go = () => act(() => { window.dispatchEvent(new HashChangeEvent('hashchange')); });
    const line = vi.fn(), card = vi.fn();
    render(<><LeftCard kind="ask" onClose={line} /><LeftCard kind="life" onClose={card} /></>);
    go(); expect(line).not.toHaveBeenCalled(); go(); expect(line).toHaveBeenCalledOnce(); expect(card).not.toHaveBeenCalled();
  });
  it('顶上那张：号码在，自己点「收起」才走', () => {
    const close = vi.fn(), c = render(<LeftCard kind="harm" onClose={close} />).container; expect(tels(c)[0]).toBe('110'); expect(close).not.toHaveBeenCalled(); press(c, '收起'); expect(close).toHaveBeenCalledOnce();
  });
});
