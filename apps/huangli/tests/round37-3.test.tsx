/**
 * 第三十批第 3 组：宿曜本命宿、本命与流年、文昌位与考试、神诞与斋日——逐条拿出处核对后改的，各留一条。
 * 出处：刻本录文 docs/sources/data/B018-huikan-wen.txt（PDF030、PDF044–045）、B056-tables.json、docs/sources/tools/wenchang.md。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LIFE, STARS, lifeOf } from '../src/domain/benming';
import { nextDays, shendanDay } from '../src/domain/shendan';
import { SHENDAN } from '../src/domain/shendanData';
import { dayFor } from '../src/domain/suyao';
import BenmingTool from '../src/ui/dianji/tools/BenmingTool';
import ShendanTool from '../src/ui/dianji/tools/ShendanTool';
import SuyaoTool, { settle } from '../src/ui/dianji/tools/SuyaoTool';
import WenchangTool from '../src/ui/dianji/tools/WenchangTool';

vi.mock('../src/services/api', async (orig) => ({
  ...(await orig<typeof import('../src/services/api')>()),
  fetchLeaf: async (d: string) => ({ date: d, yi: [], ji: [], hours: [], tiers: { kaoshi: '凶', ruxue: '凶' } }),
}));
const root = (f: string) => readFileSync(resolve(__dirname, '..', f), 'utf8');
const btn = (c: HTMLElement, name: RegExp) => [...c.querySelectorAll('button')].find((b) => name.test(b.textContent ?? ''))!;
const text = (c: HTMLElement) => c.querySelector('.dj-result')!.textContent ?? '';
const setDate = (c: HTMLElement, v: string, i = 0) => fireEvent.change(c.querySelectorAll('input[type=date]')[i], { target: { value: v } });
beforeEach(() => {
  localStorage.clear(); sessionStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-24T04:00:00Z')); // 各时区都是 12 月 24 日
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); history.replaceState(null, '', '#/'); });

describe('神诞与斋日', () => {
  it('两处错字照刻本改：五月初五「地祇」、六月初四「南赡部洲」', () => {
    const wen = root('../../docs/sources/data/B018-huikan-wen.txt');
    expect(wen).toContain('地祇溫元帥聖誕'); expect(wen).toContain('南贍部洲轉大法輪');
    const at = (m: number, d: number) => SHENDAN.filter((x) => x[0] === m && x[1] === d).map((x) => x[4]).join('');
    expect(at(5, 5)).toContain('地祇温元帅圣诞'); expect(at(6, 4)).toContain('南赡部洲转大法轮');
    expect(JSON.stringify(SHENDAN)).not.toMatch(/地祗|南瞻部洲/);
  });
  it('「接下来的日子」里神诞一天不漏：正月十三刘猛将军原来被跳过', () => {
    for (const from of ['2027-02-10', '2026-12-24', '2027-09-30']) {
      const xs = nextDays(from, 6), got = new Set(xs.map((x) => x.date));
      for (let d = Date.parse(from) + 864e5; d <= Date.parse(xs[xs.length - 1].date); d += 864e5) {
        const x = shendanDay(new Date(d).toISOString().slice(0, 10));
        if (x.shen.length || x.zhai) expect(got.has(x.date), `${from} → ${x.date}`).toBe(true);
      }
    }
    expect(nextDays('2027-02-10', 6).find((x) => x.date === '2027-02-18')?.shen[0].text).toContain('刘猛将军');
  });
  const day = async (d: string) => { const { container: c } = render(<ShendanTool />); setDate(c, d); fireEvent.click(btn(c, /查一查/)); await waitFor(() => expect(text(c)).toContain('农历')); return c; };
  it('不是谁的生日的那几条（腊月初一「念经一卷」）不叫「神佛生日」，也不解释「圣诞」', async () => {
    const t = text(await day('2027-01-08'));
    expect(t).toContain('书上记的念经一卷'); expect(t).not.toContain('「圣诞」就是');
    cleanup();
    expect(text(await day('2027-03-26'))).toMatch(/「圣诞」就是神佛的生日.*神佛生日观音菩萨圣诞/);
  });
  it('九皇斋那几天不在十斋日里，不能只说「斋日：不是」', async () => {
    expect(text(await day('2027-10-08'))).toMatch(/世人斋戒.*斋日不在十斋日里/);
  });
  it('小月的月底说一声记在三十的那几位（2026 年七月廿九：地藏王菩萨）', async () => {
    expect(text(await day('2026-09-10'))).toMatch(/记在三十的地藏王菩萨圣诞。这个月只有二十九天/);
  });
  it('连着几天的写明是哪一条，不写「同上」', async () => {
    const t = text(await day('2027-02-10'));
    expect(t).toContain('显大神通降魔，连着几天'); expect(t).not.toContain('同上');
  });
  const find = async (d: string, q: string) => {
    const { container: c } = render(<ShendanTool />);
    fireEvent.click(btn(c, /找神佛/)); setDate(c, d);
    fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); fireEvent.click(btn(c, /查一查/));
    await waitFor(() => expect(text(c)).toContain('按农历算'));
    return c;
  };
  it('找神佛：换成下一年的日子以后按先后排，前五个才是「最近的」', async () => {
    const c = await find('2026-06-01', '真人');
    const ds = [...c.querySelectorAll('.dj-ans-rows dd')].map((x) => /(\d{4})年(\d+)月(\d+)日/.exec(x.textContent ?? '')!.slice(1).map((n) => n.padStart(2, '0')).join('-'));
    expect(ds[0]).toBe('2026-07-04'); expect(ds).toEqual([...ds].sort());
    expect(c.querySelector('.dj-ans-rows dd')!.textContent).toMatch(/7月4日\u00a0周六/); // 日期和星期之间是不断行空格，不会被吃掉
  });
  it('找神佛：那一年七月没有三十的，说清是没有三十，不说「已过」', async () => {
    const t = text(await find('2026-06-01', '地藏'));
    expect(t).toContain('七月没有三十的，给的是下一年的日子'); expect(t).not.toContain('已过的');
    expect(t).toContain('2027年8月31日');
  });
  it('「提醒我」「加到日历」各占一行', () => {
    expect(root('src/ui/dianji/tools/Shendan.css')).toMatch(/\.dj-share:has\(> \.add-cal\) > button \{ grid-column: 1 \/ -1; \}/);
  });
});

describe('宿曜本命宿', () => {
  it('「坏」「危」位的日子不宜剪指甲（卷上「衰危壞…剃頭剪甲」）', () => {
    expect(root('../../docs/sources/data/B056-tables.json')).toMatch(/"衰危壞": "[^"]*剃頭剪甲/);
    expect(settle('坏', () => undefined).bu).toContain('剪指甲');
    const days = Array.from({ length: 27 }, (_, i) => dayFor('参', new Date(Date.parse('2026-12-24') + i * 864e5).toISOString().slice(0, 10)));
    for (const n of ['衰', '危', '坏']) expect(days.find((d) => d.pos.name === n)!.shang, n).toContain('剪指甲');
  });
  it('生日填到今天以后：说请再看一下年份，不出结果', async () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', single: true, birth: '2030-01-01' }] }));
    const { container: c } = render(<SuyaoTool />);
    fireEvent.click(btn(c, /看本命宿/));
    await waitFor(() => expect(c.textContent).toContain('本人的生日在今天以后，请再看一下年份。'));
    expect(text(c)).toBe('');
  });
  it('「对方」那排不摆本人自己；两口子同一天生的，另一位还在；折叠里那排不压着日期格（N11g-11）', () => {
    const chips = (sets: object) => {
      localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [sets] }));
      const { container: c } = render(<SuyaoTool />);
      return [...c.querySelectorAll('details .dj-chips button')].map((b) => b.textContent);
    };
    localStorage.setItem('huangli.ta.v1', JSON.stringify({ name: '小桃', birth: '1995-03-12' }));
    expect(chips({ name: '我家', single: true, birth: '1996-06-15' })).toEqual(['小桃的生日', '清空对方']);
    cleanup();
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1990-05-01' }] }));
    const { container: c } = render(<SuyaoTool />);
    fireEvent.click(btn(c, /^丈夫的生日$/)); // 本人填了自己那天
    expect([...c.querySelectorAll('details .dj-chips button')].map((b) => b.textContent)).toEqual(['妻子的生日', '小桃的生日', '清空对方']);
    expect(root('src/ui/dianji/toolResults.css')).toMatch(/details > \.dj-chips \{ margin-top: 8px; \}/);
  });
  it('断网又没存过：不说「和黄历对过」，给一个重试', () => {
    const src = root('src/ui/dianji/tools/SuyaoTool.tsx');
    expect(src).toContain("off ? '仅供参考；没连上网，还没和黄历对过。' : '仅供参考，和黄历说反的没有列。'");
    expect(src).toMatch(/off \? <>\{tidy\('没连上网，上面只是经书的说法，还没和黄历对过；要办这些事，以选日子为准。'\)\}<button type="button" className="dj-inline" onClick=\{weekTiers\.retry\}>重试<\/button>/);
  });
  it('出处的写法，没出结果时的页脚和结果里同一个', () => {
    const say = '《选择》（清代《古今图书集成》所收）';
    expect(root('src/ui/dianji/DianjiView.tsx')).toContain(say); expect(root('src/ui/dianji/tools/SuyaoTool.tsx')).toContain(say);
  });
});

describe('本命与流年', () => {
  it('值年星照刻本补全：水星男「远行有财」、金星「婚姻嫁娶恐有肚腹之灾」', () => {
    const wen = root('../../docs/sources/data/B018-huikan-wen.txt').replace(/\s/g, '');
    expect(wen).toContain('大人見喜遠行有財'); expect(wen).toContain('婚姻嫁娶恐有肚腹之災');
    expect(Object.fromEntries(lifeOf('水星', '男'))).toMatchObject({ 钱: '出远门有财' });
    expect(LIFE.水星[1]).not.toHaveProperty('钱'); // 书上接着说「女人不利」
    for (const s of ['男', '女']) expect(Object.fromEntries(lifeOf('金星', s)).感情).toContain('办婚事的');
    expect(STARS.水星.say).toContain('出远门有财'); expect(STARS.金星.say).toContain('办婚事的');
  });
  const run = async (birth: string, sex: RegExp) => {
    const { container: c } = render(<BenmingTool />);
    setDate(c, birth); fireEvent.change(c.querySelector('input[type=number]')!, { target: { value: '2027' } });
    fireEvent.click(btn(c, sex)); fireEvent.click(btn(c, /看本命/));
    await waitFor(() => expect(text(c)).toContain('2027年'));
    return c;
  };
  it('页面跟着说：水星男有「钱」那一行，不再说钱书里没提到', async () => {
    const t = text(await run('1998-06-01', /^男$/));
    expect(t).toContain('钱：出远门有财'); expect(t).toMatch(/工作、感情书里没提到/);
  });
  it('孩子不提「结婚」；大人照旧', async () => {
    const kid = text(await run('2020-03-01', /^男$/));
    expect(kid).toContain('搬家、动工避开'); expect(kid).not.toMatch(/结婚避开|结婚这类大事/);
    cleanup();
    expect(text(await run('1996-06-15', /^男$/))).toContain('搬家、动工、结婚避开');
  });
  it('全年要小心的日子：每种一个小标题，说明和日期分开', async () => {
    const c = await run('1996-06-15', /^男$/);
    const hs = [...c.querySelectorAll('.dj-more2-body h4')].map((h) => h.textContent);
    expect(hs).toEqual(expect.arrayContaining(['丙子日（本命日）', '丙午日（天比地冲）', '壬午日（天克地冲）', '庚午日（天克地冲）']));
  });
  it('每月动土那张表的第三列表头收短，320 宽不被切在屏外', async () => {
    const c = await run('1997-06-01', /^男$/);
    const th = [...c.querySelectorAll('.dj-table th')].map((x) => x.textContent ?? '').find((x) => /更要避开/.test(x))!;
    expect(th).toMatch(/^.{2}更要避开$/);
  });
  it('月份下的小字是黑体；日历按钮离上面的小字有间距', () => {
    const css = root('src/ui/dianji/tools/Benming.css');
    expect(css).toMatch(/\.bm-result \.dj-table td small \{ font: 400 var\(--fs-xs\)\/1\.6 var\(--sn\)/); expect(css).toMatch(/dd \.add-cal \{ margin-top: 8px; \}/);
  });
});

describe('文昌位与考试', () => {
  const run = async (birth: string, exam?: string) => {
    const { container: c } = render(<WenchangTool />);
    setDate(c, birth); if (exam) setDate(c, exam, 1);
    fireEvent.click(btn(c, /看文昌/));
    await waitFor(() => expect(text(c)).toContain('文昌位：'));
    return text(c);
  };
  it('考试那天逢另一说的文昌支（甲年生逢午日，《永宁通书》也算）：说「也算文昌日」', async () => {
    const t = await run('2004-06-01', '2027-01-15');
    expect(t).toContain('2027年1月15日也算文昌日'); expect(t).toContain('按《永宁通书》的说法，逢「午」也是文昌日'); expect(t).not.toContain('不是文昌日');
    cleanup();
    expect(await run('1996-06-15', '2027-06-07')).toContain('按《协纪辨方书》的说法，逢「巳」也是文昌日'); // 丙年生：四部作申，《协纪》作巳
    cleanup();
    expect(await run('1996-06-15', '2027-06-08')).toContain('2027年6月8日不是文昌日');
  });
  it('各书用法不同、科名山书上没列是哪几座，照登记的依据写明', async () => {
    expect(root('../../docs/sources/tools/wenchang.md')).toMatch(/只有《永宁》明说按「生人年干」[\s\S]*书上没列是哪几座/);
    const t = await run('1996-06-15');
    expect(t).toContain('只有《永宁通书》明说按出生那年排；另外四部的这张表原本按当年的天干排'); expect(t).toContain('书上没列是哪几座山');
  });
  it('书桌那句不写「西南偏西边」', async () => {
    const t = await run('1996-06-15');
    expect(t).toContain('用手机指南针找到西南偏西，书桌放在那一边。'); expect(t).not.toMatch(/偏[东南西北]边/);
  });
  it('「用我家里谁的生日」标签在上，同本命「看谁」', () => {
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [{ name: '我家', birth: '1990-05-01', nvBirth: '1991-08-20', kids: [{ name: '小明', birth: '2015-09-10' }] }] }));
    const { container: c } = render(<WenchangTool />);
    const g = c.querySelector('[role=group][aria-labelledby=wc-who]')!;
    expect(g.className).toContain('sd-pick'); expect(g.querySelector('#wc-who')!.textContent).toBe('用「我家」里谁的生日');
    expect([...g.querySelectorAll('button')].map((b) => b.textContent)).toContain('小明');
  });
});

describe('公共件的几处最小改动', () => {
  it('折叠里的表单栏（宿曜「对方生日」）不被出处那条旧规则染成金色小字', () => {
    expect(root('src/dianji.css')).toMatch(/\.dj-about span:not\([^)]*\.alm-jia-label, \.zh-in-show\)/);
  });
  it('「存进我家」那几颗按钮不再另用小一号的字；「怎么称呼」套上表单的样子', () => {
    expect(root('src/ui/dianji/toolResults.css')).not.toMatch(/\.dj-save \.dj-share > button \{[^}]*font-size/);
    expect(root('src/ui/dianji/toolKit.tsx')).toContain('<div className="pro-form"><label>怎么称呼（选填）');
  });
});
