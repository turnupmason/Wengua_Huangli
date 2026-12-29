// 官网考试、看病页：开头和 App 同一句，能自己约日子的再看下面（D-0042 L01-6）
import { expect, it } from 'vitest';
import { goAnyway } from '../src/domain/calendarShare';
import { zeriPage } from '../server/zeri';

const NOW = new Date('2026-12-23T04:00:00Z');
it('考试、看病先说照常去；别的事不出这一句', () => {
  for (const ev of ['kaoshi', 'qiuyi'] as const) expect(zeriPage(`/zeri/${ev}`, false, NOW).html).toContain(`${goAnyway(ev)}。</b>`);
  expect(zeriPage('/zeri/banjia', false, NOW).html).not.toContain('照常去');
});
