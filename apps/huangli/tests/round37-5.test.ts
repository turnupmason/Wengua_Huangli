/**
 * 第三十批第 5 组（推算首页、二十项共用的壳、解梦、小六壬、眼跳耳鸣占）。
 * 眼跳耳鸣占 144 格逐格对《玉匣记》原文；小六壬亲手推的几课；解梦检索里常用词不拆出单字条目；分享图的大字、标点、收尾。
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react';
import Tools from '../src/ui/dianji/Tools';
import { toJian } from '../src/domain/fanti';
import { SIGNS, calmOf, keptNote, toneOf, zhanyan } from '../src/domain/zhanyan';
import { SHICHEN } from '../src/domain/zhanyanData';
import { GONGS, lunarOf, xiaoliuren } from '../src/domain/xiaoliuren';
import { STOP, TONGYI, dreamText, matchDream, westWord, type DreamSymbol } from '../src/domain/dream';
import { dreamThemes } from '../src/domain/dreamPlain';
import { CARD_NOTE, bigCut, bigSize, cardLine, squeezed } from '../src/ui/dianji/toolShare';
import { BOOKS } from '../src/domain/dianjiBooks';
import { BOOK_SHORT, bookSays } from '../src/domain/bookNames';
import { KB_BODY_MS, KB_FIRST_MS, fetchDianjiData } from '../src/services/knowledge';
import { noWidow, wrapRows as wrapLine } from '../src/domain/shareImage';
import { drawToolCard, wrapRows as toolWrap } from '../src/ui/dianji/toolShare';
import { ShareBar } from '../src/ui/dianji/toolKit';
import { whenLine } from '../src/ui/dianji/tools/XiaoliurenTool';

const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const src = (p: string) => readFileSync(resolve(process.cwd(), '../..', p), 'utf8');

describe('眼跳耳鸣占：十二种 × 十二时辰，逐格对《玉匣记》杂占篇原文', () => {
  const wiki = src('sources/text/yuxiaji.wikisource-r2637999.wiki');
  const TITLE: Record<string, string> = { 面热: '占面熱法', 眼跳: '占眼跳法', 耳热: '占耳熱法', 耳鸣: '占耳鳴法', 釜鸣: '占釜鳴法', 火逸: '占火逸法', 犬嚎: '占犬嚎法', 衣留: '占衣留法', 嚏喷: '占嚏噴法', 肉颤: '占肉顫法', 心惊: '占心驚法', 鹊噪: '占鵲噪法' };
  const norm = (s: string) => toJian(s).replace(/兇/g, '凶').replace(/[，。、；．\s　]/g, '');
  it('144 格里只有登记过的 13 处形近错字和原文不一样（在→左、有→右、生／立→主、刊→利、上→主、各→客），其余一字不差', () => {
    const diff: string[] = [];
    let n = 0;
    for (const [key, title] of Object.entries(TITLE)) {
      const at = wiki.indexOf(`== 雜占篇　${title} ==`);
      expect(at, title).toBeGreaterThan(0);
      const body = wiki.slice(at + 10, wiki.indexOf('\n== ', at + 10));
      const cells = Object.fromEntries([...body.matchAll(/([子丑寅卯辰巳午未申酉戌亥])時[：；]([^　\n]+)/g)].map((m) => [m[1], m[2]]));
      expect(Object.keys(cells), title).toHaveLength(12);
      [...ZHI].forEach((z, i) => { n++; if (norm(cells[z]) !== norm(SHICHEN[key][i])) diff.push(`${key}${z}`); });
    }
    expect(n).toBe(144);
    expect(diff.sort()).toEqual(['眼跳丑', '眼跳卯', '眼跳未', '眼跳亥', '耳鸣卯', '耳热辰', '釜鸣子', '釜鸣申', '犬嚎丑', '犬嚎巳', '衣留子', '嚏喷午', '鹊噪巳'].sort());
  });
  it('吉凶照原句的意思：官事消散、官事有理「大吉昌」是吉；「夜梦惊恐，酒食不利」是凶；「急事人来相见」说不上吉；想念算吉', () => {
    expect(toneOf('主官事消散。大吉昌。')).toBe('ji');
    expect(toneOf('主官事有理。大吉昌。')).toBe('ji');
    expect(toneOf('夜梦惊恐，酒食不利。')).toBe('xiong');
    expect(toneOf('主有急事人来相见。')).toBe('ping');
    expect(toneOf('有女思')).toBe('ji');
    expect(toneOf('主有亲人想念，信至。')).toBe('ji');
  });
  it('页面上那一句是今天的话：168 句里没有半文半白的（平和吉、贵人即来、饭局自来、临身、口舌是非的事）', () => {
    const all: string[] = [];
    for (const s of SIGNS) for (const z of ZHI) { const r = zhanyan(s.key, z); for (const t of r.lr ? r.lr.map((x) => x[1]) : [r.yxj]) all.push(calmOf(t)); }
    expect(all).toHaveLength(168);
    for (const t of all) expect(t).not.toMatch(/^(平和吉|吉昌|小喜|喜庆事|贵人来|客人来|远方的人来|有财利|有客来)$|即来|自来|临身|口舌是非的事|饭局财喜|大吉昌|大吉庆|解之则吉|望天嚎/);
    expect(calmOf('平和吉')).toBe('平平安安，吉');
    expect(calmOf('主有口舌，解之则吉。')).toBe('有口舌是非，说开了就好');
    expect(calmOf('主有争讼口舌之事。')).toBe('留心口舌是非');
  });
});

describe('小六壬：照《玉匣记》「李淳风六壬时课」亲手推的几课', () => {
  const run = (date: string, time: string) => { const l = lunarOf(date, time); return { ...l, x: xiaoliuren(l.month, l.day, l.zhi, l.leap) }; };
  const names = (x: { steps: number[] }) => x.steps.map((i) => GONGS[i].name);
  it('2026-12-24 10:05：冬月十六巳时，月上小吉、日上留连、时上大安', () => {
    const r = run('2026-12-24', '10:05');
    expect(r).toMatchObject({ month: 11, day: 16, zhi: '巳', leap: false });
    expect(names(r.x)).toEqual(['小吉', '留连', '大安']);
  });
  it('闰月按本月数：2025-08-01 12:00 是闰六月初八午时，月上空亡、日上大安、时上大安', () => {
    const r = run('2025-08-01', '12:00');
    expect(r).toMatchObject({ month: 6, leap: true, day: 8, zhi: '午' });
    expect(names(r.x)).toEqual(['空亡', '大安', '大安']);
  });
  it('夜里 23 点半还算当天的子时（留连），过了 0 点算第二天的子时（速喜）', () => {
    expect(run('2026-12-24', '23:30').x.gong.name).toBe('留连');
    expect(run('2026-12-25', '00:30')).toMatchObject({ day: 17, zhi: '子' });
    expect(run('2026-12-25', '00:30').x.gong.name).toBe('速喜');
  });
  it('各宫所主的数照书上印的；留连等人是「去者未回程」，不说已经在路上', () => {
    const wiki = src('sources/text/yuxiaji.wikisource-r2637999.wiki');
    for (const g of GONGS) expect(toJian(wiki), g.name).toMatch(new RegExp(`${g.name}　[^\\n]*凡谋事[主立]${g.shu}`));
    const tool = readFileSync('src/ui/dianji/tools/XiaoliurenTool.tsx', 'utf8');
    expect(tool).toContain('这一宫应在${g.shu}这几个数');
    expect(tool).not.toContain('g.shuAlt ?? g.shu');
    expect(tool).toMatch(/留连:.*deng: '人还没往回走/);
  });
});

describe('解梦检索：话里的常用词不拆出书里的单字条目', () => {
  // 《解梦大全》里的单字条目（服务器给的 928 条里的一部分）和几条常用的
  const book: DreamSymbol[] = ['马', '结', '家', '根', '性', '心', '高', '钟', '网', '拉', '头', '手', '信', '牛', '奶', '熊', '猫', '火', '锅', '水', '考试', '排泄物', '排便', '游戏', '骰子', '海洋', '道路', '情人', '钱', '动物', '月亮', '岩石', '丢东西', '电话', '蛇']
    .map((name) => ({ name, theme: '', text: `${name}的说法。` }));
  const hit = (q: string) => matchDream(book, dreamText(q)).map((d) => d.name).sort();
  it('马上、结果、大家、根本、性格、开心、高兴、分钟、上网、回头、相信都不算梦见马、结、家、根、性、心、高、钟、网、头、信', () => {
    expect(hit('梦见马上要考试了，结果大家都走了')).toEqual(['考试']);
    expect(hit('梦见一个性格很好的人，根本不认识')).toEqual([]);
    expect(hit('梦见开心地上网，高兴了十分钟')).toEqual([]);
    expect(hit('梦见回头相信了他')).toEqual([]);
  });
  it('真说到的照旧：骑马上山是马，回头看见蛇是蛇，牛奶是奶不是牛，熊猫不是熊和猫', () => {
    expect(hit('梦见骑马上山')).toContain('马');
    expect(hit('梦见回头看见一条蛇')).toEqual(['蛇']);
    expect(hit('梦见喝牛奶')).toEqual(['奶']);
    expect(hit('梦见熊猫')).toEqual(['动物']);
  });
  it('常说的换个名字也找得到：拉屎、打麻将、大海、马路、石头', () => {
    expect(hit('梦见拉屎')).toEqual(['排便', '排泄物']);
    expect(westWord('排泄物', '梦见拉屎')).toBe('拉屎');
    expect(hit('梦见打麻将')).toEqual(['游戏', '骰子'].sort());
    expect(hit('梦见大海')).toEqual(['海洋']);
    expect(hit('梦见在马路上走')).toContain('道路');
    expect(hit('梦见一块大石头')).toEqual(['岩石']);
  });
  it('整词跳过的词，老书（梦林、周公）那边另有说法的不放进共用的表：馒头、舌头、结果、风水、烟花照旧能对上老书', () => {
    for (const w of ['馒头', '舌头', '结果', '风水', '烟花', '大家', '马上']) expect(STOP, w).not.toContain(w);
    for (const w of ['根本', '性格', '开心', '分钟', '上网']) expect(STOP, w).toContain(w);
    expect(Object.keys(TONGYI)).toContain('牛奶');
  });
  it('男朋友、对象按亲近的人看；熊猫不当家里的猫', () => {
    expect(dreamThemes('梦见男朋友')[0]?.word).toBe('男朋友');
    expect(dreamThemes('梦见熊猫').map((t) => t.word)).not.toContain('猫');
    expect(dreamThemes('梦见猫')[0]?.word).toBe('猫');
  });
});

describe('分享图和复制文字（二十项共用）', () => {
  const w = (s: string, size: number) => [...s].length * size; // 一个字算一个字宽
  it('大字：冒号后的结论一行放不下就小一号，不在半句处断；实在太长返回 0 照老办法', () => {
    expect(bigSize(w, '大安：偏顺，稳得住', 848)).toBe(84);
    expect(bigSize(w, '梦见蛇、水：多半是有事让你又怕又在意', 848)).toBe(68); // 12 个字 × 68 = 816
    expect(bigSize(w, '梦见蛇：这一句很长很长很长很长很长很长很长很长', 848)).toBe(0);
    expect(bigSize(w, '没有冒号的一句', 848)).toBe(0);
    // 两边各有冒号的（眼跳、耳鸣分左右）：在分号后换行，按这样两行定字号
    expect(bigCut('左耳鸣：留心不顺的事；右耳鸣：大吉')).toBe(11);
    expect('左耳鸣：留心不顺的事；右耳鸣：大吉'.slice(0, 11)).toBe('左耳鸣：留心不顺的事；');
    expect(bigCut('梦见掉牙：压力大；不用怕')).toBe(5); // 分号后面没有冒号：还是冒号后换
    expect(bigCut('大安：偏顺，稳得住')).toBe(3);
    expect(bigSize(w, '左耳鸣：留心不顺的事；右耳鸣：大吉', 800)).toBe(76); // 「左耳鸣：留心不顺的事」十个字 × 76
  });
  it('连着的两个标点挤紧：。「、」，、）， 各收半个字；单个标点不动', () => {
    expect(squeezed('不用怕。「水」那段')).toEqual(['不用怕。', '「水」那段']);
    expect(squeezed('比作「身不动」：一切安稳')).toEqual(['比作「身不动」', '：一切安稳']);
    expect(squeezed('巳时（9–11 点，上午），左眼跳')).toEqual(['巳时（9–11 点，上午）', '，左眼跳']);
    expect(squeezed('一切安稳，按部就班就好')).toHaveLength(1);
  });
  it('每条收尾一个样：只有一句的不带句号，几句的末尾补句号', () => {
    expect(cardLine('老书里《董公选择日要览》说大吉。')).toBe('老书里《董公选择日要览》说大吉');
    expect(cardLine('问：面试能不能过')).toBe('问：面试能不能过');
    expect(cardLine('说好，不用怕。蹚过河水')).toBe('说好，不用怕。蹚过河水。');
    expect(cardLine('先看这个。再看那个。')).toBe('先看这个。再看那个。');
  });
  it('图底和复制文字末尾是同一句', () => {
    expect(CARD_NOTE).toBe('传统说法，只作民俗文化参考');
    const kit = readFileSync('src/ui/dianji/toolKit.tsx', 'utf8');
    expect(kit).toContain('`（${CARD_NOTE}）`');
    expect(kit).not.toContain('仅作参考');
  });
});

describe('「怎么用」折叠里的小标题', () => {
  it('是组标签这一档（15 黑 600），不落回 14 号宋体；折叠叫「怎么用」，里面不再重一遍', () => {
    const css = readFileSync('src/ui/dianji/toolResults.css', 'utf8');
    expect(css).toMatch(/\.app \.dj-tintro h2\.dj-tintro-h \{ font: 600 var\(--fs-md\)\/1\.4 var\(--sn\); \}/);
    expect(css).not.toMatch(/\.dj-tintro-h \{ font-size: var\(--fs-sm\)/);
    const view = readFileSync('src/ui/dianji/DianjiView.tsx', 'utf8');
    expect(view.match(/dj-tintro-h">怎么用</g)).toBeNull();
  });
});

describe('推算二十项里的书名：页脚、出处行、折叠标题、正文都出自同一份表（书目书名或登记的简称）', () => {
  const inner = (s: string) => s.slice(1, -1);
  const ids = Object.keys(BOOKS);
  const allowed = new Set(ids.flatMap(bookSays));
  /** 哪个叫法是哪本书：全站的书名登记表（tests/fixtures/cite-registry.json，cite-integrity.test.ts 保证代码里每个书名都登记了）。 */
  const REG = (JSON.parse(readFileSync('tests/fixtures/cite-registry.json', 'utf8')) as { book: Record<string, string> }).book;
  /** 照转引时的原名写的：《协纪辨方书》卷三十三「论修方」录《选择宗镜》，不换成书目的《造命宗镜集》。 */
  const QUOTED = new Set(['《选择宗镜》']);
  /** 这个写法是某本书的别称、却不是推算页该用的那个：返回该用哪个。 */
  const wrong = (name: string): string | undefined => { const id = REG[inner(name)]; return !id || QUOTED.has(name) || bookSays(id).includes(name) ? undefined : bookSays(id).join('或'); };
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[\s;{}(,])\/\/.*$/gm, '$1');
  const names = (s: string) => [...s.matchAll(/《[^》\n[\]^|*]{1,30}》/g)].map((m) => m[0]); // 正则字面量里的「《[^…」不算书名
  const read = (f: string) => readFileSync(f, 'utf8');
  const view = read('src/ui/dianji/DianjiView.tsx');
  const foot = Object.fromEntries([...view.matchAll(/\{ id: '([a-z]+)', group: '[a-z]+', label: '[^']+', text: '[^']+', books: \[([^\]]+)\] \}/g)].map((m) => [m[1], names(m[2])]));

  it('登记的简称是书名里连着的一段、三个字以上（典籍里按书名搜得到）', () => {
    for (const [id, s] of Object.entries(BOOK_SHORT)) { expect(inner(BOOKS[id].title.replace(/》.*$/, '》')), id).toContain(inner(s)); expect(inner(s).length, s).toBeGreaterThanOrEqual(3); }
  });
  it('二十项的页脚：每个书名都是表里的叫法', () => {
    expect(Object.keys(foot)).toHaveLength(20);
    // 书目里的书只许用表里的叫法；「（清代《古今图书集成》所收）」这种说版本的不是哪本书的别称
    for (const [id, list] of Object.entries(foot)) { for (const n of list) expect(wrong(n), `${id} 页脚 ${n}`).toBeUndefined(); expect(list.some((n) => allowed.has(n)), id).toBe(true); }
  });
  it('推算用到的源文件（去掉注释）里没有同一本书别的叫法；一个文件里《铅弹子》和全名不混用', () => {
    const files = ['src/ui/dianji/Tools.tsx', 'src/ui/dianji/answer.tsx', 'src/ui/dianji/toolKit.tsx', ...readdirSync('src/ui/dianji/tools').filter((f) => /\.tsx?$/.test(f)).map((f) => `src/ui/dianji/tools/${f}`),
      ...['hehun', 'qiming', 'yingqin', 'guansha', 'menshui', 'menshuiData', 'anzao', 'xiufang', 'xiufangData', 'benming', 'benmingFei', 'wenchang', 'suyao', 'shendan', 'shendanData', 'zuoqi', 'zuoqiLabels', 'chuxing', 'xiaoliuren', 'zhanyan', 'zhanyanData', 'dream', 'dreamPlain', 'menglin', 'bookDay', 'yearMore', 'dayMore'].map((f) => `src/domain/${f}.ts`), 'server/donggong.ts'];
    const bad: string[] = [];
    for (const f of files) { const ns = new Set(names(strip(read(f))));
      for (const n of ns) { const use = wrong(n); if (use) bad.push(`${f} ${n} → ${use}`); }
      if (bookSays('B091').every((n) => ns.has(n))) bad.push(`${f} 《铅弹子》和全名混用`); }
    expect(bad).toEqual([]);
  });
  it('正文里点了名的书，要么在这一项的页脚书目里，要么正文当场写明转引自哪本（「《×》引《×》」）', () => {
    const REGP = (JSON.parse(readFileSync('tests/fixtures/cite-registry.json', 'utf8')) as { pian: Record<string, string> }).pian;
    const idOf = (n: string) => REG[inner(n)] ?? REGP[inner(n)]; // 篇名算它那本书
    const footRaw = Object.fromEntries([...view.matchAll(/\{ id: '([a-z]+)', group: '[a-z]+', label: '[^']+', text: '[^']+', books: \[([^\]]+)\] \}/g)].map((m) => [m[1], m[2]]));
    const T = read('src/ui/dianji/Tools.tsx').split(/\r?\n/);
    const cut = (a: RegExp, b: RegExp) => T.slice(T.findIndex((l) => a.test(l)), T.findIndex((l) => b.test(l))).join('\n');
    // 几项合写在 Tools.tsx 里的，各取自己那一段
    const SLICE: Record<string, string> = { jiemeng: cut(/^function WestSay/, /^function loadBookTables/), riqi: cut(/^function loadBookTables/, /^function ZuoqiTool/), zuoqi: cut(/^function ZuoqiTool/, /^function YearTool/), nianjing: cut(/^function YearTool/, /^export function spanOf/), zuoxiang: cut(/^export function spanOf/, /^function MenshuiTool/), menshui: cut(/^function MenshuiTool/, /^export function SetPick/) };
    // 各项自己的数据和说法（几项共用的 plain、say、hourSay 不在内；bookDay 是论日、论年合用的，另核）
    const OWN: Record<string, string[]> = { qiming: ['qiming'], hehun: ['hehun'], jiemeng: ['dream', 'dreamPlain', 'menglin'], riqi: ['dayMore'], zuoxiang: [], nianjing: ['yearMore'], menshui: ['menshui', 'menshuiData'], zuoqi: ['zuoqi', 'zuoqiLabels'], xiaoliuren: ['xiaoliuren'], zhanyan: ['zhanyan', 'zhanyanData'], shendan: ['shendan', 'shendanData'], chuxing: ['chuxing'], yingqin: ['yingqin'], wenchang: ['wenchang'], suyao: ['suyao'], guansha: ['guansha'], anzao: ['anzao'], xiufang: ['xiufang', 'xiufangData'], donggong: [], benming: ['benming', 'benmingFei'] };
    /** 神诞条目原文里提到要诵的经（「宜诵《救劫章》一遍」），不是出处。 */
    const ORIGINAL = new Set(['《救劫章》', '《感应篇》']);
    /** 正文当场写明了是哪本书录的，不进页脚：入梅出梅那段写着「《协纪辨方书》两说都录」。 */
    const INPLACE: Record<string, string[]> = { riqi: ['《神枢经》', '《碎金》'] };
    expect(read('src/domain/dayMore.ts')).toContain('《协纪辨方书》两说都录、没有定论：《神枢经》');
    expect(Object.keys(OWN).sort()).toEqual(Object.keys(footRaw).sort());
    const bad: string[] = [];
    const check = (id: string, where: string, text: string, footText: string) => {
      const footIds = new Set(names(footText).map(idOf).filter(Boolean));
      for (const line of strip(text).split(/\r?\n/)) for (const n of names(line)) {
        const b = idOf(n);
        if (b ? footIds.has(b) : footText.includes(n)) continue;
        if (ORIGINAL.has(n) || INPLACE[id]?.includes(n) || new RegExp(`[引录]${n}`).test(line)) continue;
        bad.push(`${id} ${n} ← ${where}`);
      }
    };
    for (const id of Object.keys(footRaw)) {
      const cap = id[0].toUpperCase() + id.slice(1);
      if (SLICE[id]) check(id, 'Tools.tsx', SLICE[id], footRaw[id]);
      else expect(existsSync(`src/ui/dianji/tools/${cap}Tool.tsx`), id).toBe(true);
      for (const f of [`src/ui/dianji/tools/${cap}Tool.tsx`, `src/ui/dianji/tools/${cap}Intro.ts`, ...OWN[id].map((d) => `src/domain/${d}.ts`)]) if (existsSync(f)) check(id, f, read(f), footRaw[id]);
    }
    check('riqi＋nianjing', 'src/domain/bookDay.ts', read('src/domain/bookDay.ts'), footRaw.riqi + footRaw.nianjing);
    expect([...new Set(bad)]).toEqual([]);
    // 这一轮补进页脚的四处：点名的书在，转引的当场说明录自哪本
    expect(footRaw.menshui).toContain('《地理正宗》');
    expect(footRaw.riqi).toContain('《宝宝起名实用宝典》');
    expect(footRaw.chuxing).toContain('《碧玉经》（《玉匣记》出行篇所引）');
    expect(footRaw.xiufang).toContain('《选择宗镜》（《协纪辨方书》所录）');
  });
  it('每一项结果里的出处行（「出处：……」）用的书名，和这一项页脚的是同一个叫法', () => {
    const src = (id: string) => { const cap = id[0].toUpperCase() + id.slice(1); const own = `src/ui/dianji/tools/${cap}Tool.tsx`; return strip(read(existsSync(own) ? own : 'src/ui/dianji/Tools.tsx')); };
    const lines = (s: string) => [...s.matchAll(/出处：[^'`<\n]*/g)].map((m) => m[0]);
    for (const [id, list] of Object.entries(foot)) {
      const own = existsSync(`src/ui/dianji/tools/${id[0].toUpperCase() + id.slice(1)}Tool.tsx`);
      // 几项合在 Tools.tsx 里的：出处行里出现过页脚哪本书，就得是页脚那个叫法（上一条已保证没有别的叫法）；单独成文件的再核一遍每个书名都在表里
      for (const n of lines(src(id)).flatMap(names)) { expect(wrong(n), `${id} 出处行 ${n}`).toBeUndefined();
        if (own) for (const b of ids) if (bookSays(b).includes(n) && bookSays(b).some((x) => list.includes(x))) expect(list, `${id} 页脚和出处行对 ${b} 叫法不同`).toContain(n); }
    }
  });
});

describe('取资料等多久（推算、典籍共用的那一层，services/knowledge.ts）', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const start = (path: string) => { const got: { err?: unknown; data?: unknown } = {}; const p = fetchDianjiData(path).then((d) => { got.data = d; }, (e) => { got.err = e; }); return { got, p }; };
  it('25 秒没回音就算没取到（页面才有「重试」），不让人干等一分钟；请求也停掉', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    vi.stubGlobal('fetch', vi.fn((_u: string, init?: RequestInit) => { signal = init?.signal ?? undefined; return new Promise<Response>(() => {}); }));
    const { got, p } = start('f30-5/never.json');
    await vi.advanceTimersByTimeAsync(KB_FIRST_MS - 1);
    expect(got.err).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    await p;
    expect(String(got.err)).toContain('timeout');
    expect(signal?.aborted).toBe(true);
    expect(KB_FIRST_MS).toBeGreaterThanOrEqual(20000);
    expect(KB_FIRST_MS).toBeLessThanOrEqual(30000);
  });
  it('已经回了、正文还在往下传的，不在 25 秒掐掉；正文再等 35 秒还没完才算没取到', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: () => new Promise(() => {}) }) as unknown as Response));
    const { got, p } = start('f30-5/slow-body.json');
    await vi.advanceTimersByTimeAsync(KB_FIRST_MS + 5000);
    expect(got.err).toBeUndefined();
    await vi.advanceTimersByTimeAsync(KB_BODY_MS - 5000);
    await p;
    expect(String(got.err)).toContain('timeout');
  });
  it('回得来的照常拿到；没取到的不记，重试会再取一次', async () => {
    vi.useFakeTimers();
    const fetchStub = vi.fn(async () => Response.json({ path: 'f30-5/ok.json', text: '好' }));
    vi.stubGlobal('fetch', fetchStub);
    const a = start('f30-5/ok.json');
    await vi.advanceTimersByTimeAsync(10);
    await a.p;
    expect(a.got.data).toEqual({ path: 'f30-5/ok.json', text: '好' });
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    const b = start('f30-5/again.json');
    await vi.advanceTimersByTimeAsync(KB_FIRST_MS);
    await b.p;
    expect(String(b.got.err)).toContain('timeout');
    vi.stubGlobal('fetch', fetchStub);
    const c = start('f30-5/again.json');
    await vi.advanceTimersByTimeAsync(10);
    await c.p;
    expect(c.got.err).toBeUndefined();
  });
});

describe('分享图折行（今日、选日子、推算共用的 wrapRows）：日期、钟点、带单位的数不从中间断', () => {
  const m = (s: string) => [...s].length * 10;
  const says = [
    '头七在2027年1月19日（周二），上午 9 点到 11 点出门，还有 12 天；一共去 3 次，15–17 点别安排，过 12 个月再看',
    '小心的日子：2月18日、3月2日、4月19日，每次留出 2 小时，提前 30 分钟到',
    '周年：2016年4月19日 周二（三月十三），按农历过世那天算，往后 3 年都在这一天',
  ];
  it('各种图宽下：没有哪一行以「日」「月」「点」「号」开头，没有哪一行以数字结尾，行首行尾不带空格', () => {
    for (const say of says) for (let w = 130; w <= 420; w += 10) {
      const rows = wrapLine(m, say, w);
      expect(rows.join('').replace(/\s/g, ''), `${w}`).toBe(say.replace(/\s/g, '')); // 字一个不少
      for (const r of rows) { const at = `宽 ${w}：${rows.join('｜')}`; expect(r, at).not.toMatch(/^[日月点号]/); expect(r, at).not.toMatch(/\d$/); expect(r, at).not.toMatch(/^\s|\s$/); }
    }
  });
  it('整块不拆：「2027年1月19日」「1月19日」「上午 9 点」「15–17 点」「12 天」「3 次」「12 个月」「周二」「《玉匣记》」「「身不动」」', () => {
    const say = `${says[0]}，《玉匣记》说「身不动」`;
    for (let w = 130; w <= 420; w += 10) {
      const rows = wrapLine(m, say, w);
      for (const k of ['2027年1月19日', '上午 9 点', '15–17 点', '12 天', '3 次', '12 个月', '周二', '《玉匣记》', '「身不动」']) expect(rows.some((r) => r.includes(k)), `宽 ${w} ${k}：${rows.join('｜')}`).toBe(true);
    }
    expect(wrapLine(m, '小心的日子：2月18日、3月2日、4月19日', 200)).toEqual(['小心的日子：2月18日、3月2日、', '4月19日']);
  });
});

describe('分享图折行：很窄的栏', () => {
  const m = (s: string) => [...s].length * 10;
  it('整个日期比一行还宽时拆回「2029年」「2月」「10日」，不逐字拆', () => {
    expect(wrapLine(m, '最近的是2029年2月10日', 80)).toEqual(['最近的是', '2029年2月', '10日']);
    expect(wrapLine(m, '上午 9 点出门', 50)).toEqual(['上午', '9 点出门']);
  });
});

describe('推算分享图：一条话折两行', () => {
  const m = (s: string) => [...s].length * 10;
  it('倒数第二行逗号后只剩一两个字的，从逗号后断；放不下的照旧', () => {
    expect(toolWrap(m, '周年：2016年4月19日 周二（三月十三），按农历过世那天算', 250, 10)).toEqual(['周年：2016年4月19日 周二（三月十三），', '按农历过世那天算']);
    expect(toolWrap(m, '甲乙丙丁戊己庚辛，壬癸子丑寅卯辰巳午未申', 100, 10)).toEqual(['甲乙丙丁戊己庚辛，壬', '癸子丑寅卯辰巳午未申']); // 末行放不下挪下来的字：不动
    expect(toolWrap(m, '头七：5月7日 周四，共 3 次', 120, 10)).toEqual(['头七：5月7日 周四，', '共 3 次']); // 原来断在空格上的，挪下来时空格补回去
  });
});

describe('分享图折行：末行只剩一个字时挪字（noWidow）', () => {
  const m = (s: string) => [...s].length * 10;
  it('挪的是整块：日期、带单位的数不拆；原来断在空格上的把空格补回去', () => {
    expect(noWidow(['出行远行、搬家入宅', '等'])).toEqual(['出行远行、搬家入', '宅等']);
    expect(noWidow(['搬家入宅、开业，', '等'])).toEqual(['搬家入宅、开', '业，等']);
    expect(noWidow(['爷爷的头七定下来了，就在2027年1月19日', '起'])).toEqual(['爷爷的头七定下来了，就在', '2027年1月19日起']);
    expect(noWidow(['头七定在2027年1月19日', '起'])).toEqual(['头七定在2027年1月19日', '起']); // 这一块占了半行以上：不挪（不知道行宽，挪了怕顶出去），也不拆成「19｜日起」
    expect(noWidow(['一共要在那边住 12 天', '整'])).toEqual(['一共要在那边住', '12 天整']);
    expect(noWidow(['他说「好', '吧'])).toEqual(['他说', '「好吧']); // 开引号不留在行尾，跟着挪下来
    expect(noWidow(['2027年1月19日起', '算'])).toEqual(['2027年1月19日', '起算']); // 日期整块留在上一行
    const say = '这几天先住在老家 A';
    const rows = wrapLine(m, say, 90); // 「这几天先住在老家」9 个字一行，空格处断，「A」单独一行
    expect(rows).toEqual(['这几天先住在老家', 'A']);
    expect(noWidow(rows, say)).toEqual(['这几天先住在老', '家 A']);
    expect(toolWrap(m, say, 90, 10)).toEqual(['这几天先住在老', '家 A']);
  });
  it('各种图宽下，推算图上的一条话：没有哪一行以数字结尾、以「日」「月」「点」「号」开头，字和空格一个不少（除了断行处的）', () => {
    for (const say of ['头七在2027年1月19日（周二），上午 9 点到 11 点出门，还有 12 天起', '一共去 3 次，15–17 点别安排，过 12 个月再看 A', '周年：2016年4月19日 周二（三月十三），按农历过世那天算']) for (let w = 130; w <= 420; w += 10) {
      const rows = toolWrap(m, say, w, 99), at = `宽 ${w}：${rows.join('｜')}`;
      expect(rows.join('').replace(/\s/g, ''), at).toBe(say.replace(/\s/g, ''));
      for (const r of rows) { expect(r, at).not.toMatch(/^[日月点号]|\d$|^\s|\s$/); }
      for (const k of ['上午 9 点', '12 天', '3 次', '12 个月', '15–17 点']) if (say.includes(k)) expect(rows.some((r) => r.includes(k)), `${k} ${at}`).toBe(true);
    }
  });
});

describe('眼跳耳鸣占：原句带条件的，白话不丢条件', () => {
  it('犬嚎寅、卯要「望天」嚎才应：白话里说「狗朝天叫的」；168 句里凡原句有「望天」的都带着', () => {
    for (const z of '寅卯') { const y = zhanyan('犬嚎', z).yxj; expect(y).toContain('望天'); expect(calmOf(y)).toMatch(/^狗朝天叫的，/); }
    expect(calmOf('望天嚎．必得财，大吉。')).toBe('狗朝天叫的，必得财，大吉');
    for (const s of SIGNS) for (const z of ZHI) { const y = zhanyan(s.key, z).yxj; if (/望天/.test(y)) expect(calmOf(y), y).toContain('朝天'); }
  });
});

describe('共用壳：日期框里打了认不出的字，下面的旧结果标明是按原来填的算的', () => {
  it('做七：出了结果后把日期打成认不出的 → 框下说「没认出来」，结果还在、和它同在一个 .dj-tool 里（样式靠这个结构标一句）', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const view = render(createElement(Tools, { id: 'zuoqi' }));
    const box = view.container.querySelector<HTMLInputElement>('form.pro-form input[type=date]')!;
    fireEvent.change(box, { target: { value: '2015-05-01' } });
    fireEvent.click(view.getByRole('button', { name: '排日期' }));
    const result = view.container.querySelector<HTMLElement>('.dj-tool .dj-result')!;
    await waitFor(() => expect(result.textContent).toContain('头七'));
    expect(view.container.querySelector('.dj-tool .zh-in-bad')).toBeNull();
    fireEvent.change(box, { target: { value: '0002-01-01' } });
    fireEvent.blur(box);
    expect(view.container.querySelector('.dj-tool form.pro-form .zh-in-bad')!.textContent).toMatch(/没认出来/);
    expect(box.value).toBe('2015-05-01'); // 框里回到原来的
    expect(result.textContent).toContain('头七'); // 旧结果不收（收了再点没反应），由样式标一句
    expect(result.querySelector(':scope > :not(.sr)')).toBeTruthy();
    // 和第 1 组的提交拦截合在一起：这时点按钮，头一下回到那一格、不重算，框下那句和旧结果都还在（标的那句也就还在）
    fireEvent.click(view.getByRole('button', { name: '排日期' }));
    expect(document.activeElement).toBe(box);
    expect(view.container.querySelector('.dj-tool form.pro-form .zh-in-bad')).toBeTruthy();
    expect(result.textContent).toContain('头七');
    fireEvent.change(box, { target: { value: '2015-05-02' } }); // 再打字：那句收起，标的那句跟着没了
    expect(view.container.querySelector('.dj-tool .zh-in-bad')).toBeNull();
    view.unmount();
  });
  it('样式：只在屏幕上、只在有结果时标；话是这一句', () => {
    const css = readFileSync('src/ui/dianji/toolResults.css', 'utf8');
    expect(css).toMatch(/@media screen \{ \.app \.dj-tool:has\(form\.pro-form \.zh-in-bad\) \.dj-result:has\(> :not\(\.sr\)\)::before \{ content: '上面有一格没认出来，下面还是按原来填的算的';/);
  });
});

describe('共用壳的分享条（ShareBar）：没有大字、条目很长、地址带参数都排得好', () => {
  /** 只记下写了什么字的假画布：一个字按字号算宽。 */
  const pen = () => {
    const texts: string[] = [];
    const base: Record<string, unknown> = { font: '10px x', fillText: (t: string) => texts.push(t) };
    base.measureText = (t: string) => ({ width: [...t].length * parseInt(/(\d+)px/.exec(String(base.font))![1], 10) });
    const ctx = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => undefined), set: (t, k: string, v) => { t[k] = v; return true; } });
    return { texts, canvas: { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement };
  };
  it('没有大字：图画得出来（原来整张图出不来），几条话都在；都是 3:4', () => {
    const a = pen(), b = pen();
    expect(() => drawToolCard(a.canvas, { tool: '迎亲方位', big: '', lines: ['新娘出门先往东南走', '回程别走原路'], file: 'a' })).not.toThrow();
    expect(a.texts.join('｜')).toContain('新娘出门先往东南走');
    expect(a.texts.join('｜')).toContain('回程别走原路');
    drawToolCard(b.canvas, { tool: '迎亲方位', big: '往东南走', lines: ['新娘出门先往东南走', '回程别走原路'], file: 'a' });
    expect([a.canvas.height, b.canvas.height]).toEqual([1440, 1440]); // 第 33 批第 11 组：推算图一律 3:4（发小红书、朋友圈不裁）
  });
  it('条目很长：放不下的整条不印，后面的照样画出来；逐行的单子才随内容加高、一条最多十行', () => {
    const long = '修山兼方论，忌大将军、大月建、小儿煞、破败五鬼、金神；太岁方带戊己时必不可修。'.repeat(12);
    const p = pen();
    drawToolCard(p.canvas, { tool: '修房动土方位', big: '东北方能修', lines: [long, '最后一条：2027年1月19日动工'], file: 'b' });
    expect(toolWrap((t) => [...t].length * 38, long, 680, 10)).toHaveLength(10);
    expect(p.texts.some((t) => t.endsWith('…'))).toBe(false); // r14h-7：放不下就少说一块，不截半句
    expect(p.texts.join('')).toContain('2027年1月19日');
    expect(p.canvas.height).toBe(1440);
    const l = pen();
    drawToolCard(l.canvas, { tool: '修房动土方位', big: '东北方能修', list: true, lines: [long, '最后一条：2027年1月19日动工'], file: 'b' });
    expect(l.texts.some((t) => t.endsWith('…'))).toBe(true);
    expect(l.texts.join('')).toContain('2027年1月19日');
    expect(l.canvas.height).toBeGreaterThan(1200);
  });
  it('复制文字：没有大字时不留空行；地址参数里直接写的汉字、空格转成 %XX，已经转过的不动', async () => {
    const got: string[] = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t: string) => { got.push(t); } } });
    const view = render(createElement(ShareBar, { tool: '迎亲方位', big: '', lines: ['新娘出门先往东南走'], path: 'yingqin?from=1&to=东南&x=%E5%8D%97 北' }));
    fireEvent.click(view.getByRole('button', { name: '复制文字' }));
    await waitFor(() => expect(got).toHaveLength(1));
    const rows = got[0].split('\n');
    expect(rows).not.toContain('');
    expect(rows.slice(0, 2)).toEqual(['迎亲方位（问卦•黄历）', '新娘出门先往东南走']);
    expect(rows.at(-1)).toMatch(/#\/tuisuan\/yingqin\?from=1&to=%E4%B8%9C%E5%8D%97&x=%E5%8D%97%20%E5%8C%97$/);
    view.unmount();
  });
});

describe('小六壬分享图、复制文字上「哪天起的课」', () => {
  it('今年的日子只写农历月日和时辰；不是今年的带上公历年月日（跨年的分得清是哪一年）', () => {
    const at = (d: string, t: string) => { const l = lunarOf(d, t); return xiaoliuren(l.month, l.day, l.zhi, l.leap); };
    expect(whenLine(at('2026-12-24', '10:05'), '2026-12-24', '2026-12-24')).toBe('农历冬月十六，巳时起的课');
    expect(whenLine(at('2027-01-05', '10:05'), '2027-01-05', '2026-12-24')).toBe('2027年1月5日（农历冬月廿八），巳时起的课');
  });
});

describe('眼跳耳鸣占：原句里意思拿不准的几个字不硬译（D-0047 第 73 条）', () => {
  const two: [string, string, string][] = [['女人默息，客人求事。', '有客人来求你办事', '女人默息'], ['主得财帛、亨退之兆。', '会得钱财', '亨退之兆']];
  it('白话只说拿得准的半句，那几个字照原文摆出来并写明；吉凶仍照原句', () => {
    for (const [s, plain, kept] of two) {
      expect(calmOf(s)).toBe(plain);
      expect(calmOf(s)).not.toMatch(/女人|默|亨|退/); // 不硬译
      expect(keptNote(s)).toBe(`书上原句「${s.slice(0, -1)}」，「${kept}」这几个字照原文，没翻成白话`);
      expect(s).toContain(kept);
      expect(toneOf(s)).toBe('ji');
    }
    expect(keptNote('主有客来聚会，大吉。')).toBe('');
  });
  it('页面上：打喷嚏丑时的结果里有那一句，大字还是拿得准的半句', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const view = render(createElement(Tools, { id: 'zhanyan' }));
    fireEvent.change(view.getByLabelText('遇到的事'), { target: { value: '嚏喷' } });
    fireEvent.change(view.getByLabelText('什么时候（时辰）'), { target: { value: '丑' } });
    fireEvent.click(view.getByRole('button', { name: '看看' }));
    const result = view.container.querySelector<HTMLElement>('.dj-tool .dj-result')!;
    await waitFor(() => expect(result.textContent).toContain('打喷嚏：有客人来求你办事'));
    expect(result.textContent!.replace(/\s/g, '')).toContain('书上原句「女人默息，客人求事」，「女人默息」这几个字照原文，没翻成白话。');
    view.unmount();
  });
});
