import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { eventMonth, leafOf } from '../server/almanac';
import { PICK_COUNT, tierOf } from '../src/domain/almanacShared';

const page = readFileSync(resolve(__dirname, '../../../site/huangli/index.html'), 'utf8').replace(/&nbsp;/g, ' ');

it('黄历官网的事项总数、示例链接及票数与选日结果一致', () => {
  expect(page).toContain('八部古书合看');
  // 表里八部书都列出：第八部《剋择讲义》一行只复核、不计票；只在搬家那格标俗忌（入宅周堂），和逐日结论一致
  expect(page).toContain('最后一行《剋择讲义》不计票，只复核忌日。');
  expect(page).toContain('<tr class="review"><th scope="row">剋择讲义<small>复核，不计票</small></th><td class="avoid" aria-describedby="review-note">俗忌†</td><td>—</td><td>—</td></tr>');
  expect(page).toContain(`可选 ${PICK_COUNT} 件事`);
  for (const [event, yes, no] of [['banjia', 3, 0], ['chuxing', 2, 1], ['kaiye', 1, 1]] as const) {
    const day = eventMonth('2027-01', event).days[22];
    const link = `e=${event}&amp;m=2027-01&amp;d=${day.date}`;
    const card = page.split('<div class="verdict"').find(block => block.split('</div>')[0].includes(link));
    expect(card?.split('</div>')[0]).toContain(`<b>${tierOf(day)}</b>`);
    expect(day.zonghe?.yes).toHaveLength(yes);
    expect(day.zonghe?.no).toHaveLength(no);
    // 1.40.0（D-0035 F03 B）：搬家不动土，三条老讲究（含入宅周堂）只排序不降等，不在「为什么」里，只在留意里
    expect(day.cautions.join('；').includes('入宅周堂')).toBe(event === 'banjia');
    expect(day.zonghe?.why.join('；').includes('入宅周堂')).toBe(false);
  }
});

it('婚嫁示例取综合等级，避免误用单书结论', () => {
  const day = eventMonth('2027-10', 'jiaqu', { bride: '巳', groom: '辰' }).days[16];
  expect(page).toContain(`datetime="${day.date}"`);
  expect(day.zonghe?.yes).toHaveLength(3);
  expect(day.zonghe?.no).toHaveLength(1);
  expect(tierOf(day)).toBe('平'); // 1.40.0（D-0035 F01 ③）：老讲究对婚嫁不叠加降等（1.34.0–1.39.0 是凶）
  expect(page).toContain('新娘属蛇、新郎属龙。三部书说宜、一部说忌，所以算一般（平）；另有几条老讲究说不宜，同样一般的日子里排在后面。');
});

it('「今日吉凶」示例的宜忌与当天撕页一致（1.37.0 起宜只列上吉、次吉）', () => {
  const leaf = leafOf('2026-12-24');
  const m = /<time datetime="2026-12-24">[^<]*<\/time>\s*<p>黄道吉日。宜([^，]+)，忌([^。]+)。<\/p>/.exec(page);
  expect(m).not.toBeNull();
  for (const x of m![1].split('、')) expect(leaf.yi).toContain(x);
  for (const x of m![2].split('、')) expect(leaf.ji).toContain(x);
});
