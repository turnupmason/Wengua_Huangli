/**
 * 《周公解梦》（B097）：机读数据自身完整；解梦按梦象匹配；白话只换词。
 * 与 docx 原文逐条对照在 docs/sources/scripts/B097-周公解梦/check.py（要原书文件，这里不读）。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { LOOSE, matchZhougong, zgKey, zgPlain, ZG_TONGYI, ZG_UNCLEAR, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';
import { BOOKS } from '../src/domain/dianjiBooks';

const d = JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B097-zhougong.json'), 'utf8')) as {
  check: { paragraphs: number; fullwidthSpaces: number; headings: number };
  men: { name: string }[];
  entries: ZhougongEntry[];
};
const all = d.entries;
const hit = (q: string) => matchZhougong(all, q).map((e) => e.ju);

describe('周公解梦：数据', () => {
  it('条数＝段数＋全角空格数−门类名数（988 条，27 门）', () => {
    expect(all.length).toBe(d.check.paragraphs + d.check.fullwidthSpaces - d.check.headings);
    expect(all.length).toBe(988);
    expect(d.men.length).toBe(27);
    expect(new Set(all.map((e) => e.men))).toEqual(new Set(d.men.map((m) => m.name)));
  });
  it('每条字段齐全：七字原句＝梦象＋（者）＋断语，吉凶只取吉凶平，段号递增', () => {
    const bad = all.filter(
      (e) => [...e.ju].length !== 7 || !e.xiang || !e.duan || ![e.xiang + e.duan, `${e.xiang}者${e.duan}`].includes(e.ju) || !['吉', '凶', '平'].includes(e.jx) || !(e.line >= 1),
    );
    expect(bad.map((e) => e.ju)).toEqual([]);
    expect(all.every((e, i) => i === 0 || e.line >= all[i - 1].line)).toBe(true);
  });
  it('吉凶按断语：病除、忧去算吉，口舌、孝服算凶，吉凶两说的算平', () => {
    const jx = (ju: string) => all.find((e) => e.ju === ju)!.jx;
    expect(jx('天光照主疾病除')).toBe('吉');
    expect(jx('天晴雨散百忧去')).toBe('吉');
    expect(jx('雪不沾身主孝服')).toBe('凶');
    expect(jx('与恶人言主口舌')).toBe('凶');
    expect(jx('云赤白吉青黑凶')).toBe('平');
    expect(jx('树木枯死宅不安')).toBe('凶');
  });
  it('书目收《周公解梦》，归「民俗·解梦」，算古籍', () => {
    expect(BOOKS.B097).toMatchObject({ field: 'minsu', title: '《周公解梦》' });
    expect(BOOKS.B097.era.startsWith('当代')).toBe(false);
  });
});

describe('周公解梦：按梦象匹配', () => {
  it('梦见一条蛇：最多 8 句，都是有蛇的，第一句不是凶句（第三轮试用 n1 y3）', () => {
    const r = matchZhougong(all, '梦见一条蛇');
    expect(r.length).toBe(8);
    expect(r.every((e) => e.xiang.includes('蛇'))).toBe(true);
    expect(r[0].jx).not.toBe('凶');
  });
  it('梦见牙齿掉了：牙齿→齿，掉→落；凶句不排第一，不拉进只有「落」的条目', () => {
    const r = hit('梦见牙齿掉了');
    expect(r[0]).toBe('齿落更生子孙兴');
    expect(r).toContain('齿自落者父母凶');
    expect(r).not.toContain('日月落忧没父母');
  });
  it('梦见金鱼跳进怀里：入怀的胎梦条目在前，鱼的条目也列出', () => {
    // 第八轮 P4（x5-B3）：入怀的句子也看句中别的东西——日、星、蛇、鹤入怀说的是别的东西入怀，不算贴近（原断言把它们排在前 6 句，按此改）
    const es = matchZhougong(all, '梦见金鱼跳进怀里');
    const close = es.filter((e) => !LOOSE.has(e)).map((e) => e.ju);
    expect(close).not.toEqual(expect.arrayContaining(['星入怀主生贵子']));
    expect(close).not.toContain('日入怀贵子月女');
    expect(close.some((j) => j.includes('鱼'))).toBe(true);
    expect(es.length).toBeLessThanOrEqual(8);
  });
  it('梦见下大雨：带雨的列出；梦里没有狂风、阴暗的，「狂风大雨人死亡」「阴雨晦暗」不列（第四轮 I-01）', () => {
    const r = hit('梦见下大雨');
    expect(r[0]).toBe('天晴雨散百忧去');
    expect(r).toContain('行路逢雨有酒食');
    expect(r).not.toEqual(expect.arrayContaining(['狂风大雨人死亡']));
    expect(r).not.toEqual(expect.arrayContaining(['阴雨晦暗主凶事']));
    // 梦里真有狂风大雨，才列；D-0022 第 39 点（I-14）起按贴合度排，最贴近的这一句在前
    const s = hit('梦见刮大风下大雨');
    expect(s[0]).toBe('狂风大雨人死亡');
  });
  it('梦见死去的母亲：先亡尊长最前，再是死人、尊长；不拆出「天」「死」之外的杂项', () => {
    const r = hit('梦见死去的母亲');
    expect(r[0]).toBe('见先亡尊长大吉');
    expect(r.length).toBeLessThanOrEqual(8);
    expect(r.every((j) => /先亡|死人|尊长/.test(j))).toBe(true);
  });
  it('「今天」「手机」不当作梦见天、手；同义词表指向的字都在梦象里出现过', () => {
    expect(hit('今天梦见手机')).toEqual([]);
    const xs = all.map((e) => e.xiang).join('|');
    expect(Object.values(ZG_TONGYI).flatMap((v) => v.split(' ')).filter((w) => !xs.includes(w))).toEqual([]);
  });
});

describe('周公解梦：白话', () => {
  const e = (ju: string) => all.find((x) => x.ju === ju)!;
  it('「主○○」→「预示○○」，旧词换今天的说法', () => {
    expect(zgPlain(e('天光照主疾病除'))).toBe('预示疾病消除。');
    expect(zgPlain(e('风如吼主远信至'))).toBe('预示远方的消息到来。');
    expect(zgPlain(e('与恶人言主口舌'))).toBe('预示口角是非。');
    expect(zgPlain(e('蛇入怀中生贵子'))).toBe('预示生贵子。');
  });
  it('断语吉凶两说的，不硬说', () => {
    expect(zgPlain(e('云赤白吉青黑凶'))).toBe('吉凶要看梦里的情形，见原句。');
  });
});

describe('周公解梦：第三轮试用', () => {
  const baihua = (JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B097-zhougong-baihua.json'), 'utf8')) as { baihua: Record<string, string> }).baihua;
  it('陪衬的单字（身、水、车、怀、血）不单独拉出不相干的句子', () => {
    expect(hit('梦见一条大蛇缠在身上').every((j) => j.includes('蛇'))).toBe(true);
    expect(hit('梦见手机掉进水里')).not.toEqual(expect.arrayContaining(['刀落水中妻妾亡']));
    expect(hit('梦见手机掉进水里')).not.toContain('人家有水儿子亡'.replace('人家', '桶无')); // 句中另有东西（桶）的不列
    expect(hit('梦见牙齿掉进车里').every((j) => j.includes('齿'))).toBe(true);
    expect(hit('梦见白蛇钻进怀里，牙齿掉了')).not.toEqual(expect.arrayContaining(['怀中琵琶得人助']));
    expect(hit('梦见白蛇钻进怀里，牙齿掉了')[0]).toBe('蛇入怀中生贵子');
    expect(hit('梦见牙齿掉了满嘴是血').every((j) => j.includes('齿'))).toBe(true);
    expect(hit('最近老梦见考试迟到')).toEqual([]);
  });
  it('现代说法、粤语：搬家、红包、婚纱、生仔、浸；「发梦」不是头发', () => {
    expect(hit('梦见搬新家')).toContain('迁入他人新宅吉');
    expect(hit('梦见搬屋')).toContain('迁入他人新宅吉');
    expect(hit('梦见收到红包').length).toBeGreaterThan(0);
    // 第四轮 I-17 I-09：梦里没有孝服、没有妻子的，「见嫁娶及孝」「妻有孕」不套
    expect(hit('梦见穿婚纱')).not.toContain('见嫁娶及孝主凶');
    expect(hit('发梦生仔')).not.toContain('妻有孕主外私情');
    expect(hit('梦见老婆怀孕')).toContain('妻有孕主外私情');
    expect(hit('发梦见到蛇').every((j) => !j.includes('发'))).toBe(true);
    expect(hit('大水浸屋').length).toBeGreaterThan(0);
  });
  it('白话表：除义不明的 9 句，每条都有真正的白话，不是「预示」加原文', () => {
    const miss = all.filter((e) => !ZG_UNCLEAR.has(e.ju) && !baihua[zgKey(e)]).map((e) => e.ju);
    expect(miss).toEqual([]);
    expect(all.filter((e) => zgPlain(e, baihua).startsWith('预示')).map((e) => e.ju)).toEqual([]);
    const e = (ju: string) => zgPlain(all.find((x) => x.ju === ju)!, baihua);
    expect(e('日入怀贵子月女')).toBe('梦见太阳入怀会生儿子，梦见月亮入怀会生女儿。');
    expect(e('日月照身得重位')).toBe('能当上重要的职位。');
    expect(e('河水沙石益文章')).toBe('读书写作会进步。');
    expect(e('天愈铙益寿命吉')).toBe('这句有几个字意思不明，没法解释。');
    expect(e('自跌水中不出凶')).toMatch(/^梦见自己跌进水里出不来，/); // 第五轮 J-23
  });
  it('总评给一句结论（第四轮 I-02）', () => {
    // 第八轮 P4：只有「蛇」一样东西、老书吉凶两说的，直说有吉有凶（原断言「大体是好兆头」按此改）
    // 第九轮 T1（w3-B2、z13-A1）：吉凶两说只比意思对得上的；「梦见一条蛇」只有「蛇赤黑口舌青吉」对得上
    // 第十轮 p30-8：只写一样东西的，改成数全书说到它的各句，先给一句倾向；条数照实写
    const she = all.filter((e) => /蛇/.test(e.ju));
    const [ji, xiong] = ['吉', '凶'].map((jx) => she.filter((e) => e.jx === jx).length);
    const s = oldSay('梦见一条蛇');
    expect(ji).toBeGreaterThan(xiong);
    expect(s.good).toMatch(/多半说是好兆头|说好的多一点/) // 第十轮复测 p21-N1：大字说「又怕又在意」，下面不写「多半算好」;
    const [, n, a, b] = /的 (\d+) 条里，(\d+) 条说好，(?:(\d+) 条说不好|没有说不好的)/.exec(s.say)!.map(Number);
    expect(a).toBeGreaterThan(b || 0);
    expect(n).toBeLessThanOrEqual(she.length);
    expect(a).toBeLessThanOrEqual(ji);
  });
});

describe('周公解梦：第四轮试用', () => {
  it('只沾一个字的凶句、多出凶象的句子不列（k6 n2 m1 k8；凶句排后改为按贴合度排，见 D-0022 第 39 点 I-14）', () => {
    expect(hit('梦见自己搬进新房子，房间里很亮')).not.toContain('屋宅无人主死亡');
    expect(hit('梦见一条蛇')).not.toEqual(expect.arrayContaining(['蛇随人去妻外心']));
    expect(hit('梦见一条蛇')).not.toEqual(expect.arrayContaining(['龙蛇杀人主大凶']));
    expect(hit('梦见自己生孩子')).toEqual(['新生男女主大吉']); // 第五轮 I-07：生孩子对上「新生男女」
    expect(hit('梦见生了个女儿')).toEqual(['新生男女主大吉']);
    expect(hit('梦到怀孕')).toEqual([]);
    expect(hit('梦见蛇盘在床上')[0]).toBe('蛇绕身者生贵子');
  });
  it('整词：面试≈见官，不配「面糠」；刹车失灵与开新车不同；丢钱不配「拾得」；粤语甩牙；被人追（y4 y2 u4 m1）', () => {
    expect(hit('梦见面试')).toEqual(['面对官者主大吉']);
    expect(hit('刹车失灵')).not.toContain('车行主百事顺和');
    expect(hit('开新车')[0]).toBe('驾车游行禄位至');
    expect(hit('在桥上丢了钱包')).not.toEqual(expect.arrayContaining(['拾得钱物皆大吉']));
    expect(hit('在桥上丢了钱包')).not.toEqual(expect.arrayContaining(['还人钱物疾病去']));
    expect(hit('梦见中六合彩')).not.toContain('家中分财主离败');
    expect(hit('甩牙')).toContain('齿落更生子孙兴');
  });
  it('太省的白话带上梦见的是什么（I-62）', () => {
    const baihua = (JSON.parse(readFileSync(path.resolve('../../docs/sources/data/B097-zhougong-baihua.json'), 'utf8')) as { baihua: Record<string, string> }).baihua;
    expect(zgPlain(all.find((x) => x.ju === '面对官者主大吉')!, baihua)).toBe('梦见去见官（今天可以当作面试、见领导），很吉利。'); // 第五轮 I-48
  });
});

describe('周公解梦：第五轮试用', () => {
  it('I-14（D-0022 第 39 点）：按贴合度排，最贴近的在前；I-06：指甲不拆出甲、鞋子丢了不配穿鞋；I-46：钱按季节说', () => {
    expect(hit('梦见手机掉进水里')[0]).toBe('自跌水中不出凶'); // n1：最贴近的一句不再排到第 7
    expect(hit('梦见一条蛇')[0]).toBe('蛇蛟人主得大财');
    expect(hit('梦见做美甲，指甲断了').some((j) => j.includes('甲'))).toBe(false);
    expect(hit('梦见穿婚纱在海边，鞋子丢了一只').some((j) => /著|穿/.test(j))).toBe(false);
    const qian = all.find((x) => x.ju === '钱春夏吉秋冬凶')!;
    expect(zgPlain(qian, {}, 12)).toMatch(/现在是冬天，按这句偏不吉/);
    expect(zgPlain(qian, {}, 6)).toMatch(/现在是夏天，按这句偏吉/);
  });
});
