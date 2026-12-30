/**
 * 第八轮修复组 C（推算）：汇总 P1–P13、T12，D-0035 F32（出行大字照选日子）、F33（动工逐日≥平）、F34（神诞别名）、F35（门水按书计票）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { donggongOf } from '../server/donggong';
import { donggongDays, eventMonth } from '../server/almanac';
import { isGood, noHourDay } from '../src/domain/almanacShared';
import { chuxing, dayVerdict } from '../src/domain/chuxing';
import { LEFT, LOOSE, dreamLead, dreamText, matchDream, matchZhougong, zgHeavy, type ZhougongEntry } from '../src/domain/dream';
import { oldSay } from './oldSay';
import { menMain, menshui } from '../src/domain/menshui';
import { findShen } from '../src/domain/shendan';
import { lunarOf } from '../src/domain/suyao';
import { MON_CN } from '../src/domain/xiaoliuren';
import { tidy } from '../src/ui/tidy';
import { lvOf, noTip } from '../src/ui/dianji/tools/DonggongTool';
import { bookSay } from '../src/ui/dianji/tools/ChuxingTool';
import { toolsSrc } from './toolsSrc';

const DOCS = resolve(__dirname, '../../../docs');
const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const ZG: ZhougongEntry[] = JSON.parse(readFileSync(resolve(DOCS, 'sources/data/B097-zhougong.json'), 'utf8')).entries;
afterEach(() => { vi.useRealTimers(); localStorage.clear(); });

describe('P1 出行看日子（F32：大字照选日子，专书作另一说）', () => {
  it('黄沙日不再一票否决；专书说法写实数（z13-B5）', () => {
    const r = chuxing('2027-02-20');
    expect(r.huangsha).toBe(true);
    const v = dayVerdict(r);
    expect(v.bad.join()).toContain('《董公选择日要览》说是黄沙日');
    expect(v.v).toBe(v.good.length - v.bad.length <= -2 ? '不宜' : v.good.length - v.bad.length >= 2 ? '宜' : '平');
    expect(bookSay(['诸葛出行图是吉日'], [])).toBe('只有一样说好');
    expect(bookSay([], ['巳日各月都不宜出门'])).toBe('只有一样说不好');
    expect(bookSay(['a', 'b'], [])).not.toBe('都说好');
  });
  it('页面：大字是选日子出行的等级，几点出门是选日子挑的时辰；黄沙日放在「出行专书另一说」', async () => {
    vi.resetModules();
    const hour = (zhi: string, verdict: string) => ({ zhi, verdict, range: '', dao: '', huang: false, yiBy: [], jiBy: [], yi: '', good: [], bad: [], notes: [] });
    vi.doMock('../src/services/api', async (orig) => ({
      ...(await orig<object>()),
      fetchOften: async (d: string) => ({ days: [{ date: d, tiers: [{ tier: '上吉' }] }] }),
      fetchZiliao: async () => ({ hours: [...'子丑寅卯辰巳午未申酉戌亥'].map((z) => hour(z, z === '卯' ? '大吉' : '凶')) }),
      fetchHour: async () => '钟点挑卯时（5–7 点，清早），天亮再走',
    }));
    const { default: ChuxingTool } = await import('../src/ui/dianji/tools/ChuxingTool');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    render(<ChuxingTool />);
    fireEvent.change(screen.getByLabelText(/出门日子/), { target: { value: '2027-02-20' } });
    fireEvent.click(screen.getByRole('button', { name: '看出行' }));
    const box = document.querySelector('.dj-result') as HTMLElement;
    await screen.findAllByText(/出行上吉/);
    const t = box.textContent!;
    expect(t).toMatch(/2月20日：出行上吉/);
    expect(t).not.toMatch(/不宜出门/);
    expect(t).toMatch(/出行专书另有一说，仅供参考/); // D-0040：别的书说法不同，统一写「另有一说，仅供参考」
    expect(t).toMatch(/黄沙日/);
    await vi.waitFor(() => expect(box.textContent).toMatch(/几点出发好[^。]*卯/)); // 「和「今日」、定好日子那张卡同一份」这类对内的话不上页面（第三十三批）
    vi.doUnmock('../src/services/api');
  });
});

describe('P1 免费版', () => {
  it('免费：等级照常看（今日页同一份），时辰和今日页、定日卡同一份（十七轮 r07-N1）', async () => {
    vi.resetModules();
    const hour = (zhi: string, verdict: string) => ({ zhi, verdict, range: '', dao: '', huang: false, yiBy: [], jiBy: [], yi: '', good: [], bad: [], notes: [] });
    vi.doMock('../src/services/api', async (orig) => {
      const o = await orig<typeof import('../src/services/api')>();
      return { ...o, fetchOften: async (d: string) => ({ days: [{ date: d, tiers: [{ tier: '凶' }] }] }), fetchBasis: async () => { throw new o.AlmanacLocked('member'); }, fetchZiliao: async () => ({ hours: [...'子丑寅卯辰巳午未申酉戌亥'].map((z) => hour(z, z === '午' ? '吉' : '凶')) }) };
    });
    const { default: ChuxingTool } = await import('../src/ui/dianji/tools/ChuxingTool');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    render(<ChuxingTool />);
    fireEvent.change(screen.getByLabelText(/出门日子/), { target: { value: '2027-02-21' } });
    fireEvent.click(screen.getByRole('button', { name: '看出行' }));
    const box = document.querySelector('.dj-result') as HTMLElement;
    await vi.waitFor(() => expect(box.textContent).toMatch(/2月21日：出行凶/));
    await vi.waitFor(() => expect(box.textContent).toMatch(/几点出发好照常走/)); // 定日卡那句取不到，不另挑一个
    await vi.waitFor(() => expect(box.textContent).toMatch(/还没定的另挑一天.*日子定了、改不了的照常去/), { timeout: 8000 }) /* 前后都查过才这么说 */ // 第十轮复测 p07-N3：和选日子同口气;
    vi.doUnmock('../src/services/api');
  });
});

describe('P2 哪年哪月动工（F33：逐日≥平才算能动工；没选兼向不按兼向判）', () => {
  it('新房坐巽、没选兼向：2029 年不按「兼向三煞」整年不宜；5 月能用的日子与选日子修造起房一致（z14-B1）', () => {
    const a = donggongDays(donggongOf('巽', '', undefined, 2027), { shan: '巽' });
    const y29 = a.years.find((y) => y.from.startsWith('2029'))!;
    expect(y29.bad.join()).not.toMatch(/兼向三煞/);
    const may = y29.months.find((m) => m.from.startsWith('2029-05'))!;
    const pick = eventMonth('2029-05', 'xiuzao', undefined, { shan: '巽' }).days.filter((d) => isGood(d) && !noHourDay(d) && d.date >= may.from && d.date <= may.to).map((d) => d.date);
    expect(pick.length).toBeGreaterThan(0);
    expect(may.okDays).toEqual(pick);
  });
  it('逐日一天「平」以上都没有的月份标「不宜」（k13-B1：坐子 2027 年 3 月选日子整月凶）', () => {
    const a = donggongDays(donggongOf('子', '', undefined, 2027), { shan: '子' });
    for (const y of a.years) for (const m of y.months) {
      const lv = lvOf(m, y);
      if (!m.okDays!.length) expect(lv).toBe('不宜');
      else expect(lv).not.toBe('不宜');
    }
    const mar = a.years[0].months.find((m) => m.from.startsWith('2027-03'))!;
    const pick = eventMonth('2027-03', 'xiuzao', undefined, { shan: '子' }).days.filter((d) => isGood(d) && !noHourDay(d) && d.date >= mar.from).map((d) => d.date);
    expect(mar.okDays).toEqual(pick.filter((d) => d <= mar.to));
  });
  it('T12：条目里不出「只提醒」', () => {
    const a = donggongOf('子', '', '乙丑', 2027);
    const all = a.years.flatMap((y) => [y, ...y.months]).flatMap((p) => [...p.bad, ...p.minor, ...p.good, ...p.caution, ...p.notes]);
    expect(all.some((x) => /只提醒/.test(x))).toBe(true); // 服务器原话里有（另一说那几条）
    expect(all.map(noTip).filter((x) => /只提醒/.test(x))).toEqual([]);
  });
  it('房子类工具默认按事项取「我家」那一处（勾了新家的默认新家，k7-B2）', () => {
    expect(src('src/ui/dianji/tools/DonggongTool.tsx')).toMatch(/usePlace\(jia, 'xiuzao'\)/);
    expect(src('src/ui/dianji/tools/XiufangTool.tsx')).toMatch(/usePlace\(jia, 'dongtu'\)/);
    expect(src('src/ui/dianji/tools/AnzaoTool.tsx')).toMatch(/usePlace\(jia, 'anzao'\)/);
    expect(toolsSrc()).toMatch(/usePlace\(jia, 'anmen'\)/);
  });
});

describe('P3 房子朝向配日子', () => {
  it('室内装修不要求选朝向；降两步分开写；列表标月忌；说明不再说「同一套判断」', () => {
    const t = toolsSrc();
    expect(t).toMatch(/!form\.shan && form\.event !== 'zhuangxiu'/);
    expect(t).toContain('，又有几条旧讲究说这天不太好'); // 合并组 E T1.5（x9：不逐级报「本来是平……降成凶」）：旧书讲究那一步仍分开说，不再写「再降到」（原断言）
    expect(t).toMatch(/逢月忌日（初五、十四、廿三）/);
    expect(src('src/ui/dianji/tools/ZuoxiangIntro.ts')).toMatch(/只按这里填的朝向和生日算/);
  });
});

describe('P4 解梦配句', () => {
  const run = (q0: string) => { const q = dreamText(q0); const zg = matchZhougong(ZG, q); return { q, zg, lead: dreamLead(zg, q), sum: oldSay(q) }; };
  it('大字不取只沾一个字的句子（蛇咬人、天晴雨散、屋宅更新、他人送笔）', () => {
    for (const [q, bad] of [['梦见蛇', '蛇蛟人'], ['梦见下大雨', '天晴雨散'], ['梦见房子漏水，水一直往屋里流', '屋宅更新'], ['梦见考试迟到，找不到考场，最后发现没带笔', '他人送笔'], ['梦见天花板漏水，水一直滴到床上', '食水']]) {
      const { lead } = run(q);
      expect(lead?.kind === 'one' ? lead.e.ju : '', q).not.toContain(bad);
    }
    // 第九轮 T1（w3-B2、z13-A1）：吉凶两说只比意思对得上的句子；「梦见蛇」只有「蛇赤黑口舌青吉」对得上，不再拿「蛇咬人」「蛇多」来凑两说
    const snake = run('梦见蛇').lead;
    expect(snake?.kind === 'one' && snake.e.ju).toBe('蛇赤黑口舌青吉');
    expect(run('梦见下大雨').lead).toMatchObject({ kind: 'some' });
  });
  it('掉牙：梦里没长出来就不拿「齿落更生」来比（第九轮 T1，v13-B1）；老书那行只说一次留心家人', () => {
    for (const q of ['梦见掉了一颗牙', '梦见自己掉牙，满嘴是血']) {
      const l = run(q).lead;
      expect(l?.kind === 'one' && l.e.ju, q).toBe('齿自落者父母凶');
    }
    expect(run('梦见掉了一颗牙').sum.good).toContain('不用怕');
    expect(run('梦见掉了一颗牙').sum.say).not.toMatch(/死|凶|父母/);
  });
  it('否定与「发现」：没带笔不配送笔，「发现」不拆出发（z10-B1）', () => {
    const { zg } = run('梦见考试迟到，找不到考场，最后发现没带笔');
    expect(zg.map((e) => e.ju).join()).not.toMatch(/送笔|眉与发|再发/);
  });
  it('现代复合词不拆单字（闺蜜、健身房、涨粉、直播间、服务器）', () => {
    expect(run('梦见和闺蜜去长沙坐地铁').zg.map((e) => e.ju).join()).not.toMatch(/蜜/);
    expect(run('梦见涨粉十万').zg.map((e) => e.ju).join()).not.toMatch(/粉/);
    expect(run('梦见在健身房举铁').zg.map((e) => e.ju).join()).not.toMatch(/房|屋/);
    const west = [{ name: '直', theme: '', text: '' }, { name: '服务', theme: '', text: '' }, { name: '蛇', theme: '', text: '' }];
    expect(matchDream(west, '梦见一只橘猫在B站直播间里打call，弹幕全是蛇').map((d) => d.name)).toEqual(['蛇']);
    expect(matchDream(west, '梦见服务器着火').map((d) => d.name)).toEqual([]);
  });
  it('过世亲人的梦：凶句收起（死人食），不排头三条', () => {
    const { q, zg } = run('梦见过世的奶奶给我一碗饭');
    const sr = zg.find((e) => e.ju === '死人食者主疾病');
    if (sr) expect(zgHeavy(sr, q)).toBe(true);
    expect(zgHeavy(ZG.find((e) => e.ju === '花钗妻妾有奸佞')!, '梦见花')).toBe(true);
  });
  it('总评跟大字同一句（z13-B2 落厕：大字平常，总评不说「大体是好兆头」）', () => {
    const { lead, sum } = run('梦见掉进厕所');
    expect(lead).toMatchObject({ kind: 'one' });
    expect(sum.tone).not.toBe('吉');
  });
  it('「怀孕时」是处境，不当梦的内容（z7-T4）', () => {
    expect(dreamText('怀孕时梦见一条白蛇缠在手上')).toBe('梦见一条白蛇缠在手上');
    expect(dreamText('梦见自己怀孕了')).toBe('梦见自己怀孕'); // 三十三批 r21h-5：东西后面的「了」不改意思，对书前去掉；「怀孕」照留
  });
  it('小鱼入怀不把日入怀、星入怀当贴近（x5-B3）', () => {
    const { zg } = run('梦见在海边捡到很多贝壳，一条小鱼跳进怀里');
    expect(zg.filter((e) => !LOOSE.has(e)).map((e) => e.ju).join()).not.toMatch(/日入怀|星入怀|蛇入怀/);
  });
  it('意思对得上的标记：剩字为 0 才上大字', () => {
    const { zg } = run('梦见生了个女儿');
    expect(LEFT.get(zg[0])).toBe(0);
  });
  it('页面：不出「另外 0 句」；周公没对上时直说；三行白话不截半句', () => {
    const t = toolsSrc();
    expect(t).not.toMatch(/另外 \$\{zgClose\.length - topShown\.size\} 句/);
    expect(t).toMatch(/《周公解梦》对上的/); // 第十轮 F3：原句收在这一折里；没对上时答案卡写「老书里没有说到这个情形」
  });
});

describe('P5 合婚', () => {
  it('项数算上「生日里的忌讳」；全平常不说「相合，宜婚」', () => {
    const t = src('src/ui/dianji/tools/HehunTool.tsx');
    expect(t).toMatch(/i\.method === '生日里的婚姻忌讳' && i\.verdict === '凶'/);
    expect(t).toMatch(/两人八字平常，没有不合的/);
    expect(t).toMatch(/几种老合婚法看下来都是平常/);
  });
});

describe('P6 断行：空格前的数字、英文词跟着句尾一起不拆', () => {
  const tail = (s: string) => { const { container } = render(<p>{tidy(s)}</p>); const l = [...container.querySelectorAll('.alm-nw')]; return l[l.length - 1].textContent; };
  it('「5 项平常。」「总格 16（吉）」「HO YUEN KA」', () => {
    expect(tail('几种老合婚法里，5 项平常。')).toBe('5 项平常。');
    expect(tail('人格 16（吉）、地格 9（半吉）、总格 16（吉）')).toBe('总格 16（吉）');
    expect(tail('粤语拼法：HO YUEN KA')).toBe('HO YUEN KA');
  });
});

describe('P7 神诞（F34 只加别名）', () => {
  it('妈祖、天后对到天妃；关公对到关圣', () => {
    expect(findShen('妈祖', 2027).map((h) => h.text).join()).toContain('天妃');
    expect(findShen('天后', 2027).length).toBeGreaterThan(0);
    expect(findShen('关公', 2027).map((h) => h.text).join()).toContain('关圣');
  });
  it('12 月按神名查：已过的给下一年的日子（k23 m2 z2 z4 z6）', async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 18, 10), toFake: ['Date'] });
    const { default: ShendanTool } = await import('../src/ui/dianji/tools/ShendanTool');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    render(<ShendanTool />);
    fireEvent.click(screen.getByRole('button', { name: '观音' }));
    fireEvent.click(await screen.findByRole('button', { name: '查一查' })); // 模块重置过，算法是点了才到的（2026-12-25）
    const t = (document.querySelector('.dj-result') as HTMLElement).textContent!;
    const ds = [...t.matchAll(/(\d{4})年(\d+)月(\d+)日/g)].map((m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);
    expect(ds.length).toBeGreaterThan(0);
    for (const d of ds) expect(d >= '2026-12-18').toBe(true);
    expect(t).toMatch(/给的是下一年的日子/);
  });
});

describe('P8 文昌位', () => {
  const go = async (birth: string) => {
    const { default: WenchangTool } = await import('../src/ui/dianji/tools/WenchangTool');
    HTMLElement.prototype.scrollIntoView = vi.fn();
    const r = render(<WenchangTool />);
    fireEvent.change(screen.getByLabelText('学生生日'), { target: { value: birth } });
    fireEvent.click(screen.getByRole('button', { name: '看文昌' }));
    await screen.findByRole('button', { name: '看文昌' }); // 算法没到时写「正在取…」，到了自己出结果
    const t = (document.querySelector('.dj-result') as HTMLElement).textContent!;
    r.unmount();
    return t;
  };
  it('文昌时辰在夜里（2021 年生，子时）：不叫人半夜去办（n2-B2 x5-B4）', async () => {
    const t = await go('2021-06-01');
    expect(t).toMatch(/子时/);
    expect(t).toMatch(/只是在夜里，一般用不上/);
    expect(t).not.toMatch(/23–1 ?点去办/);
  });
  it('成年考生自己填：不叫「孩子」（k16-B3 z1-T4）', async () => {
    const t = await go('2003-08-15');
    expect(t.replace(/孩子的(?=[^\n]{0,40})/, '') /* 底下「存进我家：自己、孩子的」那颗钮不算 */).not.toMatch(/孩子/);
    expect(t).toMatch(/考生|自己/);
  });
});

describe('P9 起名、P10 本命、P11 古书论日、P13 零碎', () => {
  it('「儿」有字义；繁体界面藏起的那项连分号一起藏；只有一个孩子时自动带入', () => {
    expect(JSON.parse(readFileSync(resolve(DOCS, 'sources/data/qiming-ziyi.json'), 'utf8')).ziyi['儿']).toBe('儿女、孩子');
    const t = src('src/ui/dianji/tools/QimingTool.tsx');
    expect(t).toContain("{b && <span data-nofan>{tidy(b + end)}</span>}"); // 分号跟在前一条末尾，不落到行首；那一条藏起时一起藏
    expect(t).toMatch(/born\.length === 1 \? born\[0\]/);
  });
  it('本命：破害刑太岁轻微不合；小心的日子说清每 12 天一次、这几天最重；以妻为主先填妻子', () => {
    const t = src('src/ui/dianji/tools/BenmingTool.tsx');
    expect(t).not.toMatch(/比犯太岁轻得多，不必在意/);
    expect(t).toMatch(/比本命年、冲太岁轻得多，照常过/); // 第十一轮 r15-5：改成「和太岁轻微不合」
    expect(t).toMatch(/每 12 天有一天冲\$\{who\}的属相/); // 第十一轮 r24-7：原句读不懂
    expect(t).toMatch(/wifeLead\(jia\)/);
  });
  it('古书论日：大忌日写明《禽星易见》；适合做注明一部书的说法', () => {
    const t = toolsSrc();
    expect(t).toMatch(/《禽星易见》另有一说，书里说诸事不宜，仅供参考/);
    expect(t).not.toContain('说反的没有列'); // 不解释给自己人听（第三十三批）
  });
  it('宿曜不出「闰闰」；小六壬叫冬月、腊月', () => {
    expect(lunarOf('2009-07-15').text).toBe('闰五月廿三');
    expect(MON_CN.slice(10)).toEqual(['冬', '腊']);
  });
});

describe('P12 门水（F35 按书计票）', () => {
  it('《永吉通书》两处只算一票：坐乾取《罗经解定》《铅弹子》都说的乙、丙', () => {
    expect(menMain(menshui('乾')).hq).toEqual(['乙', '丙']);
    expect(toolsSrc()).toMatch(/一部书算一次，同一部书说了两处也只算一次/);
  });
});

