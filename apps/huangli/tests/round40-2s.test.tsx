/**
 * 第三十三批第 2 组「搜索」这一批：梦、他会不会回来、眼皮跳、要孩子、开年开工、家里摆设、过年做的事、看病的小事、日历上印着的词、占卜、六曜……
 * 每条照试用者打的原话复现过（r21h-2、r21h-4、r21h-8、N23h-1、r34-G、r17h-1、r17h-2、r10h-6、r25h-2、r25h-5、34h-4、N36h-2、r28-5）。
 */
process.env.TZ = 'Asia/Shanghai';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fireEvent } from '@testing-library/react';
import { LunarYear, Solar } from 'lunar-javascript';
import { handleAlmanacRequest } from '../server/almanac';
import { handleKnowledgeRequest } from '../server/knowledge';
import { EVENT_LIST, HIDDEN_EVENTS, type EventId } from '../src/domain/almanacShared';
import { EVENT_TERMS, searchEvents, type EventSearch } from '../src/domain/eventSearch';
import { heldQ } from '../src/domain/held';
import { dayIn } from '../src/domain/searchCommon';
import { addDays, isTianshe, lunarMD, md, nextDays, nextLeap, nextLunarDay, nextTerm, TERMS } from '../src/domain/searchDays';
import { termAnswer } from '../src/domain/searchTerms';
import { linesOf, see, settle, setup, tick, type Look } from './one-voice/kit';

const NOW = new Date('2026-12-24T12:00:00+08:00');
const docsRoot = path.resolve('../../docs');
const docText = (b: string) => readFileSync(path.join(docsRoot, `dianji/${b}.md`), 'utf8');
const ids = (r: EventSearch) => r.hits.map((h) => h.id);
const hrefs = (r: EventSearch) => [r.link, ...(r.more ?? [])].filter(Boolean).map((l) => l!.href);
const text = (r: EventSearch) => [r.none, ...r.hits.map((h) => h.note), ...[r.link, ...(r.more ?? [])].map((l) => l?.label)].filter(Boolean).join('｜');
/** 没对上时的那几句 */
const VAGUE = /没认出|还没有单独的一条|没有找到|可能是下面这几件/;
/** 拿来凑数的三件 */
const FILL: EventId[] = ['chuxing', 'yanke', 'qiyue'];
const w = (s: string) => s.trim().split(/\s+/);
type Search = (q: string, now?: Date) => EventSearch;

/** 在选日子页真的打字，取搜索结果那一块的字 */
const box = async (q: string, o: Look = {}) => {
  let got: string[] = [], el: Element | undefined;
  await see('#/pick', { ...o, tag: `搜${q}${o.tag ?? ''}`, act: async (c) => {
    for (let i = 0; i < 300 && !c.querySelector('.alm-search input'); i++) await tick(10);
    fireEvent.change(c.querySelector('.alm-search input')!, { target: { value: q } });
    for (let i = 0; i < 500 && !c.querySelector('.alm-found'); i++) await tick(10);
    await settle(c); await tick(120); await settle(c);
    el = c.querySelector('.alm-found')!.cloneNode(true) as Element; got = linesOf(el);
  } });
  return { t: got.join('\n'), el: el! };
};
beforeAll(setup);
beforeEach(() => { localStorage.clear(); vi.setSystemTime(NOW); });

// —— 梦（r21h-2）——
const WHO = w(`梦见前男友结婚 梦见他和别人在一起 梦到前任 昨晚梦到前任 梦见他 又梦见他了 梦见TA 梦见前女友找我复合 梦见前夫 梦见和男朋友吵架 梦见去世的爷爷 梦见老板 梦到老板开除我
  梦见妈妈 梦见同事结婚 梦见暗恋的人 梦见女朋友搬家 梦见已故的外婆 梦里见到他 做梦梦见他了`);
const THING = w(`梦见考试迟到 梦见掉头发 梦见牙掉了 梦见搬家 梦见签合同 梦见自己死了 梦见水 梦到很多鱼 梦见下雨 梦见坐飞机 梦见蛇 梦见自己怀孕 梦见财神 梦见妈祖 梦见弹吉他 梦见其他人
  梦里结婚 梦见流产 梦见孩子丢了 梦见开店 梦见出殡 梦见装修房子 梦见理发 梦见自己考上了 梦见中彩票 梦见被追 梦见手机掉了 做梦梦到搬家 夢見搬家 梦见明星 昨晚做了个奇怪的梦 梦见红楼梦`);
const BARE = w('做梦 解梦 周公解梦 梦 胎梦 托梦');
const BAD = w('做噩梦 老是做梦 老做梦 多梦 天天做梦');

describe('说到梦的先答梦（r21h-2，C1）', () => {
  it('梦见认识的人，给「想梦」那句；梦见东西的，说不用挑日子；都不给办事的日子', () => {
    expect(WHO.length + THING.length).toBeGreaterThan(50);
    for (const q of [...WHO, ...THING, ...BARE, ...BAD]) {
      const r = searchEvents(q, NOW);
      expect(ids(r), q).toEqual([]);
      expect(r.none, q).toBeTruthy();
      expect(r.none, q).not.toMatch(VAGUE);
    }
    for (const q of WHO) { const r = searchEvents(q, NOW); expect(r.none, q).toMatch(/白天惦着谁，夜里就梦见谁，书里叫「想梦」，好坏都不用当真/); expect(hrefs(r)[0], q).toContain(encodeURIComponent('想梦')); }
    for (const q of THING) { const r = searchEvents(q, NOW); expect(r.none, q).toMatch(/不用挑日子/); expect(hrefs(r), q).toEqual([`#/tuisuan/jiemeng?${heldQ(/夢/.test(q) ? '梦见搬家' : q)}`]); }
    for (const q of BAD) expect(searchEvents(q, NOW).none, q).toMatch(/不是什么兆头.*去看看医生/);
  });
  it('「梦想」「圆梦」「红楼梦」不是做梦；想开始的事说今天就行', () => {
    for (const q of w('梦想 圆梦 追梦')) { const r = searchEvents(q, NOW); expect(r.none, q).toMatch(/今天就行，不用挑日子/); expect(ids(r), q).toEqual([]); }
    expect(searchEvents('红楼梦', NOW).none).not.toMatch(/解梦|梦书/);
  });
  it('屏上：只有那句话和去处，没有事项按钮', async () => {
    const { t, el } = await box('梦见前男友结婚');
    expect(t).toMatch(/「梦见前男友结婚」：白天惦着谁/);
    expect(t).not.toMatch(/的日子/);
    expect(el.querySelectorAll('.alm-hit button')).toHaveLength(0);
  });
});

// —— 两个人的事（r21h-4、r25h-2）——
describe('两个人的事：不替对方说，不拿出行、宴客、签约凑（C2、J3）', () => {
  const HEART = w('他会不会回来 他还爱我吗 他今天会找我吗 他喜不喜欢我 她是不是喜欢我 他在想什么 他心里有没有我 前任会回头吗 她为什么不理我 对方在乎我吗 他会娶我吗 还爱我吗 会来找我吗 我们还有可能吗 有没有机会 我们能不能成 已读不回 男朋友冷淡 他變心了嗎');
  const TWO = w('复合 暧昧 冷战 吵架 道歉 和好 挽回 断联 想他 追她 网恋 异地恋 感情 心动 暗恋');
  const PEACH = w('桃花 姻缘 正缘 脱单 找对象 月老 什么时候能遇到 感情运');
  const TOGETHER = w('在一起 确定关系 官宣');
  it('先说黄历不管，再给「宿曜：两人合不合」和这几天哪天见面', () => {
    for (const [list, say] of [[HEART, /黄历不管别人怎么想，这个答不了/], [TWO, /黄历不管该不该、成不成/], [PEACH, /黄历不算桃花/], [TOGETHER, /说好了就是好日子/]] as const) for (const q of list) {
      const r = searchEvents(q, NOW);
      expect(r.none, q).toMatch(say);
      expect(ids(r).filter((x) => FILL.includes(x)), q).toEqual([]);
      expect(hrefs(r), q).toContain('#/tuisuan/suyao');
      expect(r.meet, q).toBeTruthy();
    }
    expect(text(searchEvents('他会不会回来', NOW))).toMatch(/宿曜：两人合不合/);
  });
  it('分手、离婚、出轨：不挑日子，不推任何事', () => {
    for (const q of w('能不能成 能过吗')) expect(searchEvents(q, NOW).none, q).toMatch(/成不成黄历答不了/);
    for (const q of w('分手 失恋 离婚 出轨 前任结婚 忘不掉 查手机')) { const r = searchEvents(q, NOW); expect(ids(r), q).toEqual([]); expect(r.none, q).toMatch(/找信得过的人说说话/); }
    for (const q of w('再婚 二婚')) expect(ids(searchEvents(q, NOW)), q).toEqual(['jiaqu']);
  });
  it('话里有「他」、另有要办的事的，还是答那件事', () => {
    const real: [string, EventId][] = [['和他一起去旅游', 'chuxing'], ['帮他搬家', 'banjia'], ['他开店', 'kaiye'], ['跟他签合同', 'qiyue'], ['其他人搬家', 'banjia'], ['陪女朋友看病', 'qiuyi']];
    for (const [q, id] of real) expect(ids(searchEvents(q, NOW)), q).toContain(id);
  });
  it('屏上：那句话下面就是这几天几点见面合适', async () => {
    const { t } = await box('他会不会回来');
    expect(t).toMatch(/黄历不管别人怎么想/); expect(t).toMatch(/宿曜：两人合不合，填两人的生日就有 ›/); expect(t).toMatch(/适合约人|最近的周末/);
    expect(t).not.toMatch(/出行远行|宴客开席|签约交易/);
  });
});

describe('眼皮跳（r21h-8，C4）', () => {
  it('不说「拿不定的事」', () => {
    for (const q of w('眼皮跳 左眼跳 右眼皮跳 耳鸣 打喷嚏')) { const r = searchEvents(q, NOW); expect(r.none, q).not.toMatch(/拿不定|照实际情况想清楚/); expect(ids(r), q).toEqual([]); expect(hrefs(r), q).toEqual(['#/tuisuan/zhanyan']); }
    expect(searchEvents('眼皮跳', NOW).none).toMatch(/多半是没睡够/);
  });
});

// —— 要孩子（N23h-1）——
const KID = w(`要孩子 想要孩子 求个孩子 求孩子 要个孩子 想要个孩子 想要宝宝 要宝宝 要娃 要个娃 想要个娃 想生孩子 想生个孩子 想生宝宝 再要一个孩子 再生一个孩子 求子 求子嗣 求嗣 送子观音 送子娘娘 不孕 不育 不孕不育 怀不上 好孕 接好孕
  怀上 想怀孕 想怀 能怀上吗 能不能怀上 怀得上吗 怀孕 备孕 造人 添丁 早生贵子 想要二胎 要二胎 生二胎吗 拼二胎 三胎 要三胎 想要儿子 想要女儿 生男生女 生儿子 要男孩 要龙宝宝 羊宝宝 什么时候要孩子 哪天要孩子 多子多福`);
const MED = w('移植 胚胎移植 移植日 试管 试管婴儿 做试管 促排 促排卵 排卵 取卵 取精 冻卵 囊胚 人工授精 人授 iui ivf 同房 着床 黄体酮 宫腔镜 多囊');
describe('要孩子都到「求子」（N23h-1，F2）', () => {
  it('只给「求子」，绝不出现剃胎头、满月酒、出行、理发', () => {
    expect(KID.length + MED.length).toBeGreaterThan(70);
    for (const q of [...KID, ...MED]) {
      const r = searchEvents(q, NOW);
      if (/^[生三]?[二三]胎$|生二胎吗/.test(q)) { expect(ids(r).filter((x) => x !== 'qiusi'), q).toEqual([]); continue; } // 「三胎」单说的，按生孩子答
      expect(ids(r), q).toEqual(['qiusi']);
      expect(text(r), q).not.toMatch(/剃胎头|满月酒|出行远行|理发/);
    }
  });
  it('「怀上了」是已经有了：说照常产检，不叫他去求子', () => { const r = searchEvents('怀上了', NOW); expect(ids(r)).toEqual([]); expect(r.none).toMatch(/照常产检.*听医生的/); });
  it('验孕、早孕：搜的人多半心里正慌，叫去医院查，不推求子（盲审七 y14f-3），也不拿剃胎头、满月酒凑', () => {
    for (const q of w('验孕 早孕')) { const r = searchEvents(q, NOW); expect(ids(r), q).toEqual([]); expect(r.none, q).toMatch(/去医院查/); expect(text(r), q).not.toMatch(/剃胎头|满月酒|出行远行|理发/); }
  });
  it('医院的事听医生的；没留住的不提求子', () => {
    for (const q of MED) expect(searchEvents(q, NOW).none, q).toMatch(/听医生的，医院排哪天就哪天，不用挑日子/);
    for (const q of w('胎停 宫外孕 孩子没保住 流产 人流手术')) { const r = searchEvents(q, NOW); expect(ids(r), q).toEqual([]); expect(r.none, q).toMatch(/先把身体养好|身体最要紧/); }
    for (const q of w('肾移植 骨髓移植 干细胞移植')) expect(ids(searchEvents(q, NOW)), q).toEqual(['qiuyi']);
  });
  it('孩子的别的事照原来：满月、剃胎头、给孩子办的', () => {
    const real: [string, EventId][] = [['孩子满月', 'manyue'], ['宝宝剃头', 'titai'], ['孩子上学', 'ruxue'], ['孩子断奶', 'duanru'], ['二宝满月酒', 'manyue'], ['双胞胎满月', 'manyue']];
    for (const [q, id] of real) expect(ids(searchEvents(q, NOW)), q).toContain(id);
  });
});

describe('开年开工（r34-G，F3）', () => {
  it('按钮下没有像链接的灰字；初四到初八写在上面那句里', async () => {
    const r = searchEvents('开年开工', NOW);
    expect(r.hits).toHaveLength(1); expect(r.hits[0].id).toBe('kaiye'); expect(r.hits[0].note).toBeUndefined();
    expect(r.none).toMatch(/初四.*初八/);
    const { t } = await box('开年开工');
    expect(t).not.toMatch(/初四到初八里先挑哪天/); expect(t).toMatch(/看年后开工的日子 ›/);
  });
});

// —— 家里摆设（r17h-1）——
describe('家里怎么摆：同一段话，带书桌、挪床（H1）', () => {
  const HOME = w(`窗帘 床对门 床头柜 床靠窗 镜子对床 镜子对门 沙发 沙发靠墙 茶几 玄关 鞋柜 阳台 客厅 卧室 衣柜 书架 餐桌 挪桌子 桌子怎么摆 地毯 屏风 鱼缸 养鱼 金鱼 摆件 貔貅 招财猫 风铃 葫芦 八卦镜 五帝钱 绿植 盆栽 发财树 富贵竹 绿萝 仙人掌 多肉 养花
    花瓶 装饰画 挂钟 收纳 断舍离 整理房间 冰箱 冰箱放哪 空调 空调对着床 电视柜 横梁压床 楼梯对门 布置 家里怎么摆 动线`);
  const FACE = w('北向 朝北 西晒 采光 户型 坐北朝南 风水 顶楼 住几楼好');
  it('都不给出行、宴客、签约；头一条是「我家九宫格」，再是书桌，下面有挪床', () => {
    for (const q of [...HOME, ...FACE]) {
      const r = searchEvents(q, NOW);
      expect(ids(r)[0], q).toBe('anchuang');
      expect(ids(r).filter((x) => FILL.includes(x)), q).toEqual([]);
      expect(hrefs(r).slice(0, 4), q).toEqual(['#/tuisuan/wojia', '#/tuisuan/wenchang?desk=1', '#/today?to=fang', '#/tuisuan/zuoxiang']);
    }
    for (const q of HOME) expect(searchEvents(q, NOW).none, q).toMatch(/收进来的古书没写，这里不编/);
  });
  it('书里写过的几样照书里答；财位写今天财神在哪边', () => {
    expect(searchEvents('厕所对门', NOW).none).toMatch(/不对着前门、后门，也不挨着井和灶/);
    expect(searchEvents('大门对大门', NOW).none).toMatch(/大门不宜正对别人家的大门/);
    expect(searchEvents('挂画', NOW).link?.href).toBe('#/tuisuan/wojia'); // 书上选「奏书」那一边
    expect(hrefs(searchEvents('灶台朝向', NOW))).toEqual(['#/tuisuan/anzao']);
    expect(searchEvents('财位', NOW).none).toMatch(/今天财神在.*各家说法不一样，这里不编/);
  });
  it('真要动手的，还是那件事', () => {
    const real: [string, EventId][] = [['装空调', 'anji'], ['买床', 'anchuang'], ['装修客厅', 'zhuangxiu'], ['换大门', 'anmen'], ['订做衣柜', 'zhuangxiu']];
    for (const [q, id] of real) expect(ids(searchEvents(q, NOW)), q).toContain(id);
  });
});

// —— 过年做的事写公历哪天（r17h-2）——
describe('过年做的事写出公历哪天，带到过年安排（H2）', () => {
  /** 农历某月某日的公历，照历法库另算一遍 */
  const gong = (y: number, m: number, d: number) => { const months = LunarYear.fromYear(y).getMonthsInYear(), mo = months.find((x: { getMonth(): number }) => x.getMonth() === m)!; const s = Solar.fromJulianDay(mo.getFirstJulianDay() + Math.min(d, mo.getDayCount()) - 1); return s.toYmd() as string; };
  /** 说法 → 那天是农历几月几日（2026 年腊月、2027 年正月起） */
  const DAYS: [string, ...[number, number, number][]][] = [
    ['大扫除', [2026, 12, 24]], ['扫尘', [2026, 12, 24]], ['扫房子', [2026, 12, 24]], ['贴春联', [2026, 12, 30]], ['贴福字', [2026, 12, 30]], ['挂灯笼', [2026, 12, 30]], ['祭灶', [2026, 12, 23], [2026, 12, 24]], ['小年', [2026, 12, 23]], ['谢灶', [2026, 12, 24]],
    ['守岁', [2026, 12, 30]], ['年夜饭', [2026, 12, 30]], ['压岁钱', [2026, 12, 30]], ['拜年', [2027, 1, 1]], ['发红包', [2027, 1, 1]], ['送穷', [2027, 1, 5]], ['破五', [2027, 1, 5]], ['人日', [2027, 1, 7]], ['拜天公', [2027, 1, 9]], ['吃元宵', [2027, 1, 15]], ['灯会', [2027, 1, 15]],
    ['腊八粥', [2026, 12, 8]], ['尾牙', [2026, 12, 16]], ['二月二', [2027, 2, 2]], ['端午安康', [2027, 5, 5]], ['吃月饼', [2027, 8, 15]], ['送寒衣', [2027, 10, 1]],
  ];
  it('每一句都带公历月日和星期，和历法库算的一样', () => {
    expect(DAYS.length).toBeGreaterThan(20);
    for (const [q, ...days] of DAYS) for (const [y, m, d] of days) expect(text(searchEvents(q, NOW)), q).toContain(md(gong(y, m, d)));
    expect(searchEvents('迎财神', NOW).none).toMatch(/正月初五.*2月10日（周三）/);
    // 过年安排那几样，头一条就是过年安排
    for (const q of w('大扫除 扫尘 贴春联 祭灶 守岁 拜年 吃元宵 送穷 迎财神 压岁钱 破五 拜天公 二月二 腊八粥 年夜饭')) expect(hrefs(searchEvents(q, NOW))[0], q).toBe('#/guonian');
  });
  it('过了日子的说下一年；换一天看也对', () => {
    expect(text(searchEvents('大扫除', new Date('2027-02-10T12:00:00+08:00')))).toContain(md(gong(2027, 12, 24)));
    expect(text(searchEvents('元宵', new Date('2027-02-20T12:00:00+08:00')))).toContain(md('2027-02-20'));
  });
  it('屏上：有公历哪天、有过年安排', async () => {
    const { t } = await box('大扫除');
    expect(t).toMatch(/老话是「廿四，扫房子」，就是2027年1月31日（周日）/); expect(t).toMatch(/过年安排：腊八到元宵哪天做什么 ›/);
  });
  it('搬家、结婚这些还是答那件事', () => {
    for (const [q, id] of [['过年搬家', 'banjia'], ['元宵结婚', 'jiaqu'], ['小年开业', 'kaiye']] as const) expect(ids(searchEvents(q, NOW)), q).toContain(id);
  });
});

describe('看病的小事（r10h-6，J2）', () => {
  it('术前检查、拆线这些到「看病」；配眼镜平常日子就行；化妆不接理发', () => {
    for (const q of w('术前检查 拆线 换药 拆石膏 眼睛 验光 近视 配镜 换眼镜 配眼镜 隐形眼镜 感冒 咳嗽 胃疼 康复 理疗 ct 核磁共振 水光针 摘镜')) { const r = searchEvents(q, NOW); expect(ids(r), q).toEqual(['qiuyi']); expect(r.none, q).toBeUndefined(); }
    for (const q of w('验光 换眼镜 配眼镜 隐形眼镜')) expect(searchEvents(q, NOW).hits[0].note, q).toMatch(/平常日子就行/);
    for (const q of w('化妆 卸妆 买口红 学化妆')) expect(ids(searchEvents(q, NOW)), q).toEqual([]);
  });
});

// —— 首页、日历上印着的词（r25h-5）——
const PRINTED = w(`月忌 月忌日 杨公忌 十三忌 黑道日 黄道日 冲煞 冲 煞 冲虎 煞南 正冲 彭祖百忌 壬不决水 丁不剃头 纳音 海中金 剑锋金 建除 成日 建日 破日 危日 二十八宿 奎木狼 奎宿 角宿 胎神 喜神 财神 贵神 阳贵 天乙贵人 时破 时刑 时害 截路空亡 旬空 空亡 五不遇 贵人登天门 八禄 寡宿
  孤辰 河魁 天罡 十恶大败 天官贵人 福星贵人 唐符 太阴时 驿马 三合 六合 相害 相刑 月建 太岁 岁破 青龙 明堂 司命 白虎 勾陈 天牢 玄武 月德 天德 母仓 天喜 天医 玉宇 鸣吠 九坎 土符 五离 紫白九星 九紫 五黄 三元 金符九星 妖星 宝义制伐 义日 旺相 天和 年景诗 地母经 五运六气 司天 古年名
  望日 朔日 月相 绝烟火 往亡 气往亡 归忌 俗忌 鬼月 周堂 嫁娶周堂 离巢日 赤口 伏断 横天伏断 冲岁日 四离 四绝 受死日 红沙日 天贼 诸事不宜 三娘煞 天赦 天恩 日课 黄道吉日 上吉 次吉 平 凶 大凶 宜 忌 节气 冬至 立春 数九 三九 几九 三伏 入伏 七十二候 蚯蚓结 月恩 四相 时德 天火
  重丧 重日 复日 血忌 劫煞 灾煞 月煞 月厌 大时 游祸 天吏 甲子日 子日 丙午年 马年 壬申日 节令 太岁方 三煞 闰月 子时 午时 十二时辰 早子时 庚子月 冬月 腊月 正月 干支 天干 地支 五行 王日 官日 天马 主运 日家`);
describe('印过的词都搜得到：是什么、今天是不是、典籍里哪一段（J4）', () => {
  it('没有一个落到「还没有单独的一条」', () => {
    expect(PRINTED.length).toBeGreaterThan(170);
    for (const q of PRINTED) { const r = searchEvents(q, NOW); expect(r.none ?? r.hits[0]?.note, q).toBeTruthy(); expect(text(r), q).not.toMatch(VAGUE); }
  });
  it('一整年里，撕页和「古书论日」印的神名、星名、宿名、节气、宜忌都搜得到', async () => {
    const env = { supabaseUrl: '', supabaseAnonKey: '', member: async () => true, shareKey: 'k' } as never;
    const get = async (p: string, d: string) => (await handleAlmanacRequest({ method: 'GET', path: `/api/almanac/${p}`, params: new URLSearchParams({ d }), authorization: null, json: async () => null } as never, env)).body as never as Record<string, never>;
    const words = new Set<string>(), put = (s?: string) => { for (const x of (s ?? '').split(/[、，；\s（）]+/)) if (x.length > 1) words.add(x); };
    for (let i = 0; i < 365; i += 5) {
      const d = addDays('2026-12-24', i), l = await get('day', d) as never as { jianchu: string; xiu: string; star: string; jieqi: string; yi: string[]; ji: string[]; zibai?: string; nayin?: string }, z = await get('ziliao', d) as never as { sections: { id: string; title: string; rows?: [string, string][] }[] };
      put(`${l.jianchu}日`); put(l.xiu); put(l.star); put(l.jieqi); put(l.zibai); for (const x of [...l.yi, ...l.ji]) put(x.replace(/（.*/, ''));
      for (const s of z.sections) if (s.id === 'shensha') for (const [, v] of s.rows ?? []) put(v);
    }
    words.delete('小时'); // 平常说的「小时」是一个钟头，不当神名答
    expect(words.size).toBeGreaterThan(280);
    expect([...words].filter((q) => { const r = searchEvents(q, NOW); return VAGUE.test(text(r)) || (!r.hits.length && !r.none); })).toEqual([]);
  }, 120000);
  it('每条都能到书里那一段：书开得开（免费），小标题一个字不差', async () => {
    const at = new Map<string, string>();
    for (const q of [...PRINTED, ...w('六曜 寒食节 大门对大门 搬家规矩')]) for (const h of hrefs(searchEvents(q, NOW))) { const m = /^#\/dianji\/book\?b=(B\d+)&d=([^&]+)&s=([^&]+)/.exec(h); if (m) at.set(`${m[1]}｜${decodeURIComponent(m[2])}｜${decodeURIComponent(m[3])}`, q); }
    expect(at.size).toBeGreaterThan(30);
    for (const [k, q] of at) {
      const [b, d, s] = k.split('｜');
      expect(d, q).toBe(`dianji/${b}.md`);
      const a = await kb('doc', { p: d });
      expect(a.status, `${q} ${k}`).toBe(200);
      expect((a.body as { text: string }).text.split('\n').some((l) => l.replace(/^#+\s*/, '').trim() === s && /^#/.test(l)), `${q} ${k}`).toBe(true);
    }
  }, 300000);
  it('屏上：说完是什么，接着说今天是不是', async () => {
    expect((await box('黑道日')).t).toMatch(/今天（12月24日）不是黑道日/);
    expect((await box('建除')).t).toMatch(/今天（12月24日）是成日/);
    expect((await box('彭祖百忌')).t).toMatch(/今天（12月24日）是壬申日：/);
    expect((await box('纳音')).t).toMatch(/今天（12月24日）/);
    expect((await box('诸事不宜')).t).toMatch(/今天（12月24日）不是。/);
    const { t, el } = await box('月忌');
    expect(t).toMatch(/每月初五、十四、廿三.*今天不是，下一个是12月31日（周四）/);
    expect([...el.querySelectorAll('a')].map((a) => a.textContent)).toContain('典籍里讲「月忌」的那一段 ›');
  }, 60000);
  it('答的话都短、说普通话，不把打的词写错', () => {
    for (const q of PRINTED) { const r = searchEvents(q, NOW); expect((r.none ?? '').length, q).toBeLessThan(190); expect(r.none ?? '', q).not.toMatch(/undefined|NaN|规则集|底本|AI/); }
  });
});

describe('日子算得对：和历法库逐日比', () => {
  it('农历、节气、天赦、入伏、闰月', () => {
    for (let i = 0; i < 1200; i++) {
      const d = addDays('2026-01-01', i), [y, m, dd] = d.split('-').map(Number), l = Solar.fromYmd(y, m, dd).getLunar(), mo = l.getMonth();
      expect(lunarMD(d), d).toEqual([Math.abs(mo), l.getDay(), mo < 0]);
      const jq = l.getJieQi(); if (jq && TERMS.includes(jq)) expect(nextTerm(d, jq), d).toBe(d);
    }
    expect(nextLunarDay(NOW, 12, 30)).toBe('2027-02-05'); // 腊月三十
    expect(nextLeap('2026-12-24')).toEqual([2028, 5, '2028-06-23']);
    expect(nextDays('2026-12-24', 3, isTianshe).every((d) => { const g = Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar(); return ['甲子', '戊寅', '甲午', '戊申'].includes(g.getDayInGanZhi()) && [...g.getDayJiShen()].includes('天赦'); })).toBe(true);
    expect(searchEvents('入伏', NOW).none).toMatch(/2027年7月20日（周二）/);
  }, 60000);
  it('七十二候的名字和「古书论日」一样', () => {
    const src = readFileSync('src/domain/dayMore.ts', 'utf8'), rows = [...src.slice(src.indexOf('const XIEJI_HOU'), src.indexOf('];', src.indexOf('const XIEJI_HOU'))).matchAll(/\['(..)', '([^']+)', '([^']+)', '([^']+)'\]/g)];
    expect(rows).toHaveLength(24);
    for (const [, jq, ...hou] of rows) for (const [i, n] of hou.entries()) expect(termAnswer(n, NOW)?.say, n).toContain(`它在${jq}后的${['头五天', '第二个五天', '第三个五天'][i]}`);
  });
  it('只说一天的：今天、下周三、2月14日、20号、八月十五；没有的日子不认', () => {
    const is: [string, string][] = [['今天', '2026-12-24'], ['明天', '2026-12-25'], ['大后天', '2026-12-27'], ['周六', '2026-12-26'], ['周二', '2026-12-29'], ['下周三', '2026-12-30'], ['2月14日', '2027-02-14'], ['1.9', '2027-01-09'], ['2027年2月6日', '2027-02-06'], ['20号', '2027-01-20'], ['30号', '2026-12-30'], ['八月十五', '2027-09-15'], ['三月三', '2027-04-09'], ['腊月廿三', '2027-01-30'], ['今天宜什么', '2026-12-24'], ['明天日子好不好', '2026-12-25']];
    for (const [q, d] of is) expect(dayIn(q, NOW), q).toBe(d);
    for (const q of w('2月30日 今天搬家 周六理发 13月1日 今天财神在哪 明天面试')) expect(dayIn(q, NOW), q).toBe('');
  });
});

// —— 占卜（r25）——
describe('塔罗、占卜、算命（J5）', () => {
  it('头一句说子日不宜占卜，写出最近两个；日期按当天算', () => {
    for (const q of w('塔罗 抽牌 占卜 算命 算卦 问卜 六爻 奇门 看手相')) expect(searchEvents(q, NOW).none, q).toMatch(/^老黄历说子日不宜占卜问事（彭祖百忌：子不问卜），最近的是12月28日（周一）、2027年1月9日（周六）。/);
    expect(searchEvents('塔罗', new Date('2026-12-29T12:00:00+08:00')).none).toMatch(/最近的是2027年1月9日（周六）、1月21日（周四）/);
    expect(searchEvents('塔罗', new Date('2026-12-28T12:00:00+08:00')).none).toMatch(/今天就是，下一个是2027年1月9日（周六）/);
    expect(ids(searchEvents('塔罗', NOW))).toEqual([]);
    for (const b of ['B013', 'B018', 'B081', 'B083']) expect(docText(b), b).toMatch(/子不问卜|子日不问卜|子 \| 不问卜/); // 原文在这几本书里
  });
  it('两个子日能加到日历，前一晚提醒', async () => {
    const { t, el } = await box('抽牌');
    expect(t).toMatch(/把不宜占卜的这两天记到日历/);
    expect(searchEvents('抽牌', NOW).extra?.cal).toMatchObject({ dates: ['2026-12-28', '2027-01-09'], title: '子日，老黄历说不宜占卜' });
    expect(el.querySelectorAll('.alm-hit button')).toHaveLength(0);
  });
});

describe('入股、六曜、采访（K4、K5、G4）', () => {
  it('入股、融资和投资同一句，另给签约交易', () => {
    const say = (q: string) => searchEvents(q, NOW).none!.replace(`「${q}」`, '');
    for (const q of w('入股 融资 参股 众筹')) { const r = searchEvents(q, NOW); expect(say(q), q).toBe(say('投资')); expect(ids(r), q).toEqual(['qiyue']); expect(r.hits[0].note, q).toBe(searchEvents('投资', NOW).hits[0].note); }
  });
  // 2026-12-25 第 12 组：在日本的人今日页写六曜了，不再说没有收
  it('六曜说在哪看，给典籍里讲它怎么轮的那一段', () => {
    for (const q of w('六曜 大安 友引 仏滅')) { const r = searchEvents(q, NOW); expect(r.none, q).toMatch(/是日本历注.*手机时区在日本的，今日页农历那行/); expect(r.link, q).toEqual({ href: `#/dianji/book?b=B081&d=${encodeURIComponent('dianji/B081.md')}&s=${encodeURIComponent('五、六曜择吉术')}`, label: '《中华择吉》：六曜怎么轮' }); }
    expect(docText('B081')).toMatch(/^#+ 五、六曜择吉术$/m);
    expect(hrefs(searchEvents('一粒万倍日', NOW))).toEqual(['#/today']);
  });
  it('采访：那句「只列今天和最近的周末」和别的一样大', async () => {
    const { t, el } = await box('采访');
    expect(t).toMatch(/只列今天和最近的周末，(还有.+，)?别的日子在今日页翻到那天看。/);
    expect(el.querySelector('.pick-meet small')).toBeNull();
  });
});

// —— 平常怎么问都接得住 ——
describe('常见的问法、平常话', () => {
  it('每件事：哪天X好、今天能X吗、正月X、X看日子、3月X吉日、周末X，都还是那件事', () => {
    const FORMS: ((x: string) => string)[] = [(x) => `哪天${x}好`, (x) => `今天能${x}吗`, (x) => `正月${x}`, (x) => `${x}看日子`, (x) => `2027年3月${x}吉日`, (x) => `周末${x}`, (x) => `属鼠的哪天${x}好`];
    const bad: string[] = [];
    for (const e of EVENT_LIST) if (!HIDDEN_EVENTS.includes(e.id)) for (const x of [e.label.replace(/（.*）/, ''), ...(EVENT_TERMS[e.id] ?? [])]) {
      const base = searchEvents(x, NOW).hits[0]?.id;
      if (base) for (const f of FORMS) { const r = searchEvents(f(x), NOW); if (VAGUE.test(r.none ?? '') || !ids(r).includes(base)) bad.push(f(x)); }
    }
    expect(bad).toEqual([]);
  }, 300000);
  const DAILY = w(`今天 明天 周六 下周三 2月14日 今天宜什么 今天冲什么 今天农历几号 今年 明年 2027年 元旦 圣诞节 母亲节 国庆节 双十一 情人节 520 复活节 寒食节 重阳节 冬至吃什么 腊月 时辰 手机丢了 猫丢了 孩子走丢了 地震 狗狗去世 猫绝育 碗碎了 幸运色 今天穿什么颜色 本命年穿红 属什么 属马
    属龙和属狗 五行缺水 排盘 准吗 迷信吗 月经 经期能拜神吗 失眠 好累 好无聊 减肥 戒烟 天气 会下雨吗 月食 搬家带什么 搬家当天下雨 已经搬了怎么办 错过好日子 只有周末有空 换房间 出成绩 填志愿 毕业 还信用卡 交房租 转学 投简历 裁员 创业 关店 借条 抵押 出狱 养老院 催婚 生日礼物 分床睡 换牙 手机坏了 换床单 贴膜 伴娘
    喜糖 洞房 宝宝 顺不顺 典籍 推算 我家 人情账 份子钱 小组件 提醒 设置 字太小 夜间模式 换手机 分享 截图 客服 闪退 会员 多少钱 退款 登录 怎么用 黄历 你好 这周 最近 玉匣记 协纪辨方书 能不能考上 offer能拿到吗 好运 倒霉 念经 捐款 过寿 妈妈生日 结婚十周年 周年庆 手机号吉凶 微信名 买墓地 放风筝 迁户口 换驾照 点灯 上头炷香 拜地主 装监控
    指纹锁 约饭 唱歌 剧本杀 学钢琴 请佛 开庭 律师 过继 感冒 看书 加班 存钱 转账`);
  it('都有话答，不落到「还没有单独的一条」', () => {
    expect(DAILY.length).toBeGreaterThan(130);
    for (const q of DAILY) { const r = searchEvents(q, NOW); expect(VAGUE.test(text(r)) || (!r.none && !r.hits.length), q).toBe(false); expect(r.none ?? '', q).not.toMatch(/undefined|NaN/); }
  });
  // 和「常问的」（commonAsk.ts）合到一起以后：一句问话只落到一条答语上，词太宽的不许抢
  it('「常问的」不抢别的话；问今天冲谁的照它答', () => {
    const one: [string, RegExp][] = [['他心里有没有我', /黄历不管别人怎么想/], ['他心里面没有我', /黄历不管别人怎么想/], ['五行缺水', /起名那页/], ['今天冲什么', /今天冲虎/], ['今天冲鸡', /换一天最省心/], ['宜里没有搬家', /只写要紧的/], ['今天都不宜', /上班、上学/], ['日子改不了怎么办', /照常办/], ['怀了孩子能结婚吗', /身体上的事听医生的/]];
    for (const [q, say] of one) expect(searchEvents(q, NOW).none, q).toMatch(say);
    for (const [q, id] of [['孩子结婚', 'jiaqu'], ['这个月都不宜搬家', 'banjia'], ['搬个柜子', 'banjia'], ['搬沙发', 'banjia'], ['搬桌子', 'banjia']] as const) { const r = searchEvents(q, NOW); expect(ids(r), q).toEqual([id]); expect(r.none, q).toBeUndefined(); }
    for (const q of w('化解矛盾 他改不了')) expect(searchEvents(q, NOW).none ?? '', q).not.toMatch(/先看标「平」的/);
  });
  it('字面沾边、不是一回事的不误认', () => {
    { const r = searchEvents('我和他合适吗', NOW); expect([r.link?.href, r.more?.[0].href]).toEqual(['#/tuisuan/hehun', '#/tuisuan/suyao']); } /* 盲审三 t27m-7：问两个人合不合的先到八字合婚，宿曜排第二、还在 */ expect(ids(searchEvents('换驾照', NOW))).toEqual([]);
    const real: [string, EventId | ''][] = [['正月经商', 'xingfan'], ['今天能出行吗', 'chuxing'], ['出远门', 'chuxing'], ['复合地板', 'zhuangxiu'], ['婚姻登记', 'jiaqu'], ['宝宝宴', 'yanke'], ['房贷申请', 'qiyue'], ['开户', ''], ['搬家要几点', 'banjia'], ['本命年结婚', 'jiaqu'], ['孕妇能搬家吗', 'banjia']];
    for (const [q, id] of real) { const got = ids(searchEvents(q, NOW)); if (id) expect(got, q).toContain(id); else expect(got, q).toEqual([]); }
    expect(searchEvents('换手机号', NOW).none ?? '').not.toMatch(/存成一份/);
    expect(searchEvents('今天能除灵吗', NOW).none ?? '').not.toMatch(/老习俗，图个心安/);
  });
  it('乱打一气、贴一大段也不卡', () => {
    for (const q of ['好不好'.repeat(40) + 'x', '他'.repeat(300), '1月'.repeat(80), '梦'.repeat(200), '送'.repeat(200) + '什么']) { const t = performance.now(); searchEvents(q, NOW); expect(performance.now() - t).toBeLessThan(400); }
  });
});

// —— App 首版（没有小六壬、眼跳耳鸣、解梦）——
describe('App 首版一样答得上，不提没有的那三样', () => {
  let app: Search;
  beforeAll(async () => { vi.stubEnv('VITE_CALENDAR_ONLY', '1'); vi.resetModules(); app = (await import('../src/domain/eventSearch')).searchEvents as Search; });
  afterAll(() => vi.unstubAllEnvs());
  it('梦、眼皮跳、塔罗、平常话、印过的词', () => {
    for (const q of [...WHO, ...THING, ...BARE, ...BAD, ...PRINTED, ...KID, ...MED, ...w('眼皮跳 耳鸣 塔罗 抽牌 占卜 算命 小六壬 手机丢了 他会不会回来 桃花 复合 六曜 投资 大扫除 床对门 财位 有没有必要 小组件')]) {
      const r = app(q, NOW);
      expect(hrefs(r).filter((h) => /xiaoliuren|zhanyan|jiemeng/.test(h)), q).toEqual([]);
      expect(text(r), q).not.toMatch(VAGUE);
      expect(text(r).replace(`「${q}」`, ''), q).not.toMatch(/掐一课|可以到推算里看/);
    }
    for (const q of [...WHO, ...THING]) expect(ids(app(q, NOW)), q).toEqual([]);
    for (const q of ['梦见考试迟到', '又梦见他了', '解梦', '前任']) expect(hrefs(app(q, NOW)).filter((h) => /dianji/.test(h)), q).toEqual([]); // 首版不列梦书
    expect(app('眼皮跳', NOW).none).toBe('多半是没睡够、眼睛累了，歇一歇就好。这里没有这一样；想看这一周哪天对你顺，看宿曜。');
    expect(app('塔罗', NOW).none).toMatch(/最近的是12月28日（周一）、2027年1月9日（周六）。塔罗牌这里没有。想看这一周哪天对你顺，看宿曜。/);
  });
});

/** 典籍接口，当没登录的人来读 */
async function kb(what: string, p: Record<string, string>) {
  return handleKnowledgeRequest({ method: 'GET', path: `/api/knowledge/${what}`, params: new URLSearchParams(p), authorization: null }, { supabaseUrl: '', supabaseAnonKey: '', member: async () => false, files: KB } as never);
}
const KB = {
  async list() {
    const out: { path: string; size: number }[] = [{ path: 'sources/BOOKS.md', size: 1 }];
    for (const d of ['knowledge', 'dianji', 'sources/data']) for (const f of readdirSync(path.join(docsRoot, d), { recursive: true }) as string[]) { const p = `${d}/${f.replace(/\\/g, '/')}`, st = statSync(path.join(docsRoot, p)); if (st.isFile()) out.push({ path: p, size: st.size }); }
    return out;
  },
  read: async (p: string) => readFileSync(path.join(docsRoot, p), 'utf8'),
};
