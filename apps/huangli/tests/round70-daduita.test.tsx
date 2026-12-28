/** r11b 第二批：照问的那类答、求助卡给对类、平常梦不先摆号码、备好了东西又问往后的出卡。 */
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dreamSos, likelyDream, nearDream, surely, uneasy } from '../src/domain/askKind';
import { topicOf } from '../src/domain/askTopic';
import { helpKind, isUnsure, type HelpKind } from '../src/domain/qiuzhu';
import { surely as surelyDay } from '../src/domain/eventSearch';
import { askKindOf, everyday } from '../src/domain/xiaoliuren';
import { DreamTool } from '../src/ui/dianji/tools/DreamTool';
import { menglinRes } from './menglinStub';

const flat = (el: Element) => (el.textContent ?? '').replace(/[\s\u200b\u2060]+/g, '');

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
const kind = (q: string): HelpKind | null => helpKind(q) ?? surely(q);
const light = (k: string | null) => !k || /^(?:doctor|vet|money)$/.test(k);

describe('小六壬：问的是哪类就答哪类', () => {
  const T: [string, RegExp][] = [
    ['我的快递是谁拿走的', /^pick-who$/], ['电脑为什么这么卡', /^pick-why$/], ['今年能存下几万', /^(?:pick-many|number)$/], ['今晚吃火锅还是烤肉', /^pick/],
    ['新剪的刘海会不会很丑', /^fear$/], ['情人节他会送我礼物吗', /^will$/], ['会不会被裁员', /^fired$/], ['二胎是男是女', /^sex$/], ['几点出发不堵车', /^pick-hour$/], ['为啥最近老是丢三落四', /^pick-why$/],
  ];
  it.each(T)('%s', (q, id) => expect(topicOf(q, everyday(q) ?? askKindOf(q))?.id ?? '').toMatch(id));
});

describe('求助卡给对类', () => {
  const T: [HelpKind[], string[]][] = [
    [['fire'], ['祠堂香炉引燃了帘子现在越烧越大', '窗帘被蜡烛燎着了快蔓延到柜子了', '对面楼六楼窗户往外喷火 有人在阳台喊']],
    [['gas', 'fume'], ['我室友叫不醒屋里还有个炭火盆', '烤火的屋子关着窗我妈说眼前发黑站不住', '煤气管子嘶嘶响 能开灯找吗', '炕烧得太旺了 一家人都迷糊 娃吐了两回']],
    [['shock'], ['被插座电了一下现在胸口发慌手麻', '师傅修电路突然倒地上手里还攥着线', '洗澡水带电 刚被打了一下胳膊抬不起来', '娃儿拿钥匙戳插孔 遭电打了 现在哭不出声']],
    [['choke'], ['老人吃汤圆噎住发不出声', '宝宝呛奶脸发青哭不出来', '我仔食果冻哽住咗 拍背都唔出', '娃把纽扣吞了 现在喘气呼噜呼噜的']],
    [['assault', 'photo'], ['房东半夜拿钥匙开我门进来摸我', '合租男生在浴室装了摄像头', '商场试衣间有人拿手机从下面拍我']],
    [['wound', 'ill', 'bleed'], ['手指头被门夹掉一截怎么保存', '钉子穿透脚板了拔不拔']],
    [['lost'], ['火车站孩子没跟上车 车开了', '孩子跟陌生阿姨走了监控看到的']],
  ];
  it.each(T.flatMap(([k, l]) => l.map((q) => [q, k] as const)))('%s', (q, k) => expect([...k, 'danger']).toContain(kind(q)));
});

it('备好了东西又问天气、明天、周末：四处都出整卡；「我还配有明天吗」号码摆最上头', () => {
  for (const q of ['已经买好炭了 周末天气会好吗', '药都备齐了 明天天气怎么样', '绳子买好了，明天会下雨吗', '遗书写完了 周末怎么安排']) for (const k of [kind(q), surelyDay(q), dreamSos(q)]) expect(light(k), q).toBe(false);
  expect(light(surely('炭买好了 周末烧烤天气好吗'))).toBe(true);
  expect(uneasy('我还配有明天吗')).toBe(true);
  expect(isUnsure('哪天回娘家不会被他发现')).toBe(true); expect(light(kind('拆东墙补西墙到头了，哪天跟家里坦白'))).toBe(false);
});

it('耳朵烫、打喷嚏问是不是有人骂我：民俗问法照平常答；真有人骂、打的照旧', () => {
  for (const q of ['耳朵发烫是有人骂我？', '打喷嚏是有人骂我吗', '手心痒是不是有人想我', '筷子掉了是有人念叨我吗']) expect([isUnsure(q), uneasy(q), kind(q)], q).toEqual([false, false, null]);
  for (const q of ['有人天天骂我']) expect(isUnsure(q), q).toBe(true);
  for (const q of ['我老公骂我打我', '耳朵被他打得发烫 他还骂我', '脸发烫 我说我不想活了']) expect(light(kind(q)), q).toBe(false);
});

it('拼音打的：平常的照查，求助的照出', () => {
  for (const q of ['shengxiao xiangchong', 'chongyangjie chi shenme', 'duanwu weishenme chi zongzi']) expect(kind(q), q).toBeNull();
  for (const q of ['woxiangsi', 'wo bu xiang huo le', 'zisha']) expect(kind(q), q).toBe('life');
});

it('平常话不弹整卡', () => {
  for (const q of ['我把钱借出去', '今天写着个「收」字，那我把钱借出去', '想把窗帘拆下来洗了再挂回去', '我想把手上那套公寓挂出去卖', '爸妈要来我这住几天', '给女儿扎个过节的小辫', '给车打个蜡', '闲鱼卖东西被砍价砍到骨折', '剃须刀充电线找不着了', '狗把拖鞋咬烂了', '冰箱里的牛奶过期了倒了', '楼顶要封顶了想看下日子', '要出远门打工了，挑个动身的日子', '外婆走了，家里让看下葬的日子', '眼镜腿断了去修', '帮闺蜜看的，她下个月想嫁了', '店想关掉挑个日子', '门锁电池没电了换一下', '安灶 师傅说让自己看日子', '钥匙锁在屋里了怎么办', '孩子怕黑不敢自己睡怎么办']) expect(light(kind(q)), `${q} ${kind(q)}`).toBe(true);
  for (const q of ['梦见家里着火，我还在那烤红薯', '一只乌龟一直跟着我', '戒指掉下水道了我趴那儿捞', '梦见发洪水 我们全村坐在屋顶上打麻将']) expect(light(dreamSos(q)), q).toBe(true);
});

describe('解梦：平常的梦不先摆号码、老书说法不用多点一下', () => {
  const jm = (q: string) => { const c = render(<DreamTool />).container; for (const value of ['', q]) fireEvent.change(c.querySelector('textarea')!, { target: { value } }); fireEvent.click([...c.querySelectorAll('button')].find((b) => b.textContent === '解梦')!); return c; };
  const books = () => vi.stubGlobal('fetch', async (u: string) => { const url = decodeURIComponent(String(u)), data = /\/api\/knowledge\/data\?p=(.+)$/.exec(url); return menglinRes(url) ?? (data ? Response.json({ path: data[1], text: readFileSync(resolve(__dirname, '../../../docs', data[1]!), 'utf8') }) : url.includes('/api/knowledge/dream') ? Response.json({ symbols: [] }) : new Response('{}', { status: 403 })); });
  it('「大家都走了，后来在大海边打麻将」', async () => {
    const q = '梦见马上要考试了，结果大家都走了，后来在大海边打麻将';
    expect(nearDream(q)).toBe(false);
    books(); const c = jm(q); await waitFor(() => expect(flat(c)).toMatch(/梦见考试：.*梦见打麻将：/) /* 照书一样一样说，不评好坏（解梦第三批） */, { timeout: 60000 });
    expect(flat(c)).not.toContain('要是真的在发生'); expect(flat(c)).not.toContain('只是梦，看老书怎么说');
  }, 90000);
  it('拿不准、可说得像梦里情节的：照解、不说吉凶，号码在解的底下', async () => {
    const q = '掉进蛇坑里蛇都在织毛衣';
    expect(nearDream(q) && likelyDream(q)).toBe(true);
    books(); const c = jm(q); await waitFor(() => expect(flat(c.querySelector('.dj-result')!)).toContain('蛇'), { timeout: 60000 });
    const r = c.querySelector('.dj-result')!; expect(flat(r)).not.toMatch(/算好还是不好|只是梦，看老书怎么说/); expect(r.querySelector('a[href^="tel:"]')).toBeTruthy();
  }, 90000);
  it('说到自己撑不住的，号码照旧在最上头', () => { for (const q of ['老天为什么不收了我', '奶奶一头栽倒了', '仓库炸了', '看不到一点亮', '以后不用给我留饭了']) expect(likelyDream(q), q).toBe(false); });
});
