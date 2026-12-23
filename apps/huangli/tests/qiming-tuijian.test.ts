/** 起名推荐名单（第二轮试用第三节 I）：三才不凶、不同声母、不分性别时男女轮流、名单与详情的补五行说法一致。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SANCAI_RANK, famousOf, hkSpell, shengxiaoParts, buSay, buWx, parsePinyin, peizi, sancaiOf, shapeWx, shu81, strokesOf, wuge, yinyunHints, ziLib, type PoolZi } from '../src/domain/qiming';

const D = (f: string) => JSON.parse(readFileSync(resolve('../../docs/sources/data', f), 'utf8'));
const lib = ziLib(D('qiming-zi.json'));
const t81 = shu81(D('qiming-wuge.json'));
const yy = D('B096-yinyun.json');
const sc = { b095: D('B095-sancai.json'), b093: D('B093-sancai.json') };
const PZ = D('qiming-peizi.json').zi as { z: string; wx: string; wxs: string; sex: string | null; lei: string | null }[];

// 字库读音（带调号）→ 数字调，如 chén → chen2
const TONE: Record<string, [string, number]> = {};
for (const [v, t] of [['āēīōūǖ', 1], ['áéíóúǘ', 2], ['ǎěǐǒǔǚ', 3], ['àèìòùǜ', 4]] as const) [...v].forEach((c, i) => (TONE[c] = ['aeiouü'[i], t]));
const num = (z: string) => {
  let t = 5;
  return [...lib.get(z)!.py![0]].map((c) => (TONE[c] ? ((t = TONE[c][1]), TONE[c][0]) : c)).join('') + t;
};
/** 和 Tools.tsx poolOf 一样按性别取字。 */
const poolOf = (gender: string, xing: string): PoolZi[] =>
  PZ.flatMap((e) => {
    const z = lib.get(e.z);
    if (!z || xing.includes(e.z) || (gender && e.sex && e.sex !== gender) || (gender === '男' && e.lei === '柔') || (gender === '女' && e.lei === '刚')) return [];
    return [{ z: e.z, n: strokesOf(z, z.fan), wx: e.wx, py: num(e.z), sex: e.sex, lei: e.lei }];
  });
const run = (xing: string, gender: string, len: 1 | 2, que: string[] = []) =>
  peizi(xing, [...xing].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan)), [...xing].map(num), poolOf(gender, xing), len, t81, que, yy, sc);
const CASES: [string, string, 1 | 2, string[]][] = [
  ['陈', '', 2, []], ['陈', '女', 2, []], ['陈', '', 1, []], ['刘', '男', 2, []], ['刘', '女', 2, []], ['赵', '', 2, []],
  ['林', '', 2, ['木', '水']], ['王', '', 1, []], ['张', '', 2, ['金']], ['欧阳', '', 2, []],
];

describe('推荐名单', () => {
  it('三才不凶（不要凶、半凶）；名字的字不和姓同声母，名里两个字也不同声母', () => {
    for (const [xing, g, len, que] of CASES) {
      for (const p of run(xing, g, len, que)) {
        const tag = xing + p.ming;
        expect(SANCAI_RANK[sancaiOf(p.w, sc).grade], tag).toBeGreaterThan(SANCAI_RANK.半凶);
        const xi = [...xing].map((c) => parsePinyin(num(c))[0]).filter(Boolean);
        const mi = [...p.ming].map((c) => parsePinyin(num(c))[0]);
        for (const i of mi) if (i) expect(xi, tag).not.toContain(i);
        if (mi.length === 2 && mi[0]) expect(mi[0], tag).not.toBe(mi[1]);
      }
    }
  });
  it('试用里的怪名、老气名不再出现', () => {
    const all = CASES.flatMap(([x, g, l, q]) => run(x, g, l, q).map((p) => x + p.ming));
    for (const bad of ['陈美元', '陈蕾元', '陈音萌', '陈萱恒', '林珍平', '林珊平', '刘波建', '刘波宏', '刘松洪', '刘建宏', '陈婵', '陈蓓婵', '陈润春']) expect(all).not.toContain(bad);
    expect(all.filter((n) => /楠珍|琳珍|琪芳/.test(n))).toEqual([]);
  });
  it('不分男女时，前四名里有男名或不分男女的名字，不全是女名', () => {
    const isGirl = (ming: string) => [...ming].some((c) => PZ.find((e) => e.z === c && (e.sex === '女' || e.lei === '柔')));
    for (const xing of ['赵', '陈', '张', '李', '王', '刘']) {
      const top = run(xing, '', 2).slice(0, 4);
      if (top.length < 4) continue;
      expect(top.every((p) => isGirl(p.ming)), xing + top.map((p) => p.ming).join(',')).toBe(false);
    }
  });
  it('名单上的「补上了……」与详情按同一个名字重算的说法一致', () => {
    // 详情的字五行：B095 字库优先，其次 qiming-peizi.json（同 Tools.tsx loadQm）
    const wx = new Map<string, string>([...PZ.map((e) => [e.z, e.wx] as const), ...(D('B095-zidian.json').entries as { 字: string; 五行: string | null }[]).filter((e) => e.五行).map((e) => [e.字, e.五行!] as const)]);
    for (const que of [['木', '水'], ['金'], ['火', '土']]) {
      for (const p of run('林', '', 2, que)) {
        const n = [...p.ming].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan));
        const detail = buSay(que, buWx(que, [...p.ming].map((c) => wx.get(c) ?? shapeWx(lib.get(c)) ?? ''), wuge([strokesOf(lib.get('林')!, lib.get('林')!.fan)], n)));
        expect(buSay(que, p.fill), p.ming).toBe(detail);
      }
    }
    expect(buSay(['木', '水'], ['木'])).toBe('按笔画，补上了出生时间里缺的木，还缺水');
    expect(buSay(['木', '水'], ['木', '水'])).toBe('按笔画，补上了出生时间里缺的木、水');
    expect(buSay([], [])).toBe('');
  });
});

describe('读音提示说白话；常用字都有五行', () => {
  it('不再出现「声母都是 nl」这类代号', () => {
    const h = yinyunHints('刘柳', ['liu2', 'liu3'], 1, yy);
    expect(h.join('')).toContain('两个字都以 l 开头');
    expect(h.join('')).not.toMatch(/声母都是|nl/);
    expect(yinyunHints('陈润春', ['chen2', 'run4', 'chun1'], 1, yy).join('')).toContain('「陈」「春」都以 ch 开头');
  });
  it('子、竹、珍、杰、咏、怡都标得出五行；候选字表每个字都有五行和依据', () => {
    expect(['子', '竹', '珍'].map((c) => shapeWx(lib.get(c)))).toEqual(['水', '木', '金']);
    const pz = new Map(PZ.map((e) => [e.z, e]));
    expect(pz.get('杰')?.wx).toBe('木');
    expect(pz.get('咏')?.wx).toBe('金');
    expect(pz.get('竹')?.wx).toBe('木');
    expect((D('B095-zidian.json').entries as { 字: string; 五行: string }[]).find((e) => e.字 === '怡')?.五行).toBe('土');
    expect(PZ.every((e) => /^[金木水火土]$/.test(e.wx) && e.wxs)).toBe(true);
    expect(pz.get('恒')).toMatchObject({ wx: '水', wxs: '易经与起名' });
  });
});

describe('第四轮 I-05 I-21 I-22 I-23', () => {
  const all = (xing: string, gender: string, len: 1 | 2) =>
    peizi(xing, [...xing].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan)), [...xing].map(num), poolOf(gender, xing), len, t81, [], yy, sc, 120, true);
  it('没有颠倒重复、明星同名、姓加首字成词、点名偏老的名字；往后翻同一个字不连着出', () => {
    for (const [xing, g, len] of [...CASES, ['李', '男', 2, []], ['周', '女', 2, []], ['张', '男', 2, []]] as typeof CASES) {
      const b = all(xing, g, len);
      const names = new Set(b.map((p) => p.ming));
      expect(b.filter((p) => p.ming.length === 2 && names.has([...p.ming].reverse().join(''))).map((p) => p.ming)).toEqual([]);
      expect(b.map((p) => xing + p.ming)).not.toContain('李易峰');
      expect(b.filter((p) => ['周易'].includes(xing.slice(-1) + p.ming[0]) || ['远君', '修鸣', '懿章', '永林', '立承'].includes(p.ming))).toEqual([]);
      // 同一个字不连着出现在三个名字里（m3：「冠」连出 5 次）
      const run3 = b.slice(2).filter((p, i) => [...p.ming].some((c) => b[i].ming.includes(c) && b[i + 1].ming.includes(c)));
      expect(run3.length, xing + g).toBeLessThanOrEqual(1);
    }
  });
  it('读音和知名人物相同的标一句；自填同名认得出', () => {
    expect(famousOf('李易峰', [])).toEqual({ same: '李易峰' });
    expect(famousOf('李宜峰', ['li3', 'yi2', 'feng1'])).toEqual({ sound: '李易峰' });
    expect(famousOf('李安和', ['li3', 'an1', 'he2'])).toEqual({ sound: undefined });
    const li = all('李', '男', 2);
    for (const p of li.filter((x) => x.jin)) expect(p.jin).toBe('李易峰');
  });
});

describe('第三轮 I-16、I-17、I-20②', () => {
  const all = (xing: string, gender: string, len: 1 | 2) =>
    peizi(xing, [...xing].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan)), [...xing].map(num), poolOf(gender, xing), len, t81, [], yy, sc, 120, true);
  it('名单不设上限：原名单在前，同样合格、只是字重复的接在后面；门槛不降', () => {
    for (const [xing, g, len] of CASES) {
      const a = run(xing, g, len);
      const b = all(xing, g, len);
      expect(b.slice(0, a.length)).toEqual(a);
      expect(new Set(b.map((p) => p.ming)).size).toBe(b.length);
      for (const p of b) {
        expect(SANCAI_RANK[sancaiOf(p.w, sc).grade]).toBeGreaterThan(SANCAI_RANK.半凶);
        expect(yinyunHints(xing + p.ming, [...[...xing].map(num), ...[...p.ming].map(num)], [...xing].length, yy)).toEqual([]);
      }
    }
    expect(all('刘', '男', 2).length).toBeGreaterThan(run('刘', '男', 2).length);
  });
  it('生肖宜用部件：只列宜用，书中校注不显示，「乡」按例字作「纟」', () => {
    const p = shengxiaoParts('马', D('B095-shengxiao-full.json').items, D('B094-shengxiao.json').items);
    expect(p).toEqual([
      { book: '《易经与起名》', parts: '龙、辰；寅、戌、巳、未；禾、麦、叔、稷、豆、粟、粱；系、巾、彡、衣；目；艹；宀；木' },
      { book: '《宝宝起名实用宝典》', parts: '草、禾、纟' },
    ]);
    expect(shengxiaoParts('狗', D('B095-shengxiao-full.json').items, [])[0].parts).toMatch(/^亻、人；/);
    expect(shengxiaoParts('鼠', [], D('B094-shengxiao.json').items)).toEqual([]); // 书未明言字根的不列
  });
  it('香港证件拼法参考：常见姓名照港府常见写法', () => {
    const say = (s: string) => s.split(' ').map(hkSpell).join(' ');
    expect(say('zeng6 wing6 jan1')).toBe('CHENG WING YAN');
    expect(say('can4 zoeng1 wong4 lau4 ng4 lam4')).toBe('CHAN CHEUNG WONG LAU NG LAM');
    expect(say('zang1 heoi2 ceoi4 ze6 lei5 gwok3 pun1 joeng4')).toBe('TSANG HUI TSUI TSE LEE KWOK POON YEUNG');
    expect(say('zi2 si1 ji4 gaa1 waa4 jyun4 syu1 seon3 git6')).toBe('TSZ SZE YEE KA WAH YUEN SHU SHUN KIT');
  });
});

describe('第五轮 I-08、I-32、I-33', () => {
  const all = (xing: string, gender: string, len: 1 | 2, que: string[] = []) =>
    peizi(xing, [...xing].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan)), [...xing].map(num), poolOf(gender, xing), len, t81, que, yy, sc, 120, true);
  it('读音近知名人物的不列；杰栋、永承不列；头 12 个里同一个字不超过 3 次', () => {
    for (const [xing, g] of [['李', '男'], ['刘', '男'], ['陈', '男'], ['张', '男'], ['周', '女']]) {
      for (const que of [[], ['金', '水'], ['火']]) {
        const b = all(xing, g, 2, que);
        expect(b.filter((p) => p.jin).map((p) => p.ming), xing).toEqual([]);
        expect(b.filter((p) => ['杰栋', '永承'].includes(p.ming))).toEqual([]);
        const top = b.slice(0, 12).flatMap((p) => [...p.ming]);
        const most = Math.max(0, ...[...new Set(top)].map((c) => top.filter((x) => x === c).length));
        // 男孩字库只有两本书 52 个字（需创始人提供），名单只有十来个时躲不开重复，只在名单够长时查
        if (b.length >= 30) expect(most, `${xing}${g}${que}`).toBeLessThanOrEqual(3);
      }
    }
  });
  it('男孩字库扩到约 150 字（kangxizidian.cn 常用字，按《易经与起名》「警示」去字）；同姓换几批不总是那几个字', () => {
    const boy = PZ.filter((e) => e.sex !== '女' && e.lei !== '柔');
    expect(boy.length).toBeGreaterThanOrEqual(150);
    // 第五轮 k18 点名缺的现代常用字；沐、宇等书上注有「警示」的照创始人 2026-12-09 去掉
    for (const c of '辰言一轩睿泽浩') expect(boy.map((e) => e.z), c).toContain(c);
    for (const c of '沐宇明熙文') expect(PZ.map((e) => e.z), c).not.toContain(c);
    for (const [xing, g] of [['刘', '男'], ['陈', '男'], ['李', '男'], ['张', '']]) {
      const b = all(xing, g, 2);
      // 往后翻同一个字最多再出两次（D-0022 第 39 点，I-33）后，各姓名单仍有六十个以上
      expect(b.length, xing).toBeGreaterThanOrEqual(60);
      // 前 4 批（每批 12 个）里：用到的字多，同一个字不超过 4 次
      const zs = b.slice(0, 48).flatMap((p) => [...p.ming]);
      const most = Math.max(...[...new Set(zs)].map((c) => zs.filter((x) => x === c).length));
      expect(new Set(zs).size, xing).toBeGreaterThanOrEqual(36);
      expect(most, xing).toBeLessThanOrEqual(4);
    }
  });
  it('名里两个字同一个声母（f r w y 书中分组没收）也算拗口', () => {
    expect(yinyunHints('欧阳睿嵘', ['ou1', 'yang2', 'rui4', 'rong2'], 2, yy).join('')).toContain('两个字都以 r 开头');
  });
});


describe('第七轮 R10（k18）：男孩名不以「飒」「杉」收尾', () => {
  it('李姓男孩、不分性别，全部名单里没有「彬飒」「鸿杉」这类', () => {
    const all = (xing: string, gender: string, que: string[] = []) =>
      peizi(xing, [...xing].map((c) => strokesOf(lib.get(c)!, lib.get(c)!.fan)), [...xing].map(num), poolOf(gender, xing), 2, t81, que, yy, sc, 120, true);
    for (const g of ['男', '']) for (const que of [[], ['金'], ['木', '水']]) {
      const bad = all('李', g, que).filter((p) => /[飒杉]$/.test(p.ming) && ![...p.ming].some((c) => PZ.find((e) => e.z === c)?.sex === '女'));
      expect(bad.map((p) => p.ming), `${g}${que}`).toEqual([]);
    }
  });
});
