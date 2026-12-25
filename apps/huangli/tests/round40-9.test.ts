// 第三十三批第 9 组：说明文字逐条对书（改错的地方各留一条，免得改回去）
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayFacts, baishiJi } from '../server/yuxiaji';
import { GLOSS, JIANCHU_SAY, plainLine } from '../src/domain/plain';
import { JIESU, todayZiliao } from '../server/today-extra';
import { shenPlain } from '../src/domain/shenPlain';
import { whyAsk } from '../src/domain/whyAsk';

const doc = (p: string) => readFileSync('../../docs/' + p, 'utf8'), src = (p: string) => readFileSync('src/' + p, 'utf8');

describe('9.01 神煞半句话对《协纪辨方书》卷十一用事表', () => {
  const events: { name: string; yi: string[]; ji: string[] }[] = JSON.parse(doc('sources/data/B007-p385-399.json')).events;
  // 白话 → 书里的用事
  const W: Record<string, string[]> = { 定亲: ['结婚姻', '纳采问名'], 搬家: ['般移'], 修房: ['修宫室'], 盖房: ['营建宫室'], 拜神: ['祭祀'], 祈福: ['祈福'], 求子: ['求嗣'], 赴任: ['上官赴任', '临政亲民'], 宴请: ['宴会'], 签约: ['立券交易'], 嫁娶: ['嫁娶'], 婚嫁: ['嫁娶'], 进人口: ['进人口'], 收账: ['纳财'], 栽种: ['栽种'], 开张: ['开市'], 出行: ['行幸遣使'], 看病: ['求医疗病'], 入学: ['入学'], 打扫: ['扫舍宇'], 理发: ['整容剃头'], 盖屋顶: ['苫盖'], 坐船渡水: ['乘船渡水'], 扎针: ['针刺'], 开仓: ['开仓库出货财'], 出钱: ['开仓库出货财'], 动土: ['兴造动土'], 修墙: ['修饰垣墙'], 补墙: ['补垣塞穴'], 安葬: ['安葬'], 破土: ['破土'], 打铁: ['鼓铸'], 帮人: ['施恩惠恤孤惸'], 递交文书: ['上表章'], 出远门的人回家: ['远回'] };
  // 书里另有写法、同一天的
  const AKA: Record<string, string[]> = { 普护: ['普护', '善护'], 小时: ['月建'], 致死: ['天吏'], 大败: ['大时'], 八龙: ['四忌', '四穷'], 七鸟: ['四忌', '四穷'], 九虎: ['四忌', '四穷'], 六蛇: ['四忌', '四穷'], 生气: ['生气', '开日'], 时阳: ['开日'] };
  const names = [...src('domain/shenPlain.ts').matchAll(/\['([^']+)', '([^']+)'\]/g)].flatMap((m) => m[1].split(' '));
  it('说宜什么、忌什么，那件事底下都列着这位神', () => {
    let n = 0;
    const bad: string[] = [];
    for (const name of names) {
      const say = shenPlain(name)!, side = say.includes('忌') ? 'ji' : 'yi';
      for (const [w, evs] of Object.entries(W)) {
        if (!say.includes(w)) continue;
        n++;
        if (!events.some((e) => evs.some((x) => e.name.startsWith(x)) && (AKA[name] ?? [name]).some((a) => e[side].some((y) => y.includes(a))))) bad.push(`${name}：${say}（${w}）`);
      }
    }
    expect(bad).toEqual([]);
    expect(n).toBeGreaterThan(150);
  });
});

describe('9.01 词条', () => {
  it('四离是二分二至的前一天，四绝是四立的前一天，不混着说', () => {
    expect(plainLine('四离日（明日冬至）')).toContain('明天是冬至，春分、夏至、秋分、冬至的前一天叫「四离」，古书说不宜出远门、上任、嫁娶、搬家');
    expect(plainLine('四绝日（明日立春）')).toMatch(/明天是立春，立春、立夏、立秋、立冬的前一天叫「四绝」/);
    expect(GLOSS.四离).toContain('冬至的前一天');
    expect(GLOSS.四绝).toContain('立春');
  });
  it('杨公忌一年十三天：农历一年正好十三天，闰月那一年多一天；页面都这么说', () => {
    const n = (from: string, to: string) => {
      let c = 0;
      for (let t = Date.parse(from); t < Date.parse(to); t += 864e5) if (baishiJi(dayFacts(new Date(t).toISOString().slice(0, 10))).some((x) => x.name === '杨公忌日')) c++;
      return c;
    };
    expect(n('2026-02-17', '2027-02-06')).toBe(13); // 丙午年
    expect(n('2025-01-29', '2026-02-17')).toBe(14); // 乙巳年闰六月
    for (const f of ['domain/plain.ts', 'domain/whyAsk.ts', 'domain/whyDay.ts', 'ui/AlmanacLeaf.tsx']) expect(src(f)).not.toMatch(/十三个左右/);
  });
  it('危日取「安」的意思（卷十「危日取安为义，故宜安床」），不说「站得高」；满日也宜出货', () => {
    expect(JIANCHU_SAY.危).toMatch(/居安思危.*宜安床/);
    expect(whyAsk('正月初五', '', '', '危')!.a).toMatch(/取「安」的意思/);
    expect(whyAsk('正月初五', '', '', '满')!.a).toMatch(/收钱、出货/);
  });
  it('彭祖酉日「不会客，宾主有伤」：不说客人醉后闹事（那是《鳌头》的另一说）', () => {
    expect(readFileSync('../../sources/text/yuxiaji.wikisource-r2637999.wiki', 'utf8')).toMatch(/酉不會客，賓主有傷/);
    expect(src('domain/plain.ts')).toMatch(/酉日不宜请客，古书说主人客人都受损/);
  });
  it('宝义制专伐：专日说吉（《淮南子》「專而有功」，只忌出兵），制日说平平', () => {
    expect(doc('knowledge/tianwen/B026-淮南子天文训.md')).toContain('以专从事，专而有功');
    const say = (d: string) => todayZiliao(d).sections.find((s) => s.id === 'baoyi')!.now;
    const find = (g: string[]) => { for (let t = Date.UTC(2026, 0, 1); ; t += 864e5) { const d = new Date(t).toISOString().slice(0, 10), f = dayFacts(d); if (g.includes(f.gan + f.zhi)) return d; } };
    expect(say(find(['甲寅']))).toMatch(/专日.*古书多说吉，只忌出兵/);
    expect(say(find(['甲戌']))).toMatch(/制日.*平平/);
  });
  it('节俗：春联写在除夕，不写在初一；中元说明有的地方七月十四就办', () => {
    expect(JIESU.春节).not.toMatch(/春联/);
    expect(JIESU.除夕).toMatch(/贴春联/);
    expect(JIESU.中元节).toMatch(/七月十四/);
  });
});
