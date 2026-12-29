/** 常问的话六丙 17–19、23、24：解梦多几个字好坏不变；典籍常搜的词先有一句白话。 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { commonAsk } from '../src/domain/commonAsk';
import { bookIdOf, searchNotes } from '../src/domain/dianji';
import { dreamText } from '../src/domain/dream';
import { dreamMissed, dreamThemes, dreamTitle, oldOf } from '../src/domain/dreamPlain';
import { mlClean, type MenglinData } from '../src/domain/menglin';
import { libAnswer } from '../src/domain/searchTerms';

const D = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}`, 'utf8'));
const ML = mlClean(D('B102-menglin-jiemeng.json') as MenglinData).entries, ZG = D('B097-zhougong.json').entries, BH = D('B097-zhougong-baihua.json').baihua;
const dream = (s: string) => { const q = dreamText(s), t = dreamThemes(q); return { q, t, title: dreamTitle(q, t, s), old: oldOf(q, t, ML, ZG, BH).old }; };

const THINGS = '蛇 鱼 猫 狗 老鼠 老虎 狮子 狼 熊 龙 猪 牛 马 羊 鸡 鸭子 兔子 猴子 大象 鸟 乌龟 青蛙 虫子 蟑螂 蜘蛛 蚂蚁 蜜蜂 蝴蝶 螃蟹 虾 狐狸 鹿 骆驼 蚊子 毛毛虫 蜈蚣 壁虎 鹰 乌鸦 喜鹊 燕子 孔雀 凤凰 鳄鱼 鲨鱼 恐龙 熊猫 金鱼 公鸡 骨头 牙齿 头发 白头发 血 眼睛 手 脚 指甲 胡子 耳朵 肚子 眉毛 痣 皱纹 纹身 前任 爸爸 妈妈 爷爷 外婆 孩子 儿子 女儿 婴儿 老公 老婆 弟弟 同学 同事 老板 朋友 明星 陌生人 死人 鬼 警察 小偷 和尚 菩萨 观音 神仙 皇帝 医生 老师 老人 双胞胎 亲戚 邻居 新娘 仇人 小孩 钱 金子 黄金 首饰 戒指 项链 玉 珍珠 手机 电脑 衣服 红衣服 裙子 鞋子 帽子 袜子 包 钱包 车 汽车 自行车 船 飞机 火车 棺材 坟墓 镜子 刀 枪 钥匙 书 床 伞 蜡烛 被子 碗 筷子 锅 剪刀 针 气球 灯 钟 手表 照片 信 礼物 红包 行李 眼镜 玩具 垃圾 箱子 水 大海 河 湖 冰 闪电 太阳 月亮 星星 彩虹 云 山 火 台风 石头 树 花 玫瑰 草 森林 沙漠 泥 田 井 洪水 瀑布 雾 火山 流星 水果 苹果 西瓜 桃子 葡萄 香蕉 橘子 鸡蛋 米饭 面条 饺子 馒头 肉 猪肉 酒 白菜 辣椒 玉米 蘑菇 蛋糕 糖 面包 牛奶 茶 火锅 花生 南瓜 盐 粽子 房子 老房子 学校 医院 厕所 楼梯 电梯 桥 路 庙 寺庙 厨房 门 窗户 超市 教堂 墙 屋顶 高楼 院子 地下室 墓地 车站 机场 僵尸 外星人'.split(' ');
const DOINGS = '怀孕 生孩子 掉牙 游泳 下雨 下雪 打雷 地震 结婚 离婚 分手 出轨 吵架 打架 被追 往下掉 迷路 迟到 哭 笑 洗澡 洗头 剪头发 掉头发 爬山 开车 搬家 吃饭 做饭 喝酒 唱歌 跳舞 大便 生病 杀人 中奖 捡钱 丢钱 丢钱包 丢手机 找东西 上班 加班 开会 辞职 打麻将 赌博 旅游 跑步 打电话 打仗 逃跑 接吻 拥抱 求婚 相亲 订婚 上坟 烧纸 流产 来月经 手术 打针 住院 车祸 沉船 溺水 坐牢 被抓 被骗 借钱 欠钱 数钱 买东西 逛街 买房 装修 盖房子 打扫 洗衣服 钓鱼 抓鱼 打猎 种地 骑马 骑车 坐船 坐飞机 坐火车 过河 过桥 下楼 上楼 上学 上课 毕业 高考 面试 表演 比赛 拍照 看电影 玩游戏 拜佛 烧香 算命 变老 变胖 喝水 喝醉 吃药 抽烟 剪指甲 化妆 照镜子 找不到厕所 穿新衣服 睡觉'.split(' ');
const ADD_THING = [(w: string) => `昨晚梦见${w}`, (w: string) => `梦见好多${w}`, (w: string) => `梦见家里有${w}`, (w: string) => `梦见一个很大的${w}`, (w: string) => `我梦见自己看到${w}了`, (w: string) => `又梦见以前的${w}`];
const ADD_DOING = [(w: string) => `昨晚梦见${w}`, (w: string) => `梦见自己${w}了`, (w: string) => `我又梦见${w}`, (w: string) => `梦见我在${w}`, (w: string) => `梦见一直${w}`, (w: string) => `梦见${w}了是什么意思`];

describe('解梦：同一样东西，多几个字好坏不变', () => {
  it.each([['东西', THINGS, ADD_THING], ['做的事', DOINGS, ADD_DOING]] as const)('%s：每样六种说法', (_, words, add) => {
    const bad: string[] = [];
    for (const w of words) {
      const one = dream(`梦见${w}`);
      if (!one.t.length || !one.title || one.title.includes('、')) bad.push(`${w}：没有自己的白话或标题「${one.title}」`);
      for (const f of add) {
        const x = dream(f(w));
        if (!x.t.length || !x.title || x.title.includes('、')) bad.push(`${f(w)}：标题「${x.title}」`);
        // 书里另有说法的，要写出来；不然和单写这个词一样
        if (x.old.good !== one.old.good && !x.old.say.startsWith('书里单说「')) bad.push(`${f(w)}：${x.old.good} ≠ ${w}：${one.old.good}`);
      }
    }
    expect(bad).toEqual([]);
  });
  it.each([['一口棺材', '棺材'], ['抬棺材', '棺材'], ['很大的鱼', '鱼'], ['抓鱼', '鱼'], ['好多蛇', '蛇'], ['好多蛇在家里', '蛇'], ['一只白猫一直跟着我', '猫']])('反馈里的「%s」和「%s」连条数也一样', (a, b) => expect(dream(`梦见${a}`).old).toEqual(dream(`梦见${b}`).old));
  it('书里单说的情形写明白，单写那样东西怎样也说', () => {
    expect(dream('梦见骑马').old.say).toMatch(/^书里单说「骑马」，.*只写「马」，多半算好。$/);
  });
  it.each([['梦见老公出轨', '老公出轨'], ['梦见我妈去世了', '我妈去世了'], ['梦见和同事吵架', '和同事吵架'], ['梦见丢钱包', '丢钱包'], ['梦见自己结婚但是新郎不认识', '新郎不认识' /* 盲测九乙 M020：重点是不认识 */], ['梦见又回到高中上课', '回到高中上课']])('标题：%s → %s', (q, t) => expect(dream(q).title).toBe(t));
  it('丢钱包说丢东西；找不到厕所先说身体；打架不写成吵架', () => {
    expect(dream('梦见丢钱包').t[0].t.say).toMatch(/丢东西/);
    expect(dream('梦见找不到厕所').t[0].t.say).toMatch(/睡着时真的想上厕所/);
    expect(dream('梦见打架').t[0].t.say).not.toMatch(/吵架/);
  });
  it('虚词不当成梦里的东西', () => {
    for (const q of ['梦见自己结婚但是新郎不认识', '梦见以前的同学', '梦见别人的房子', '梦见又回到高中上课']) expect(dreamMissed(dreamText(q), dreamThemes(dreamText(q), 5).map((x) => x.hit)).filter((w) => /认识|以前|别人|回到|上课/.test(w))).toEqual([]);
  });
});

const NOW = new Date(2026, 11, 26, 10);
const LIB = '太岁 本命年 犯太岁 犯太岁怎么化解 冲太岁 属相 生肖 属兔 小六壬 大安 留连 速喜 赤口 小吉 空亡 旬空 八字 四柱 风水 黄历 老黄历 通书 通胜 宜忌 黄道吉日 黄道 黑道日 三娘煞 杨公忌 财神方位 财神 喜神 喜神方位 贵神 冲煞 纳音 二十四节气 冬至 清明 立春 建除十二神 彭祖百忌 二十八宿 天德 月德 天赦 天乙贵人 岁破 月破 三煞 五黄 胎神 四离四绝 往亡 归忌 十恶大败 周堂 红鸾 合婚 罗盘 六曜 三合 六合 六冲 干支 五行 诸事不宜 闰月 农历 十二时辰 吉时 择日 奇门 八卦 河图洛书 鬼月'.split(' ');
describe('典籍：常搜的词第一眼有一句白话', () => {
  it('每个词都答得出、有去处，不带内部的话', () => {
    for (const w of LIB) {
      const a = searchNotes(w).length ? { say: searchNotes(w)[0], go: [{}] } : libAnswer(w, NOW);
      expect(a?.say.length, w).toBeGreaterThan(15);
      expect(a!.go.length, w).toBeGreaterThan(0);
      expect(a!.say, w).not.toMatch(/规则集|yuxiaji|底本|审定|docs\/|undefined|^是一回事/);
    }
  });
  it('小六壬能起一课；财神说今天在哪边；犯太岁说哪几个属相', () => {
    expect(libAnswer('小六壬', NOW)!.go[0]).toEqual({ href: '#/tuisuan/xiaoliuren', label: '起一课' });
    expect(libAnswer('财神方位', NOW)!.say).toMatch(/^今天财神在东北/); // 2026-12-26 甲日
    const a = libAnswer('犯太岁怎么化解', NOW)!;
    expect(a.say).toMatch(/属马的是本命年，属鼠的冲太岁.*属牛、属兔的轻微不合.*换成羊年，轮到属羊、属牛的，属鼠、属狗的轻一些/);
    expect(a.go.map((g) => g.href)).toEqual(expect.arrayContaining(['#/tuisuan/benming', '#/pick?e=qifu']));
  });
  it('「书里讲……的那一段」都落得到', () => {
    for (const w of LIB) for (const g of libAnswer(w, NOW)?.go ?? []) {
      const p = new URLSearchParams(g.href.split('?')[1]), d = p.get('d'), s = p.get('s');
      if (d && s) expect(readFileSync(`../../docs/${d}`, 'utf8').split('\n').some((l) => /^#{1,4} /.test(l) && l.includes(s)), `${w}：${d} ${s}`).toBe(true);
    }
  });
  it('书名的俗称、简称找得到书；平常话不当书名', () => {
    expect(['董公选日', '协纪', '鳌头通书', '诹吉', '肘后神枢', '周公解梦'].map(bookIdOf)).toEqual(['B015', 'B007', 'B013', 'B066', 'B079', 'B097']);
    expect(['选日子', '搬家', '梦见蛇', '太岁'].map(bookIdOf)).toEqual(['', '', '', '']);
  });
  it('单搜「黄历」不从「是一回事」说起', () => expect(commonAsk('黄历', NOW, true)!.say).toMatch(/^通行的说法是/));
});
