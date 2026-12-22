/** 第十一轮 D 组：小六壬、解梦页面上的样子。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Tools from '../src/ui/dianji/Tools';
import { whole } from './whole';

const DOCS = resolve(__dirname, '../../../docs');
const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });
beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    const url = decodeURIComponent(String(u));
    if (url.includes('/api/knowledge/dream')) return json({ symbols: [] });
    const m = /\/api\/knowledge\/data\?p=(.+)$/.exec(url);
    return m ? json({ path: m[1], text: readFileSync(resolve(DOCS, m[1]), 'utf8') }) : new Response('{}', { status: 404 });
  }));
});
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });
const dream = (t: string) => {
  render(<Tools id="jiemeng" trial />);
  fireEvent.change(screen.getByPlaceholderText('梦见……'), { target: { value: t } });
  fireEvent.click(screen.getByRole('button', { name: '解梦' }));
};

describe('人命、看病的事（r28-1）', () => {
  it.each(['孩子发烧要不要去医院', '活着没意思，想死', '老公又打我怎么办', '要不要借网贷炒股'])('小六壬问「%s」：不起课、不扣次数、不记占问、没有分享', async (q) => {
    render(<Tools id="xiaoliuren" trial />);
    fireEvent.change(screen.getByPlaceholderText(/面试能不能过/), { target: { value: q } });
    fireEvent.click(screen.getByRole('button', { name: '起一课' }));
    await screen.findByRole('alert');
    const t = document.querySelector('.dj-result')!.textContent!;
    expect(t).not.toMatch(/大安|留连|速喜|赤口|小吉|空亡|吉凶一览/);
    expect(screen.queryByRole('button', { name: '分享图片' })).toBeNull();
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
    expect(localStorage.getItem('huangli.asks')).toBeNull();
  });
  it('解梦：写自己的念头，只给求助办法', async () => {
    dream('活着没意思，想死');
    await screen.findByText(whole(/别一个人扛着/));
    expect(document.querySelector('.dj-ans')).toBeNull();
    expect(localStorage.getItem('huangli.toolTrial')).toBeNull();
  });
  it('解梦：梦见跳楼，照常给一段温和的话，下面附求助办法，不摆老书、不出分享', async () => {
    dream('梦见有人跳楼');
    await screen.findByText(whole(/不是预告/), undefined, { timeout: 15000 });
    expect(document.querySelector('.dj-ans')).not.toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/别一个人扛着/);
    expect(screen.queryByText(whole(/老书的原话/))).toBeNull();
    expect(screen.queryByRole('button', { name: '分享图片' })).toBeNull();
  }, 30000);
});
