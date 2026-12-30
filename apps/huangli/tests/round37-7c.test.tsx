/**
 * 第三十批第 7 组第三轮：日课单（#/pro）。不改任何一天的等级。
 * 1　宅主、女主人、店主的生日也能按农历填（D-0047 第 69 条）。
 * 2　筛日时，同一件事在选日子里已经定了的那天标一句，只标、不替人定（第 68 条）。
 * 4　只比整页多出一点的横排单，打印时收一点行距、留白，少印一页（PDF 逐张数页在 e2e/pro-pdf.cjs）。
 * 5　窄屏大字放开的长块只在括号前、逗号后折，不从词中间断。
 * 资料均为虚构。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import { KE_TYPES, loadCommissions, newCommission, saveCommission, type KeTypeId } from '../src/domain/pro';
import type { Coming } from '../src/services/picked';
import { ProView, pickedNote } from '../src/ui/ProView';
import { asPrint, pagesOf, shouldTighten } from '../src/ui/printFit';
import { NwFit } from '../src/ui/tidy';

afterEach(() => localStorage.clear());

const src = (p: string) => readFileSync(resolve(__dirname, '..', p), 'utf8');
const text = (html: string) => html.replace(/<[^>]+>/g, '');
/** 里面每一小块（不拆的）各是什么字 */
const blocks = (html: string) => [...html.matchAll(/<span class="alm-nw">(.*?)<\/span>(?=<span class="zw|<span class="alm-nw">|<\/span>$)/g)].map((m) => text(m[1]));

describe('第三轮 5：「晚上）」不折成「晚／上」', () => {
  it('时辰一整块：外面那层可以放开，里面「戌时」「（19–21 点，」「晚上）、」各自不拆', () => {
    const html = renderToStaticMarkup(<NwFit>戌时（19–21 点，晚上）、</NwFit>);
    expect(text(html)).toBe('戌时（19–21 点，晚上）、'); // 复制、读屏的字不变
    expect(html).toContain('<span class="alm-nw alm-nw-fit">');
    expect(blocks(html)).toEqual(['戌时', '（19–21 点，', '晚上）、']);
    expect(html).toMatch(/，<\/span><span class="zw"><\/span><span class="alm-nw">晚上/); // 逗号后给一个断点
    expect(html).toMatch(/戌时<span class="zw zh"><\/span><\/span><span class="zw"><\/span><span class="alm-nw"><span class="pq-l">（/); // 括号前：补的半格跟着前一段，后面给一个断点；折到行首时括号顶到左边线
  });
  it('带括号的事名同样：「竖造（起房、上梁）」只在括号前折，「上梁」不拆开', () => {
    expect(blocks(renderToStaticMarkup(<NwFit>「竖造（起房、上梁）」</NwFit>))).toEqual(['「竖造', '（起房、上梁）」']);
  });
  it('没有括号、逗号的照旧是一整块，和原来一个样', () => {
    expect(renderToStaticMarkup(<NwFit>「搬家入宅」</NwFit>)).toBe('<span class="zw zh"></span><span class="alm-nw"><span class="pq-l">「</span>搬家入宅」</span>');
  });
  it('日课单两日比较的时辰、卡头的事名用的是它；样式只放开外面那层', () => {
    expect(src('src/ui/ProView.tsx')).toContain("const list = (hs: typeof hours) => hs.map((h, k) => <NwFit key={h.zhi}>");
    expect(src('src/ui/common.tsx').split('<NwFit key="l">{`「${label}」`}</NwFit>').length).toBe(3);
    expect(src('src/ui/pro.css')).not.toMatch(/\.alm-rank-head \.alm-nw[ ,{]/);
  });
});

describe('第三轮 1：宅主、女主人、店主的生日能按农历填', () => {
  const open = (type: KeTypeId) => { const c = { ...newCommission(type, '2027-01'), office: '某某堂', master: '某师傅', client: '甲先生（虚构）' }; saveCommission(c); return render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />); };
  const lunar = async (view: ReturnType<typeof render>, who: RegExp, y: string, m: string, d: string) => {
    const grp = view.getByRole('group', { name: who });
    fireEvent.click([...grp.querySelectorAll('button')].find((b) => b.textContent === '农历')!);
    const box = grp.closest('.alm-jia-birth')!;
    await view.findAllByLabelText(/^农历年/); // 农历换算是点了才加载的
    fireEvent.change(box.querySelector('input[aria-label^="农历年"]')!, { target: { value: y } });
    const pick = (label: string, text: string) => { const sel = box.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!; fireEvent.change(sel, { target: { value: [...sel.options].find((o) => o.text === text)!.value } }); };
    pick('农历月', m); pick('农历日', d);
    return box.querySelector('.alm-zhdate')!.textContent;
  };
  it('入宅日课的宅主：农历 1990 年闰五月初三 → 存下 1990-06-25，表单写出换成公历是哪天', async () => {
    const view = open('ruzhai');
    expect(await lunar(view, /^宅主生日.*按公历还是农历$/, '1990', '闰五月', '初三')).toBe('换成公历是1990年6月25日');
    expect(loadCommissions()[0].zhuBirth).toBe('1990-06-25');
  });
  it('入宅日课的女主人、开店日课的店主也一样', async () => {
    const a = open('ruzhai');
    await lunar(a, /^女主人生日.*按公历还是农历$/, '1957', '闰八月', '初十');
    expect(loadCommissions()[0].nvBirth).toBe('1957-10-03');
    a.unmount(); localStorage.clear();
    const b = open('kaidian');
    await lunar(b, /^店主生日.*按公历还是农历$/, '1963', '闰四月', '十五');
    expect(loadCommissions()[0].zhuBirth).toBe('1963-06-06');
  });
  it('公历照旧能填；宝宝的生日还是原来那一栏（必填，不分公历农历）', () => {
    const a = open('ruzhai');
    fireEvent.change(a.getByLabelText('宅主生日（选填）'), { target: { value: '1988-03-09' } });
    expect(loadCommissions()[0].zhuBirth).toBe('1988-03-09');
    a.unmount(); localStorage.clear();
    const b = open('baobao');
    expect(b.container.querySelector<HTMLInputElement>('#pro-baby')!.required).toBe(true);
    expect(b.queryByRole('group', { name: /宝宝生日.*按公历还是农历/ })).toBeNull();
  });
});

describe('第三轮 2：「选日子里定的是这天」只标、不替人定', () => {
  const mine = (...xs: [string, string, string][]): Coming[] => xs.map(([event, name, date]) => ({ key: `${event}|${date}`, name, date, sang: false, hash: '', event: event as never, drop: () => {} }));
  const item = (type: KeTypeId, id: string) => KE_TYPES[type].items.find((x) => x.id === id)!;
  it('同一件事、同一天才标；别的日子、别的事不标', () => {
    const ru = item('ruzhai', 'banjia');
    expect(pickedNote(ru, '2027-01-08', mine(['banjia', '搬家入宅', '2027-01-08']))).toBe('选日子里定的是这天');
    expect(pickedNote(ru, '2027-01-09', mine(['banjia', '搬家入宅', '2027-01-08']))).toBe('');
    expect(pickedNote(ru, '2027-01-08', mine(['anchuang', '安床', '2027-01-08']))).toBe('');
  });
  it('两边叫法对不上的带上选日子里的叫法（装修开工 ↔ 室内装修）', () => {
    expect(pickedNote(item('zhuangxiu', 'dongtu'), '2027-01-08', mine(['zhuangxiu', '室内装修', '2027-01-08']))).toBe('选日子里「室内装修」定的是这天');
  });
  it('纳采只认过大礼那一类，订婚定的不算；领证不算嫁娶', () => {
    const na = item('marriage', 'nacai');
    expect(pickedNote(na, '2027-01-08', mine(['dinghun', '过大礼', '2027-01-08']))).toBe('选日子里定的是这天');
    expect(pickedNote(na, '2027-01-08', mine(['dinghun', '订婚定亲', '2027-01-08']))).toBe('');
    expect(pickedNote(item('marriage', 'jiaqu'), '2027-01-08', mine([item('marriage', 'jiaqu').ruleEvent!, '领证', '2027-01-08']))).toBe('');
  });
  it('日课单自己存下的日子（没有事项）不算「选日子里定的」', () => {
    expect(pickedNote(item('ruzhai', 'banjia'), '2027-01-08', [{ key: 'pro:x|入宅|2027-01-08', name: '入宅', date: '2027-01-08', sang: false, hash: '', drop: () => {} }])).toBe('');
  });
  it('读的是本机「选日子」里定好的；替客户出的单子不因此自动定上', () => {
    localStorage.setItem('huangli.picked.v1', JSON.stringify({ banjia: ['2027-01-08'] }));
    expect(pickedNote(item('ruzhai', 'banjia'), '2027-01-08')).toBe('选日子里定的是这天');
    const c = { ...newCommission('ruzhai', '2027-01'), office: '某某堂', master: '某师傅', client: '甲先生（虚构）' }; saveCommission(c);
    render(<ProView query={`c=${c.id}`} entitlement="free" onRetryEntitlement={() => {}} />);
    expect(loadCommissions()[0].choices).toEqual({});
  });
  it('卡头里就放这一句，用的是现成的绿色小字', () => {
    expect(src('src/ui/ProView.tsx')).toContain('{pickedNote(it, d.date, pickedMine) && <small className="pro-good">{tidy(pickedNote(it, d.date, pickedMine))}</small>}');
  });
});

describe('第三轮 4：只比整页多出一点的横排单收进少一页', () => {
  it('大约印几页：一页以内 1 页，往后每页让表头、不拆的段落占掉约 7%', () => {
    expect([0.82, 0.98, 1].map(pagesOf)).toEqual([1, 1, 1]);
    expect([1.02, 1.13, 1.87, 1.93].map(pagesOf)).toEqual([2, 2, 2, 2]);
    expect([2.0, 2.03, 2.3, 2.86].map(pagesOf)).toEqual([3, 3, 3, 3]);
  });
  it('收紧以后页数会少才收；量不出来的不收', () => {
    expect(shouldTighten(2.027, 1.896)).toBe(true); // 装修入伙核对单：原来 3 页
    expect(shouldTighten(1.019, 0.968)).toBe(true); // 填得很长的客户单：原来 2 页
    expect(shouldTighten(1.869, 1.735)).toBe(false); // 本来就是 2 页
    expect(shouldTighten(2.302, 2.164)).toBe(false); // 收了也还是 3 页
    expect(shouldTighten(0, 0)).toBe(false);
    expect(shouldTighten(NaN, NaN)).toBe(false);
  });
  it('媒体条件改成打印的样子：带 print 的生效、只给屏幕的不生效、按宽度的不动，套在别的条件里的也改', () => {
    const rule = (t: string) => ({ media: { mediaText: t }, conditionText: t, cssRules: [] });
    const a = rule('print'), b = rule('print, screen and (min-width: 601px)'), c = rule('screen and (max-width: 600px)'), d = rule('(max-width: 800px)'), e = rule('screen'), inner = rule('only print');
    asPrint([a, b, c, d, e, { conditionText: '(display: grid)', cssRules: [inner] }, { selectorText: '.x' }] as never);
    expect([a, b, c, d, e, inner].map((r) => r.media.mediaText)).toEqual(['all', 'all', 'not all', '(max-width: 800px)', 'not all', 'all']);
  });
  it('收紧的规则只写在打印样式里，不动字号', () => {
    const css = src('src/ui/pro.css'), at = css.indexOf('/* 第三轮 4：只比整页多出一点的横排单');
    expect(at).toBeGreaterThan(0);
    expect(css.slice(0, at)).not.toContain('ps-tight');
    const tight = css.slice(at, css.indexOf('\n}', at) + 2); expect(tight).toMatch(/\*\/\s*@media print \{[^@]*\}\s*$/); expect(css.slice(at + tight.length)).not.toContain('ps-tight');
    expect(tight).not.toMatch(/font(-size)?\s*:/);
  });
  it('单子上的字变了才重量；没有版面的地方（测试里）不量、不挂', () => {
    const pv = src('src/ui/ProView.tsx');
    expect(pv).toContain('if (el?.offsetHeight /* 没有版面的地方（竖排、测试里）不量 */) void measurePrint(el)');
    expect(pv).toContain("${fit === 'tight' ? ' ps-tight' : ''}`} ref={sheetEl} data-fit={fit || undefined}");
  });
});

describe('第三轮 6：预览上方工具条的字体规则只管直接放的那几句说明', () => {
  it('不写成所有 span：tidy 套的排版小块要跟着所在的那一段（原来行距被改成默认值）', () => {
    const css = src('src/ui/pro.css');
    expect(css).toContain('.print-tools > span { font: var(--fs-sm) var(--sn); color: var(--mo-3); }');
    expect(css).not.toMatch(/\.print-tools span\s*\{/);
  });
});
