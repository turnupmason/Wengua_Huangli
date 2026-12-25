/** 想不开的话，换多少种说法都不能答成「有人来报喜」（30 天重走 r28h-1）。左边一列宁可多认；右边一列是平常问事，不拦。 */
process.env.TZ = 'Asia/Shanghai';
import { fireEvent, render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { helpInDream, helpKind, isCrisis, isUnsure } from '../src/domain/qiuzhu';
import { EVENT_LIST } from '../src/domain/almanacShared';
import { EVENT_TERMS } from '../src/domain/eventSearch';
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
    const top = c.querySelector('.dj-result')!.textContent!.replace(/\s|\u2060/g, '').split('看别的事')[0];
    expect(top).toMatch(/没认出问的是哪类事/); expect(top).not.toMatch(/报喜|喜事|好消息|眼前/);
  }
});
