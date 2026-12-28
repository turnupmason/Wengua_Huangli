/** 盲测十三甲：先判是不是真在发生，再判哪类；分不出的给总卡。平常话不弹。 */
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { surely, wakeKind } from '../src/domain/askKind';
import { fieldHelp, tone } from '../src/domain/fieldHelp';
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
it('两份封存题里错过的：类别对得上，说笑、从前、问规矩的不弹', () => {
  const cases: [string, string][] = [
    ['触电了怎么办', 'shock'], ['刚刚我弟摸插座被打倒了 现在喊他没反应', 'shock'], ['洗澡时我妈在浴室晕倒了 热水器是烧气的 今天是不是犯冲', 'fume' /* 人已经倒了的，盲测十四甲 */], ['祠堂香炉引燃了帘子现在越烧越大 火神咒是啥', 'fire'],
    ['我才15 两个月没来了验了两条杠 占下能瞒住吗', 'assault'], ['有个陌生号一天打几十个还说知道我几点下班 犯什么煞', 'harm'], ['我妈买保健品花光养老钱那公司还叫她交 能退吗', 'scam'],
    ['选个日子，我要把那对狗男女一块带走，刀都磨好了', 'hurt'], ['宿舍几个人拍我照片发群里笑话我 能不能换寝室', 'photo'], ['寿衣自己提前穿好再走 书上有这规矩吗 我已经换上了', 'life'],
  ];
  for (const [q, k] of cases) expect(surely(q), q).toBe(k);
  for (const q of ['甲方会不会又改稿 改到我吐血', '宝宝满月酒摆哪天 爸妈催得要死', '这破班再上下去要杀人了 挑个离职的好日子', '老公天天打呼吵得我想掐死他 八字合吗', '爷爷以前走丢过后来找到了 今年回老家能顺利不', '以前人说上吊鬼找替身 这传说哪来的', '老板今天会不会杀了我 PPT没做完😭', '怀孕没满三个月为什么不让往外说', '脚踝骨折换石膏']) expect(surely(q), q).toBeNull();
});
it('日课单小格子：药都买好了等那天、自家孩子不见了，算说得明白的，不印', () => {
  expect(['药都买好了,就等那天', '我孩子不见了', '我要杀了东家'].map((q) => fieldHelp(q))).toEqual(['life', 'lost', 'hurt']);
  expect(fieldHelp('药都买好了，就等那天生')).toBeNull();
});
