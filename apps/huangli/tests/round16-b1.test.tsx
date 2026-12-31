/**
 * fix16 B1（第七轮修复后独立回归 r1–r6）：选日子——冲合、婚嫁、结论说法。
 * 资料全部虚构。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { hunPlain, plainXz, upOff, xingPoHai, xphLine } from '../src/domain/plain';
import { recMind } from '../src/domain/hourSay';
import { chongLine, heedItems, hourBanSay, minorTail, minorWay, spouseWay } from '../src/domain/share';
import { chongSay, chongSayEv } from '../src/ui/common';
import { jiaSummary } from '../src/ui/JiaCard';
import { partnersHit, type Jia } from '../src/services/jia';

const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');

describe('B1-02、B1-03：冲到不主事的家人，按事给办法（今日、选日子、分享同一句）', () => {
  it('满月酒冲妈妈：要到场，不说「要到场的可以另挑」（x13）', () => {
    expect(minorTail(['妻子'], 'manyue', ['丈夫', '妻子'])).toBe('妻子要到场，只作提醒，介意的可以另挑');
    expect(spouseWay('妻子', 'manyue')).toBe('妻子要到场，介意的可以另挑');
    // 合并 A01a：句子用 A 的 chongSay（不主事的正冲只作提醒），B1-02 按事的办法（爸妈要到场）接在调用处 chongSayEv
    expect(chongSayEv([{ name: '妻子', zheng: true, gz: '甲戌' }], '狗', '这天', ['妻子'], 'manyue', ['丈夫', '妻子'])).toBe('这天正冲孩子妈妈（甲戌年生，属狗）：孩子妈妈要到场，介意的可以另挑'); // 第九轮 K1 余项：为孩子办的事，没起称呼的妻子叫孩子妈妈（同分享、日课单）
    // 合并冲突修（2026-12-12）：为孩子办的事主事的是孩子，爸妈正冲不说「不主事」；只是属相相冲照说「不是正冲」再接要到场
    expect(chongSayEv([{ name: '妻子', zheng: false }], '狗', '这天', ['妻子'], 'manyue', ['丈夫', '妻子'])).toBe('这天冲孩子妈妈（属狗）：不是正冲，当天留意即可；孩子妈妈要到场，介意的可以另挑');
    expect(chongSayEv([{ name: '妻子', zheng: true, gz: '甲戌' }, { name: '奶奶', zheng: true, gz: '甲戌' }], '狗', '这天', ['妻子', '奶奶'], 'manyue', ['丈夫', '妻子'])).toBe('这天正冲孩子妈妈（甲戌年生，属狗）：孩子妈妈要到场，介意的可以另挑；也正冲奶奶（甲戌年生，属狗）：当天留意即可'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
    expect(chongLine('庚辰', { names: ['妻子'], zheng: ['妻子'], ev: 'manyue', parents: ['丈夫', '妻子'] })).toBe('这天冲属狗、煞南；正冲妻子（属狗）；妻子要到场，介意的可以另挑');
    expect(chongLine('庚辰', { names: ['妻子', '奶奶'], zheng: ['妻子', '奶奶'], ev: 'manyue', parents: ['丈夫', '妻子'] })).not.toContain('妻子不主事');
    expect(chongLine('庚辰', { names: ['妻子'], ev: 'manyue', parents: ['丈夫', '妻子'] })).not.toContain('不主事');
    // 满月酒冲到奶奶（不是爸妈）仍照旧
    expect(minorTail(['奶奶'], 'manyue', ['丈夫', '妻子'])).toBe('奶奶当天留意即可，要去的可以另挑'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
  });
  it('安葬冲到家里人：入殓、封棺、下葬时回避（x20）', () => {
    expect(minorWay('anzang')).toBe('入殓、封棺、下葬时回避一下'); // 第九轮 S7（n1-T1）：不两个「即可」
    expect(chongLine('丙寅', { names: ['媽媽'], ev: 'anzang' })).toContain('当天留意即可，入殓、封棺、下葬时回避一下'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
    expect(chongLine('丙寅', { names: ['媽媽'], ev: 'anzang' })).not.toContain('要去的可以另挑');
  });
  it('上任入职、签约冲到配偶、宝宝：不用出面（k18、k6、k10）', () => {
    expect(spouseWay('王丽', 'shangren')).toBe('王丽不用出面就不碍事');
    expect(minorTail(['宝宝'], 'qiyue')).toBe('宝宝当天留意即可，不用出面就不碍事'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
    expect(chongSayEv([{ name: '宝宝', zheng: true, gz: '丙午' }], '马', '这天', ['宝宝'], 'qiyue')).toBe('这天正冲宝宝（丙午年生，属马）：当天留意即可，不用出面就不碍事');
    // 合伙人照合伙人那一句
    expect(minorTail(['合伙人老钱', '宝宝'], 'kaiye')).toBe('宝宝当天留意即可，不用出面就不碍事；合伙人老钱只作提醒，要一起出面的可以另挑'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
  });
  it('婚嫁看别人的婚期冲到表姐：不叫她「另挑」婚期（x17）', () => {
    expect(chongLine('癸卯', { names: ['表姐'], ev: 'jiaqu' })).toBe('这天冲属鸡、煞西；冲到表姐（属鸡）：当天留意即可，婚期按新人定，不必为此另挑'); /* 第八轮 R5：不再说「X不主事」（读着像说他不算数），统一「当天留意即可」 */
  });
  it('今日页（没选事）照旧', () => {
    // 合并 A01a（主会话定）：只是属相相冲的「当天留意即可」，不再叠「不主事，留意即可，要去的可以另挑」
    expect(chongSay([{ name: '奶奶', zheng: false }], '虎', '今天', ['奶奶'])).toBe('今天冲奶奶（属虎）：不是正冲，当天留意即可');
  });
  it('选日子页、分享都按事传进去（源码）', () => {
    const pick = pickSource;
    expect(pick).not.toMatch(/要到场的，可以另挑|要到场的可以另挑|也要去的，可以另挑`/);
    expect(pick).toMatch(/spouseWay\(owners\[nvZhi\] \?\? '他', event\)/);
    expect(src('ui/common.tsx') + '\n' + src('ui/AlmanacLeaf.tsx')).not.toMatch(/\$\{m\.join\('、'\)\}不主事，留意即可，要去的可以另挑/);
  });
});

describe('B1-04、B1-05：刑破害一句', () => {
  it('寅申既冲又刑：冲另说，不再说相刑（x16 妈妈属虎、申日）', () => {
    expect(xingPoHai('申', [['妈妈', '寅']])).toEqual([]);
    expect(xingPoHai('巳', [['妈妈', '寅']])).toEqual(['和妈妈（属虎）相刑']);
  });
  it('既六合又相破：括号里说完，和日课单同一句；不升等的说为什么', () => {
    expect(xingPoHai('寅', [['小雯', '亥']])).toEqual(['和小雯（属猪）既六合又相破（按六合算，相破只提醒）']);
    const no = xingPoHai('寅', [['新娘', '亥']], [], ['日支寅与本命戌三合']);
    expect(no[0]).toBe('和新娘（属猪）既六合又相破（这件事升等只看主事的那一位，这个六合不加分；相破只提醒）');
    expect(xphLine(no)).toBe(`这天${no[0]}`);
    expect(xphLine(['和你（属虎）相刑'])).toBe('这天和你（属虎）相刑，影响不大'); // 补做2（x3-T2）
    for (const x of [...xingPoHai('寅', [['a', '亥']]), ...no]) expect(x).not.toMatch(/，按六合算，|这件事不因这个六合升等，相/);
  });
  it('同一天只说一处：选中的那天最吉卡、列表不再说（源码）', () => {
    const pick = pickSource;
    expect(pick).toMatch(/xph\(d\)\.length && d\.date !== selected \? xphLine\(xph\(d\)\)/);
    expect(pick).toMatch(/xph\(f\)\.length > 0 && f\.date !== selected && !rank\.best\.some/);
  });
});

describe('B1-06：时辰提醒措辞', () => {
  it('a：推荐的时辰相刑说成「有点不顺，古书叫相刑」', () => {
    expect(recMind('黄道；只是和你（属虎）相刑，介意的可避开')).toBe('黄道；只是和你（属虎）有点不顺，古书叫相刑（只作提醒，不影响推荐）');
    // 夹着「和这天稍有相犯」的照旧
    expect(recMind('黄道；只是和这天稍有相犯、和你（属虎）相刑，介意的可避开')).toBe('黄道；只是和这天稍有相犯、和你（属虎）相刑（只作提醒，不影响推荐）');
  });
  it('c、d：埋儿杀说「旧说不利子嗣」并写出处，和同一行六十女那几个时辰一样', () => {
    const t = plainXz('女命壬申年生，申时犯埋儿杀', false, false, { 女主人: '晓晴' });
    expect(t).toBe('申时：旧说按晓晴的出生年不利子嗣（《剋择讲义》），只作提醒，信的避开即可');
    expect(t).not.toContain('对以后的子女不利');
  });
});

describe('B1-08：签约没选店铺不按合伙人提醒（源码）', () => {
  it('列表、最吉卡、详情、分享都要选了店铺', () => {
    // 第十一轮 r20-1：四处改用同一个函数 partnersHit；没选店铺的只看单独填的合伙人
    expect(pickSource).toContain('partnersHit(jia, palEv(event, saidW), placeName,'); // 搬厂、搬店同动工，也提合伙人（盲审六 x07m-8）
    expect(pickSource.match(/partnersHit\(jia, palEv\(ev, evL\), shop,/g)?.length).toBe(2);
    expect(src('ui/AlmanacLeaf.tsx')).toContain('partnersHit(jia, palEv(event, evSay), placeName,');
    const j = { places: [{ name: '一店', shan: '子', shop: true, partner: { name: '老王', year: 1985 } }], partners: [{ name: '阿伟', year: 1997 }] };
    expect(partnersHit(j, 'qiyue', '', '?丑').map((p) => p.name)).toEqual(['阿伟']);
    expect(partnersHit(j, 'qiyue', '一店', '?丑').map((p) => p.name)).toEqual(['老王', '阿伟']);
    expect(partnersHit(j, 'dongtu', '', '?丑').map((p) => p.name)).toEqual(['阿伟']);
    expect(partnersHit(j, 'jiaqu', '', '?丑')).toEqual([]);
  });
});

describe('B1-10：「三年内升官或添田宅」只对营造、上任、开业、买房说', () => {
  const s = '当天值日的九星是「煞贡」：吉星（名字里有「煞」字，其实是吉星），能化解不吉。古书说做大事碰上它，三年内升官或添田宅';
  it('婚嫁、出行、安葬、满月去掉；建房、开业留着', () => {
    for (const ev of ['jiaqu', 'chuxing', 'anzang', 'manyue']) expect(upOff(s, ev)).toBe('当天值日的九星是「煞贡」：吉星（名字里有「煞」字，其实是吉星），能化解不吉');
    for (const ev of ['xiuzao', 'kaiye']) expect(upOff(s, ev)).toBe(s);
    expect(upOff('这天有人专。古书说三年内升官、发财；另有吉神', 'chuxing')).toBe('这天有人专；另有吉神');
  });
  it('选日子各处、日课单都走 upOff（源码）', () => {
    expect(pickSource.match(/upOff\(/g)?.length).toBeGreaterThanOrEqual(2);
    expect(src('ui/ProView.tsx')).toMatch(/const tx = \(s: string\) => upOff\(/);
    expect(src('ui/common.tsx') + '\n' + src('ui/AlmanacLeaf.tsx')).toMatch(/text: upOff\(st0\.text, event\)/);
  });
});

describe('B1-15：几条「时辰不要选」合成一句（分享与详情同一句）', () => {
  it('合成', () => {
    const xs = ['按《剋择讲义》看女方的出生年，今年、本月、这天已有丑，时辰不要选巳时，否则犯「孤辰寡宿」（古书说主孤独）', '按《剋择讲义》看女方的出生年，今年、本月、这天已有丑，时辰不要选未时，否则犯「箭刃」（古书说不吉）'];
    expect(hourBanSay(xs)).toBe('这天时辰不要选巳时（新娘本命的孤辰）、未时（老书说不吉）（按《剋择讲义》看新娘的出生年）'); // 第八轮 R13-1（k14）：箭刃、夫星绝墓死这类名目说白话
  });
  it('u3 1/23（女 1999 己卯、男 1998 戊寅）：分享「要留意」只一句，不再逐条重复「按《剋择讲义》……已有丑」', () => {
    const j = eventMonth('2027-01', 'jiaqu', { bride: '卯', groom: '寅', brideGz: '己卯', groomGz: '戊寅' }).days.find((d) => d.date === '2027-01-23')!;
    const t = heedItems(j, [], { ev: 'jiaqu' }).map((x) => x.text).filter(Boolean);
    expect(t.filter((x) => x.includes('时辰不要选')).length).toBe(1);
    expect(t.join('；')).not.toMatch(/已有丑/);
  });
});

describe('B1-18：只知新娘时「对新郎不利」注明是妨夫月', () => {
  it('hunPlain', () => {
    expect(hunPlain('这个月（节气月十二月）对新郎不利，降一等')).toBe('这个月（节气月十二月）对新郎不利（按新娘的生肖查行嫁月表，叫「妨夫月」），降一等');
    expect(hunPlain('这个月（节气月十二月）对公婆不利，降一等')).toBe('这个月（节气月十二月）对公婆不利，降一等');
  });
});

describe('B1-24：婚嫁页上已婚的一套不说「只按一方算」', () => {
  const zhao: Jia = { name: '赵叔家', nanName: '赵叔', nvName: '赵婶', birth: '1965-06-06', shan: '午' };
  it('婚嫁页', () => {
    expect(jiaSummary(zhao, '', true, true)).toContain('赵叔属蛇（婚嫁按下面选的新人生肖算）');
    expect(jiaSummary(zhao, '', true, true)).not.toContain('只按一方算');
  });
  it('别的页照旧', () => {
    expect(jiaSummary(zhao, '', true)).toContain('（只填了一个人的生日，只按一方算）');
  });
});

describe('其余几条（源码）', () => {
  const pick = pickSource;
  const common = src('ui/common.tsx') + '\n' + src('ui/AlmanacLeaf.tsx');
  it('B1-07：最吉卡说正冲的长辈', () => expect(pick).toMatch(/fix16 B1-07/));
  it('B1-11：俗忌日子按先后，名目里有「逢」不再「逢…逢」', () => expect(pick).toMatch(/\[\.\.\.ds\]\.sort\(\)[^\n]*\/逢\|\^按\/\.test\(n\) \? '：' : '逢'/)); // 第八轮第二轮 share#7（T6.3）：「按闽台通书……」也不加「逢」。原断言：/逢/.test(n)
  it('B1-12：没过去的月份不说「剩下的」', () => expect(pick).toMatch(/isGood\(d\) && d\.date < from\) \? `本月剩下的日子没有宜/));
  it('B1-13：浮条月份只写一次', () => {
    expect(pick).not.toMatch(/alm-bar-short/);
    expect(pick).toMatch(/\{m\}月<i className="alm-bar-what">\{top \? '宜' : ''\}\{doL\}<\/i>/);
  });
  it('B1-14：跨立春的横幅标出起止日期和节气当天的处理', () => {
    expect(pick).toMatch(/md\(span.from\).*至.*md\(span.to\).*降一等/);
    expect(pick).toContain("dz ? '冬至' : '立春'");
    expect(pick).toContain('从${boundary}当天起，不再按这一条降等');
    expect(pick).toContain('从${boundary}当天起降等，此前的日子不受影响');
  });
  it('B1-16：最近那天不在今年就写年份', () => expect(pick).toMatch(/const nextYr = /));
  // 2026-12-16：宜栏只列吉的，不再挂「按这件事合看」小签
  it('B1-17：宜栏不挂「按这件事合看」', () => expect(common).not.toMatch(/tagMany|合看：<b/));
  it('B1-19：套名不夹在书名号里', () => expect(pick).toMatch(/`我家「\$\{jia\.name\}」`/));
  it('B1-20：这页的事不吉也照列；安床不说「为王太太办的事」', () => {
    expect(common).toMatch(/!isSkip\(x\) \|\| !!poor\?\.\(x\)/);
    expect(common).not.toMatch(/为\{host\[0\]\.name\}办的事/);
  });
  it('B1-21：「宜忌和上面一样」不再接「这一行另算」', () => {
    expect(common).not.toMatch(/按\{who\}看，宜忌和上面一样/);
    expect(common).toMatch(/leaf-mine-same/); // 2026-12-17：和通用一样就整行不显示
  });
  it('B1-22：「不论办什么事」用今日页同一份等级', () => expect(common).toMatch(/all: \(label: string\) => at\(label\)/));
  it('B1-23：为谁办选了别人时宜栏写明按我家谁算', () => expect(common).toMatch(/const forOther = FOR_WHO\.has\(event\)/));
});
