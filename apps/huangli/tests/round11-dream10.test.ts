/** 第十一次外人盲测（乙）解梦收尾：人比地方要紧、合在一起的词不拆、情形反着的老话不配、标题断在整句上。 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { dreamText } from '../src/domain/dream';
import { against, dreamHead, dreamThemes, oldOf } from '../src/domain/dreamPlain';
import { mlClean, mlFit, type MenglinData } from '../src/domain/menglin';
import { toJian } from '../src/domain/fanti';

const D = (f: string) => JSON.parse(readFileSync(`../../docs/sources/data/${f}`, 'utf8'));
const ML = mlClean(D('B102-menglin-jiemeng.json') as MenglinData).entries, ZG = D('B097-zhougong.json').entries, BH = D('B097-zhougong-baihua.json').baihua;
const dream = (s: string) => { const q = dreamText(toJian(s)), t = dreamThemes(q); return { q, t, title: dreamHead(q, t, s), say: t[0]?.t.head ?? '', old: oldOf(q, t, ML, ZG, BH) }; };

it.each([
  // 人比地方、摆设要紧
  ['梦见爷爷坐在门口', /爷爷/, /惦记/], ['梦见爷爷坐在门口不说话', /爷爷/, /有话/], ['梦见去世的奶奶站在窗边', /奶奶/, /./],
  // 合在一起的词
  ['梦见奶茶喝不完一直续杯', /奶茶/, /歇歇/], ['梦见牛肉面', /牛肉面/, /踏实/], ['梦见门口有一只狗', /狗/, /身边/],
  // 半对的那几句
  ['昨晚梦见掉进水里爬不上来', /爬不上来/, /脱不了身/], ['梦见小孩掉河里 我去救', /小孩掉河里/, /想护着/], ['梦见老鼠偷吃大米', /老鼠偷吃大米/, /一点点没了/],
  ['梦见穿着睡衣去上班', /睡衣/, /没准备好/], ['梦见我跟死对头接吻', /死对头接吻/, /那口气/], ['梦见在公司加班 电脑里爬出蚂蚁', /蚂蚁/, /小事/], ['夢見火燒屋', /火烧屋/, /着急/],
])('%s', (q, title, say) => { const r = dream(q); expect(r.title).toMatch(title); expect(r.say).toMatch(say); });

it('标题不停在半截', () => {
  for (const s of ['梦见牙掉了吐出来全是血还有虫子', '梦见一条很长很长的蛇从床底下爬出来还有一只猫在旁边看', '梦见我和同学在操场上跑步然后突然下雨了我们都淋湿了'])
    expect(dream(s).title, s).not.toMatch(/(?:还有|然后|突然|和|跟|在|的|因为|但是)$/);
});

it('情形反着的老话不配', () => {
  const r = dream('梦见坐船翻了');
  expect(r.old.ml.hits.filter((e) => e.jx === '吉')).toEqual([]);
  expect(r.old.zg.filter((e) => e.jx === '吉')).toEqual([]);
  expect(dream('梦见坐船过河').old.old.good).toBe('多半算好'); // 没翻的照旧
  // 东西 × 坏情形：摆出来的老话里，没有一条只说好的那一面
  for (const x of ['船', '车', '桥', '房子', '灯', '花', '树', '牙', '井', '碗', '镜子', '钱', '鞋', '衣服', '米', '鱼'])
    for (const y of ['翻了', '沉了', '断了', '破了', '丢了', '枯了', '灭了', '塌了', '烂了', '掉了', '被偷了']) {
      const o = dream(`梦见${x}${y}`), bad = [...o.old.ml.hits.filter((e) => e.jx === '吉' && mlFit(e, o.q)), ...o.old.zg.filter((e) => e.jx === '吉')].filter((e) => against(o.q, e));
      expect(bad, `${x}${y}`).toEqual([]);
    }
});

// 第一次收尾盲测里半对、答偏的那几句：说到梦里那个怪处
it.each([
  ['梦见过世的妈妈说她冷', /妈妈说她冷/, /过得好不好/], ['蜜蜂在耳朵里做窝', /耳朵里做窝/, /不自在/], ['梦见井水变红', /变红/, /变化/], ['梦到舌头上长头发扯不完', /长头发/, /不自在/],
  ['梦见手指多了一根', /多了一根/, /多了一份/], ['梦到满桌子菜刚要动筷子就醒了', /动筷子/, /没到手/], ['梦见西瓜切开里面是空的', /空的/, /白忙/], ['梦到中彩票号码记不清了😂', /记不清/, /抓不住/],
  ['梦见和前任结婚', /前任结婚/, /那段日子/], ['梦见老公娶别人我还去喝喜酒', /娶别人/, /怕失去/], ['梦见自己穿婚纱但是黑色的', /黑色/, /拿不准/], ['梦见月亮掉进洗脸盆', /月亮掉/, /大事/], ['连续三天梦见同一个陌生村子', /陌生村子/, /没走过/],
  ['梦见棺材是空的', /棺材/, /了结/], ['梦见前任结婚了', /前任结婚/, /放下/], ['梦见买了新衣服是红色的', /红色的$/, /./], ['梦见被蛇咬了脚后跟', /脚后跟$/, /./], // 旁边的照旧
])('%s', (q, title, say) => { const r = dream(q); expect(r.title).toMatch(title); expect(r.say).toMatch(say); expect(r.t[0].word).not.toMatch(/^[，。]/); });
