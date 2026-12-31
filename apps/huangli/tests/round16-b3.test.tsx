/**
 * fix16 B3（第七轮修复后回归 r1–r6）：选日子各事项细项、时辰与详情。都只改说法，不改等级。
 */
import { pickSource } from './pickSource';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { basisOf, eventMonth, judgeAs } from '../server/almanac';
import { BLACK_OK, downWhy, plainZonghe, tierTrace, wgFreeLine } from '../src/domain/plain';
import { hourWhy, hourWindow, usableWindow } from '../src/domain/hourSay';
import { taishenHeed } from '../src/domain/taishen';
import { bestCaution } from '../src/domain/rank';
import { tierLine } from '../src/domain/share';
import { splitWhy, nightUse } from '../src/ui/PickView';
import type { AlmanacZonghe } from '../src/domain/almanacShared';

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const z = (o: Partial<AlmanacZonghe>): AlmanacZonghe => ({ tier: '上吉', key: [], yes: ['玉匣记', '协纪辨方书'], no: [], dengdi: '', why: ['说宜：玉匣记；说忌：无'], mapped: true, ...o } as unknown as AlmanacZonghe);

describe('B3-02 排序参考不接「照常可以办」', () => {
  it('上吉、次吉、平的日子都不说', () => {
    for (const tier of ['上吉', '次吉', '平'] as const) {
      const s = plainZonghe(z({ tier, why: ['说宜：玉匣记；说忌：无', '协纪宜忌等第：上次（闭日）'] })).bad.join('\n');
      expect(s).toMatch(/排序参考：这天逢闭日/);
      expect(s).not.toMatch(/照常可以办/);
    }
  });
});

describe('B3-03 理发 12/27 一个人：小标题与「另有几处小不利」', () => {
  it('只按一个人算的不说「和家里人相冲」；第一行数的是「✕ 不利」里真列出的（不数排序参考、不碍事的黑道日）', () => {
    const s = pickSource;
    expect(s).toMatch(/这件事主要避开和\$\{zhu\?\.gz && \(!zhu\.nv \|\| zhu\.one\)/); // D-0036 第 3 条：一个人按「我家」单身认，不再 gz 等于 nv
    expect(s).toMatch(/bad: isGood\(j\) \? \(plain\?\.bad \?\? \[\]\)\.filter\(\(r\) => !r\.startsWith\('排序参考'\) && !\/\^这天是黑道日\/\.test\(r\)\)\.length/);
  });
});

describe('B3-05 理发时段外', () => {
  it('不说「店里开门的可用」', () => {
    expect(nightUse('titou', false)).not.toMatch(/店里开门的可用/);
    expect(nightUse('titou', false)).toMatch(/只作参考/);
  });
});

describe('B3-07 剃胎头推荐时段 7–19 点', () => {
  it('推荐不含戌时；「能不能用」仍按 7–21 点（等级不变）', () => {
    expect(hourWindow('titai')).not.toContain('戌');
    expect(usableWindow('titai')).toContain('戌');
    expect(usableWindow('titai')).toBe(hourWindow());
  });
});

describe('B3-08 同值白虎两天一个说法', () => {
  it('几部书合看是平、因我家降成凶的，黑道日照样「不碍事」，不进不利', () => {
    const p = plainZonghe(z({ tier: '凶', base: '平', why: ['说宜：玉匣记；说忌：无', '黑道'] }));
    expect(p.lines).toContain(BLACK_OK);
    expect(p.bad.join('')).not.toMatch(/这天是黑道日/);
    const q = plainZonghe(z({ tier: '凶', base: '凶', why: ['说宜：玉匣记；说忌：无', '黑道'] }));
    expect(q.bad.join('')).toMatch(/这天是黑道日/); // 通读 B87：不再接「（不太吉利）」
  });
});

describe('B3-09 时段外只说一遍', () => {
  it('「能用的只在时段外」已列的，不再折「时段外还有」', () => {
    const s = pickSource;
    expect(s).toMatch(/xs\.length > 0 && \(pmU\.length > 0 \|\| !\(!best\.length && !u\.calm\.length && !u\.after\.length && u\.out\.length\)\) && <NightGood/);
    expect(s).toMatch(/best\.length \? night : night\.filter\(\(h\) => !pmU\.includes\(h\)\)/); // 出殡列在上面的午后时辰，折起来的不再列（y51m-4）
    expect(s).toMatch(/xs\.length > 0 && !outSaid && <NightGood/);
  });
});

describe('B3-11 归忌说法', () => {
  it('「为什么」不说「逢忌回家的日子」，说「逢归忌（……）」', () => {
    const j = judgeAs('chuxing', '2026-12-18');
    const d = eventMonth('2026-12', 'chuxing', undefined, { gz: '戊寅' }).days.find((x) => x.date === '2026-12-18')!;
    expect(j.cautions.some((c) => c.startsWith('归忌日'))).toBe(true);
    const t = tierTrace(d).text;
    expect(t).toMatch(/逢归忌（/);
    expect(t).not.toMatch(/逢忌回家的日子/);
  });
  it('复制文字（升降一句）说回程另挑', () => {
    const d = eventMonth('2026-12', 'chuxing', undefined, { gz: '戊寅' }).days.find((x) => x.date === '2026-12-18')!;
    expect(tierLine(d)).toMatch(/逢归忌（[^）]+），出发可以，回老家、回程的另挑日子/); // 第九轮 S1（x10-B2）：只因归忌降等的说「出发可以」 // 第八轮 T1：不报「降成「X」」（原断言「逢归忌（……），降成「X」；回老家……」）
  });
  it('免费预告、免费那一天同一句', () => {
    expect(wgFreeLine(['归忌'], 'chuxing')).toBe('这天逢归忌（古书说忌远行回家），所以差一些；回老家、回程的另挑日子');
    expect(wgFreeLine(['归忌'], 'banjia')).toBe('这天逢归忌（古书说忌搬家），所以差一些');
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/!jd && !go && !freeWhy && !!freeWg\?\.length && `\$\{\/凶\/\.test\(tier\) \? wgFreeLine\(freeWg, event\)\.replace\('，所以差一些', '，也是原因之一'\)[^:]*: wgFreeLine\(freeWg, event\)\}。`/); // 第九轮二遍回归 N-E：凶的不说「差一些」
  });
});

describe('B3-12 胎神在灶的最吉日不自相矛盾', () => {
  it('这天胎神正在灶：介意的另挑（只提醒，等级不变）', () => {
    const s = taishenHeed('二月初八', '甲寅', 'anzao') || taishenHeed('二月初八', '丙寅', 'anzao');
    for (const gz of ['甲子', '乙丑', '丙寅', '丁卯', '戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥']) {
      const t = taishenHeed('二月初八', gz, 'anzao');
      if (t) expect(t).toBe('这天胎神正在灶，老讲究先别动灶，安灶另挑一天');
    }
    expect(s).toBe('这天胎神正在灶，老讲究先别动灶，安灶另挑一天');
  });
});

describe('B3-13 凶时辰一句不绕', () => {
  it('凶时辰不再「虽……几部古书仍说不宜」', () => {
    let n = 0;
    for (const d of ['2026-12-18', '2027-02-20', '2027-01-05']) {
      for (const h of basisOf(d, 'kaiye', undefined, { gz: '辛未', nv: '癸酉', shan: '巽' }).hours ?? []) {
        if (h.verdict !== '凶') continue;
        n++;
        expect(hourWhy(h)).not.toMatch(/仍说不宜/);
      }
    }
    expect(n).toBeGreaterThan(0);
  });
});

describe('B3-15、B3-23 交节当天北京时间只说一次；凌晨交节不说「只有 X 以后能用」', () => {
  it('晚上交节：同一句后半说「那时才交」', () => {
    const d = eventMonth('2027-01', 'banjia').days.find((x) => x.date === '2027-01-05');
    const c = d?.cautions.find((x) => x.startsWith('只有北京时间')) ?? '';
    if (c) {
      expect(c).toMatch(/^只有北京时间 22:10 以后能用：那时才交小寒/);
      expect(c.match(/北京时间 22:10/g)).toHaveLength(1);
    }
  });
  it('凌晨 3:40 交惊蛰、时段 7–19 点：说时段里能用的是哪几个，不说「只有北京时间 3:40 以后能用」', () => {
    const d = eventMonth('2027-03', 'zhuangxiu', undefined, { gz: '丙子', shan: '癸' }).days.find((x) => x.date === '2027-03-06')!;
    const c = d.cautions.filter((x) => /^只有/.test(x));
    expect(c.join('')).not.toMatch(/只有北京时间 3:40 以后能用/);
    expect(c[0]).toMatch(/^只有[^：]+能用：这件事一般在 7–19 点办，别的时辰都不合适$/); // 第十轮复测 p29-6：凌晨交节不当理由
  });
});

describe('B3-17 节令当天结论不用红', () => {
  it('事项章已去掉（U-15），第一句节令当天不配 is-ji，等级字只在吉、凶时上色', () => {
    expect(src('src/ui/common.tsx') + '\n' + src('src/ui/AlmanacLeaf.tsx')).not.toMatch(/className={`leaf-verdict/);
    expect(src('src/ui/AlmanacLeaf.tsx')).toMatch(/leaf-sum \$\{jt === '平' \? 'is-flat' : good \? 'is-yi' : jl \|\| goGo\(event, '', goName\) \? '' : 'is-ji'\}/);
    expect(src('src/redesign.css')).toMatch(/\.leaf-sum\.is-ji \.leaf-tier \{ color: var\(--xiong\); \}/);
  });
});

describe('B3-20 最好的一天逢杨公忌也提一句', () => {
  it('求医 12/29（一个人女 1998）最好的一天，要留意里说杨公忌只管大事', () => {
    const d = eventMonth('2026-12', 'qiuyi', undefined, { gz: '戊寅', nv: '戊寅' }).days.find((x) => x.date === '2026-12-29')!;
    expect(d.zonghe?.why.some((w) => w.startsWith('杨公忌日：'))).toBe(true);
    expect(bestCaution(d)).toMatch(/杨公忌：老说法只管婚嫁、动土这类大事，这件事不降等/);
  });
});

describe('B3-21、B3-25 详情理由分组', () => {
  const cons = [{ mark: '✕', text: '甲' }, { mark: '·', text: '留意：丙', note: true }];
  it('不宜的日子「✓ 有利」整组列出（第一行数的就是这几条）；「· 留意」下面不再以「留意：」开头', () => {
    const w = splitWhy(['一', '二', '三'], cons, false);
    expect(w.shown.find((g) => g.head === '✓ 有利')!.items.map((x) => x.text)).toEqual(['一', '二', '三']);
    expect(w.shown.find((g) => g.head === '· 留意')!.items.map((x) => x.text)).toEqual(['丙']);
    expect(w.rest).toHaveLength(0);
  });
  it('能办的日子「✕ 不利」整组列出', () => {
    const w = splitWhy(['一'], [{ mark: '✕', text: '甲' }, { mark: '✕', text: '乙' }, { mark: '✕', text: '丙' }], true);
    expect(w.shown.find((g) => g.head === '✕ 不利')!.items).toHaveLength(3);
  });
});

describe('B3-27 降一等又封顶平，两步都说', () => {
  it('不再只说「因此降了一等」（读出来是次吉）', () => {
    const t = downWhy(z({ tier: '平', base: '上吉', why: ['说宜：玉匣记；说忌：无', '这件事的时段里没有能用的时辰，最多算「平」'], xz: { cls: '通用', veto: [], minor: ['本命旬空日'], good: [], notes: [] } }));
    expect(t).toMatch(/本是「上吉」，降一等成「次吉」；这件事一般办的时段里又没有能用的时辰，所以最多只算「平」/);
    const u = downWhy(z({ tier: '次吉', base: '上吉', why: ['说宜：玉匣记；说忌：无'], xz: { cls: '通用', veto: [], minor: ['本命旬空日'], good: [], notes: [] } }));
    expect(u).toMatch(/因此降了一等$/);
  });
});

describe('B3-28 元旦宴客', () => {
  it('节日一家人聚餐照常，结论第一句就说（按节令）', () => {
    const c = judgeAs('yanke', '2027-01-01').cautions;
    expect(c.some((x) => /^这天是元旦：按节令一家人聚餐/.test(x))).toBe(true);
    expect(judgeAs('yanke', '2027-01-02').cautions.some((x) => /按节令/.test(x))).toBe(false);
    expect(judgeAs('kaiye', '2027-01-01').cautions.some((x) => /按节令/.test(x))).toBe(false);
  });
});

describe('B3-10、B3-14、B3-16、B3-18、B3-19、B3-22、B3-24、B3-26 页面说法', () => {
  const s = pickSource;
  it('列表：几条合起来降一等的都写出来', () => expect(s).toMatch(/合起来降了一等/));
  it('安床、安灶页三煞不说「只搬进去」', () => expect(s).toMatch(/ev === 'anchuang' \? '只安床、不动工就不受影响'/));
  it('今日「现在」按北京时间的设定走', () => expect(src('src/ui/TodayView.tsx')).toMatch(/const clock = nowClock\(\);/));
  it('婚嫁降等参考不写成可办的周末', () => {
    expect(s).toContain('婚嫁降等后为「凶」的周末');
    expect(s).not.toContain('降一等也能办');
  });
  it('全年列表标题和正文同一说法、同一条数', () => expect(s).toMatch(/如果不算「\{reliefWhy\.short\}」\{reliefN > 1/));
  // 走查 2026-12-20：没填我家的也不在当天详情里说（页头「我家」一行已请人填），已填的更不说
  it('「我家」已填的不说「填了我家」', () => { expect(s).not.toMatch(/填了「我家」，还会配合/); expect(s).toMatch(/!zhu && zhuOf\(jia\) && FOR_WHO\.has\(ev\)/); });
  it('考试：对方定的照常去，只说一次', () => {
    expect(s).toMatch(/考试、面试的日子和钟点多是对方定的，照常去/);
    expect(s).not.toMatch(/按时到场要紧|出门时间能自己定的/); // 通读 C47：页头一句说清，不说三遍
  });
  it('换店铺、朝向后还停在原来那天', () => expect(s).toMatch(/const keep = !!selected\?\.startsWith\(month\)[^;]*; if \(event !== 'all' && !keep\) setAutoPick\('month'\)/));
});
