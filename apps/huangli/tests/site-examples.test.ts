import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { eventMonth } from '../server/almanac';
import { PICK_COUNT, tierOf } from '../src/domain/almanacShared';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8');

it('黄历官网的事项总数、示例链接及票数与选日结果一致', () => {
  expect(page).toContain('八部古书合看');
  expect(page).toContain('计票之后，第八部《剋择讲义》再复核忌日，不另加一票');
  expect(page).toContain(`可选 ${PICK_COUNT} 件事`);
  for (const [event, yes, no] of [['banjia', 3, 0], ['chuxing', 2, 1], ['kaiye', 1, 1]] as const) {
    const day = eventMonth('2027-01', event).days[22];
    const link = `e=${event}&amp;m=2027-01&amp;d=${day.date}`;
    const card = page.split('<div class="verdict"').find(block => block.split('</div>')[0].includes(link));
    expect(card?.split('</div>')[0]).toContain(`<b>${tierOf(day)}</b>`);
    expect(day.zonghe?.yes).toHaveLength(yes);
    expect(day.zonghe?.no).toHaveLength(no);
  }
});

it('婚嫁示例取综合等级，避免误用单书结论', () => {
  const day = eventMonth('2027-10', 'jiaqu', { bride: '巳', groom: '辰' }).days[16];
  expect(page).toContain(`datetime="${day.date}"`);
  expect(day.zonghe?.yes).toHaveLength(3);
  expect(day.zonghe?.no).toHaveLength(1);
  expect(page).toContain(`新娘属蛇、新郎属龙，三票宜、一票忌，综合为${tierOf(day)}。`);
});
