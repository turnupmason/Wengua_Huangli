/** 第十一轮 J 组：日课单、典籍、开通页的新做法。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientReasons, freePlan, hunYearOf, KE_TYPES, loadCommissions, newCommission, plusDays, saveCommission, WED_GAP, yearWord, type Commission } from '../src/domain/pro';
import { SAMPLE } from '../src/domain/sampleSheet';
import { joinLabel, noteTrial, REFUND_NOTE } from '../src/domain/products';
import { ORIGINAL_BOOKS, whiteOnly } from '../src/domain/dianji';
import { matesOf } from '../src/services/jia';
import { ProView, zxPlain } from '../src/ui/ProView';
import { trialSteps } from '../src/ui/AccountSheet';
import { citeOf } from '../src/ui/dianji/DianjiView';
import { hitText, isFanText, parseMarkdown, sectionEnds, sectionText, signNote } from '../src/ui/dianji/Markdown';

const src = (p: string) => readFileSync(resolve('src', p), 'utf8');
const items = (c: Commission) => KE_TYPES[c.type].items.filter((x) => c.items.includes(x.id));
/** 假的「这个月最好的一天」：每件事每月给同一号。 */
const best = (day: Record<string, number>) => async (it: { id: string }, m: string, from: string) => {
  const date = `${m}-${String(day[it.id]).padStart(2, '0')}`;
  return day[it.id] && date >= from ? { date } : null;
};
const months = (from: string, n: number) => Array.from({ length: n }, (_, i) => plusDays(`${from}-15`, i * 30).slice(0, 7));

describe('免费版几件事照先后给日子（r16-9）', () => {
  it('入宅日课：安床不排在入宅前面', async () => {
    const c: Commission = { ...newCommission('ruzhai', '2027-01'), items: ['banjia', 'anchuang'] };
    const r = await freePlan(c, '2026-12-22', items(c), months('2027-01', 4), best({ banjia: 23, anchuang: 5 }) as never);
    expect(r.banjia.day?.date).toBe('2027-01-23');
    expect(r.anchuang.day!.date >= '2027-01-23').toBe(true);
  });
  it('婚嫁：先看婚期，过大礼离婚期至少三天，安床在婚期前', async () => {
    const c = newCommission('marriage', '2027-03');
    const r = await freePlan(c, '2026-12-22', items(c), months('2027-03', 3), best({ jiaqu: 8, nacai: 8, anchuang: 6 }) as never);
    expect(r.jiaqu.day?.date).toBe('2027-03-08');
    expect(r.nacai.day!.date <= plusDays('2027-03-08', -WED_GAP)).toBe(true);
    expect(r.anchuang.day!.date < '2027-03-08').toBe(true);
  });
  it('都对不上先后：只说排在哪一件前后，不给反的日子', async () => {
    const c: Commission = { ...newCommission('ruzhai', '2027-01'), items: ['banjia', 'anchuang'] };
    const r = await freePlan(c, '2026-12-22', items(c), ['2027-01'], best({ banjia: 23, anchuang: 5 }) as never);
    expect(r.anchuang).toEqual({ after: expect.stringContaining('之后') });
  });
});

describe('日课单', () => {
  it('订婚、签约、交房能勾，默认不勾（r11-8、r16-10）', () => {
    expect(KE_TYPES.marriage.items.map((x) => x.id)).toContain('dinghun');
    expect(KE_TYPES.ruzhai.items.map((x) => x.id)).toEqual(expect.arrayContaining(['qianyue', 'jiaofang']));
    expect(newCommission('marriage', '2027-01').items).not.toContain('dinghun');
    expect(newCommission('ruzhai', '2027-01').items).toEqual(['banjia', 'anchuang']);
  });
  it('「今年（未年）」写成那一年（r11-12）；腊月过了元旦仍算上一个农历年', () => {
    expect(yearWord('今年（未年）是婚凶年', '2028-01-18')).toBe('2027 农历年（未年）是婚凶年');
    expect(yearWord('今年（午年）犯太岁', '2026-12-30')).toBe('2026 农历年（午年）犯太岁');
    expect(hunYearOf('今年（未年）是属鼠的新郎不宜娶亲的年份（合婚，《剋择讲义》）', '2028-01-18')).toBe(2027);
  });
  it('客户单不印哪部书说不宜（N39-3 改掉 r20-3），没有好的就空着；只说「不影响等级」的不含年克、阴府（r20-10）', () => {
    const z = { yes: ['协纪辨方书'], no: ['玉匣记'], why: [], tier: '平' };
    expect(clientReasons({ date: '2027-04-09', reasons: [], cautions: [], ganzhi: '甲子', jianchu: '开', lunarLabel: '三月初三', level: '平', ji: [], zonghe: z } as never)).toEqual([]);
    expect(zxPlain(['坐向专忌：日流太岁日（《剋择讲义》）'], '店', true)).toContain('不影响这天的等级');
    expect(src('ui/ProView.tsx')).toMatch(/!yearLine\(it\) \|\| !\/\^\(年克山家\|阴府太岁\)\//);
  });
  it('样单是虚构的、已定稿、没有个人资料（r30-5）', () => {
    expect(SAMPLE.finals[0].items).toHaveLength(3);
    expect([SAMPLE.office, SAMPLE.master, SAMPLE.client]).toEqual(['', '', '爸妈']);
    expect(src('ui/ProView.tsx')).toContain('填资料免费；挑日子、定日、定稿要会员');
  });
});

describe('开通页（r28-4、r32-3、D-0039）', () => {
  afterEach(() => localStorage.clear());
  it('四句：先填付款方式；几月几日起扣款、自动续费；在哪取消；退款怎么办（r34-1、r34-2）', () => {
    const web = trialSteps(7, false, '2026-12-29');
    expect(web).toHaveLength(4);
    expect(web[0]).toContain('先填付款方式');
    expect(web[1]).toMatch(/12月29日起扣款.*自动续费/);
    expect(web[2]).toContain('「我的」›「我的账号」›「管理订阅」'); // D-0040 第六节：右上角换成「我的」
    expect(web[3]).toBe(REFUND_NOTE);
    expect(trialSteps(7, true, '2026-12-29')[3]).toContain('退款由 Apple 处理');
    expect(trialSteps(7, true, '2026-12-29')[2]).toMatch(/提前至少 24 小时到 iPhone「设置」里苹果账户的「订阅」取消/);
  });
  it('按钮写「免费试 7 天」；丧葬的事、试过的账号写「开通会员」', () => {
    expect(joinLabel('搬家入宅')).toBe('免费试 7 天');
    expect(joinLabel('安葬')).toBe('开通会员');
    noteTrial(false);
    expect(joinLabel()).toBe('开通会员');
    noteTrial(true);
    expect(joinLabel()).toBe('免费试 7 天');
  });
});

describe('典籍', () => {
  const md = '# 书\n\n开头一段\n\n## 甲节\n\n- 一条\n- **二**条\n\n---\n\n## 乙节\n\n## 丙节\n\n| 日 | 说 |\n|---|---|\n| 甲子 | 吉 |';
  it('复制这一段：到下一个小标题为止，带小标题；空的一节没有按钮（r26-10）', () => {
    const b = parseMarkdown(md);
    const e = [...sectionEnds(b)];
    expect(e.map(([, x]) => x.head)).toEqual(['书', '甲节', '丙节']);
    expect(e.map(([to, x]) => sectionText(b, x.from, to))).toEqual(['开头一段', '一条\n二条', '日　说\n甲子　吉']);
    // 搜到第二条点进来：只复制那一条；别的段落不给
    const two = b.find((x) => x.t === 'list')!.line + 1;
    expect(e.map(([to, x]) => hitText(b, x.from, to, two))).toEqual(['', '二条', '']);
  });
  it('出处说明白是整理的还是原文', () => {
    expect(citeOf({ id: 'B007', title: '《钦定协纪辨方书》' }, '白话讲解', '婚嫁')).toBe('出处：《钦定协纪辨方书》「婚嫁」，问卦•黄历「典籍」的白话整理，不是原书字句');
    expect(citeOf({ id: 'B102', title: '《梦林玄解》' }, '卷一 天象部一', '天类')).toBe('出处：《梦林玄解》卷一 天象部一「天类」，见问卦•黄历「典籍」');
    expect(ORIGINAL_BOOKS.B102).toBeTruthy();
  });
  it('原文记号有哪种说哪种；繁体原文才给简体对照（r26-9）', () => {
    expect(signNote('夢〔畜?〕也')).toBe('〔某?〕是字迹模糊、按字形认的字，不敢说一定对');
    expect(signNote('夢〔?〕□也')).toBe('〔?〕、□ 是认不出的字');
    expect(signNote('没有记号')).toBe('');
    expect(isFanText('占曰天地交暢於卦為泰夢者君臣相得父母雙寧享昌之象謀無不遂求無不稱'.repeat(5))).toBe(true);
    expect(isFanText('这部书讲怎样按月份挑日子，先看建除，再看黄道。'.repeat(8))).toBe(false);
  });
  it('现代排印本的书说清底本年份，不再写「近现代出版社印的本子」（r26-6）', () => {
    expect(whiteOnly({ era: '清乾隆四年（1739）', edition: '四库全书本原文附白话释意，中医古籍出版社 2012 年版' })).toContain('所用底本是 2012 年的排印本');
  });
});

it('主按钮一种颜色：按钮底色不用正文墨色（r31-7）', () => {
  for (const f of ['dianji.css', 'redesign.css', 'ui/pick.css', 'ui/pro.css', 'ui/review-jia.css', 'ui/AddToCalendar.css', 'ui/dianji/tuisuan.css', 'ui/dianji/toolResults.css', 'ui/dianji/tools/Qiming.css', 'ui/AccountContent.css'])
    expect(src(f), f).not.toMatch(/background: var\(--mo\)/);
});

describe('「我家」单独填的合伙人带进日课单（D-0039，r20-1）', () => {
  // 虚构：店里填的老王和单独填的老王是同一人
  const JIA = { name: '我家', birth: '1990-05-06', places: [{ name: '小店', shan: '子', shop: true, partner: { name: '老王', year: 1985 } }], partners: [{ name: '老王', year: 1985 }, { name: '老李', year: 1988 }] };
  afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); });
  it('同一人只算一次；没写称呼的一处用写了的那个；同年不同名的是两个人', () => {
    expect(matesOf(JIA).map((x) => x.name)).toEqual(['老王', '老李']);
    expect(matesOf({ ...JIA, places: [{ ...JIA.places[0], partner: { name: '合伙人', year: 1985 } }] }).map((x) => x.name)).toEqual(['老王', '老李']);
    expect(matesOf({ ...JIA, partners: [{ name: '老赵', year: 1985 }] }).map((x) => x.name)).toEqual(['老王', '老赵']);
  });
  it('开业、开店建单时带入，能改能删；自家装修不带', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    localStorage.setItem('huangli.jia.v2', JSON.stringify({ cur: 0, sets: [JIA] }));
    const mates = (id: string) => (loadCommissions().find((x) => x.id === id)!.family ?? []).filter((p) => p.rel === '合伙人').map((p) => p.name);
    for (const t of ['kaiye', 'kaidian', 'zhuangxiu'] as const) {
      const c = newCommission(t, '2027-03');
      saveCommission(c);
      const v = render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
      const sel = v.getByLabelText('从「我家」带入（选填）') as HTMLSelectElement;
      const opt = [...sel.options].find((o) => (t === 'zhuangxiu' ? o.value : /小店/.test(o.text) && o.value))!;
      if (t !== 'zhuangxiu') expect(opt.text).toContain('带合伙人老王、合伙人老李');
      fireEvent.change(sel, { target: { value: opt.value } });
      expect(mates(c.id), t).toEqual(t === 'zhuangxiu' ? [] : ['老王', '老李']);
      if (t !== 'zhuangxiu') {
        fireEvent.change(v.getByLabelText('第 2 位合伙人的称呼'), { target: { value: '李姐' } });
        expect(mates(c.id)).toEqual(['老王', '李姐']);
        fireEvent.change(v.getByLabelText('第 1 位合伙人的出生年'), { target: { value: '' } });
        expect(mates(c.id)).toEqual(['李姐']);
      }
      cleanup();
    }
  });
});
