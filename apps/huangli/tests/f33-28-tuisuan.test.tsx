/** 推算每一项同一个样子：结论 → 存 → 可以这样用 → 分享 → 收起的细目；几处共用的小规矩。 */
import { readFileSync, readdirSync } from 'node:fs';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPct } from '../src/ui/dianji/Markdown';
import { KEEP_KEY, onlyHere } from '../src/services/stays';
import { Form } from '../src/ui/dianji/toolKit';
import { DateBox } from '../src/ui/DateBox';

const DIR = 'src/ui/dianji/tools/';
const RANK: [RegExp, number][] = [[/^<(SaveBirth|SaveTa|KeepJi)\b/, 1], [/^<Todo\b/, 2], [/^(<ShareBar\b|<MonthlyCal\b|className="dj-share (dj-exports )?no-print")/, 3], [/^<AskFang\b/, 4], [/^<More /, 5]];
/** 单子就是答案、另有自己排法的（小六壬、解梦不在首版，创始人另定）。 */
const OWN = ['DreamTool.tsx', 'MenglinPart.tsx', 'XiaoliurenTool.tsx', 'ZhanyanTool.tsx', 'WojiaTool.tsx', 'QimingTool.tsx'];

describe('推算各项的次序', () => {
  it.each(readdirSync(DIR).filter((f) => f.endsWith('Tool.tsx') && !OWN.includes(f)))('%s', (f) => {
    const src = readFileSync(DIR + f, 'utf8');
    const parts = src.split('<Answer').slice(1);
    expect(parts.length).toBeGreaterThan(0);
    for (const p of parts) {
      const at = [...p.matchAll(/<(?:SaveBirth|SaveTa|KeepJi|Todo|ShareBar|MonthlyCal|AskFang|More )|className="dj-share (?:dj-exports )?no-print"/g)].map((m) => RANK.find(([re]) => re.test(p.slice(m.index, m.index! + 60)))![1]);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  });
});

describe('读到百分之几', () => {
  it('一段里跟着走，不停在一个数上；量不到、表格里照行号', () => {
    expect([100, 0, -100, -300].map((y) => readPct(10, 50, 100, y, y + 200, 100))).toEqual([10, 30, 50, 50]);
    expect(readPct(10, 10, 100, 0, 0, 0)).toBe(10);
    expect(readPct(0, 0, 0, 0, 0, 125)).toBe(0);
  });
});

describe('生日只在这台设备上算', () => {
  afterEach(() => localStorage.clear());
  it('打开了「存到账号」的说清账号里也有一份，不再说「不发给服务器」', () => {
    expect(onlyHere()).toBe('生日只在这台设备上计算，不发给服务器。');
    localStorage.setItem(KEEP_KEY, JSON.stringify({ parts: { home: 1 } }));
    expect(onlyHere()).toBe('生日只在这台设备上计算。「我家」里存的，你的账号里也有一份。');
  });
});

describe('日期认不出时不出结果', () => {
  afterEach(() => vi.restoreAllMocks());
  it('日期空着、没认出：点几下都不算；清掉那几个字就照没填的走', () => {
    vi.spyOn(HTMLInputElement.prototype, 'type', 'get').mockReturnValue('text'); // 没有选择器的浏览器
    const run = vi.fn();
    render(<Form title="试" onRun={run} stale={false}><label>日期<DateBox type="date" value="" onChange={() => {}} /></label></Form>);
    const box = document.querySelector<HTMLInputElement>('.zh-in > input')!;
    fireEvent.change(box, { target: { value: '下个月吧' } });
    fireEvent.blur(box);
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    expect(run).not.toHaveBeenCalled();
    for (const v of ['1', '']) fireEvent.change(box, { target: { value: v } });
    fireEvent.click(screen.getByRole('button', { name: '看结果' }));
    expect(run).toHaveBeenCalledTimes(1);
  });
});
