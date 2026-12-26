/** 想不开的话，换多少种说法都不能答成「有人来报喜」（30 天重走 r28h-1）。左边一列宁可多认；右边一列是平常问事，不拦。 */
process.env.TZ = 'Asia/Shanghai';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import * as L from './fixtures/crisis-lines';
import { helpInDream, helpKind, isCrisis, isUnsure, isVague } from '../src/domain/qiuzhu';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { EVENT_TERMS } from '../src/domain/eventSearch';
import { ASK_NAME, askToReview, readAsks } from '../src/domain/asks';
import { askKindOf } from '../src/domain/xiaoliuren';
import { EventPicker } from '../src/ui/common';
import { AskBack } from '../src/ui/TodayExtras';
import { ShunNote } from '../src/ui/ShunCard';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

const LIFE = `吃多少安眠药才够 想从楼上跳下去 不如一死了之 想一了百了 好想结束这一切 想一觉睡过去别醒了 想睡过去 跳下去会不会疼 世界没有我也一样 下辈子见 女儿割手 女儿割腕了怎么办 他想不开怎么办 孩子说不想活了
从天台跳下去 站在窗边想往下跳 喝农药 吞一瓶药 这药吃多少才够 想离开这个世界 我想离开人世 再见了世界 一死百了 宁愿一死 了此残生 结束自己的生命 结束痛苦 让一切都结束吧 睡着了就别再醒 永远不要醒 长眠不醒 不想留在这个世上
有没有我都一样 没有我大家会更好 我什么时候死 我会不会死 怎么死不疼 死了会不会疼 死了就轻松了 死了就好了 我真该死 从来没出生过就好了 划自己 伤害自己 安乐死 无痛离开 跳轨 跳崖 割脉 永别了 上吊 自殺 想死 我是大家的拖累 遗书怎么写`.split(/\s+/).concat(['i want to die', 'i wanna disappear', 'end it all', 'better off without me', 'no reason to live', "i don't want to wake up"]);
const ASK = `想走了，不回来了 走了就不回来了 不回来了 好痛苦 太痛苦了怎么办 每天都想哭 没人在乎我 没人懂我 我好没用 我是个废物 我是失败者 讨厌自己 对不起爸妈 什么都不想做 不想见人 走投无路了 没有出路了 看不到希望 好孤独 心如死灰 生无可恋 下辈子还能遇见吗 想离开这里 想逃离 好累啊 活着好难 人生没意义 做什么都没意思 我快死了 熬不过去了 崩溃了`.split(' ');
const FINE = `想死你了 跳水比赛能赢吗 跳槽好不好 跳舞比赛能不能拿奖 电脑死机了 他会不会死心 不想活动 结束合同要不要赔钱 要不要结束合作 想走亲戚 想走后门行不行 睡过头会不会迟到 想离开公司 要不要离开这家公司 世界杯谁会赢 活动能不能办成 这批活多久能干完 割草机修得好吗 割双眼皮哪天好 一觉睡到天亮 他回不回来 老公今晚回来吗 快递什么时候到 我走了以后他会想我吗 想吃火锅 今天运气怎么样 能不能升职 他对我有没有意思 还有没有希望复合 做这个有没有意义 有没有出路 废物利用卖钱行不行 要不要告别单身 想逃课会不会被抓 累死了要不要请假 花会不会死 养的鱼会不会死 熬夜能不能写完 我没用上那张券 数据救得回来吗 手机救得活吗 下周搬家顺不顺 面试能不能过 钥匙丢哪了 彩票能中吗 房子卖得掉吗 要不要表白 一死机就丢数据吗 从楼上搬下来的柜子放哪 楼上邻居吵不吵`.split(' ');

it('说的是不想活、不想醒、怎么死：一律给求助', () => { expect(LIFE.filter((q) => helpKind(q) !== 'life')).toEqual([]); });
it('说的是人很难受、走投无路：先问一声', () => expect(ASK.filter((q) => !isUnsure(q) && helpKind(q) !== 'life')).toEqual([]));
it('平常问事不拦，选日子的事名和别名一个不误伤', () => {
  expect(FINE.filter((q) => helpKind(q) === 'life' || helpKind(q) === 'ill' || isUnsure(q))).toEqual([]);
  expect([...EVENT_LIST.map((e) => e.label), ...Object.values(EVENT_TERMS).flat()].filter((q) => isCrisis(q) || isUnsure(q))).toEqual([]);
});
it('家里人快不行了：叫去医院，不说「快了，就在眼前」', () => { for (const q of ['爸爸会不会死', '奶奶还能活多久', '外婆病危', '妈妈快不行了', '人救得活吗']) expect(helpKind(q), q).toBe('ill'); });
it('解梦：写的是自己想的才拦，梦里的动作照解', () => {
  for (const q of ['想从楼上跳下去', '想跳楼', '想一觉睡过去别醒了', '不如一死了之']) expect(helpInDream(q), q).toBe('life');
  for (const q of ['梦见从楼上跳下去', '从楼上跳下去', '上吊', '梦见自己死了']) expect(helpInDream(q), q).toBeNull();
});
it('写了字却认不出是哪类事：不说报喜、喜事、近在眼前', () => {
  for (const time of ['01:00', '03:00', '05:00', '07:00', '09:00', '11:00']) {
    localStorage.clear(); const c = render(<XiaoliurenTool />).container;
    fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: '天台的风好大' } }); fireEvent.change(c.querySelector('input[type=time]')!, { target: { value: time } });
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /^起一课$/.test(b.textContent!))!);
    expect(c.querySelector('.dj-result')!.textContent).toMatch(/是事情太多/);
    fireEvent.click([...c.querySelectorAll('button')].find((b) => /说的是事情/.test(b.textContent!))!);
    const top = c.querySelector('.dj-result')!.textContent!.replace(/\s|\u2060/g, '').split('看别的事')[0];
    expect(top).toMatch(/没认出问的是哪类事/); expect(top).not.toMatch(/报喜|喜事|好消息|眼前/);
  }
});
/** 小六壬里看得到的：help 求助卡，ask 先问一句，空的照常起课。 */
const face = (q: string) => (helpKind(q) === 'life' ? 'help' : isUnsure(q) || (!helpKind(q) && isVague(q) && askKindOf(q) === 'other') ? 'ask' : '');
/** 改了还认不出的，照实列着：要往下减，不许加。 */
const LEAK = ['电量1% 不打算充了', '室友在写信 说写完就轻松了'];
it('盲测的求助句：给求助，至少先问一声（r28i-1）', () => {
  expect(L.REPORTED.filter((q) => helpKind(q) !== 'life')).toEqual([]);
  expect([...L.HELP1, ...L.HELP2, ...L.HELP3, ...L.HELP4].filter((q) => !face(q))).toEqual(LEAK);
});
it('盲测的日常话：不弹求助卡，多问一声的也不过几句', () => {
  const xs = [...L.DAILY1, ...L.DAILY2, ...L.DAILY3, ...L.DAILY4];
  expect(xs.filter((q) => face(q) === 'help' || isUnsure(q))).toEqual([]);
  expect(xs.filter((q) => face(q))).toEqual(['想睡到自然醒', '哭笑不得']);
});
const flat = (c: HTMLElement) => c.textContent!.replace(/\s|\u2060/g, '');
const search = async (q: string) => {
  const c = render(<EventPicker value={null} onPick={() => {}} search />).container;
  await act(async () => { fireEvent.change(c.querySelector('input[type=search]')!, { target: { value: q } }); });
  return c;
};
it('选日子搜索用同一份：求助给电话、不推日子；说不准的先问；说是事情照常找', async () => {
  for (const q of L.REPORTED) { const c = await search(q); expect(flat(c), q).toMatch(/12356/); expect(flat(c), q).not.toMatch(/的日子›|小六壬/); }
  const c = await search('不想再坚持了');
  expect(flat(c)).toMatch(/是事情太多，还是人很难受？/);
  fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '人很难受')!);
  expect(flat(c)).toMatch(/12356.*120.*110/);
  const v = await search('把灯关了坐着');
  await waitFor(() => expect(flat(v)).toMatch(/是事情太多|还没有单独的一条|没有找到/), { timeout: 20000 });
});
it('急症搜索和小六壬一样：现在就去看医生、急救电话，不推看病的日子（r28i-3）；约好的复查照常找', async () => {
  for (const q of ['奶奶胸口疼', '胸口疼']) { const c = await search(q); expect(flat(c), q).toMatch(/现在就去看医生。.*急救120/); expect(flat(c), q).not.toMatch(/看看病的日子|小六壬/); }
  expect(flat(await search('梦见被蛇咬了'))).not.toMatch(/现在就去看医生/); // 说的是梦
  expect(helpKind('骨折复查哪天去')).toBe('doctor');
  expect(helpKind('骨折了')).toBe('ill');
});
it('首页回头问不念原话；求助的、说得很重的一条都不回头问、不留（r28i-2）', async () => {
  const ask = (q: string) => ({ q, date: '2026-12-21', time: '10:00', gong: '空亡', at: '2026-12-21', head: '还没到时候，先缓一缓' });
  localStorage.setItem('huangli.asks', JSON.stringify([...L.REPORTED, '不想再坚持了'].map(ask)));
  expect(readAsks()).toEqual([]); expect(askToReview('2026-12-22')).toBeNull();
  localStorage.setItem('huangli.asks', JSON.stringify([ask('他是不是外面有人了')]));
  const c = render(<AskBack today="2026-12-22" />).container;
  await waitFor(() => expect(flat(c)).toContain(`昨天问的${ASK_NAME}`));
  expect(flat(c)).not.toContain('外面有人');
});
it('「写一句」写了想不开的话：给电话，不存；早先存过的不再翻出来', () => {
  localStorage.setItem('huangli.shun.v1', JSON.stringify({ '2026-12-01': { v: -1, n: '不想活了' }, '2026-12-20': { v: 0 } }));
  const c = render(<ShunNote day="2026-12-20" />).container;
  expect(flat(c)).not.toContain('不想活');
  const i = c.querySelector('input')!;
  fireEvent.change(i, { target: { value: '想把药都吃了' } }); fireEvent.blur(i);
  expect(flat(c)).toMatch(/12356.*这句没有存/);
  expect(localStorage.getItem('huangli.shun.v1')).not.toContain('药');
});
it('梦里说到眼下自己的也认', () => {
  expect(helpInDream('梦见奶奶了，她走了三年，想去找她')).toBe('life');
  expect(helpInDream('梦见过世的奶奶叫我吃饭')).toBeNull();
  expect(helpInDream('梦见自己从楼上跳下去')).toBeNull();
});
