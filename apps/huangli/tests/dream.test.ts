/**
 * 解梦：从《解梦大全》整理稿取出象征条目，按描述匹配；释义里不带编者按语与内部字样。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { dreamIndex } from '../server/knowledge';
import { readFileSync } from 'node:fs';
import { TONGYI, matchDream } from '../src/domain/dream';
import { toJian, ziLib } from '../src/domain/qiming';

const files = { list: async () => [], read: (p: string) => readFile(path.join(path.resolve('../../docs'), p), 'utf8') };

describe('解梦', () => {
  it('取出九百多个象征，绝大多数带类别', async () => {
    const all = await dreamIndex(files, {});
    expect(all.length).toBeGreaterThan(900);
    expect(all.filter((d) => d.theme).length).toBeGreaterThan(880);
  });
  it('象征表里没有页码、封底这类整理稿记号', async () => {
    const all = await dreamIndex(files, {});
    expect(all.filter((d) => /^[pP]\d|封底|封面/.test(d.name)).map((d) => d.name)).toEqual([]);
  });
  it('描述里出现的象征都找得到，长名优先', async () => {
    const all = await dreamIndex(files, {});
    const names = matchDream(all, '我梦见一条蛇在水里，后来坐船过河，牙齿掉了').map((d) => d.name);
    expect(names).toEqual(expect.arrayContaining(['蛇', '水', '船', '河', '牙齿']));
    expect(names.indexOf('牙齿')).toBeLessThan(names.indexOf('蛇'));
  });
  it('常见说法与繁体也找得到：同义词表指向的条目都在书里', async () => {
    const all = await dreamIndex(files, {});
    const names = new Set(all.map((d) => d.name));
    expect(Object.values(TONGYI).flatMap((v) => v.split(' ')).filter((n) => !names.has(n))).toEqual([]);
    const hit = (q: string) => matchDream(all, q).map((d) => d.name);
    expect(hit('梦见掉牙')).toContain('牙齿脱落');
    expect(hit('我梦见自己飞起来了')).toContain('飞行');
    expect(hit('梦见开店')).toContain('市场');
    expect(hit('梦见考试不及格')).toEqual(expect.arrayContaining(['考试', '失败']));
    expect(hit('梦到蛇')).toContain('蛇');
    const lib = ziLib(JSON.parse(readFileSync(path.resolve('../../docs/sources/data/qiming-zi.json'), 'utf8')));
    expect(toJian(lib, '夢見牙齒掉了，還有一條蛇')).toBe('梦见牙齿掉了，还有一条蛇');
    expect(hit(toJian(lib, '夢見牙齒掉了'))).toContain('牙齿脱落');
  });
  it('释义不带编者按语、内部字样与英文', async () => {
    const all = await dreamIndex(files, {});
    const bad = all.filter((d) => /【|注意：|整理|对照|[A-Za-z]{4,}/.test(d.text)).map((d) => `${d.name}：${d.text}`);
    expect(bad.slice(0, 5)).toEqual([]);
  });
});
