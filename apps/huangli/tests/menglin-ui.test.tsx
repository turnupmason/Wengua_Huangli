// 解梦页上《梦林玄解》的「准不准」自查与化解法（用真实生成的 docs/sources/data/B102-menglin-jiemeng.json）
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';
import { menglinRes } from './menglinStub';

describe('解梦 ·《梦林玄解》', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const ml = menglinRes(url);
      if (ml) return ml;
      const data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (data) return Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') });
      if (url.includes('/api/knowledge/dream')) return Response.json({ symbols: [] });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('填梦之前先自查：勾了书里说不占的就不解，取消勾选照常解', async () => {
    render(<Tools id="jiemeng" />);
    const half = await screen.findByLabelText(/醒来只记得一半/, undefined, { timeout: 8000 });
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '梦见天黑了，房子塌了' } });
    fireEvent.click(screen.getByLabelText(/白天打盹/));
    expect(screen.getByText(whole(/可以照书上的条目去看/))).toBeTruthy();
    fireEvent.click(half);
    expect(screen.getByText(whole(/属于「不占」的一类/))).toBeTruthy();
    expect(screen.getByText(whole(/「梦有终始而觉佚其半者不占」/))).toBeTruthy();
    expect(screen.getByText(whole(/这个梦不用再解了/))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await new Promise((r) => setTimeout(r, 300));
    expect(screen.queryByText('解梦结果已列出')).toBeNull();
    expect(screen.queryByText(whole(/做了不好的梦，心里不安怎么办/))).toBeNull();
    fireEvent.click(half);
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await screen.findByText(whole(/做了不好的梦，心里不安怎么办/), undefined, { timeout: 8000 });
    expect(screen.getByText(whole('哪些梦准、哪些不必当真：书里的原话'))).toBeTruthy();
  });
});
