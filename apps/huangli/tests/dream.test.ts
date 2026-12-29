/**
 * 解梦：从《解梦大全》整理稿取出象征条目，按描述匹配；释义里不带编者按语与内部字样。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { dreamIndex } from '../server/knowledge';
import { readFileSync } from 'node:fs';
import { TONGYI, approxOf, isTaiDream, matchDream, notChinese, readable } from '../src/domain/dream';
import { toJian, ziLib } from '../src/domain/qiming';

const files = { list: async () => [], read: (p: string) => readFile(path.join(path.resolve('../../docs'), p), 'utf8') };

describe('解梦', () => {
  it('取出九百多个象征，绝大多数带类别', async () => {
    const all = await dreamIndex(files, {});
    expect(all.length).toBeGreaterThan(900);
    expect(all.filter((d) => d.theme).length).toBeGreaterThan(880);
  });
  it('2026-12-18：每个象征都用改好的白话整句，不留速记、半截句和重复句', async () => {
    const all = await dreamIndex(files, {});
    const shuo: Record<string, string> = JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B086-shuo.json'), 'utf8')).shuo;
    expect(all.filter((d) => d.text !== shuo[d.name]).map((d) => d.name)).toEqual([]);
    const bad = all.filter((d) => {
      const s = d.text.split(/(?<=。)/);
      return !d.text.endsWith('。') || /[=＝→/]|——|…|[；，、]。|梦者|积极面|消极面/.test(d.text) || new Set(s).size < s.length || readable(d.text) !== d.text;
    });
    expect(bad.map((d) => `${d.name}：${d.text}`)).toEqual([]);
  });
  it('象征表里没有页码、封底这类整理稿记号', async () => {
    const all = await dreamIndex(files, {});
    expect(all.filter((d) => /^[pP]\d|封底|封面|第.条/.test(d.name)).map((d) => d.name)).toEqual([]);
  });
  it('描述里出现的象征都找得到，长名优先', async () => {
    const all = await dreamIndex(files, {});
    const names = matchDream(all, '我梦见一条蛇在水里，后来坐船过河，牙齿掉了').map((d) => d.name);
    // 第五轮 I-44：「牙齿脱落」「牙齿」只列长的那条
    expect(names).toEqual(expect.arrayContaining(['蛇', '水', '船', '河', '牙齿脱落']));
    expect(names).not.toContain('牙齿');
    expect(names.indexOf('牙齿脱落')).toBeLessThan(names.indexOf('蛇'));
  });
  it('第五轮 I-06、I-49：高铁、一直、店、客人不拆错字', async () => {
    const all = await dreamIndex(files, {});
    const hit = (q: string) => matchDream(all, q).map((d) => d.name);
    expect(hit('梦见坐高铁赶不上车')).not.toContain('高');
    expect(hit('梦见坐高铁赶不上车')).toContain('火车');
    expect(hit('梦见面试，面试官一直问我问题')).not.toContain('直');
    expect(hit('梦见店里来了很多客人')).toEqual(expect.arrayContaining(['杂货店', '访客']));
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
    const bad = all.filter((d) => /【|注意：|整理(?!事情)|对照|[A-Za-z]{4,}/.test(d.text)).map((d) => `${d.name}：${d.text}`);
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('长词先认，不拆出单字条目（第二轮试用：「手机」认成「手」，「死去的老母亲」拆出「死」）', async () => {
    const all = await dreamIndex(files, {});
    const hit = (q: string) => matchDream(all, q).map((d) => d.name);
    expect(hit('梦见手机掉了')).toEqual(['电话']);
    expect(hit('夢見手機')).toEqual(['电话']);
    expect(hit('梦见死去的老母亲')).toEqual(['母亲']);
    expect(hit('梦见前任')).toContain('情人');
    expect(hit('梦见红包')).toEqual(expect.arrayContaining(['钱', '礼物']));
    expect(hit('梦见穿新鞋')).toContain('鞋子');
    expect(hit('梦见孩子哭')).toEqual(expect.arrayContaining(['孩子', '眼泪']));
  });
  it('释义读得通：不留「所以」残句，括号、书名号、引号成对', async () => {
    const all = await dreamIndex(files, {});
    const texts = all.map((d) => `${d.name}：${readable(d.text)}`);
    expect(all.filter((d) => readable(d.text).includes('所以') && !d.text.includes('所以')).map((d) => d.name)).toEqual([]);
    const n = (t: string, re: RegExp) => (t.match(re) ?? []).length;
    expect(texts.filter((t) => n(t, /[（(]/g) !== n(t, /[）)]/g) || n(t, /「/g) !== n(t, /」/g) || n(t, /《/g) !== n(t, /》/g))).toEqual([]);
    expect(readable('早期基督徒以鱼为标志→耶稣')).toBe('早期基督徒以鱼为标志，引申为耶稣');
    expect(readable('暴毙=愤怒；基督教=邪恶、诱惑')).toBe('暴毙代表愤怒；基督教认为是邪恶、诱惑');
    expect(texts.find((t) => t.startsWith('鱼：'))).toContain('早期基督徒以鱼作为耶稣的标志');
  });
  it('第三轮试用：不露译者注、整理者按语，修翻译腔（n5 n1 m4）', async () => {
    const all = await dreamIndex(files, {});
    const texts = all.map((d) => `${d.name}：${readable(d.text)}`);
    expect(texts.filter((t) => /译者|译文|本书仅|核实/.test(t))).toEqual([]);
    const say = (n: string) => texts.find((t) => t.startsWith(`${n}：`))!;
    expect(say('数字')).toContain('也会联想到「朝三暮四」「三心二意」这类说法'); // 第四轮 I-48：残句补成整句
    expect(say('电话')).toContain('不理会潜意识传来的信息');
    expect(say('鼓')).toContain('进取心');
    expect(say('水')).toContain('弗洛伊德认为与性有关');
    expect(say('陌生人')).not.toContain('——');
  });
  it('第三轮试用：表白、婚纱、粤语、横财；「最近」「发梦」不拆字；英文提示', async () => {
    const all = await dreamIndex(files, {});
    const hit = (q: string) => matchDream(all, q).map((d) => d.name);
    expect(hit('梦见向喜欢的人表白')).toContain('情人');
    expect(hit('梦见穿婚纱')).toContain('婚礼');
    expect(hit('发梦生仔')).toEqual(expect.arrayContaining(['生产', '婴儿']));
    expect(hit('发梦生仔')).not.toContain('头发');
    expect(hit('梦见搬屋')).toContain('房子');
    expect(hit('中了万字票')).toContain('钱');
    expect(hit('发了横财')).toContain('财宝');
    expect(hit('最近老梦见考试迟到')).toEqual(['迟到', '考试']);
    // 第四轮：被人追、怀孕类先给「怀孕」条、前任借「情人」条并标明
    expect(hit('梦见被人追')).toContain('追逐');
    expect(hit('梦见自己生孩子')[0]).toBe('怀孕');
    expect(approxOf('前任来找我复合').map(([, v]) => v)).toContain('情人');
    expect(isTaiDream('梦到怀孕')).toBe(true);
    expect(notChinese('I dreamed of a snake')).toBe(true);
    expect(notChinese('梦见snake')).toBe(false);
  });
});
