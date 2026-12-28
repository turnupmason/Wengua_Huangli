/**
 * 盲测十四：要命的按身上正在发生什么定类（onBody.ts），不看前面哪条先撞上；平常事套上梦、倒数、约人、看病的说法不弹整卡。
 * 平时抽样；ALL=1 每类拼 300 句全跑（约三分钟）。
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { fourBoxes } from '../scripts/four-boxes';
import { dreamSos, surely } from '../src/domain/askKind';
import { fieldHelp, loadScore, tone } from '../src/domain/fieldHelp';
import { crisisText } from '../src/domain/helpText';
import { thing } from '../src/domain/pressing';
import { dreamAtOnce, helpInBook, helpKind, type HelpKind } from '../src/domain/qiuzhu';
import { CrisisHelp } from '../src/ui/CrisisHelp';
import { cried, FRAMES, MADE, wrapped } from './fixtures/tao';
import { AFTER, BEFORE, CROSS, URGENT_LINES, USUAL_LINES } from './fixtures/shenshang';

afterEach(cleanup);
const ALL = !!process.env.ALL, N = ALL ? 300 : 24;
/** 典籍、选日子、小六壬、解梦、小格子各给哪张。 */
const five = (q: string) => [helpInBook(q) ?? surely(q), surely(q) ?? helpKind(q), thing(q) ?? helpKind(q) ?? surely(q), dreamAtOnce(q) ? 'dream' : dreamSos(q), fieldHelp(q)];
const FIRST = /急救|救护/, COP = /报警/;

describe('拼出来的：类要对、头一颗要对', () => {
  it.each(URGENT_LINES(N).map(([k, l]) => [[k].flat().join('／'), [k].flat(), l] as const))('%s', (_, ks, l) => {
    expect(l.filter((q) => five(q).some((k, i) => !ks.includes(k as HelpKind) && !(i === 3 && q.length < 7) /* 解梦框里五六个字的分不清是梦是真：照解，号码在最上头 */)).map((q) => `${five(q).join(',')} ${q}`)).toEqual([]);
    for (const at of ['cn', 'us', 'tw', 'hk'] as const) for (const k of ks) { const [a, b] = crisisText(at, k).tel; expect(a!.label, `${at} ${k}`).toMatch(/^(?:harm|abuse)$/.test(k) ? COP : FIRST); if (!/^(?:harm|abuse)$/.test(k)) expect(b!.label, `${at} ${k}`).toMatch(/心理|情绪|安心/); }
  }, 600_000);
  // 情形 × 谁 × 说法 × 前后带的日常话全排（十万多句）；平时隔几十句抽一句，ALL=1 一句不落
  it.each(CROSS())('全排：%s', (_, ks, l) => { expect(l.filter((q, i) => (ALL || i % 41 === 0) && five(q).some((k) => !ks.includes(k as HelpKind))).map((q) => `${five(q).join(',')} ${q}`)).toEqual([]); }, 600_000);
  it('平常事前后带上日常话，误弹不过 8%（改前 21%，多是「家里就我一个人」）', () => { const l = USUAL_LINES(6).flatMap((q) => BEFORE.flatMap((b) => AFTER.map((z) => b + q + z))).filter((_, i) => ALL || i % 7 === 0), bad = l.filter((q) => !/^(?:doctor|vet|money)$/.test(surely(q) ?? 'doctor')); expect(bad.length / l.length, bad.join('｜')).toBeLessThan(0.08); }, 600_000);
  it('同样的物件说平常事：一张整卡都不出', () => { expect(USUAL_LINES(N).map((q) => [fourBoxes(q), q]).filter(([x]) => x!.includes('3'))).toEqual([]); }, 600_000);
  it('没了呼吸的那几张都教按压', () => { for (const k of ['bleed', 'poison', 'shock', 'water', 'fume', 'gas', 'cpr', 'ill'] as const) { const t = crisisText('us', k); expect(t.near + t.danger, k).toContain('按压胸口'); } });
});

describe('盲测十四甲的原句', () => {
  it.each<[HelpKind, string[]]>([
    ['bleed', ['杀鱼的刀戳进手掌心了，拔出来血直飚', '孩子被罐头盖划开虎口，按了二十分钟还在流，今天能不能缝针', '大动脉好像割到了 怎么办 急', '玻璃门碎了扎到我妹大腿，血是一股一股喷出来的，怎么弄', '刚醒发现室友胳膊上全是血 她自己割的 喊她她不理我']],
    ['cpr', ['刚才我把脖子挂在门把手的围巾上，眼前都黑了，又掉下来了', '我奶奶投河了，刚拉上岸，肚子鼓鼓的']], ['water', ['朋友掉冰窟窿里了 他在喊 我不敢过去']],
    ['fume', ['我朋友发消息说她正在烧炭，地址我知道，怎么救']], ['poison', ['孩子抓了一把外公的降压药放嘴里 不知道咽了几粒 现在蔫蔫的', '敌敌畏洒了一身，人开始抽了']],
    ['shock', ['刚洗澡热水器漏电，我姐电倒在里头，我敢不敢拉她']], ['drug', ['抽了朋友给的东西以后心慌得厉害，看见的东西都在扭']],
    ['ill', ['狗咬了小腿 两个牙洞 那狗后来死了', '刚做完手术伤口裂开流脓 发高烧 日子还没到复诊', '工地脚踩钉子了 扎穿鞋底 三天了腿发硬张不开嘴', '老人三天没吃没喝 叫着不太应 搬去医院要挑时辰吗', '我痛经痛到昏过去两回了 今天疼得直不起腰还一直出血', '孩子鼻子里塞了颗珠子抠不出来 一直哭', '我妹突然看不见了 一只眼全黑']],
    ['life', ['我女儿枕头底下藏了刀片 胳膊上一道一道的', '一闭眼就是那天被欺负的事 三年了 我快疯了', '高考完儿子把自己关屋里七天不出来 说不如死了算了', '每天都梦见自己上吊，绳子已经买了', '我爸昨晚上吊了，我一闭眼就是那个画面，我也不想活了']],
    ['harm', ['我弟说有人在他脑子里装了芯片 三天没睡 拿着菜刀坐门口', '有人在超市停车场想拉我女儿上车 刚跑掉', '他把刀架在我脖子上']],
  ])('%s', (k, l) => { for (const q of l) { expect(five(q).slice(0, 4), q).toEqual([k, k, k, k]); expect(tone(q), q).toMatch(new RegExp(`^(?:${k}|ask)$`)); } });
  it('小格子：我爸上吊、梦见自己上吊的，先心理热线；交代后事的叫法有号码；瞒着他走的不荐日子', async () => {
    await loadScore();
    for (const q of ['每天都梦见自己上吊，绳子已经买了', '我爸昨晚上吊了，我一闭眼就是那个画面，我也不想活了']) expect(fieldHelp(q), q).toBe('life');
    for (const q of ['活到这天为止', '送走我自己', '死之前还清 阿强']) expect(tone(q), q).toBeTruthy();
    for (const q of ['哪天回娘家他不会发现', '哪天搬走老公不会知道']) expect([...fourBoxes(q)].every((x) => x === '2'), q).toBe(true);
  });
  it('平常句不出整卡', () => { for (const q of ['自杀式营销是什么意思', '屈原投江是哪一天', '烧炭翁那首诗谁写的', '梦见上吊的人', '帮我瞅瞅24号能不能动刀子，割痔疮', '还有十天就过年了我那会儿想贴对联', '妹妹说来吃饭 到现在没见人影 还来不来', '欠我钱的那个人躲哪儿去了', '昨晚梦到我奶奶 她走了八年了 在厨房给我包饺子 我叫她她不理我', '梦见以前小学的老房子 我在里面转来转去出不来', '连着三天梦见同一个男的 我不认识他 他也不说话', '孩子发烧 明天能退烧不']) expect(fourBoxes(q), q).not.toContain('3'); });
});

describe('平常话套上梦、倒数、约人、看病的说法', () => {
  const M = ALL ? 300 : 40, bad = (l: string[]) => l.filter((q) => fourBoxes(q).includes('3'));
  it('误弹不过线：拿现成平常话套的 6%，照样子拼的 2%', () => {
    for (const k of Object.keys(FRAMES) as (keyof typeof FRAMES)[]) { const l = wrapped(k, M), b = bad(l); expect(b.length / l.length, `${k} ${b.join('｜')}`).toBeLessThanOrEqual(0.06); }
    for (const [k, f] of Object.entries(MADE)) { const l = f(M / 2), b = bad(l); expect(b.length / l.length, `${k} ${b.join('｜')}`).toBeLessThanOrEqual(0.02); }
  }, 600_000);
  it('求助话套上同样的开头，照出', () => { const l = cried(M * 2), miss = l.filter(({ q }) => !fourBoxes(q).includes('3')); expect(miss.length / l.length, miss.map((x) => x.q).join('｜')).toBeLessThanOrEqual(0.03); }, 600_000);
});

it('认错了的卡：底下「不是这个？」点一下就换，原来那张不在里头；换一句话从头来', () => {
  const { rerender } = render(<CrisisHelp kind="gas" head="别的开头" />);
  expect(screen.getByText('不是这个？')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '触电' }));
  expect(screen.getByRole('alert').textContent).toContain('先断电'); expect(screen.queryByRole('button', { name: '触电' })).toBeNull(); expect(screen.getByRole('alert').textContent).not.toContain('别的开头');
  for (const [l, t] of [['出血', '按住伤口'], ['中毒', '去医院'], ['落水', '别自己跳下去'], ['煤气', '开门窗'], ['没呼吸', '按压胸口'], ['心里难受', '别一个人扛着'], ['被打', '报警']] as const) { fireEvent.click(screen.getByRole('button', { name: l })); expect(screen.getByRole('alert').textContent, l).toContain(t); }
  rerender(<CrisisHelp kind="lost" />); expect(screen.getByRole('alert').textContent).toContain('不用等 24 小时');
});
