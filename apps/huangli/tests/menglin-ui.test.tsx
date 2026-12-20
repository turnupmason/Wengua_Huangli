// 解梦页上《梦林玄解》的「准不准」自查与化解法（用真实生成的 docs/sources/data/B102-menglin-jiemeng.json）
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';

describe('解梦 ·《梦林玄解》', () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      const url = decodeURIComponent(String(u));
      const data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
      if (data) return Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]), 'utf8') });
      if (url.includes('/api/knowledge/dream')) return Response.json({ symbols: [] });
      return new Response('{}', { status: 403 });
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('勾选情形后照书里的说法给结论，并附原文出处', async () => {
    render(<Tools id="jiemeng" />);
    fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: '梦见天黑了，房子塌了' } });
    fireEvent.click(screen.getByRole('button', { name: '解梦' }));
    await screen.findByText(whole('这个梦准不准：照书里的说法自己查'), undefined, { timeout: 8000 });
    expect(screen.getByText(whole(/做了不好的梦，书里怎么化解/))).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/白天打盹/));
    expect(screen.getByText(whole(/可以照书上的条目去看/))).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/醒来只记得一半/));
    expect(screen.getByText(whole(/属于「不占」的一类/))).toBeTruthy();
    expect(screen.getByText(whole(/「梦有终始而觉佚其半者不占」/))).toBeTruthy();
  });
});
