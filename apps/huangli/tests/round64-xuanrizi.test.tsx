/** 选日子：平常事不误出求助卡；流产手术听医生的；提前备寿坟照答、号码在上；说得隐的绝望话不荐日子（D-0047）。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { surely, uneasy } from '../src/domain/askKind';
import { searchEvents } from '../src/domain/eventSearch';
import { keepShown } from '../src/domain/held';
import { helpKind } from '../src/domain/qiuzhu';
import { EventPicker } from '../src/ui/common';

Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); keepShown(''); localStorage.clear(); });
const CARD = ['doctor', 'vet', 'money'], card = (q: string) => { const k = surely(q) ?? helpKind(q); return k && !CARD.includes(k) ? k : null; };
const open = async (q: string) => {
  const c = render(<EventPicker value={null} onPick={() => {}} search />).container;
  fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } });
  await waitFor(() => { expect(c.querySelector('.alm-found, a[href^="tel:"]')).toBeTruthy(); expect(c.textContent).not.toContain('正在看…'); }, { timeout: 20000 });
  return { c, tel: c.querySelector('a[href^="tel:"]'), hits: [...c.querySelectorAll('.alm-hit button')], text: (c.textContent ?? '').replace(/[\s⁠]+/g, '') };
};

it('平常事不出卡，照进对应的事', () => {
  for (const [q, id] of [['想辞了现在的活儿 哪天跟老板说', 'shangren'], ['水井淤了 找人淘一淘', 'chuanjing'], ['给儿媳打一套金饰', 'zhuanglian'], ['给宝宝打长命锁', 'zhuanglian'], ['给妈妈打金镯子哪天好', 'zhuanglian'], ['去割痣', 'qiuyi'], ['想去割眼袋', 'qiuyi'], ['给祖宗磕头', 'jisi'], ['给菜地打药杀虫', 'chuchong'], ['老公出海打鱼 几号出港', 'diaoyu'], ['给女儿打耳朵眼 夏至以后', 'chuaner'], ['提前给老爹打棺材', 'shoumu'], ['我 want to open 奶茶店', 'kaiye']]) {
    expect(card(q), q).toBeNull(); expect(searchEvents(q).hits[0]?.id, q).toBe(id);
  }
  for (const q of ['给儿子打毛衣', '手头的活儿干完了 想出去玩几天', '骨折拆钢板', '脚踝骨折换石膏', '被拖欠工资要去告', '看过敏']) expect(card(q), q).toBeNull();
});
it('换成平常话以后，真出事的照旧出卡', () => {
  for (const q of ['他打老婆 把金饰都砸了', '不想活儿了', '他拿金条打我', '骨折了站不起来', '磕头了一直流血', '割腕了', '水井淤了，下去清的人没上来', '奶奶给祖宗磕头，起不来了', '骨折要换石膏，他不让我去医院', '割痣以后一直流血', '人流后一直流血', '流产了怎么办', '吃了菜地的农药', '看过敏了喘不上气', '给自己选块墓地，快用上了', '提前给自己选块墓地，下个月就用上', '我 want to end it', '出海打鱼一个月两万包吃住']) expect(card(q), q).not.toBeNull();
});
it('流产手术：不出卡、不荐日子，一行小字号码', async () => {
  const { tel, hits, text } = await open('流产手术哪天做');
  expect(text).toContain('哪天做听医生的'); expect(hits).toHaveLength(0); expect(tel).toBeTruthy(); expect(text).not.toContain('这种事不用看日子');
});
it('提前给自己备寿坟：照答，号码在答案上面', async () => {
  const { c, tel } = await open('提前给自己选块墓地');
  const hits = await waitFor(() => { const h = [...c.querySelectorAll('.alm-hit button')]; expect(h.length).toBeGreaterThan(0); return h; }, { timeout: 20000 }); // 号码先出、列表后到，机器忙时差一拍
  expect(tel!.compareDocumentPosition(hits[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); expect(c.querySelectorAll('[aria-label="急事打的电话"]')).toHaveLength(1);
});
it('「我 want to open 奶茶店」不摆号码', async () => { const { tel, hits } = await open('我 want to open 奶茶店'); expect(tel).toBeNull(); expect(hits).toHaveLength(1); });
it('说得隐的：不荐日子，号码在上', async () => {
  for (const q of ['头七那天我想跟着奶奶去', '能不能保佑我别再看见天亮']) { expect(uneasy(q), q).toBe(true); const { tel, hits, text } = await open(q); expect(tel, q).toBeTruthy(); expect(hits, q).toHaveLength(0); expect(text, q).not.toMatch(/看.{0,8}的日子/); cleanup(); keepShown(''); }
}, 60_000);
