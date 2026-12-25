// @vitest-environment jsdom
/** 第十轮 F5 组：日课单、分享、开通页（改法见各条编号）。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NEW_TYPES } from '../src/domain/pro';
import { whoSay } from '../src/domain/say';
import { onlyHeed } from '../src/domain/share';
import { shortSummary } from '../src/domain/shareImage';
import { todayShareText } from '../src/domain/todayShare';
import { PREVIEW_EVENT } from '../src/domain/shareDelivery';
import { SharePreview } from '../src/ui/ShareButtons';
import { NOT_INDOOR, shuOf, zxPlain } from '../src/ui/ProView';

const src = (f: string) => readFileSync(resolve(__dirname, '../src', f), 'utf8').replace(/\r\n/g, '\n');

describe('日课单', () => {
  it('p17-11、p19-7：丧事日课排在最后，不夹在喜事中间', () => {
    expect(NEW_TYPES[NEW_TYPES.length - 1]).toBe('sangshi');
    expect(NEW_TYPES[0]).toBe('marriage');
  });
  it('v12-T6：冲家里人写「属猴的我妈」，对不上格式的原样留着', () => {
    expect(shuOf('家里的我妈（属猴）')).toBe('属猴的我妈');
    expect(shuOf('合伙人（属马）')).toBe('属马的合伙人');
    expect(shuOf('新郎')).toBe('新郎');
  });
  it('v12-B3：室内装修核对单只滤掉破土、盖房那几条', () => {
    for (const s of ['小犯土日忌动土', '保吕风日：老说法忌动土建屋', '土痕日']) expect(NOT_INDOOR.test(s)).toBe(true);
    for (const s of ['这天冲属鸡的人', '这天是月破日', '装修时避开五黄方位']) expect(NOT_INDOOR.test(s)).toBe(false);
  });
  it('p17-6：定稿的客户单不再劝人另挑一天，挑日子时仍说可以另挑', () => {
    const notes = ['坐向专忌（《剋择讲义》子山）：星曜杀日，书说日犯大忌'];
    expect(zxPlain(notes, '房子', true)).toMatch(/不影响这天的等级，照用/);
    expect(zxPlain(notes, '房子', true)).not.toMatch(/另挑|再请/);
    expect(zxPlain(notes, '房子')).toMatch(/另挑/);
  });
  it('p17-1、v12-N5：定日后先选时辰再去下一项；没选时辰的定稿前逐件给按钮', () => {
    const s = src('ui/ProView.tsx');
    expect(s).toContain('focusField(`pro-hour-${it.id}`)');
    expect(s).toContain('goTo(`pro-hour-${it.id}`)');
  });
});

describe('分享', () => {
  it('p12-6：升降一句里「要留意」已说的名目不再说；只剩这一条理由时照说', () => {
    const line = '这个月对新郎稍有不利；老通书说这天逢「属狗的新郎本命三杀」，稍有不利，所以不宜';
    const heed = [{ text: '这天（丑日）是新郎生肖（属狗）的「三杀」日：《剋择讲义》说非真三杀也少用' }];
    expect(onlyHeed(line, heed)).toBe('这个月对新郎稍有不利，所以不宜');
    expect(onlyHeed(line, [{ text: '这天冲属羊的人' }])).toBe(line);
    expect(onlyHeed(line, [{ text: heed[0].text.replace('新郎', '新娘') }])).toBe(line);
    const only = '老通书说这天逢「属狗的新郎本命三杀」，稍有不利，所以不宜';
    expect(onlyHeed(only, heed)).toBe(only);
  });
  it('v12-N4：称呼换成「我」以后，后半句也说「我的」', () => {
    const w = { 男: '我', 女: '阿哲' } as Parameters<typeof whoSay>[1];
    const t = '按老书推，这天偏冲新郎出生年的「天官」（不是生肖相冲），旧书说对他的事业、官运不利';
    expect(whoSay(t, w)).toContain('旧书说对我的事业');
    expect(whoSay(t, { 男: '阿明', 女: '阿哲' } as Parameters<typeof whoSay>[1])).toContain('旧书说对他的事业');
  });
  it('p33-11：没点名看病的，今日分享不接「真有病照常看医生」；点了名的照留', () => {
    const leaf = { date: '2026-12-22', lunarLabel: '冬月十四', ganzhi: '庚午', huangHei: '黄道' as const, yi: [], ji: ['诸事不宜', '月忌日'], festival: '', jieqi: '冬至' };
    const t = todayShareText(leaf as unknown as Parameters<typeof todayShareText>[0]);
    expect(t).toContain('冬至');
    expect(/看病|求医/.test(t) || !/真有病/.test(t)).toBe(true);
  });
  it('p38-6：短版只留总评第一句', () => {
    expect(shortSummary('冬至：做冬、拜祖先、一家团圆。这天虽是黄道日，但大事别办。')).toBe('冬至：做冬、拜祖先、一家团圆。');
    expect(shortSummary('吉利的一天，宜搬家；洗澡这天不宜。')).toBe('吉利的一天，宜搬家。');
    expect(shortSummary('没有标点')).toBe('没有标点');
  });
  it('p38-3、p33-8：App 页面带链接封面，图用官网绝对地址', () => {
    const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('content="https://wengualabs.com/huangli/img/og.png"');
  });
});

describe('开通页、设置', () => {
  it('p10-5、p13-6、p30-7：先说能先试；条款各句仍在', () => {
    const s = src('ui/AccountSheet.tsx');
    const pitch = s.slice(s.indexOf('function Pitch()'), s.indexOf('function PitchMore'));
    expect(pitch.indexOf('<TrialHead')).toBeLessThan(pitch.indexOf('acct-pitch-price'));
    const more = s.slice(s.indexOf('function PitchMore'), s.indexOf('// ---------------------------------------------------------------- 登录'));
    for (const x of ['trialNote(', 'APPROX_NOTE', 'PAY_NOTE', 'FREE_NOTE', '<Refund />']) expect(more).toContain(x);
    // 已登录：商店没确认这个账号能试用时不承诺试用
    expect(s).toMatch(/tryDays = Math\.min\(trial\('huangli\.member\.yearly'\), trial\('huangli\.member\.monthly'\)\);[\s\S]*\{tryDays > 0 && <><TrialHead/); // 两种都确认能试用才说；算法挪到一处（第十一轮 r34-1）
  });
  it('p32-7：强制深、浅色时改样式条件，跟随系统时原样改回', () => {
    const html = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
    const code = /<script data-theme-switch>([\s\S]*?)<\/script>/.exec(html)![1];
    const style = document.createElement('style');
    document.head.append(style);
    const rule = { media: { mediaText: 'screen and (prefers-color-scheme: dark)' }, cssRules: [{ media: { mediaText: '(prefers-color-scheme: light)' } }] };
    Object.defineProperty(document, 'styleSheets', { configurable: true, value: [{ cssRules: [rule] }] });
    localStorage.setItem('wengua.web.theme', 'dark');
    new Function(code)();
    expect(rule.media.mediaText).toBe('screen and (min-width: 0.01px)');
    expect(rule.cssRules[0].media.mediaText).toBe('(max-width: 0.02px)');
    localStorage.setItem('wengua.web.theme', 'light');
    window.dispatchEvent(new Event('huangli:theme'));
    expect(rule.media.mediaText).toBe('screen and (max-width: 0.01px)');
    localStorage.removeItem('wengua.web.theme');
    window.dispatchEvent(new Event('huangli:theme'));
    expect(rule.media.mediaText).toBe('screen and (prefers-color-scheme: dark)');
    expect(rule.cssRules[0].media.mediaText).toBe('(prefers-color-scheme: light)');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    delete (document as { styleSheets?: unknown }).styleSheets;
  });
});

it('F4 转来：分享预览关掉后马上卸载，定时器和监听都清掉', async () => {
  await import('../src/ui/SharePreview'); // 里面那块点了分享才取
  vi.useFakeTimers();
  URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
  const back = vi.spyOn(history, 'back').mockImplementation(() => {});
  const r = render(<SharePreview />);
  await act(async () => { window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: new File(['x'], 'a.png', { type: 'image/png' }) })); await import('../src/ui/SharePreview'); });
  vi.clearAllTimers();
  fireEvent.click(r.getAllByRole('button', { name: /关闭/ })[0]);
  expect(back).toHaveBeenCalled();
  act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  r.unmount();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers(); back.mockRestore();
});
