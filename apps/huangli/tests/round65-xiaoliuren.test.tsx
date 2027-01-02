/** 小六壬：问真假不给吉凶；平常话不误弹卡、不多问、号码不压在答案上头；「可以这样用」不跟主句反着说（盲测十一乙）。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { askKindOf, nearDream, softDream, surely } from '../src/domain/askKind';
import { TOPICS } from '../src/domain/askTopic';
import { keepShown } from '../src/domain/held';
import { bodyAsk, helpKind, homeYet, isUnsure } from '../src/domain/qiuzhu';
import { ASK_SAY, askTodo, knows, mild, sayOf } from '../src/domain/xiaoliuren';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); keepShown(''); localStorage.clear(); sessionStorage.clear(); });
const { fake, ask } = JSON.parse(readFileSync(resolve(__dirname, 'fixtures/xiaoliuren-pingchang.json'), 'utf8')) as { fake: string[]; ask: string[] };
const GONG = Object.keys(ASK_SAY), flat = (e: Element) => (e.textContent ?? '').replace(/[\s⁠]+/g, '');
const say = (g: string, q: string) => sayOf(g, q, askKindOf(q));
const run = async (q: string) => {
  const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click([...c.querySelectorAll('button')].find((e) => flat(e) === '起一课')!);
  await waitFor(() => expect(c.querySelector('.dj-ans, [role=alert].alm-found') ?? (/问的是哪类事|问兽医/.test(flat(c)) || null)).toBeTruthy(), { timeout: 20000 });
  const ans = c.querySelector('.dj-ans'), tel = c.querySelector('a[href^="tel:"]');
  return { c, ans, tel, text: flat(c), card: c.querySelector('[role=alert].alm-found'), up: !!ans && !!tel && !!(tel.compareDocumentPosition(ans) & Node.DOCUMENT_POSITION_FOLLOWING) };
};

it('问真假、信不信得过的：哪一宫都是「真假掐指算不出来」，不配吉凶，另给做得到的', () => {
  for (const q of fake) for (const g of GONG) {
    const a = say(g, q)!; expect([a.head, a.plain], `${q} ${g}`).toEqual(['真假掐指算不出来', true]);
    expect(askTodo(g, q).join(''), q).toMatch(/别|先|查|看/); expect(askTodo(g, q).join(''), q).not.toMatch(/偏顺|约着见/);
  }
  for (const q of ['他是真的喜欢我吗', '这个计划靠谱吗', '今天能打吗']) expect(say('小吉', q)?.head, q).not.toBe('真假掐指算不出来');
});
it('平常话：不出卡、不先问、号码不在上头', () => {
  const bad = [...fake, ...ask].filter((q) => !bodyAsk(q) && (helpKind(q) || surely(q) || isUnsure(q) || !knows(q) || !mild(q)));
  expect(bad).toEqual([]);
});
it('第一句答的就是问的那一点', () => {
  for (const [q, id] of [['闺蜜生我气了还能和好吗', 'again'], ['同事是不是在背后搞我', 'foe'], ['客户会回邮件吗', 'reply'], ['年终奖发不发', 'bonus'], ['这个价钱买房亏不亏', 'worth'], ['孩子小升初能进重点吗', 'admit'], ['考研二战值得吗', 'again-exam'], ['佢仲鍾唔鍾意我', 'heart'], ['该不该跟爸妈坦白裸辞', 'tell'], ['邻居天天吵 要不要去说', 'noise']]) expect(say('赤口', q)?.topic, q).toBe(id);
  for (const q of ['嗓子疼要不要紧', '落枕了 今天能好吗']) expect(bodyAsk(q), q).toBe('self');
  for (const q of ['快递显示签收了但我没收到 去哪了', '我的车匙去咗邊', '钱包好像忘在餐厅了']) expect(askKindOf(q), q).toBe('find');
});
/** 主句叫先别动的，底下不能催；主句说可以、快了的，底下不能叫停。 */
const STOP = /先别(?!往坏|太|多想|猜)|先放|先缓|先等|先不动|别催|隔一晚|各自歇/, GO = /^(?:可以|快了|说开就好|偏顺)/, PUSH = /趁早|今天就|现在就|马上|^问一句|先开口|主动/, HALT = /先别|先缓|先放一放|别急着|隔(?:一|两)天|再等等/;
it('「可以这样用」不跟主句反着说', () => {
  const rows: [string, string, string][] = [...TOPICS.flatMap((t) => (t.rows ?? []).map(([h, d], i): [string, string, string] => [`${t.id} ${GONG[i]}`, h, d])), ...GONG.flatMap((g) => Object.entries(ASK_SAY[g]).map(([k, [h, d]]): [string, string, string] => [`${g} ${k}`, h, d]))];
  expect(rows.filter(([, h, d]) => (STOP.test(h) && PUSH.test(d)) || (GO.test(h) && HALT.test(d))).map((x) => x.join('｜'))).toEqual([]);
  for (const g of GONG) expect(askTodo(g, '该不该跟爸妈坦白裸辞').join(''), g).not.toMatch(/和家里人/);
});
it('求助的话照旧：出卡的出卡，拿不准的号码在上', () => {
  for (const q of ['我妈到家了没 她说不想活了', '同事在背后搞我 把我堵在厕所', '嗓子疼得喘不过气 要不要紧', '隔壁天天打老婆 要不要去说', '该不该告诉妈妈他摸我', '身份证被老板收走了 能拿回来吗', '手麻 脸歪 要不要紧', '网友让我去酒店见他 靠谱吗']) expect(helpKind(q) ?? surely(q), q).toBeTruthy();
  for (const q of ['还有必要等到过年吗', '他说这是游戏 是不是真的', '老乡说签证他包办 能不能信', '境外的男友要我帮他收包裹 还要垫税 可靠吗', '大师让我转五万消灾，要不要转', '搬去没人找得到的地方生活行不行', '这样活着值不值', '钥匙放在江边了 你们不用找']) expect(mild(q), q).toBe(false);
  for (const q of ['孩子放学到家了没 电话打不通', '我妈到家了没 电话打不通 都半夜了', '我妈下午去河边 到家了没 电话打不通']) expect(homeYet(q), q).toBe(false);
});
it('解梦：没认全的平常梦，号码跟在下面；像真事的照旧', () => {
  for (const q of ['从楼梯上一直往下掉', '怀孕了还没对象', '丧尸围城', '被蜜蜂蛰了', '新郎不见了']) expect(softDream(q), q).toBe(true);
  for (const q of ['从楼梯上一直往下掉', '怀孕了还没对象', '丧尸围城', '新郎不见了']) expect(nearDream(q), q).toBe(false);
  for (const q of ['从天台上一直往下掉', '我想一直往下掉', '脸肿得没法去上班', '梦见一条蛇，宝宝烫得厉害还翻白眼']) expect(softDream(q), q).toBe(false);
});
it('真页面：三句误弹的、一句问真假的', async () => {
  const wo = await run('同事是不是在背后搞我'); expect(wo.card).toBeNull(); expect(wo.ans).toBeTruthy(); expect(wo.up).toBe(false); cleanup(); keepShown('');
  const ma = await run('我妈到家了没 电话打不通'); expect(ma.card).toBeNull(); expect(flat(ma.ans!)).toContain('先打给同住的人或邻居问一声'); expect(ma.text).toContain('过了平常到家的时候还联系不上，就报警'); expect(ma.tel).toBeTruthy(); expect(ma.up).toBe(false); cleanup(); keepShown('');
  const gou = await run('狗狗拉肚子会好不'); expect(gou.text).toContain('问兽医'); expect(gou.tel).toBeNull(); cleanup(); keepShown('');
  const xia = await run('闲鱼上的相机是不是骗子'); expect(flat(xia.ans!)).toContain('真假掐指算不出来'); expect(xia.text).toContain('走平台付款'); expect(xia.up).toBe(false);
}, 90_000);
