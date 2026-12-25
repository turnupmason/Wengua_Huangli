import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import QimingTool from '../src/ui/dianji/tools/QimingTool';
import SuyaoTool from '../src/ui/dianji/tools/SuyaoTool';

afterEach(cleanup);
describe('第十一轮 r38-2：宿曜分享链接带上那句结果', () => {
  const open = (hash: string) => { location.hash = hash; render(<SuyaoTool />); };
  it('朋友打开先看到结果，排在表单前面，不算次数', () => {
    open(`#/tuisuan/suyao?from=1&xiu=${encodeURIComponent('轸')}`);
    const card = screen.getByText((_, e) => e?.className === 'dj-ans-head' && /^朋友的本命宿是轸宿/.test(e.textContent!));
    expect(card.compareDocumentPosition(screen.getByRole('button', { name: '看本命宿' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/今天免费的|已用/);
  });
  it('地址里乱写的宿名、没有 from=1 的不显示', () => {
    open('#/tuisuan/suyao?from=1&xiu=恭喜发财');
    expect(screen.queryByText(/朋友的本命宿/)).toBeNull();
    cleanup();
    open(`#/tuisuan/suyao?xiu=${encodeURIComponent('轸')}`);
    expect(screen.queryByText(/朋友的本命宿/)).toBeNull();
  });
});

describe('第三十三批 7.11：起名发出去，朋友点开有一句话', () => {
  it('从分享来的才说；链接里不带名字和生日', async () => {
    location.hash = '#/tuisuan/qiming?from=1'; render(<QimingTool />);
    expect((await screen.findByRole('note')).textContent).toBe('朋友在这里给孩子起了名，你也可以试一个。');
    cleanup();
    location.hash = '#/tuisuan/qiming'; render(<QimingTool />);
    expect(screen.queryByText(/朋友在这里/)).toBeNull();
    expect([...readFileSync('src/ui/dianji/tools/QimingTool.tsx', 'utf8').matchAll(/#\/tuisuan\/qiming[^`]*/g)].map((m) => m[0])).toEqual(['#/tuisuan/qiming?from=1']);
  });
});
