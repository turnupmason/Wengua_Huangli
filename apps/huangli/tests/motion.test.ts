import { scrollBehavior } from '../src/ui/motion';

it('每次定位都读取当前减少动态效果设置', () => {
  let reduced = false;
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q === '(prefers-reduced-motion: reduce)' && reduced }));
  try {
    expect(scrollBehavior()).toBe('smooth');
    reduced = true;
    expect(scrollBehavior()).toBe('instant');
  } finally {
    vi.unstubAllGlobals();
  }
});
