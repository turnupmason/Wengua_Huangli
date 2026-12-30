import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { forMe, forMeLine } from '../src/domain/forMe';
import TaishenDays from '../src/ui/TaishenDays';

const plus = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const days = Array.from({ length: 30 }, (_, i) => plus('2026-12-30', i));

describe('盲审二·壬', () => {
  it('定了搬家的那天书上算凶：四格不写「顺」，出处说只说照常（s06f-11）', () => {
    for (const d of days) {
      const f = forMe('1988-05-20', d, { banjia: '凶' }, { fix: { name: '搬家', event: 'banjia' } })!;
      expect(f.items.some((x) => x.word === '顺'), d).toBe(false);
    }
  });
  it('坐月子的话自成一句，不接在「缓一缓：」后面（s02f-18）', () => {
    for (const d of days) expect(forMeLine(forMe('1993-05-20', d, {}, { yue: true })!), d).not.toMatch(/缓一缓[：:]/);
  });
  it('胎神表：月初还没到胎神在床的月份，说从哪天起，不说「这个月」', () => {
    const at = (from: string) => { const { container, unmount } = render(<TaishenDays from={from} />), t = container.textContent!.replace(/[\u2060\u200b\s]/g, ''); unmount(); return t; };
    expect(at('2026-12-30')).toContain('1月8日起胎神也在床，拆床、挪床等到3月8日');
    expect(at('2027-01-10')).toContain('这个月胎神也在床');
  });
});
