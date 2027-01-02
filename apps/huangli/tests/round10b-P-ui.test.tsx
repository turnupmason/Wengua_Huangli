/** @vitest-environment jsdom
 * 第十轮复测 P 组（选日子）：要在页面上核的。 */
import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { answerMember } from '../server/almanac';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { DayDetail } from '../src/ui/DayDetail';

vi.mock('../src/services/api', async (orig) => ({ ...(await orig() as object), fetchBasis: async (date: string, event?: string, couple?: object, zhu?: object) => answerMember({ kind: 'basis', date, event, couple, zhu } as never).body }));
afterEach(cleanup);

describe('v10-N3：「N 部书里」和下面列出的本数一致', () => {
  // 1.43.0 换例：3 月 18 日「天和」不再算一票，好多事只有一部书说到、不报总数；换 3 月 2 日「地宁」（几乎每件都有宜有忌）
  it('全部事项各一天', async () => {
    for (const { id } of EVENT_LIST) {
      const couple = id === 'jiaqu' ? { bride: '丑', groom: '亥' } : undefined;
      const r = render(<DayDetail date="2027-03-02" event={id} couple={couple as never} member judged={null as never} checking={false} owners={{} as never} />);
      await waitFor(() => expect(r.container.querySelector('.alm-books'), id).toBeTruthy(), { timeout: 5000 });
      // 第三十三批：折叠标题只写「每部书怎么说」，几部宜、几部忌挪到上面结论里
      const sum = r.container.querySelector('.alm-basis')!.textContent!.replace(r.container.querySelector('.alm-duizhao')!.textContent!, '');
      // 第十一轮 r34-6：没有一部说忌的，开头改说「N 部书说可以」「几部书都没提到」，不再报总数
      if (/没有说忌的|都没提到|说到的 \d+ 部古书都说/.test(sum)) { cleanup(); continue; }
      const said = Number(/(\d+) 部书里/.exec(sum)?.[1]);
      const names = new Set([...r.container.querySelectorAll('.alm-books > li')].flatMap((li) => (/没说到/.test(li.querySelector('.alm-tag')?.textContent ?? '') ? li.querySelector('.alm-row-head')!.textContent! : li.textContent!).match(/《[^》]+》/g)?.slice(0, /没说到/.test(li.querySelector('.alm-tag')?.textContent ?? '') ? 99 : 1) ?? [])); // 第十一轮 r02-8：没提到这件事的几部合成一行，一行数几部
      expect(names.size, `${id} ${sum}`).toBe(said);
      cleanup();
    }
  }, 120000);
});
