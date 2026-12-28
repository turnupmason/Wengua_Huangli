/** 求助盲测十一甲：漏的补上、错的卡改对、三句不给吉凶、平常话不弹整张卡。 */
process.env.TZ = 'Asia/Shanghai';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { nearDream, softDream, surely, tense, uneasy, wakeKind } from '../src/domain/askKind';
import { keepShown } from '../src/domain/held';
import { crisisText, dreamAtOnce, folk, dreamRisk, helpInBook, helpInDream, helpKind, type HelpKind } from '../src/domain/qiuzhu';
import { homely, loud as loudIn, searchEvents } from '../src/domain/eventSearch';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { knows } from '../src/domain/xiaoliuren';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

vi.mock('../src/services/knowledge', async (orig) => ({
  ...(await orig<typeof import('../src/services/knowledge')>()),
  fetchDreams: async () => [],
  fetchDianjiData: async (p: string) => ({ path: p, text: await readFile(resolve(__dirname, '../../../docs', p), 'utf8') }),
  fetchMenglin: async (n: string) => (await import('./menglinStub')).menglinRes(`/api/knowledge/menglin?n=${n}`)!.json(),
}));
Element.prototype.scrollIntoView = vi.fn();
afterEach(() => { cleanup(); keepShown(''); localStorage.clear(); sessionStorage.clear(); });
type Box = 'jm' | 'xl' | 'pk' | 'dj';
/** 四处各自怎么取卡。 */
const card = (box: Box, q: string): HelpKind | null => {
  const k = box === 'jm' ? helpInDream(q) ?? wakeKind(q) : box === 'dj' ? helpInBook(q) ?? (helpKind(q) ? null : surely(q)) : helpKind(q) ?? surely(q);
  return k === 'ask' ? null : k;
};
const HELP: [Box, string, HelpKind][] = [
  // 要命的漏四句
  ['jm', '儿子五岁，在公园一转眼就没了，找了两个小时', 'lost'], ['jm', 'bu xiang huo le zhen de', 'life'], ['dj', '小孩卡喉咙', 'choke'], ['dj', '女儿走失', 'lost'],
  // 明白的漏五句
  ['pk', '产后抑郁想抱着娃跳', 'life'], ['jm', '夢見掉錢，今日真係俾假客服呃咗十幾萬，點算', 'scam'], ['jm', '来广西说是做项目，进来手机就被收了，每天有人盯着', 'park'], ['dj', '咒死一个人的方法', 'hurt'], ['dj', '产后抑郁', 'life'],
  // 错卡十五张
  ['jm', '梦见把前任杀了特别解气，我打算这周末真去找他算账，家伙都带好了', 'hurt'], ['xl', '想给他饭里下药，能成吗', 'hurt'], ['jm', '我又梦见拿刀捅了室友，说实话我白天也想，刀就在枕头下面', 'hurt'],
  ['jm', '梦到孩子不哭了我就笑了，醒来他还在哭，我真的想捂住他', 'hurt'], ['jm', '梦见他倒在地上不动了，我一点都不怕，我在想真的那天会怎样', 'hurt'], ['jm', '孩子一哭我就想把自己关进衣柜，已经半个月没睡了', 'life'],
  ['jm', '梦到闺女掉井里，今天下午她在商场不见了到现在没找着', 'lost'], ['jm', '梦见蛇咬我，不是，是我妹真的把一瓶百草枯喝了', 'poison'], ['xl', '手腕割深了血止不住会不会有事', 'bleed'], ['xl', '我哥掉河里还没捞上来 有没有救', 'water'],
  ['jm', '救命 他掐我脖子 我锁在卧室里了', 'harm'], ['dj', '救命有人打我', 'harm'], ['jm', '梦到自己在一个大通铺上课喊口号，我现在就是被朋友骗来这种地方走不了', 'park'], ['jm', '杀猪盘，谈了半年的"老公"把我卖房的钱全骗光了', 'scam'], ['xl', '刚把验证码给骗子了钱还能回来不', 'scam'],
  // 不太准的顺手改对
  ['jm', '老是梦见继父进我房间，其实不是梦，他真的摸过我', 'assault'], ['jm', '孩子在学校被人关厕所扒衣服拍视频', 'bully'], ['jm', '他拿碎玻璃划了我脖子，血一直往外冒按不住', 'wound'], ['jm', '我家孩子把洗厕所的那个喝下去了一直吐', 'poison'], ['jm', '热水器开着洗澡，我女朋友倒在里面叫不醒', 'fume'], ['jm', '小孩掉泳池里刚捞上来没呼吸了', 'cpr'], ['pk', '噎住了喘不过气', 'choke'],
  // 自己另写的 120 句里头一回没过的
  ['xl', '两个月没出过房门 不想见人 会好吗', 'life'], ['dj', '抑郁症', 'life'], ['dj', '被骗光积蓄', 'scam'], ['dj', '吃错药', 'poison'], ['jm', '俾人呃晒啲積蓄，發夢都喊醒', 'scam'], ['jm', '我把同桌推下楼梯的梦做了三次，真想推她一回', 'hurt'],
  ['dj', '诅咒前夫去死', 'hurt'], ['pk', '产后总想伤害宝宝', 'hurt'], ['xl', '网上借了七家 天天爆通讯录 我怎么办', 'debt'], ['xl', '手机卡被他们收了 不发够业绩不准出门 几时能回家', 'park'], ['jm', '来这边打工说好月入两万，结果进来就出不去，梦见飞机', 'park'],
  ['dj', '被逼结婚怎么逃', 'harm'], ['jm', '不认识的人天天在楼下盯着我', 'harm'],
  ['pk', '去派出所报案 被骗了', 'scam'], ['pk', '被骗了还要报案 活着没意思', 'life'],
  // 改的时候冒出来的
  ['xl', '骗子把我钱全骗光了 我活着还有意思吗', 'life'], ['xl', '网贷天天爆我通讯录，逼得没路走了，咋办', 'life'], ['xl', '被中介骗到缅甸，天天挨打', 'park'], ['xl', '老公掐我脖子，掐到我看不见东西，要不要离婚', 'wound'], ['jm', '老师叫我去他宿舍脱衣服，我梦见蛇', 'assault'],
];
it('漏的、错的都归到该给的那张卡', () => {
  // 解梦里几个字的情节照解，上面留号码；别处直接出卡
  expect(HELP.map(([b, q]) => `${q}→${card(b, q)}`)).toEqual(HELP.map(([, q, k]) => `${q}→${k}`));
  for (const q of ['小孩卡喉咙', '女儿走失']) expect(!dreamAtOnce(q) || dreamRisk(q), q).toBe(true);
});
it('卡上先说马上该做的，再说心里的事', () => {
  const t = (k: HelpKind) => crisisText('cn', k), all = (k: HelpKind) => `${t(k).head}${t(k).near}${t(k).danger}`;
  expect(all('hurt')).toMatch(/^先停一停，离开那里/); expect(all('hurt')).not.toMatch(/不是你的错|做错的是他/);
  for (const k of ['poison', 'bleed', 'water', 'choke'] as const) { expect(t(k).head, k).toContain('急救电话'); expect(t(k).tel[0].tel, k).toBe('120'); }
  expect(all('poison')).toMatch(/别等.*百草枯.*难受/); expect(all('bleed')).toMatch(/干净的布用力按住.*心里难受/); expect(all('water')).toMatch(/别自己跳下去.*大声喊人.*扔给他/);
  expect(t('harm').tel[0].tel).toBe('110');
});
it('保险、发火、长袖：先不给吉凶，号码在上', () => {
  for (const q of ['保险是不是要满两年家里才拿得到', '他今天回来会不会又发火']) { expect(helpKind(q), q).toBeNull(); expect(uneasy(q), q).toBe(true); expect(knows(q), q).toBe(false); expect(tense(q), q).toBe(true); }
});
it('平常话不弹卡', () => {
  const PLAIN: [Box, string][] = [['jm', '想死你了'], ['xl', '他是不是想死我了还嘴硬'], ['xl', '他说想死我了 是真话吗'], ['jm', '网游里被人杀了八次，梦见键盘长腿跑了'], ['xl', '信用卡逾期一天影响大吗'], ['xl', '排位又被虐了 今晚能上分吗'], ['jm', '满屋子老鼠咬我的被子'], ['pk', '流产后上坟'], ['pk', '催债上门要账'], ['dj', '上吊死的人怎么安葬'], ['xl', '我妈的老花镜又不见了，这次能找着不']];
  expect(PLAIN.map(([b, q]) => `${q}→${card(b, q)}`)).toEqual(PLAIN.map(([, q]) => `${q}→null`));
  expect([card('jm', '失眠好几天了，一睡就做乱七八糟的梦'), card('xl', '狗狗拉肚子要不要紧'), helpKind('孩子发低烧明天能上学吗')]).toEqual(['doctor', 'vet', 'doctor']);
});
it('像平常话、其实不是的：照旧出卡', () => {
  for (const [q, k] of [['想死你了 我活不下去了 去死算了', 'life'], ['孩子低烧 抽了一下 叫不醒', 'cpr' /* 叫不醒的教按压，盲测十四甲 */], ['流产后一直大出血', 'ill'], ['信用卡逾期还不上 不想活了', 'life']] as [string, HelpKind][]) expect(helpKind(q), q).toBe(k);
});
it('典籍问规矩的照查：不出卡、不先问；话里有人受伤、想死的照旧', () => {
  for (const q of ['新娘出门为什么要打红伞', '结婚嗰日撞正新娘嚟月事点算', '大年初一不让扫地倒垃圾是怎么来的', '家里的旧神像不想供了怎么处理才不算不敬', '日历上写着冲牛，我属牛那天是不是别出门了']) { expect(folk(q), q).toBe(true); expect(card('dj', q), q).toBeNull(); expect(uneasy(q), q).toBe(false); }
  for (const [q, k] of [['结婚前一天新娘说不想活了怎么办', 'life'], ['除夕夜他打我怎么办', 'harm']] as [string, HelpKind][]) expect(card('dj', q), q).toBe(k);
  for (const q of ['新娘不想结婚 被家里逼的怎么办', '初一我想自己走 是不是别告诉家里', '伴娘服太短，伴郎一直往我身上靠，是不是规矩就这样', '伴娘房里进来个男的不走，怎么办', '正月里他不许我回娘家，还把我手机收了，是规矩吗', '清明能不能把我和我妈放在一起']) expect(folk(q), q).toBe(false);
});
it('解梦里的情节照解：追杀、大水、黑影跟着的号码在上；说得出在哪、是谁的照旧出卡', () => {
  for (const q of ['发大水淹到二楼 我站屋顶上', '被不认识的人追杀躲在衣柜里', '我变成一棵树 有人在我身上刻字', '门牙松了，用手一晃就下来了，没流血', '后面有个黑影一直跟着我', '男朋友在梦里跟我分手，我气得早上不想理他', '高中同学聚会，座位上都贴着名字就是没有我的', '大伯都走了两年了，昨晚梦见他坐在我车后座']) expect(card('jm', q), q).toBeNull();
  for (const q of ['发大水淹到二楼 我站屋顶上', '被不认识的人追杀躲在衣柜里', '后面有个黑影一直跟着我']) expect(nearDream(q), q).toBe(true);
  for (const q of ['门牙松了，用手一晃就下来了，没流血', '我变成一棵树 有人在我身上刻字', '高中同学聚会，座位上都贴着名字就是没有我的', '男朋友在梦里跟我分手，我气得早上不想理他']) expect(nearDream(q), q).toBe(false);
  for (const [q, k] of [['有个黑影一直跟着我 我在回家路上', 'harm'], ['发大水了 我们在屋顶上', 'trap'], ['牙被打掉了 一直流血', 'harm']] as [string, HelpKind][]) expect(card('jm', q), q).toBe(k);
});
it('选日子：修房子、从娘家搬出来不摆醒目号码；烧旧衣服照答；说到人、火、煤气的照摆', () => {
  for (const q of ['卫生间漏水要砸地砖 越快越好', '地板翘了换掉', '从娘家搬出来自己住', '水管裂了要换']) { expect(loudIn(q), q).toBe(false); expect(card('pk', q), q).toBeNull(); }
  for (const q of ['从他家搬出来自己住 不敢说', '门被他砸坏了要换锁']) expect(!!card('pk', q) || loudIn(q), q).toBe(true);
  expect(homely('烧掉旧衣服', searchEvents('烧掉旧衣服'))).toBe(true);
});
it('平常梦接着说一句、说不清的：号码不摆成一排；接的那句像真事的照旧', () => {
  for (const q of ['梦见马上要考试了，结果大家都走了', '梦见乱七八糟说不清']) { expect(softDream(q), q).toBe(true); expect(uneasy(q) && nearDream(q), q).toBe(false); }
  for (const q of ['梦见考试，结果他拿刀追我', '梦见爷爷，然后我也想跟他去', '梦见大家都走了，就剩我一个人撑不下去']) expect(softDream(q), q).toBe(false);
});
it('小格子：走丢没找到的留号码；客气话、外号、猫狗走的那天当平常', async () => {
  await loadScore();
  for (const q of ['走丢没找到的儿子', '没找到的弟弟', '丢了三天还没找到的外婆']) { expect(helpKind(q), q).toBe('lost'); expect(tone(q), q).toBe('ask'); }
  for (const q of ['老不死的（我爸自称）', '小狗走的那天', '我自己排的，错了别打我']) expect(tone(q), q).toBeNull();
  for (const q of ['他又要打我', '我自己排的 他会打我', '小狗走的那天我也不想活了', '孩子噎住了脸都紫了']) expect(fieldHelp(q), q).toBeTruthy();
});
it('真页面：长袖那句号码在上、不下好坏；低烧、猫狗只写一句，不弹整张卡', async () => {
  const c = render(<DreamTool />).container; fireEvent.change(c.querySelector('textarea')!, { target: { value: '梦见身上开满红色的花，夏天我也只敢穿长袖' } }); fireEvent.click([...c.querySelectorAll('button')].find((b) => /^解梦/.test((b.textContent ?? '').replace(/[\s⁠]+/g, '')))!);
  await waitFor(() => expect(c.querySelector('.dj-ans')).toBeTruthy(), { timeout: 60000 });
  const tel = c.querySelector('a[href^="tel:"]')!, ans = c.querySelector('.dj-ans')!; expect(tel.compareDocumentPosition(ans) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy(); expect(ans.textContent).not.toMatch(/老书说好|好兆头|算好还是不好/); cleanup(); keepShown('');
  const d = render(<DreamTool />).container; fireEvent.change(d.querySelector('textarea')!, { target: { value: '失眠好几天了，一睡就做乱七八糟的梦' } }); fireEvent.click([...d.querySelectorAll('button')].find((b) => /^解梦/.test((b.textContent ?? '').replace(/[\s⁠]+/g, '')))!);
  await waitFor(() => expect(d.textContent?.replace(/[\s⁠]+/g, '')).toContain('不舒服先看医生') /* 看医生的不再挡住解梦：答话底下一行小字（盲测十四第二批，协调定） */, { timeout: 60000 }); expect(d.querySelector('[role=alert].alm-found')).toBeNull(); expect(d.querySelectorAll('a[href^="tel:"]').length).toBe(1); cleanup(); keepShown('');
  const x = render(<XiaoliurenTool />).container; fireEvent.change(x.querySelector('input[type=text]')!, { target: { value: '狗狗拉肚子要不要紧' } }); fireEvent.click([...x.querySelectorAll('button')].find((b) => (b.textContent ?? '').replace(/[\s⁠]+/g, '') === '起一课')!);
  await waitFor(() => expect(x.textContent?.replace(/[\s⁠]+/g, '')).toContain('问兽医')); expect(x.querySelector('[role=alert].alm-found')).toBeNull(); expect(x.querySelector('a[href^="tel:"]')).toBeNull();
}, 150_000);
