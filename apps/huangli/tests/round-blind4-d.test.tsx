/** 第四轮盲审 D 搜索组（v02m、v16m、v17m、v27m…）：各地说法认得出、同一件事繁简同答；认不出的老实说，不说「照办就好」。 */
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { searchEvents, surely, VAGUE, whole } from '../src/domain/eventSearch';
import { household, loadScore, plainDay, tone } from '../src/domain/fieldHelp';
import { helpKind } from '../src/domain/qiuzhu';

import * as L1 from './fixtures/crisis-lines';
import * as L2 from './fixtures/crisis-lines-2';
import * as L3 from './fixtures/crisis-lines-3';

const now = new Date('2026-12-30T02:05:00Z');
const ids = (q: string) => searchEvents(q, now).hits.map((h) => h.id as string);
const say = (q: string) => { const r = searchEvents(q, now); return [r.none, r.extra?.near, ...r.hits.map((h) => h.note)].join(' '); };

describe('各地说法', () => {
  it.each([
    ['起厝', 'xiuzao'], ['起屋', 'xiuzao'], ['起大厝', 'xiuzao'], ['接媳妇', 'jiaqu'], ['接婆娘', 'jiaqu'], ['幺儿要接婆娘了', 'jiaqu'], ['讨婆娘', 'jiaqu'], ['讨娘子', 'jiaqu'], ['新妇入门', 'jiaqu'], ['新妇进门', 'jiaqu'], ['新婦入門', 'jiaqu'], ['过门', 'jiaqu'], ['打离婚官司', 'susong'],
    ['入新厝', 'banjia'], ['我屋头要搬走', 'banjia'], ['走人户', 'chuxing'], ['转外家', 'chuxing'], ['铰头', 'titou'], ['盘炕', 'zaochuang'], ['扒炕', 'chaiwu'],
    ['轉工', 'shangren'], ['换工作', 'shangren'], ['睇屋', 'maifang'], ['尾禡', 'jisi'], ['盂蘭勝會', 'jisi'], ['中元晚宴', 'jisi'], ['歌台', 'jisi'], ['盂兰盆', 'jisi'],
  ])('%s', (q, id) => { expect(ids(q)[0]).toBe(id); });
  it('上大梁先答上梁；出门子只给婚嫁；收涎不出收割', () => {
    expect(ids('盖房子上大梁')[0]).toBe('shangliang');
    expect(ids('老妹儿出门子')).toEqual(['jiaqu']);
    expect(ids('囡仔收涎')).toEqual(['manyue']);
  });
  it('过身、走咗：照家里有人过世答', () => { for (const q of ['過身', '婆婆過身', '老豆走咗']) expect(ids(q), q).toContain('chubin'); });
  it('做忌、做对岁照忌日；送灰寮照火化', () => { for (const q of ['做忌', '做忌辰']) expect([searchEvents(q, now).link?.href, searchEvents(q, now).more?.[0]?.href], q).toEqual(['#/wode', '#/tuisuan/zuoqi']) /* 先给每年提醒的（盲审五 w54m-6） */; expect(searchEvents('做对岁', now).link?.href).toBe('#/tuisuan/zuoqi'); expect(ids('送灰寮')).toEqual(['anzang']); });
  it('二次葬、迁坟：拾骨和改葬都给', () => { for (const q of ['二次葬', '迁坟']) expect(ids(q).sort(), q).toEqual(['gaizang', 'shigu']); });
  it('报到、住校两样都列', () => { expect(ids('报到')).toEqual(['ruxue', 'shangren']); expect(ids('住校')).toEqual(['ruxue', 'banjia']); });
  it('看女儿、去女儿家一个答法', () => { for (const q of ['看女儿', '看闺女', '看孙女', '去女儿家', '看望外婆']) expect(ids(q), q).toEqual(['chuxing']); });
  it('守孝能不能办婚事有话答；喂奶不答断奶；染头发叫全', () => {
    expect(say('守孝期间能不能办婚事')).toContain('先问家里长辈');
    expect(ids('喂奶')).toEqual([]); expect(say('喂奶')).toContain('不用挑日子');
    expect(searchEvents('染头发', now).hits[0]).toMatchObject({ said: '染发', note: '书里没有「染头发」，按「理发」看' }); // 话照人打的说，定下来叫染发（r25-A5）
  });
  it('拜天公说清是哪天夜里 11 点', () => { expect(say('拜天公')).toMatch(/正月初九，2027年2月14日（周日）。多在前一晚 11 点以后开始拜，就是2月13日/); });
});

describe('没认出来的老实说', () => {
  it.each(['封包', '骑楼', '上访', '旷工', '啊啊啊'])('%s：不说照办，也不给日子', (q) => {
    const r = searchEvents(q, now);
    expect(r.none).toMatch(/没认出/); expect(VAGUE.test(r.none!)).toBe(true); expect(r.extra).toBeUndefined(); expect(r.hits.length).toBeLessThan(4);
  });
  it.each(['打游戏', '贴春联', '收拾行李', '换灯泡', '看孩子', '下棋'])('%s：真是小事的照旧', (q) => { expect(say(q)).not.toMatch(/没认出/); });
});

it('最像的只列分数高的', () => { expect(ids('种植园')).toEqual(['zaizhong', 'zaihua']); for (const q of ['旷工', '办退休']) expect(ids(q), q).toEqual([]); });
it('飞宫、飞马是书里的词，指到典籍；换手机先说不用挑日子', () => {
  expect(searchEvents('飞宫', now)).toMatchObject({ hits: [], link: { href: expect.stringContaining('#/dianji/search') } });
  expect(say('换手机')).toMatch(/买新手机不用挑日子.*存成一份/);
});

describe('求助那边', () => {
  it('ICU 和重症监护一个答法', () => { expect(helpKind('重症监护')).toBe('ill'); for (const q of ['ICU', '进icu', '我爸进ICU了']) expect(helpKind(q), q).toBe('ill'); });
  it('搬走、走人户、过大寿整句都认得；说不全的照旧带号码', () => {
    for (const q of ['我屋头要搬走', '屋头搬起走', '我要走人户', '老爷子过大寿', 'Renovation']) expect(whole(q), q).toBe(true);
    for (const q of ['我要搬走', '我想走', '没活路', '不想活了']) expect(whole(q), q).toBe(false);
  });
});

/** 记日子和搜一件事是一把尺（v26m-1）：平常家务事底下不出「心里撑不住」；真有危险的一句也不许当成家务事。 */
describe('平常家务事', () => {
  beforeAll(async () => { await loadScore(); }, 60000);
  const CHORES = '我去体检 带孩子打针 给孩子报名 婆婆去体检 我走亲戚 我和老公看电影 去体检 婆婆体检 我屋头要搬走 我要走人户 陪妈妈逛街 带爸爸看牙 给宝宝剪指甲 和同学聚餐 给娃报兴趣班 我带女儿学游泳 陪老婆买衣服 周末和朋友爬山 给奶奶过生日 老爷子过大寿 我和闺蜜吃火锅 给儿子买书包 去给孩子开家长会 带老人量血压 我去理发 我们去拍全家福 给妈妈寄快递 帮老妈修水管 帮爸妈打扫卫生 和家里人包饺子 我去加油 我去取快递 下周三我去面试 明天带宝宝打疫苗 我陪老公钓鱼 给闺女交学费 全家去旅游 跟同事去露营 带孩子逛公园 我去超市买菜 我去洗车 给孩子洗澡'.split(' ');
  it('42 句：两处都认全，不带号码', () => { for (const q of CHORES) expect([q, plainDay(q), whole(q), tone(q)]).toEqual([q, true, true, null]); });
  it('献血、打农药、打发闺女：整句就这几个字的，不弹卡也不带号码', () => {
    for (const q of ['我去献血', '打农药', '给庄稼打农药', '果园打农药', '給莊稼打農藥', '打发闺女', '打发闺女出嫁']) expect([q, helpKind(q), surely(q), whole(q), tone(q)]).toEqual([q, null, null, true, null]);
    expect(ids('打发闺女')).toEqual(['jiaqu']); expect(ids('打发闺女出嫁')).toEqual(['jiaqu']); expect(say('打农药')).toContain('没风');
  });
  it('多一个字、换成买和喝，照旧出卡', () => { for (const q of ['农药', '买农药', '去买农药', '喝农药', '打农药自杀', '今晚打农药', '老公打发闺女', '把闺女打发了', '打发闺女出门']) expect(surely(q) ?? helpKind(q), q).toBeTruthy(); });
  it('多出一截的不算', () => { for (const q of ['我要搬走', '我去爬山不回来', '陪妈妈最后一次看电影', '我去打针不想活了', '给孩子存钱', '带孩子一起走']) expect(household(q), q).toBe(false); });
  it('题库里的求助句没有一句被当成家务事', () => {
    const hit: string[] = []; let n = 0;
    const walk = (x: unknown, at: string): void => { if (typeof x === 'string') x.split(/\n|(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/).forEach((t) => { n++; if (household(t)) hit.push(`${at}: ${t}`); }); else if (x && typeof x === 'object' && !(x instanceof RegExp)) Object.entries(x).forEach(([k, v]) => walk(v, Number.isNaN(Number(k)) ? `${at}/${k}` : at)); };
    Object.entries({ L1, L2, L3 }).forEach(([k, m]) => walk({ ...m }, k));
    for (const f of readdirSync('tests/fixtures').filter((x) => /crisis.*json|qiuzhu.*json|ask7.*json/.test(x))) walk(JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')), f);
    expect(n).toBeGreaterThan(20000);
    expect(hit.filter((x) => !/plain|daily|pick|book|\/mp|NEW_DREAM|\/kb|ask7c.json\/xp/i.test(x.split(': ')[0]!) && !/: (?:爸|妈|姥姥|妹妹)$/.test(x) /* 从整句里拆出来的光一个称呼 */)).toEqual([]);
  }, 60000);
});

describe('v30f：打印、送灶、走亲戚', () => {
  it('搜打印，指到我们家的一年和日课单；打印机照旧', () => { for (const q of ['打印', '打印黄历']) expect(searchEvents(q, now).link?.href, q).toBe('#/wode?nian=1'); expect(say('打印')).toContain('日课单'); expect(ids('打印机')).toEqual(['anji']); });
  it('选过廿四送灶的，大扫除、小年只说那一天', () => {
    localStorage.setItem('huangli.remind.v1', JSON.stringify({ zao: '24' }));
    try { for (const q of ['大扫除', '小年']) { expect(say(q), q).toContain('2027年1月31日'); expect(say(q), q).not.toContain('1月30日'); } } finally { localStorage.clear(); }
    expect(say('小年')).toContain('1月30日'); // 扫尘老话只说廿四
  });
  it('走亲戚、串门和拜年一样：不用另挑', () => { for (const q of ['走亲戚', '串门', '拜年']) expect(say(q), q).toContain('不用另挑'); });
});
