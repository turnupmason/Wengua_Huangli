/**
 * 第十轮独立回归（regress10，2026-12-12）后的修复。资料全部虚构。
 */
import { pickSource } from './pickSource';
import { describe, expect, it } from 'vitest';
import { yankeFestSay } from '../src/domain/almanacShared';
import { taishenHeed } from '../src/domain/taishen';
import { jielingOf } from '../src/ui/common';

describe('B3-28：免费版宴客开席逢节日也说照常办（和会员同一句）', () => {
  it('免费（没有逐日结论）按撕页节日认', () => {
    expect(jielingOf('yanke', null, { festival: '春节', jieqi: '', lunarLabel: '正月初一' })).toBe('春节');
    expect(jielingOf('yanke', null, { festival: '元旦', jieqi: '', lunarLabel: '冬月廿四' })).toBe('元旦');
    expect(jielingOf('yanke', null, { festival: '', jieqi: '', lunarLabel: '冬月廿五' })).toBe('');
    expect(yankeFestSay('春节')).toBe('这天是春节：按节令一家人聚餐、团圆饭的，照常办，不必另挑日子');
  });
  it('会员仍取逐日结论里的那句', () => {
    expect(jielingOf('yanke', { cautions: [`${yankeFestSay('元旦')}；下面的等级是给另外择日办的人看的`] }, null)).toBe('元旦');
  });
});

describe('安灶胎神月：最吉卡不直接叫人改期', () => {
  it('月胎神在灶（含这天也在灶）：介意的才改，等级不变', () => {
    // 1.28.0（D-0024 第 13 点）：安灶胎神月同安床排后，说法同安床
    expect(taishenHeed('冬月初七', '甲午', 'anzao')).toBe('农历冬月胎神在灶、这天不在，安灶能等的过了农历冬月再办，等不了的这天可以办');
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { suDup } from '../src/domain/plain';
const src = (p: string) => readFileSync(resolve(__dirname, '../src', p), 'utf8');

describe('g5：日课单与选日子同一说法', () => {
  it('C2-11 合并回退：日课单推荐时辰「通关、化泄」照 hourSay 表说坐向，不说「克宅主」', () => {
    const pro = src('ui/ProView.tsx');
    expect(pro).not.toMatch(/能调和这天克\$\{p\}的不利/);
    expect(pro).toMatch(/能调和这天五行克坐向的不利/);
    expect(pro).toMatch(/能补这天泄坐向的不利/);
  });
  it('选日子安葬牛宿不说两遍（suDup 选日子也用）', () => {
    expect(suDup('值日的牛宿，老说法不吉', { ji: ['值日星宿忌（今日牛宿）'] })).toBe(true);
    expect(suDup('值日星宿（牛宿）的老说法不吉，只作参考', { ji: [] })).toBe(false);
    expect(pickSource.match(/suDup\(/g)?.length).toBeGreaterThanOrEqual(2);
  });
  it('C2-22：核对单「只有……以后能用」并成一行；自定凶日说出原因', () => {
    const pro = src('ui/ProView.tsx');
    expect(pro).toMatch(/heed\.filter\(\(x\) => !\(lateOf\(it\) && x\.startsWith\(lateOf\(it\)\)\)/);
    expect(pro).toMatch(/plainBooks\(j\.zonghe, tierOf\(j\)\)\}），/);
  });
});

describe('g2：为孩子办的事，详情「和宝宝的配合」、满月前的日子也不说爸妈「不主事」', () => {
  it('源码：配合块用 chongSayEv；满月前详情带 chongEv', () => {
    const pick = pickSource;
    expect(pick).toMatch(/chongSayEv\(famHit,/);
    expect(pick).toMatch(/chongEv=\{selEarly && event !== 'all' \? event : undefined\}/);
  });
});

import { matchZhougong, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';
describe('g6：解梦', () => {
  const zg: ZhougongEntry[] = JSON.parse(readFileSync(resolve(__dirname, '../../../docs/sources/data/B097-zhougong.json'), 'utf8')).entries;
  it('开车上高速抛锚不配车行、四路通吉句，不说好兆头', () => {
    const q = '梦见开车上高速公路，车子抛锚了';
    const ju = matchZhougong(zg, q).map((e) => e.ju).join('|');
    expect(ju).not.toMatch(/车|四路通/);
    expect(oldSay(q).tone).not.toBe('吉');
    expect(matchZhougong(zg, '梦见开车').length).toBeGreaterThan(0);
  });
  it('奶茶洒了一地不配地裂、地动', () => {
    expect(matchZhougong(zg, '梦见奶茶洒了一地').map((e) => e.ju).join('|')).not.toMatch(/地裂|地动/);
  });
});

describe('g6：免费开通卡', () => {
  it('不看房子的事不提房子朝向（源码）', () => {
    expect(pickSource).toMatch(/jia\.noHouse \|\| !needsHouse\(event\)/);
  });
});

import { pushedWhy } from '../src/domain/pro';
describe('g4：日课单', () => {
  it('俗忌排后说出名字（元宵）', () => {
    const d = { date: '2027-02-20', cautions: ['民间习俗：正月十五元宵，一般在家团圆，少办喜事（只提醒，等级不变）'], zonghe: undefined };
    expect(pushedWhy([d])).toContain('逢元宵（民间俗忌）');
  });
  it('已定的安床不在现列月份里不说「见上面」；只有大孩子时说清为什么带不进来（源码）', () => {
    const pro = src('ui/ProView.tsx');
    expect(pro).toMatch(/inRange\(\{ date: choice\.date \}\) && good0\.some\(\(d\) => d\.date === choice\.date\)/);
    expect(pro).toMatch(/孩子都已过了百日，不在这里列/);
  });
});

import { plainZonghe } from '../src/domain/plain';
describe('第十一轮回归 h1', () => {
  it('相合不升等那条原话不进「不利」', () => {
    const z = { tier: '凶', base: '平', yes: [], no: [], why: ['说宜：无；说忌：无', '逢往亡、归忌：和我家相合也不升等，降的一等不被相合抵掉', '往亡日（《协纪》忌出行），降一等'] } as never;
    expect(plainZonghe(z).bad.join('|')).not.toMatch(/降的一等不被相合抵掉|和我家/);
  });
  it('分享逐条：不升等那步不写「降一等」；准备结婚一人办的事称呼按本人（源码）', () => {
    expect(src('domain/share.ts')).toContain('if (/不升等$/.test(s)) continue;'); // 第八轮 T1：分享不再逐级报等级，相合不升等那步直接跳过（原断言旧写法 move || '，降一等'）
    expect(pickSource).toMatch(/jia\.engaged && ENGAGED_SELF\.has\(event\)/);
  });
});

import { chongFamilyOf } from '../src/domain/pro';
describe('第十一轮回归 h2', () => {
  it('宝宝日课：「我家」叫老公、老婆的，单子上写孩子爸爸、孩子妈妈；别的日课照旧', () => {
    const fam = [{ name: '老公', gz: '戊午' }, { name: '公公', gz: '庚午', rel: '' }] as never;
    expect(chongFamilyOf({ family: fam, type: 'baobao' } as never, '丙子')).toEqual(['孩子爸爸（属马）', '家里的公公（属马）'].map((x, i) => (i ? chongFamilyOf({ family: fam } as never, '丙子')[1] : x)));
    expect(chongFamilyOf({ family: fam, type: 'ruzhai' } as never, '丙子')[0]).toBe('家里的老公（属马）');
  });
  it('只有本命年时折叠按钮不说「太岁」；白底图文件名不叫红单（源码）', () => {
    expect(src('ui/AlmanacLeaf.tsx')).toMatch(/val\.length && !lightBy\.length \? `\$\{names\(val\)\}的本命年` : '太岁'/) // 第九轮 iOS 终版：前一句已说冲太岁的说「别的太岁」;
    expect(src('ui/ProView.tsx')).toMatch(/mourn \|\| noBg \? '竖排单' : '红单'/);
  });
});
