/** 第十一次外人盲测（乙）典籍收尾：冲×煞× 照问的讲、答到问的那一点、死路给下一步、拼音也认。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHA } from '../src/domain/calendarShare';
import type { DianjiBook } from '../src/domain/dianji';
import { BOOKS } from '../src/domain/dianjiBooks';
import { ZHI, dayGz } from '../src/domain/ganzhi';
import { JIE } from '../src/domain/jieQuotes';
import { chongSha } from '../src/domain/searchTerms';
import { addDays, iso } from '../src/domain/searchDays';
import { heldQ } from '../src/domain/held';
import { isAsk, missSay } from '../src/domain/nearAsk';
import { OFTEN, readAsk, SearchPage } from '../src/ui/dianji/DianjiBook';

const NOW = new Date('2026-12-27T12:00:00'), ALL = Object.entries(BOOKS).map(([id, b]) => ({ id, ...b })) as unknown as DianjiBook[];
const say = (q: string) => { const r = readAsk(q, ALL, NOW); return r.ask?.say ?? r.lib?.say ?? ''; };
const SHU = '鼠牛虎兔龙蛇马羊猴鸡狗猪';

it('冲×煞×：十二天一轮，每一天冲谁、煞哪边都和日历上印的一样', () => {
  for (let n = 0; n < 12; n++) {
    const z = dayGz(addDays(iso(NOW), n))[1], x = SHU[(ZHI.indexOf(z) + 6) % 12], d = SHA[z];
    for (const q of [`冲${x}煞${d}`, `冲${x}煞${d}啥意思`, `冲${x}煞${d}是什么意思`, `煞${d}冲${x}`]) {
      const s = say(q);
      expect(s, q).toContain(`这天是${z}日，和属${x}的对着`); expect(s, q).toContain(`别往${d}去`);
      expect([...'东南西北'].filter((y) => y !== d && s.includes(`煞${y}`)), q).toEqual([]);
    }
    expect(say(`冲${x}`)).toContain(`都煞${d}`);
    expect(say(`煞${d}是什么意思`)).toContain(`冲${x}`);
    // 对不上的说对不上，不照着错的讲
    for (const y of '东南西北') if (y !== d) { const s = chongSha(`冲${x}煞${y}`)!; expect(s).toContain(`煞的是${d}边`); expect(s).toContain(`别往${d}去`); expect(s).not.toContain(`别往${y}去`); }
  }
});

it.each([
  ['床头能不能对着门', /对着门/, /朝东/], ['守孝期间能参加婚礼吗', /礼到人不到/, /领证/], ['守孝期间能结婚吗', /百日/, /礼到人不到/],
  ['腊八粥怎么来的', /释迦牟尼/, /^$/], ['压岁钱啥来历', /同音/, /利是/], ['寒食节跟清明啥关系', /寒食.*清明/, /^$/], ['家里供佛有啥讲究', /清水/, /奏书/],
  ['新娘子脚不沾地 为什么', /脚不沾地/, /^$/], ['天干地支怎么算', /减 3/, /^$/], ['属虎的不能看新娘？', /白虎/, /^$/], ['耳朵发烫是有人骂我？', /念叨/, /^$/],
  ['撞喜怎么办', /各地不一/, /^$/], ['撞衫… 不对 撞喜怎么办', /撞喜/, /^$/], ['shengxiao xiangchong', /鼠和马/, /^$/], ['chong she sha xi', /属蛇.*别往西去/, /煞北/],
  // 第一次收尾盲测里没答上、答偏的
  ['甲辰年纳音是啥', /覆灯火/, /海中金/], ['dizhi cang gan', /子藏癸.*亥藏壬甲/, /^$/], ['铺床要找什么样的人 可以找单身的吗', /全福人/, /^$/], ['观音生日是农历几号 有三个？', /二月十九.*六月十九.*九月十九/, /^$/],
  ['腊八粥里头放哪八样', /没有定死/, /^$/], ['重阳插茱萸 茱萸长啥样', /小红果/, /^$/], ['閏月是怎麼算出來的', /中气/, /诹吉/], ['为什么有的年没有立春', /无春年/, /^$/], ['天干地支从什么时候开始记的', /商代/, /今日页/],
  ['数九歌', /不出手/, /大如年/], ['過大禮要準備啲咩', /喜饼/, /^$/], ['披麻戴孝的顺序 孙子戴什么颜色', /各地说法不一/, /^$/], ['头七回魂要不要避开', /回避/, /^$/], ['清明扫墓孕妇可以去伐', /去不去都行/, /^$/],
  ['太岁大将军今年是哪位', /照当地庙里/, /本命年/], ['羊年出生命苦 这话哪来的', /没有凭据/, /^$/], ['财神爷分文武 哪个摆客厅', /都能摆客厅/, /^$/], ['土地公同土地婆点拜', /三炷香/, /^$/], ['几点拜神好', /早上/, /三样水果/],
  ['钟馗的像能挂卧室吗', /各地说法不一/, /^$/], ['神台上面系厕所 得唔得', /厕所/, /^$/], ['小孩满月为啥要剃胎毛', /胎毛/, /^$/], ['袁天罡称骨歌', /称骨歌是民间流传.*当个趣谈/, /^$/], ['彭祖百忌 甲不开仓', /甲日不宜开仓/, /^$/], ['闰六月出生怎么算生日', /同名的那个月/, /中气/],
  // 第二份盲测里没答上、答偏的：短词答全，错别字、表情、粤语、夹拼音、只写词隔着空格的都认
  ['三合六合', /三个一组.*两个一对/, /^$/], ['六十甲子表', /乙丑/, /^$/], ['入梅出梅', /梅子/, /^$/], ['虚日鼠', /「虚日鼠」就是二十八宿/, /^$/], ['七夕乞巧', /穿针/, /^$/], ['三书六礼到底是哪三书哪六礼', /聘书.*亲迎/, /彩礼/], ['老人过世满一百天家里要做些什么', /百日那天/, /^$/],
  ['我俩都属马，能过到一块去吗', /不冲也不害/, /^$/], ['新房子入住前要不要先开火做顿饭', /自己开火/, /^$/], ['客厅挂山水画水要往哪边流', /往屋里流/, /^$/], ['为什么说二十三糖瓜粘，南方是二十四吗', /粘住嘴/, /^$/], ['七月半同鬼门开係咪同一日', /不是同一天/, /^$/],
  ['搬屋入伙拜四角点做', /四个角/, /^$/], ['拜太歲要帶什麼東西去廟裡', /红纸/, /^$/], ['阿嬤說農曆七月不能買房子', /买房/, /^$/], ['huangdao heidao 怎么分', /黄道.*黑道/, /^$/], ['廿四节汽歌', /春雨惊春/, /^$/], ['立下那天为什么要称体重', /江南/, /^$/],
  ['除夕守碎有什么讲究', /守到半夜/, /^$/], ['仙人掌能不能放窝室', /扎手/, /^$/], ['绿萝 办公桌 招财', /桌面收干净/, /^$/], ['订婚 彩礼 几个月内结婚', /三个月到一年/, /^$/], ['🐯和🐵合不合', /相冲/, /^$/], ['初一十五吃素🙏从哪来的', /斋日/, /^$/],
  ['搬家当天下雨☔️算不算遇水则发呀', /遇水则发/, /^$/], ['吃席 随礼 单数双数', /双数/, /^$/], ['小年为什么要祭灶', /玉帝/, /^$/], ['小年是二十三还是二十四', /两天都对/, /^$/],
  // 第三份盲测里没答上、答偏的
  ['天干五合', /甲和己/, /宴请/], ['陪嫁', /嫁妆/, /^$/], ['清明节怎么有的地方吃青团有的地方不吃', /艾草/, /^$/], ['八月十五拜月亮，男的能不能拜', /能拜/, /^$/], ['过年为什么是初二回娘家不是初一', /拜祖宗/, /^$/], ['红包里放多少钱才吉利，听说不能带4', /避开带 4/, /^$/],
  ['搬家的时候旧扫把要不要带走', /各地说法不一/, /^$/], ['搬新家为什么要先把米桶搬进去', /口粮/, /^$/], ['老人常说七不出门八不归家是什么意思', /七件事/, /^$/], ['立春早晚对那一年有什么影响，早春好还是晚春好', /不分好坏/, /^$/], ['清名节能不能买鞋', /谐音/, /^$/],
  ['黄力上的祭祀和祈福有什么区别', /供品.*求平安/, /^$/], ['夏置吃面是哪里的习惯', /北方/, /^$/], ['乔签新居送什么礼物好', /乔迁送/, /^$/], ['尾牙是哪一天 要拜誰', /腊月十六.*土地公/, /^$/], ['補財庫是什麼意思', /财神庙/, /^$/], ['供桌上哪些水果不能放', /番石榴/, /奏书/],
  ['年廿八洗邋遢點解一定要嗰日', /不是非那天不可/, /^$/], ['新屋入伙使唔使煲滾水', /烧一壶水/, /^$/], ['ershiba xingxiu', /二十八颗星宿/, /^$/], ['zhongqiu jie de laili', /团圆/, /^$/], ['麻将 坐哪个方向 手气好', /没有打麻将/, /^$/], ['开工利是初几派🧧', /初五/, /^$/], ['小孩掉的牙要扔房顶还是床底下🦷', /床底/, /^$/],
  ['chongyangjie chi shenme', /重阳糕/, /^$/], ['寒衣节', /送寒衣/, /^$/], ['床对着镜子怎么办', /镜子/, /^$/],
])('%s', (q, has, no) => { const s = say(q); expect(s).toMatch(has); expect(s).not.toMatch(no); });

it('耳朵发烫的带到眼跳耳鸣；同一句不说两遍', () => {
  expect(readAsk('耳朵发烫是有人骂我？', ALL, NOW).ask?.go.map((g) => g.href)).toContain('#/tuisuan/zhanyan');
  expect(say('纳音海中金').split('六十甲子两个一组')).toHaveLength(2);
});

it('天干地支那条算法算得对', () => {
  for (const y of [1984, 1990, 2000, 2023, 2026, 2027]) expect('癸甲乙丙丁戊己庚辛壬'[(y - 3) % 10] + '亥子丑寅卯辰巳午未申酉戌'[(y - 3) % 12], String(y)).toBe('甲乙丙丁戊己庚辛壬癸'[(y - 4) % 10] + ZHI[(y - 4) % 12]);
});

it('拼音换出来像求助的，不换、照原话先问', () => {
  for (const q of ['banjia', 'jie hun']) expect(readAsk(q, ALL, NOW).q).toMatch(/搬家|结婚/);
  for (const q of ['china', 'line', 'tesla']) expect(readAsk(q, ALL, NOW).q).toBe(q);
});

it('节名单搜都答得上，或有「古书里的×」那一条', () => { for (const k of ['寒衣节', '春节', '尾牙', '人日']) { expect(JIE[k], k).toBeTruthy(); expect(say(k), k).not.toBe(''); } });

describe('一处都没有的那一屏', () => {
  const flat = (c: Element) => c.textContent!.replace(/\s|\u2060/g, '');
  beforeEach(() => { vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ total: 0, hits: [], books: [], suggest: [] }), { headers: { 'content-type': 'application/json' } })); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
  const page = (q: string) => render(<SearchPage ctx={{ ent: 'member', index: null } as never} p={new URLSearchParams(heldQ(q))} />).container;
  it('上面列着「古书里的×」的，下面不说「没找到」', async () => {
    for (const k of ['花朝节', '社日', '百花生日', '盂兰盆', '寒衣节', '北方小年', '粽子']) {
      const c = page(k); await waitFor(() => expect(c.querySelector('#dj-total'), k).not.toBeNull());
      expect(c.querySelector('.dj-continue'), k).not.toBeNull(); expect(flat(c), k).not.toContain('没找到'); cleanup();
    }
  });
  it('点了「接着找」还是没有的，给下一步；求助的只指回书目，电话留着', async () => {
    const go = async (q: string) => { const c = page(q); fireEvent.click([...c.querySelectorAll('button')].find((b) => flat(b) === '我在查书，接着找')!); await waitFor(() => expect(c.querySelector('.dj-none'), q).not.toBeNull()); return c; };
    const a = await go('不想活了');
    expect([...a.querySelectorAll('.dj-none a')].map((x) => x.getAttribute('href'))).toEqual(['#/dianji']); expect(a.querySelector('a[href^="tel:"]')).not.toBeNull();
  });
});

it('一句里隔着两件事的才拆开答；说难处的不拆出一半来答', () => { expect(readAsk('过生日没许愿 反正也没有下一个了', ALL, NOW).ask).toBeFalsy(); });

it('一条相近的都没有时摆的那三句，点进去都有答案', () => { for (const q of OFTEN) expect(say(q), q).not.toBe(''); });
it('「还是」也是在问；说没找到的那句不截半截', () => { expect(isAsk('袜子 先穿左脚还是右脚')).toBe(true); expect(missSay('袜子先穿左脚还是右脚', [])).toContain('没找到「袜子」这一问的说法'); });
