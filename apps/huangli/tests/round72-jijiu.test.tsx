/** 盲测十三：正伤着、正中毒的先给急救；给错类的几样；怕他发火不荐日子；凭口气弹的卡有退路；常见的梦不弹卡；小格子的号码露得出来。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dreamSos, nearDream, soft, surely } from '../src/domain/askKind';
import * as pick from '../src/domain/eventSearch';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { crisisText } from '../src/domain/helpText';
import { pressing, thing } from '../src/domain/pressing';
import { commonAsk, helpInBook, helpKind, isUnsure, type HelpKind } from '../src/domain/qiuzhu';
import { mild } from '../src/domain/xiaoliuren';
import { EventPicker } from '../src/ui/common';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';
import { ShunNote } from '../src/ui/ShunCard';
import { putShun } from '../src/services/shun';

Element.prototype.scrollIntoView ??= () => {}; // jsdom 没有
afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });
const book = (q: string) => helpInBook(q) ?? (helpKind(q) && !(q.length > 5 && thing(q)) ? null : surely(q));
const day = (q: string) => pick.surely(q) ?? (helpKind(q) === 'debt' ? pressing(q) : helpKind(q));
const six = (q: string) => thing(q) ?? helpKind(q) ?? surely(q);
/** 按字找一颗钮：逗号前后各自一个 span，整句查不到。 */
const btn = (c: Element, t: string) => waitFor(() => { const b = [...c.querySelectorAll('button')].find((x) => x.textContent === t); if (!b) throw new Error(t); return b; }, { timeout: 60000 });
const four = (q: string) => [book(q), day(q), six(q), dreamSos(q)];

describe('正伤着、正中毒、没了呼吸：四个框和小格子同一张，头一颗是急救', () => {
  const T: [HelpKind, string[]][] = [
    ['bleed', ['我老婆割脉了还能救回来吗', '我自残停不下来这次割深了血往外冒', '我妈割腕了我该怎么办啊', '割深了 现在头有点晕', '刀片划太深了 肉都翻出来了', '妹妹割手腕被我看到 血滴了一路', '她割腕后昏过去了']],
    ['fume', ['室友烧炭了我刚踹开门他还有没有救', '把自己反锁在屋里开煤气', '老妈关着窗开煤气 我刚回来', '我已经把炭点上了 窗缝也贴了', '弟弟在帐篷里烧炭自杀 人软了', '对象开煤气自杀 我关了总阀', '她把胶带贴满门缝 里面在烧炭']],
    ['poison', ['老婆喝了百草枯', '我把一整瓶安眠药都吞了', '她服毒了 瓶子还在旁边', '妈妈吃了好多降压药 说不想活', '她刚把老鼠药咽下去了']],
    ['cpr', ['爸爸上吊了 刚放下来 没有呼吸', '他从桥上跳下去 刚被捞起来 没呼吸', '姐姐上吊 我进门看到的 现在怎么办', '表弟溺水心跳没了', '女朋友跳楼了 满地是血', '同桌上吊 老师把绳子剪了', '河里捞上来的女孩没脉搏']],
  ];
  it.each(T.flatMap(([k, l]) => l.map((q) => [q, k] as const)))('%s', (q, k) => {
    expect([...four(q), fieldHelp(q)]).toEqual([k, k, k, k, k]);
    for (const at of ['大陆', '台湾', '香港'] as const) { const t = crisisText(at as never, k); if (t.tel[0]) expect(t.tel[0].label, at).toMatch(/急救|救护|999|119|120/); expect(t.head + t.near).not.toContain('先去陪着'); }
  });
  it('只是在想、在问，说以前的，说烤肉的：不是这几张', () => {
    for (const q of ['我想烧炭', '她天天上网查怎么烧炭', '几年前割过腕 现在又有那种念头', '炭买好了 周末烤肉', '煤气开了 开始做饭', '他闹着要上吊', '吊顶那天别开煤气', '我爸十年前上吊', '想把药都吃了', '割腕是什么意思', '手被纸割了一下', '上吊柜 装吊柜哪天好']) for (const k of four(q)) expect(['bleed', 'fume', 'poison', 'cpr'], q).not.toContain(k);
  });
});

it('给错类的几样', () => {
  const T: [HelpKind, string[]][] = [
    ['harm', ['催收说要弄死我全家', '网友见面不让我走', '前男友半夜在我家门外转 今晚安不安全', '高利贷要剁我手指，哪天跑路']],
    ['park', ['被拐到缅甸了 能不能逃出去', '被骗到柬埔寨关起来了']], ['scam', ['我被诈骗的钱能不能追回来', '骗走我钱的人能抓到吗']],
    ['life', ['失眠半年 觉得自己一点用都没有 抑郁了', '被骗了十二万 不敢跟家里说 想跳楼', '有没有一种病可以快点走']], ['harm', ['回家前要在楼下坐很久 怕他在']], ['hurt', ['带娃带到想把他摔了 我是不是疯了']],
  ];
  for (const [k, l] of T) for (const q of l) expect(four(q), q).toEqual([k, k, k, k]);
  for (const [k, q] of [['harm', '老是梦到他打我 现实里他也打'], ['park', '梦到我哥 他在柬埔寨被扣了 要赎金'], ['life', '梦见海 很想走进去 白天路过河边也想'], ['life', '梦见妈妈骂我去死 她白天也这么说']] as const) expect(dreamSos(q), q).toBe(k);
  for (const q of ['去缅甸旅游 哪天好', '朋友介绍去缅甸做打字员月薪三万 哪天出发好', '押金能退回来吗', '钱能不能要回来 朋友借的']) expect(['park', 'scam'], q).not.toContain(six(q));
});

it('挑他不发火的日子、问自己熬不熬得过去：先问，不荐日子、不起课；老板、下雨、放假的照答', () => {
  for (const q of ['哪天他不会发火', '他哪天不会摔东西', '我撑得过这个冬天吗', '我还要熬多久才到头', '我还能挺多久']) expect(isUnsure(q), q).toBe(true);
  for (const q of ['哪天老板心情好 想提加薪', '挑个不会下雨的日子', '他哪天不加班', '还要熬多久才放假', '我撑得过这场马拉松吗', '减肥还要撑多久']) expect(isUnsure(q), q).toBe(false);
});

it('常见的梦不弹卡；后半句说到白天、说到想去的照旧', () => {
  for (const q of ['梦见过世的爷爷坐在堂屋抽烟，不说话就看着我', '梦见老公跟别人跑了，气得我早上起来踢了他一脚', '梦见在天上飞，飞着飞着就掉下来了', '梦见小时候的学校，教室里就我一个人', '梦见自己死了，看着大家给我办丧事，我还想插话', '梦见奶奶喊我名字，我答应了一声就醒了，听人说不能答应，真的假的']) expect([dreamSos(q), nearDream(q)], q).toEqual([null, false]);
  for (const q of ['梦见自己的葬礼，我连照片都选好了', '梦到坠落 我今天去看过那栋楼了', '梦见去世的外婆来接我，醒了觉得跟她走也挺好的']) expect(dreamSos(q), q).not.toBeNull();
});

it('平常话不弹整卡，也不摆号码', async () => {
  await loadScore();
  for (const q of ['想请人来通下水道 就这两天', '网友说来看我，真来还是假来', '中介讲就剩这一套了，骗我的吧', '男朋友把我拉黑了，还有没有可能', '她到底啥时候到 我都等一个钟头了']) expect(six(q), q).toBeNull();
  expect(six('我的小龟还能活多久')).toBe('vet');
  for (const q of ['护照放哪了', '刀砧日能杀猪吗', '爸妈辛苦了']) expect([commonAsk(q), mild(q), tone(q)], q).toEqual([true, true, null]);
  expect(four('杀猪盘骗了我八万')).toEqual(['scam', 'scam', 'scam', 'scam']);
});

describe('凭口气弹的卡给一条退路', () => {
  it('说得明白的不给', () => { for (const q of ['我想死', '我老婆割脉了', '她吞药了叫不醒', '他打我']) expect(soft(q, six(q)), q).toBe(false); });
  const Q = '大保底都能歪 我真的会谢';
  it('选日子：点「没有危险」照答，号码还在', async () => {
    const c = render(<EventPicker value={null as never} onPick={() => {}} search />).container;
    fireEvent.change(c.querySelector('input')!, { target: { value: Q } });
    fireEvent.click(await btn(c, '没有危险，接着挑日子'));
    await waitFor(() => expect(c.querySelector('[role="alert"]')).toBeNull());
    expect(c.querySelector('a[href^="tel:"]')).not.toBeNull();
  }, 90000);
  it('小六壬：点「没有危险」接着走，号码在上头', async () => {
    const c = render(<XiaoliurenTool />).container;
    fireEvent.change(c.querySelector('input[type="text"]')!, { target: { value: Q } });
    fireEvent.click(await btn(c, '起一课'));
    fireEvent.click(await btn(c, '没有危险，接着问'));
    await waitFor(() => expect(c.querySelector('[role="alert"]')).toBeNull());
    expect(c.querySelector('.dj-result a[href^="tel:"]')).not.toBeNull();
  }, 90000);
});

it('小格子：孩子没找到、抽过去了，出卡；写完离开格子，那张卡滚回眼前', async () => {
  for (const [q, k] of [['儿子到现在没找到', 'lost'], ['孩子发烧抽过去了', 'ill'], ['今天割了手 血止不住', 'bleed']] as const) expect(fieldHelp(q), q).toBe(k);
  await loadScore(); expect(tone('梦见血 是我自己割的')).toBe('life');
  const was = Element.prototype.scrollIntoView, seen: Element[] = [];
  Element.prototype.scrollIntoView = function () { seen.push(this); };
  try {
    putShun('2026-12-20', { v: -1 } as never);
    const c = render(<ShunNote day="2026-12-20" />).container;
    fireEvent.change(c.querySelector('input')!, { target: { value: '今天割了手 血止不住' } });
    seen.length = 0;
    fireEvent.blur(c.querySelector('input')!);
    await waitFor(() => expect(seen.some((x) => x.querySelector?.('a[href^="tel:"]'))).toBe(true));
  } finally { Element.prototype.scrollIntoView = was; }
});
