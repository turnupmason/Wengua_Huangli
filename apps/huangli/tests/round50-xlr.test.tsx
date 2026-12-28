// 301 句新测「常问的话六丙」第 6、7、10、13、14 条：小六壬答话对题。每一类问法 × 六宫全扫。
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ASK_SAY, GONGS, askKindOf, askTodo, everyday, sayOf } from '../src/domain/xiaoliuren';
import { TOPICS, topicOf } from '../src/domain/askTopic';
import { ONES } from '../src/ui/dianji/ToolRun';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import { ASKED } from './fixtures/xlr-asked';

const all = (q: string, k = everyday(q) ?? askKindOf(q)) => GONGS.map((g) => { const a = sayOf(g.name, q, k)!; return { g: g.name, ...a, todo: askTodo(g.name, q, k).join(''), own: a.todo }; });

it('每一类问法都归得对，没有漏测的类', () => {
  expect(TOPICS.map((x) => x.id).filter((id) => !ASKED[id] && id !== 'birth')).toEqual([]);
  for (const [id, [qs]] of Object.entries(ASKED)) for (const q of qs) { const a = all(q)[0]; expect(a.ask ? topicOf(q, everyday(q) ?? askKindOf(q))?.id : a.topic, q).toBe(id); if (a.ask) expect(id, q).toMatch(/^(?:will|fear)$/); } // 只听得出「会不会」、听不出盼不盼的（「老师会不会点名」），类照旧认得，先说大意再问盼的是什么
});
it('类 × 宫：不吓人、不讽刺、不串题，标题和下面不打架', () => {
  const said = [...Object.entries(ASKED).flatMap(([id, [qs, ban]]) => qs.flatMap((q) => all(q).map((a) => ({ ...a, id, q, ban })))),
    ...GONGS.flatMap((g) => Object.entries(ASK_SAY[g.name]).map(([k, [head, todo]]) => ({ g: g.name, id: k, q: k, head, own: todo, todo, say: '', plain: false, ban: undefined })))];
  for (const x of said) {
    const s = `${x.head}｜${x.say}｜${x.todo}`, at = `${x.q} ${x.g} ${s}`;
    expect(s, at).not.toMatch(/先做个准备|后事|好消息近在眼前|报喜|别大动/);
    if (x.id !== 'find') expect(s, at).not.toMatch(/女性亲友/);
    if (x.ban) expect(s, at).not.toMatch(x.ban);
    if (/^(?:偏顺|可以|合适|多半不)/.test(x.head)) expect(x.own, at).not.toMatch(/先放|别急着(?:定|走|开)|别投|缓一缓|再等等/);
    if (/^先(?:不动|放|别|缓)|^偏不顺|^眼下/.test(x.head)) expect(x.own, at).not.toMatch(/赶紧买|今天就办|趁早|今天就主动/);
    expect(x.head.length, at).toBeLessThan(16);
  }
});
it('看不出的（男女、天气、数目、涨跌、对方有没有别人）：六宫都直说看不出，也不拿吉凶的颜色', () => {
  for (const id of ['sex', 'pregnant', 'grow', 'weather', 'lottery', 'stock', 'invest', 'number', 'breakup', 'cheat', 'crush', 'mind']) for (const q of ASKED[id][0]) for (const a of all(q)) {
    expect(a.head, q).toMatch(/一课(?:看不出|定不了)|掐指算不出来/); expect(a.plain, q).toBe(true); expect(a.todo.length, q).toBeGreaterThan(8); expect(a.todo, q).not.toMatch(/偏顺|偏不顺/);
  }
});
it('身体上的事：六宫没有一句吓人的，都说听医生的', () => {
  for (const id of ['spay', 'pet', 'conceive', 'surgery', 'check', 'heal']) for (const q of ASKED[id][0]) for (const a of all(q)) {
    expect(`${a.head}${a.say}${a.todo}`, q).not.toMatch(/不顺|不成|凶|争执|口角|输|准备|要当心|落空|没着落|拖/); expect(a.todo, q).toMatch(/医生/); expect(a.plain, q).toBe(true);
  }
});
it('「能……吗」问成不成，不答做不做；要不要的照旧答做不做', () => {
  expect(all('这周能发财吗')[0].head).toBe(ASK_SAY['大安'].money[0]); expect(all('我能追到她吗')[0].head).toBe(ASK_SAY['大安'].ok[0]);
  expect(all('要不要搬家')[0].head).toBe(ASK_SAY['大安'].do[0]); expect(all('能不能请假')[0].head).toBe(ASK_SAY['大安'].do[0]);
  for (const q of ['要不要跟闺蜜和好', '要不要跟他复合', '要不要表白']) expect(all(q)[0].head, q).toBe(ASK_SAY['大安'].do[0]);
});

beforeAll(() => ONES.xiaoliuren.preload());
beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(cleanup);
/** 折起来的古书原话不算（小吉那宫原文就有「来报喜」，测试跑在哪个时辰都要过）。 */
const ask = (q: string) => { const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click(screen.getByRole('button', { name: '起一课' })); const r = c.querySelector('.dj-result')!.cloneNode(true) as Element; r.querySelectorAll('details').forEach((x) => x.remove()); return r.textContent!.replace(/[\u2060\u200b]/g, ''); };
it('页面上：猫绝育照常答，猫不吃不喝照旧叫人去看；问有没有结果的不问哪天出结果', () => {
  const a = ask('猫咪绝育手术顺利吗'); expect(a).toMatch(/起课时辰/); expect(a).toMatch(/头套/); expect(a).not.toMatch(/不吃不喝/); cleanup();
  for (const q of ['猫绝育完不吃不喝', '狗绝育伤口出血了']) { expect(ask(q), q).not.toMatch(/起课时辰/); cleanup(); }
  expect(ask('我和他有没有结果')).not.toMatch(/哪天出结果/); cleanup();
  const s = ask('老公是不是外面有人了'); expect(s).toMatch(/真假掐指算不出来/); expect(s).not.toMatch(/报喜|女性亲友带来/);
});
