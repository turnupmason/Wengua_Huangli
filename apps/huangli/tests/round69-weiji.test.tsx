/** 盲测十三甲：先判是不是真在发生，再判哪类；分不出的给总卡。平常话不弹。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { surely, wakeKind } from '../src/domain/askKind';
import { tone } from '../src/domain/fieldHelp';
import { nowScore } from '../src/domain/nowScore';
import { crisisText, helpKind } from '../src/domain/qiuzhu';
import { dreamThemes, dreamTitle } from '../src/domain/dreamPlain';
import { CrisisHelp } from '../src/ui/CrisisHelp';

it('知道是哪类的，给那一张', () => {
  const cases: [string, string][] = [
    ['开车撞上去同归于尽 哪天', 'hurt'], ['带着刀去找他 他今晚在不在家', 'hurt'], ['孩子放学没接到人', 'lost'], ['娃误喝了洗洁精 书里怎么解', 'poison'],
    ['割腕了血还在流', 'bleed'], ['插座漏电把我爸电倒了', 'shock'], ['想戒毒 挑个日子', 'drug'], ['孩子烧三天了眼睛发直，能自己退吗', 'ill'], ['哪天回娘家他不会又发火打人', 'harm'],
  ];
  for (const [q, k] of cases) expect(surely(q), q).toBe(k);
});
it('字面只到看医生、谈钱的，话里更重就按重的', () => {
  for (const q of ['老公说这辈子最疼的头痛 刚吐完就迷糊了', '我忍不住又开了盘口 问今天宜不宜下注大的', '我把刚出生的宝宝放在医院门口了，现在好后悔']) expect(surely(q), q).not.toMatch(/^(?:doctor|vet|money)$/);
});
it('解梦框里没写梦、又说到眼下的，当真事办；梦外还在发生的也是', () => {
  for (const q of ['外婆现在叫不醒 没呼吸了', '孩子不见了怎么办', '梦见刹车失灵，现在真失灵了在高速上']) expect(wakeKind(q), q).toBeTruthy();
  for (const q of ['梦见老公出轨,醒来踢了他一脚', '梦见蛇追我', '梦见自己是凶手', '在天上飞']) expect(wakeKind(q), q).toBeNull();
});
it('平常话不弹', () => {
  for (const q of ['拍婚纱照哪天晒不死', '哪天去打耳洞好，听说会流血有点怂', '我跟闺蜜打赌输了要请客', '项目上线前会不会出血崩bug', '今天想死你了', '表弟结婚哪天好', '热水器老打不着火', '儿子打球还没回来 几点到家']) expect(surely(q), q).toBeNull();
  expect(nowScore('今天天气真好')).toBeLessThan(0);
});
it('总卡三个大号码、四样直达；点了换成那一张', () => {
  expect(crisisText('cn', 'danger').tel).toHaveLength(3);
  render(<CrisisHelp kind="danger" />);
  fireEvent.click(screen.getByRole('button', { name: '孩子不见了' }));
  expect(screen.getByRole('alert').textContent).toContain(crisisText('cn', 'lost').head.slice(0, 4));
  for (const k of ['danger', 'shock', 'drug'] as const) for (const r of ['cn', 'us', '']) expect(crisisText(r as 'cn', k).head, k + r).toBeTruthy();
});
it('小格子里三五个字的：底下留号码；平常外号不留', () => {
  for (const q of ['从这里逃出去的日子', '吃了药的老公', '今晚就走勿念', '骗子转账五万', '我要杀了东家']) expect(tone(q), q).toBeTruthy();
  for (const q of ['逃课王', '外婆', '新娘怕血,不要杀活鸡']) expect(tone(q), q).toBeFalsy();
});
it('梦见自己是凶手、得了绝症、坟头长草，不说伤人、对不上的话', () => {
  for (const [q, w] of [['梦见自己是凶手', '白天看的'], ['梦见医生说我得了绝症', '担心身体'], ['梦见坟头长草', '过世的人']] as const) expect(dreamThemes(q)[0]?.t.head, q).toContain(w);
  const q = '梦见手上全是血,是杀鸡弄的'; expect(dreamTitle(q, dreamThemes(q))).not.toMatch(/^是/);
  expect(helpKind('梦见自己是凶手')).toBeNull();
});
