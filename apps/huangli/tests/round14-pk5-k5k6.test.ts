/**
 * fix14 pk5：K5 解梦整词匹配（第七轮 x6 k4 x20 x12 x10 k9）；K6 搜索对上事项（第七轮 x18 x20）。
 */
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dreamIndex, suggestCandidates } from '../server/knowledge';
import { dreamSummary, matchDream, matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { searchEvents } from '../src/domain/eventSearch';
import { searchNotes } from '../src/domain/dianji';

const files = { list: async () => [], read: (p: string) => readFile(path.join(path.resolve('../../docs'), p), 'utf8') };
const zgAll = (JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B097-zhougong.json'), 'utf8')) as { entries: ZhougongEntry[] }).entries;
const zg = (q: string) => matchZhougong(zgAll, q).map((e) => e.ju);

describe('K5 解梦整词匹配', () => {
  it('x6：「车头撞坏了」不拆出头（不配馒头、砍头、头白）', async () => {
    const q = '梦见开车撞墙，车头撞坏了，我没受伤';
    expect(zg(q).filter((j) => /头/.test(j))).toEqual([]);
    // 第八轮 P4（x6-T1）：撞墙的车（出事的车）不配书里「车行百事顺和」「戴官登车」这类吉句（原断言「车的句子还在」按此改）
    expect(zg(q).filter((j) => /车/.test(j))).toEqual([]);
    const west = matchDream(await dreamIndex(files, {}), q).map((d) => d.name);
    expect(west).not.toContain('头');
    expect(west).toContain('车');
  });
  it('k4：地名「新加坡」不拆出坡', async () => {
    const q = '梦见坐飞机去新加坡，飞机上掉了牙，还看到一条蛇在水里游';
    expect(zg(q).filter((j) => /坡/.test(j))).toEqual([]);
    expect(matchDream(await dreamIndex(files, {}), q).map((d) => d.name)).not.toContain('坡');
    expect(dreamSummary(matchZhougong(zgAll, q), [], q)).not.toContain('坡');
    // 真山照对：梦见爬山仍对「山」
    expect(zg('梦见爬山').some((j) => j.includes('山'))).toBe(true);
  });
  it('x20：「汤圆」（繁体湯圓）不拆成圆', async () => {
    const all = await dreamIndex(files, {});
    for (const q of ['梦见过世的奶奶回来，还给我一碗汤圆', '夢見過世的奶奶回來，還給我一碗湯圓']) expect(matchDream(all, q).map((d) => d.name)).not.toContain('圆');
    expect(zg('梦见过世的奶奶回来，还给我一碗汤圆')).toContain('见先亡尊长大吉');
  });
  it('火车站迷路不匹配明火和丢东西，另有起火或遗失时仍匹配', async () => {
    const all = await dreamIndex(files, {});
    const q = '梦见我抱着女儿在火车站迷路，怎么也找不到回家的车，心里很着急。';
    expect(zg(q).filter((j) => /火/.test(j))).toEqual([]);
    const names = matchDream(all, q).map((d) => d.name);
    expect(names).toContain('火车');
    expect(names).not.toContain('丢东西');
    expect(matchDream(all, '梦见火车站丢了钱包').map((d) => d.name)).toContain('丢东西');
    expect(zg('梦见火车站起火了').some((j) => j.includes('火'))).toBe(true);
  });
  it('x12：「车子熄火了」不配火焰、执火', async () => {
    const q = '梦见开车考试，车子熄火了';
    expect(zg(q).filter((j) => /火/.test(j))).toEqual([]);
    expect(matchDream(await dreamIndex(files, {}), q).map((d) => d.name)).not.toContain('火');
  });
  it('x10：「天花板漏水」不配喝水、水蛭；「水」也不再配水蛭', () => {
    expect(zg('梦见天花板漏水')).toEqual([]);
    expect(dreamSummary(matchZhougong(zgAll, '梦见天花板漏水'), ['水'], '梦见天花板漏水')).toMatch(/^《周公解梦》里没有直接对上的句子/);
    expect(zg('梦见在水里游')).not.toContain('水蛭主女人失财');
    expect(zg('梦见水蛭')).toContain('水蛭主女人失财');
  });
  it('k9：复合梦每种景象至少留一句，总评按实际对上的说', () => {
    const q = '梦见工作室的电脑起火，后来下大雨把火浇灭了，我掉了一颗牙';
    const z = matchZhougong(zgAll, q);
    const ju = z.map((e) => e.ju);
    expect(ju.some((j) => /齿/.test(j))).toBe(true);
    expect(ju.some((j) => /火/.test(j))).toBe(true);
    expect(ju.some((j) => /雨/.test(j))).toBe(true);
    const s = dreamSummary(z, [], q);
    expect(s).not.toContain('只对上梦里的「牙」，'); // 不再说只对上牙
    // 只对上一部分时，列出的是全部对上的景象
    const q2 = '梦见下大雨，我掉了一颗牙，还看见一面墙';
    expect(dreamSummary(matchZhougong(zgAll, q2), [], q2)).toContain('只对上梦里的「大雨」「牙」');
    // 单说电脑起火：照旧对上火的句子
    expect(zg('梦见电脑起火').some((j) => /火/.test(j))).toBe(true);
  });
});

describe('K6 搜索对上事项', () => {
  const ids = (q: string) => searchEvents(q).hits.map((h) => h.id);
  it('x18：出差、见客户、谈生意都带上外出经商，并说清看哪件', () => {
    for (const q of ['出差', '见客户', '谈生意', '跑业务', '展会']) {
      expect(ids(q)).toEqual(expect.arrayContaining(['chuxing', 'xingfan']));
      expect(searchEvents(q).hits[0].note).toContain('外出经商');
    }
    expect(ids('旅游')).not.toContain('xingfan');
  });
  it('x18：三娘煞、赤狗日给民间俗忌的说明，不说「古书里没有对得上的事」', () => {
    const s = searchEvents('三娘煞');
    expect(s.hits.map((h) => h.id)).toEqual(['jiaqu', 'dinghun']); // D-0024 第 17 点：纳采（订婚定亲）也提醒
    expect(s.hits[0].note).toContain('初三、初七、十三、十八、廿二、廿七');
    const c = searchEvents('赤狗日');
    expect(c.none).toContain('正月初三');
    expect(c.none).not.toContain('不硬猜');
  });
  it('x20：合爐、培墓、封釘、點光明燈、告別式都有去处；入殓、封钉 1.28.0 起到「入殓」入口（D-0024 第 3 点）', () => {
    expect(ids('合爐')).toEqual(['jisi', 'chuhuo']);
    expect(ids('培墓')).toEqual(['saomu', 'gaizang']);
    expect(ids('封釘')).toEqual(['rulian']);
    expect(ids('點光明燈')).toEqual(['qifu']);
    expect(ids('告別式')).toEqual(['anzang', 'chubin']);
    for (const q of ['合爐', '培墓', '封釘', '點光明燈', '入殓']) expect(searchEvents(q).none).toBeUndefined();
    expect(ids('入殓')).toEqual(['rulian']);
    expect(searchEvents('入殓').hits[0].note ?? '').not.toContain('都看「安葬」');
  });
  it('x18：典籍搜「三娘煞」给说明，不截成「三娘」引到不相干的句子', () => {
    expect(searchNotes('三娘煞')[0]).toContain('民间婚嫁俗忌');
    expect(suggestCandidates(['三娘煞'])).not.toContain('三娘');
    expect(suggestCandidates(['正月开市'])).toContain('正月 开市'); // 别的词照旧截短
  });
});
