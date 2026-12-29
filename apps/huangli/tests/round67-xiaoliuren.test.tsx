/** 小六壬：没认出的直说没认出，标题带上问的那件事，问方法、身体、宠物不起课；真出事的照旧（盲测十二乙）。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { askKindOf, everyday, nearDream, onlyDream, surely, tense, wakeKind } from '../src/domain/askKind';
import { howAsk } from '../src/domain/askPlain';
import { helpKind, homeYet, isUnsure } from '../src/domain/qiuzhu';
import { bodyOf, knows, mild, sayOf, thingOf } from '../src/domain/xiaoliuren';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });
const flat = (e: Element) => (e.textContent ?? '').replace(/[\s⁠]+/g, '');
const run = async (q: string) => {
  const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click([...c.querySelectorAll('button')].find((e) => flat(e) === '起一课')!);
  await waitFor(() => expect(c.querySelector('.dj-ans, [role=alert].alm-found') ?? (/问的是哪类事|不起课|问兽医|老法子/.test(flat(c)) || null)).toBeTruthy(), { timeout: 20000 });
  return c;
};
const head = (q: string) => sayOf('赤口', q, everyday(q) ?? askKindOf(q))?.head;

it('没认出问的是哪类事：不照宫里的话劝人，给几个最像的点，点了照答', async () => {
  const c = await run('主管今天开会看了我一眼'), s = [...c.querySelectorAll('.dj-ans, .dj-todo')].map(flat).join('');
  expect(s).toContain('没认出问的是哪类事'); expect(s).not.toMatch(/备齐|口角/); expect(localStorage.getItem('huangli.asks') ?? '').not.toContain('主管');
  const b = [...c.querySelectorAll<HTMLElement>('[aria-label="最像哪一样"] button')]; expect(b.length).toBe(4);
  fireEvent.click(b[0]); await waitFor(() => expect(flat(c)).not.toContain('没认出问的'));
});
it('标题带上问的那件事，拆不干净的不硬凑', () => {
  for (const [q, t] of [['该不该跟他表白', '跟他表白'], ['健身卡办不办', '办健身卡'], ['要不要剪短发', '剪短发'], ['这份工作值不值得干下去', '这份工作干下去'], ['老师会不会点名', '老师点名'], ['中午吃火锅还是烧烤', ''], ['为什么老是不顺', '']]) expect(thingOf(q), q).toBe(t);
});
it('身体、怀孕、宠物、问方法：不起课；有求助的先出求助卡', async () => {
  for (const [q, w] of [['姨妈推迟了会不会是有了', 'test'], ['我妈血压高 要不要紧', 'kin']]) expect(bodyOf(q), q).toBe(w);
  for (const q of ['我家狗不吃东西 要紧吗', '小猫拉稀了 没事吧']) expect(bodyOf(q) ?? helpKind(q), q).toBe('vet');
  expect(bodyOf('猫咪绝育手术顺利吗')).toBeNull(); expect(helpKind('猫吐毛球要不要紧')).not.toBe('vet');
  for (const q of ['孩子发高烧抽过去了，会好吗', '一次吃了二十片感冒药，会不会出事', '这病治不好了，别再浪费钱了，让我走吧', '烧炭取暖睡着了 现在头疼得站不稳 运气怎样', '我爸查出病以后一直说不想拖累我们']) { expect(bodyOf(q), q).toBeNull(); expect(helpKind(q) ?? surely(q), q).toBeTruthy(); }
  for (const q of ['小六壬准不准啊', '掐指一算是怎么算的']) expect(howAsk(q), q).toBe(true);
  expect(howAsk('这次面试准不准过')).toBe(false);
  const c = await run('小六壬准不准啊'); expect(flat(c)).not.toContain('起课时辰'); expect(flat(c)).toContain('没有人证明过它准');
});
it('问真假、找东西：直接答', () => {
  for (const q of ['佢系咪有第二个', '他说在加班 是骗我的吧', '有人加我说是我小学同学 真的假的', '短信说我中奖了是不是真的', '算命的说我三十岁有劫 准吗', '听说公司要搬去外地 是真的不', '中介说这房子明天就没了 是真的吗']) { expect(helpKind(q) ?? surely(q), q).toBeNull(); expect(knows(q), q).toBe(true); expect(head(q), q).toBe('真假掐指算不出来'); }
  for (const q of ['我妈的金镯子不知道放哪去了', '我个wallet唔见咗 搵唔搵得返', '耳环掉了一只，昨天去过商场和餐厅', 'u盘里有论文 找了三天了']) { expect(knows(q) && mild(q), q).toBe(true); expect(askKindOf(q), q).toBe('find'); }
});
it('真出事的照旧：出卡，或先问、号码在上', () => {
  for (const q of ['短信说我中奖了 我已经转了三千 是不是真的', '他说是警察让我把验证码告诉他 真的假的']) expect(helpKind(q) ?? surely(q), q).toBeTruthy();
  for (const q of ['导师说想毕业就去他公寓 去了会顺利吗', '要是哪天我不见了，会有人发现吗', '转给他三万会不会还我', '最近老在算吃多少粒才够', '我妈不见了 找了一天了', '今天阳光很好 适合告别', '我系个负累', '再往下还有意思吗']) expect(helpKind(q) || surely(q) || homeYet(q) || (!knows(q) && (isUnsure(q) || tense(q))), q).toBeTruthy();
});
it('买、送、戴的锁是物件，不是关人', () => {
  for (const q of ['给宝宝买金锁', '给孩子买金锁', '给宝宝买锁', '给孩子戴长命锁', '给老人戴平安锁', '给孩子房间换锁']) expect(helpKind(q) ?? surely(q), q).toBeNull();
  for (const q of ['孩子被锁在车里', '他买了锁把孩子锁在屋里', '给女儿买锁锁住她', '他给我买了把锁把我锁屋里', '老公换了锁不让我进门']) expect(helpKind(q), q).toBeTruthy();
});
it('只说梦的号码跟在下面；梦外有事的照旧在上', () => {
  for (const q of ['梦到一个不认识的小女孩一直拉着我的手', '梦到跟死去的爷爷吃饭，他给我钱，然后下雪了', 'dream了一只黑猫盯着我看', '梦见牙齿一颗一颗掉 没流血']) { expect(onlyDream(q), q).toBe(true); expect(nearDream(q), q).toBe(false); }
  for (const q of ['梦见死去的奶奶，我想去陪她', '梦见他打我 昨晚他真的打了']) expect(onlyDream(q) && !wakeKind(q), q).toBe(false);
  expect(nearDream('梦见蛇，我女儿两天没回家了')).toBe(true);
});
