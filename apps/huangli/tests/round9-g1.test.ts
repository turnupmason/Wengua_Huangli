/** 第九轮修1（日课单）：称呼统一、0 候选原因、工期、家用版白话、冲人、时辰。资料一律虚构。 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { whoSay, COUPLE_WHO } from '../src/domain/say';
import { candBound, candRange, chongNamedLine, gongqiOf, importDiff, newCommission, orderWarnings, type Commission } from '../src/domain/pro';
import { homeLore, homeSix, sameTopic, tsWed, yinDay, zxPlain } from '../src/ui/ProView';

const pro = readFileSync(resolve('src/ui/ProView.tsx'), 'utf8');
const C = (o: Partial<Commission>): Commission => ({ ...newCommission('zhuangxiu', '2027-03', new Date('2026-12-19T10:00:00+08:00')), ...o });

describe('J1：日课单同一张单子只一种叫法', () => {
  it('婚嫁按新郎、新娘换掉服务器原话里的女方、男方、事主（槟榔杀、小利月、当梁日）', () => {
    expect(whoSay('这天是女方（属虎）的槟榔杀日（正槟榔杀）', COUPLE_WHO)).toBe('这天是新娘（属虎）的槟榔杀日（正槟榔杀）');
    expect(whoSay('正月是女方的「小利月」', COUPLE_WHO)).toBe('正月是新娘的「小利月」');
    expect(whoSay('按女方生肖（属虎），这天是「当梁日」', COUPLE_WHO)).toBe('按新娘生肖（属虎），这天是「当梁日」');
    expect(whoSay('按事主的生肖（属羊），时辰不要选申时', COUPLE_WHO)).toBe('按新郎的生肖（属羊），时辰不要选申时');
    expect(whoSay('男方父母（公婆）已不在', COUPLE_WHO)).toBe('男方父母（公婆）已不在');
  });
  it('日课单整页走 tidy 的 pageWho；资料栏写「新郎（男方）」「新娘（女方）」', () => {
    expect(pro).toContain("setPageWho(c0.type === 'marriage' ? COUPLE_WHO : { 男: mainName(c0), 女: '女主人' });");
    expect(pro).toContain("const who = k === 'bride' ? '新娘（女方）' : '新郎（男方）';");
  });
  it('纳采、安床的太岁冲新人：嫁娶同级排后，并进原括号，不两个括号连着', () => {
    expect(tsWed('今年太岁冲新娘（属牛）的生肖，整年都要留意（不碍事；民间习惯年初拜太岁）')).toBe('今年太岁冲新娘（属牛）的生肖，整年都要留意（不碍事；民间习惯年初拜太岁；嫁娶同样好的日子里排后）');
    expect(pro).not.toContain('嫁娶一项另降一等');
    expect(pro).not.toContain('嫁娶一项已降一等');
  });
});

describe('J4：没填工期按两个月排（F29 B；盲审五 w57m-13 起和「我的」同一个数）', () => {
  const c = C({ items: ['dongtu', 'anmen', 'anzao', 'banjia', 'anchuang'] });
  const at = (d: Record<string, string>) => (id: string) => d[id];
  it('装修入伙：安门、安灶从开工后约一个月起，入宅在开工两个月后', () => {
    expect(gongqiOf(c)).toBe(60);
    expect(candBound(c, 'anmen', at({ dongtu: '2027-03-06' }))!.date).toBe('2027-04-05');
    expect(candBound(c, 'banjia', at({ dongtu: '2027-03-06', anmen: '2027-03-21', anzao: '2027-03-22' }))!.date).toBe('2027-05-05');
    expect(gongqiOf({ ...c, gongqi: 90 })).toBe(90);
  });
  it('开店勾了装修同样问工期、安门不在装修开工次日', () => {
    const k = { ...newCommission('kaidian', '2027-01'), items: ['qiyue', 'dongtu', 'anmen', 'banjia', 'kaiye'] } as Commission;
    expect(gongqiOf(k)).toBe(60);
    expect(candBound(k, 'anmen', at({ qiyue: '2026-12-30', dongtu: '2027-01-01' }))!.date).toBe('2027-01-31');
    expect(gongqiOf({ ...k, items: ['kaiye'] })).toBeUndefined();
  });
  it('安门、安灶同一天进定稿核对', () => {
    expect(orderWarnings('zhuangxiu', at({ dongtu: '2027-03-06', anmen: '2027-04-17', anzao: '2027-04-17' }), true, 60).some((w) => w.text.startsWith('安门和安灶定在同一天'))).toBe(true);
  });
});

describe('J5：日课单文字', () => {
  it('剃胎头满月逢丁：不说「逢丁前移」', () => {
    const c = { ...newCommission('baobao', '2026-12'), zhuBirth: '2026-11-20' } as Commission;
    const b = candBound(c, 'titai', () => undefined)!;
    expect(b.label).toBe('满月前一天（12月18日；满月那天是丁日，老说法丁日不剃头）');
    expect(pro).toContain('已经过了，从今天起');
  });
  it('整年提醒跨年的候选写年份', () => {
    expect(candRange('五黄到坐山', ['2027-09-29', '2028-01-18'], 5)).toBe('五黄到坐山（2027年9月29日至2028年1月18日的候选）');
    expect(candRange('五黄到坐山', ['2027-09-29', '2027-11-18'], 5)).toBe('五黄到坐山（9月29日至11月18日的候选）');
  });
  it('专业版不说「已超出委托的月份」；退一步一天一行、非婚嫁不提新人', () => {
    expect(pro).not.toContain('已超出委托的月份');
    expect(pro).not.toContain('不算这几条是「');
    expect(pro).toContain("`退一步：只犯整年一条${c.type === 'marriage' ? '（或对新人不利月一条）' : ''}、其余都好的几天`");
  });
  it('寅日：出殡卡不说下葬、除灵；和卡头同一说法', () => {
    const t = '这天是寅日：彭祖百忌说「寅不祭祀」，《协纪》这天也忌祭祀，下葬、除灵当天一般都要祭拜，留意';
    expect(yinDay(t, { label: '出殡（移柩）', ruleEvent: 'chubin' })).toBe('这天是寅日（老口诀说这天不宜祭拜，彭祖百忌「寅不祭祀」），《协纪》这天也忌祭祀，出殡当天一般也要祭拜，留意');
    expect(yinDay(t, { label: '安葬', ruleEvent: 'anzang' })).toContain('下葬当天一般都要祭拜');
  });
});

describe('J6：家用版核对单说家常话', () => {
  it('坐山的老讲究合成一句、写明是哪几条；说好的那几条不列（第十轮 p19-N5：程序没算的勾绞等也不列）', () => {
    const xs = ['坐向专忌（《剋择讲义》艮山）：剑锋杀（未年 丑月），书说俗忌安葬', '坟坐艮山这天还逢「金神七煞（月、日）」（《铅弹子》说是凶星，到这一方不太好）', '这个月到坟坐艮山的紫白星是「九紫」，《铅弹子》说是好方', '另有勾绞、土禁、八座冰消等讲究，在意的可以再请懂行的人看', '这天和宅主三合'];
    const out = homeLore(xs, '坟');
    expect(out).toHaveLength(2);
    expect(out[0]).toBe('这天和宅主三合');
    expect(out[1]).toBe('坟的朝向这天另有几条老讲究：剑锋杀、金神七煞（老通书的说法），只是提醒、不影响等级；在意的可以另挑一天，或再请懂行的人看');
    expect(zxPlain(['这个月到坟坐艮山的紫白星是「九紫」，《铅弹子》说是好方'], '坟')).toBe('');
  });
  it('六十女、回头贡杀、天贼、禄日相抵说成家常话', () => {
    expect(homeSix('按《剋择讲义》看女主人的出生年（丙子）：这天按闽台通书只算半吉；时辰不要选戌、酉时')).toBe('这天对女主人（属鼠）只算半吉；时辰别选戌、酉时');
    expect(homeSix('今年、本月、这天已有午、未，按事主的生肖（属羊），时辰不要选申时，否则凑成「回头贡杀」')).toBe('申时别用：按事主的生肖（属羊），这个时辰不利');
    expect(homeSix('《剋择讲义》：这天逢天贼日：书说用丙日丙时、明星时或娄金狗时可制')).toBe('《剋择讲义》：这天逢天贼日，书上说挑对时辰能化解，不必太在意');
    expect(homeSix('这天是宅主出生年的「禄」日（主有福气、财禄，本来是「上吉」；这天另有不利，相抵后是「次吉」）')).toBe('这天是宅主出生年的「禄」日（主有福气、财禄），更好一些');
  });
});

describe('J7：冲人', () => {
  it('客户单正冲照说「正冲」，属相相冲的「当天也留意」；本人不叫「家里的我」', () => {
    const k = { ...newCommission('kaidian', '2027-01'), home: true, items: ['kaiye'], family: [{ name: '阿伯', gz: '壬寅', rel: '合伙人' }, { name: '我', gz: '丙寅' }] } as Commission;
    const line = chongNamedLine(k, 'kaiye', '2027-01-29', '戊申', true);
    expect(line).toContain('；正冲合伙人阿伯（属虎，天克地冲），介意的可以另挑');
    expect(line).toContain('；我（属虎）当天也留意');
    expect(line).not.toContain('家里的我');
  });
});

describe('J7：宝宝日课长辈不叫成「爸爸」和孩子爸爸混', () => {
  it('「我家」长辈爸爸写「家里长辈爸爸」', () => {
    const k = { ...newCommission('baobao', '2027-01'), home: true, zhuBirth: '2026-12-01', family: [{ name: '爸爸', gz: '甲戌' }, { name: '孩子爸爸', gz: '乙亥', rel: '孩子爸爸' }] } as Commission;
    const line = chongNamedLine(k, 'manyue', '2027-01-08', '庚辰', true);
    expect(line).toContain('家里长辈爸爸（属狗');
    expect(line).not.toContain('家里的爸爸');
  });
});

describe('J9、J10：导入差异、核对单同一件事不两说', () => {
  it('导入冲突列出哪里不同', () => {
    const a = { ...newCommission('marriage', '2027-01'), id: 'x', choices: { jiaqu: { date: '2027-02-26' } } } as Commission;
    expect(importDiff(a, { ...a, choices: { jiaqu: { date: '2027-03-05' } } })).toEqual(['嫁娶：本机2月26日，文件3月5日']);
    expect(importDiff(a, { ...a, client: '乙女士（虚构）' })).toEqual(['称呼不同']);
  });
  it('✕ 已说的杨公忌、值日星宿不再在「·」「✓」里说；月德说一次；当天另有 ✕ 时整年那句不说「不是这天本身不好」', () => {
    const out = sameTopic([
      ['✕', '逢杨公忌，诸事不宜'],
      ['·', '这天逢杨公忌：协纪诹吉认为不可靠，按老规矩差一些'],
      ['✕', '值日参宿造床安床不吉'],
      ['·', '值日的参宿古书说吉利（对安床不算）'],
      ['✓', '这天有天德、月德'],
      ['✓', '这天逢月德，古书说能化解不吉'],
      ['·', '房子的朝向有整年的讲究（年克山家），这一年动工都受影响，不是这天本身不好（差一些）'],
    ]);
    expect(out.map(([, x]) => x)).toEqual(['逢杨公忌，诸事不宜', '值日参宿造床安床不吉', '这天有天德、月德', '房子的朝向有整年的讲究（年克山家），这一年动工都受影响（差一些）']);
  });
});
