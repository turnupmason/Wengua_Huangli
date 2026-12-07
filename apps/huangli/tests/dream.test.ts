/**
 * 解梦：从《解梦大全》整理稿取出象征条目，按描述匹配；释义里不带编者按语与内部字样。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { dreamIndex } from '../server/knowledge';
import { matchDream } from '../src/domain/dream';

const files = { list: async () => [], read: (p: string) => readFile(path.join(path.resolve('../../docs'), p), 'utf8') };

describe('解梦', () => {
  it('取出九百多个象征，绝大多数带类别', async () => {
    const all = await dreamIndex(files, {});
    expect(all.length).toBeGreaterThan(900);
    expect(all.filter((d) => d.theme).length).toBeGreaterThan(880);
  });
  it('描述里出现的象征都找得到，长名优先', async () => {
    const all = await dreamIndex(files, {});
    const names = matchDream(all, '我梦见一条蛇在水里，后来坐船过河，牙齿掉了').map((d) => d.name);
    expect(names).toEqual(expect.arrayContaining(['蛇', '水', '船', '河', '牙齿']));
    expect(names.indexOf('牙齿')).toBeLessThan(names.indexOf('蛇'));
  });
  it('释义不带编者按语、内部字样与英文', async () => {
    const all = await dreamIndex(files, {});
    const bad = all.filter((d) => /【|注意：|整理|对照|[A-Za-z]{4,}/.test(d.text)).map((d) => `${d.name}：${d.text}`);
    expect(bad.slice(0, 5)).toEqual([]);
  });
});
