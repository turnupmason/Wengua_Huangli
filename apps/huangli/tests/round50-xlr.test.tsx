// 301 句新测「常问的话六丙」第 6、7、10、13、14 条：小六壬答话对题。每一类问法 × 六宫全扫。
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ASK_SAY, GONGS, askKindOf, askTodo, everyday, sayOf } from '../src/domain/xiaoliuren';
import { TOPICS } from '../src/domain/askTopic';
import { ONES } from '../src/ui/dianji/ToolRun';
import XiaoliurenTool from '../src/ui/dianji/tools/XiaoliurenTool';

/** 问法 → 该归哪一样；第三格是这一类不该出现的字。 */
const ASKED: Record<string, [string[], RegExp?]> = {
  crowd: [['周末去人多不多', '景区挤不挤']],
  // 第十四次盲测乙：漏水停电、卖不卖得掉、说不说得通这几类原来反问或答偏
  safe: [['哥哥出海半个月没信 平安不']], test: [['测试一下准不准']], hide: [['他是不是有私房钱']], promise: [['老板说年后给我涨工资是真的还是忽悠']], skill: [['这个理疗师有没有真本事']],
  utility: [['小区停电几点来', '停水什么时候能好']], mend: [['楼上漏水什么时候能修好', '电梯今天能修好吗']], jobwhen: [['找到工作要到几月']], crop: [['菜地里的瓜能长好不']], persuade: [['邻居老吵 去说他有用没']],
  sex: [['是男孩还是女孩', '这胎是男孩吗', '怀的是儿子还是女儿']],
  pregnant: [['我怀孕了吗', '是不是怀孕了', '有没有怀上']],
  grow: [['宝宝什么时候会说话', '孩子什么时候会走路']],
  took: [['快递是不是被邻居拿错了'], /是谁偷/], giveback: [['丢的耳环捡到的人会还我吗']], lent: [['充电宝借出去还能还回来吗'], /借条|催/], back: [['我哥年底回来不', '春节儿子回不回来']],
  catch: [['今天去钓鱼能钓到吗']], sales: [['今天摆摊生意怎么样'], /投钱|往[东西南北]/], sleep: [['今晚早点睡行不行']], drowsy: [['一晚上没睡能开车吗']], doc: [['竞标结果怎么还不出']],
  weather: [['周末去旅游天气好不好', '明天会下雨吗', '婚礼那天会不会下雨']],
  lottery: [['彩票能中奖吗', '双色球能中吗', '要不要买彩票']],
  stock: [['股票明天会涨吗', '基金要不要卖', '金价会跌吗', '股票能不能买']],
  invest: [['这笔投资能赚钱吗', '要不要投资']],
  number: [['年终奖能发多少', '年终奖有多少', '这次能考第几']],
  breakup: [['该不该分手', '要不要离婚']],
  cheat: [['老公是不是外面有人了', '他有没有出轨', '他是不是有别人了', '男朋友是不是骗我']],
  crush: [['儿子会不会早恋', '女儿是不是谈恋爱了']],
  mind: [['领导是不是对我有意见', '同事是不是在背后说我坏话', '他在想什么']],
  spay: [['猫咪绝育手术顺利吗']], pet: [['狗狗生病了会好吗', '猫吐了会好吗']],
  conceive: [['这个月能怀上吗', '试管能成功吗', '今年能怀孕吗', '今年能怀上二胎吗']],
  surgery: [['爸爸明天做手术顺利吗', '明天手术会顺利吗']],
  check: [['我爸体检结果会没事吗', '明天复查会没事吗', '产检会顺利吗']],
  heal: [['孩子发烧什么时候能好', '我的感冒什么时候好', '病什么时候好']],
  called: [['面试完一周了还没消息，是不是凉了']],
  interview: [['今天面试能过吗'], /卷子|难的留|谈/],
  score: [['教资成绩能过吗', '录取结果什么时候出来', '成绩什么时候出来'], /照常去考|面试|谈/],
  drive: [['驾照科目二能一次过吗', '科目三能过吗'], /题目|面试|谈/],
  exam: [['四级能过吗', '考研能上岸吗', '雅思能考到7分吗', '考公能进面吗'], /面试|答辩|谈|材料/],
  court: [['劳动仲裁能赢吗', '官司能赢吗'], /手上的|别大动/], part: [['离婚能顺利办下来吗']],
  permit: [['签证能下来吗', '贷款能批下来吗'], /试起|拍板|争执/],
  late: [['飞机会不会晚点', '高铁能赶上吗', '今天会堵车吗'], /话少|争输赢/],
  quit: [['要不要跳槽', '该不该辞职', '换工作好不好']], open: [['想创业开个奶茶店行不行', '要不要创业']],
  fired: [['会不会被裁员']], suit: [['新工作适合我吗']], raise: [['这份工作能拿到offer吗', '今年能升职吗', '老板会给我涨工资吗', '试用期能过吗']],
  pay: [['这个月能发工资吗', '工资什么时候发']], debt: [['借出去的钱能要回来吗', '朋友欠我钱什么时候还'], /往里投|往[东西南北]/],
  sell: [['房子什么时候能卖出去', '房子能卖掉吗']], buy: [['这个房子能买吗', '这辆二手车能买吗', '现在买房合适吗', '买房好不好', '要不要买手机']],
  kid: [['孩子的事顺不顺', '孩子最近不听话怎么办', '儿子不肯写作业 怎么劝']], home: [['租的这个房子好不好']], after: [['搬家以后会不会顺一点']], luck: [['最近为什么这么倒霉', '最近怎么这么不顺']],
  again: [['我们还能复合吗', '前任会回来找我吗', '他会不会回头']], heart: [['他还爱我吗', '他是不是喜欢我', '他心里还有我吗', '暧昧对象对我是认真的吗'], /材料|补齐|拍板/],
  match: [['他是不是我的正缘']], meet: [['今年能遇到正缘吗', '什么时候能脱单', '今年有桃花吗'], /补齐|再办|拍板|争执/],
  confess: [['今晚表白能成功吗', '今天适合表白吗']], last: [['异地恋能走到最后吗', '这段感情能长久吗']],
  'again-exam': [['考编还要不要继续', '要不要二战考研']], eat: [['晚上吃什么']], gift: [['给老板送什么礼物好']], 'pick-job': [['两个offer选哪个', '副业搞什么好']], pick: [['这两套房选哪个']], report: [['化验单几天出来']],
  laid: [['被裁了接下来怎么办', '被公司辞退了怎么办'], /照常做好/], offer: [['offer什么时候来', 'offer还会来吗'], /争|得罪/], loan: [['网贷什么时候能还完', '花呗什么时候能还清'], /问一句|催/], roommate: [['合租室友好不好相处'], /点头/], along: [['新领导好相处吗']], goout: [['今天适合出门吗'], /别急着定|备齐/],
  apart: [['异地恋能坚持下去吗'], /来得快/], quarrel: [['跟男朋友吵架了怎么办']],
  queue: [['今天去医院排队久吗', '银行今天人多吗']], fix: [['手机修得好吗', '电脑还能修好吗']],
  silent: [['他为什么不回我消息', '他怎么不理我']], parcel: [['快递什么时候到', '我的快递到哪了']], grab: [['演唱会门票能抢到吗', '能摇上号吗']], smooth: [['今天顺不顺', '这次搬家顺不顺利']],
due: [['孩子什么时候生', '会不会提前生']], team: [['今晚哪队会赢', '决赛谁会赢']], stolen: [['电动车是不是被偷了']], defend: [['毕业答辩能过吗', '论文答辩能顺利通过吗'], /卷子|难的留/], paper: [['论文查重能过吗', '论文什么时候能写完']], lend: [['我爸会借钱给我吗', '朋友会借钱给我吗']], consent: [['我爸会答应我出国吗', '我妈会同意我们结婚吗']],
  accept: [['这个活要不要接', '这个单子能接吗']], class: [['要不要报驾校', '要不要报个瑜伽班']], date: [['今晚约会顺利吗']], sorry: [['他会跟我道歉吗', '她肯先低头吗']], lostpet: [['猫跑了还能找回来吗']], lostbox: [['快递丢了能找回来吗']], overtime: [['今天要加班到几点', '几点能下班']], arrive: [['孩子几点到家']],
  'fake-job': [['这个出国劳务靠谱吗']], 'fake-call': [['客服打来的电话是真的吗']], 'fake-word': [['男朋友说在加班是真的吗']], 'fake-blind': [['相亲那个男的靠谱吗', '相亲对象靠谱吗']], 'fake-date': [['网恋对象是真人吗', '交友软件上的人是本人吗']], 'fake-fate': [['算命的说我三十岁有劫 准吗']], 'fake-kin': [['有人加我说是我小学同学 真的假的']], 'fake-heard': [['听说公司要搬去外地 是真的不']], will: [['老师会不会点名', '这次会不会改时间']], 'fake-buy': [['闲鱼上的相机是不是骗子', '这双aj是正品吗']], 'fake-rent': [['网上看的房子是不是假房源']], 'fake-money': [['这个理财项目靠谱吗']], 'fake-firm': [['合伙人信得过吗', '这家医美正规吗', '搬家公司靠谱吗']], 'fake-any': [['那个机会是不是坑']],
  foe: [['同事是不是在背后搞我']], admit: [['孩子小升初能进重点吗', '孩子中考能考上重点高中吗']], noise: [['邻居天天吵 要不要去说']], tell: [['该不该跟爸妈坦白裸辞', '要不要告诉爸妈我离职了']], earn: [['开网店挣不挣钱', '摆地摊生意好不好']], bonus: [['年终奖发不发']], worth: [['这个价钱买房亏不亏']], reply: [['客户会回邮件吗']],
};
const all = (q: string, k = everyday(q) ?? askKindOf(q)) => GONGS.map((g) => { const a = sayOf(g.name, q, k)!; return { g: g.name, ...a, todo: askTodo(g.name, q, k).join(''), own: a.todo }; });

it('每一类问法都归得对，没有漏测的类', () => {
  expect(TOPICS.map((x) => x.id).filter((id) => !ASKED[id] && id !== 'birth')).toEqual([]);
  for (const [id, [qs]] of Object.entries(ASKED)) for (const q of qs) expect(all(q)[0].topic, q).toBe(id);
});
it('类 × 宫：不吓人、不讽刺、不串题，标题和下面不打架', () => {
  const said = [...Object.entries(ASKED).flatMap(([id, [qs, ban]]) => qs.flatMap((q) => all(q).map((a) => ({ ...a, id, q, ban })))),
    ...GONGS.flatMap((g) => Object.entries(ASK_SAY[g.name]).map(([k, [head, todo]]) => ({ g: g.name, id: k, q: k, head, own: todo, todo, say: '', plain: false, ban: undefined })))];
  for (const x of said) {
    const s = `${x.head}｜${x.say}｜${x.todo}`, at = `${x.q} ${x.g} ${s}`;
    expect(s, at).not.toMatch(/先做个准备|后事|好消息近在眼前|报喜|别大动/);
    if (x.id !== 'find') expect(s, at).not.toMatch(/女性亲友/);
    if (x.ban) expect(s, at).not.toMatch(x.ban);
    if (/^(?:偏顺|可以|合适|多半不)/.test(x.head)) expect(x.own, at).not.toMatch(/先放|别急着(?:定|走|开)|别投|缓一缓|再等等/);
    if (/^先(?:不动|放|别|缓)|^偏不顺|^眼下/.test(x.head)) expect(x.own, at).not.toMatch(/赶紧买|今天就办|趁早|今天就主动/);
    expect(x.head.length, at).toBeLessThan(16);
  }
});
it('看不出的（男女、天气、数目、涨跌、对方有没有别人）：六宫都直说看不出，也不拿吉凶的颜色', () => {
  for (const id of ['sex', 'pregnant', 'grow', 'weather', 'lottery', 'stock', 'invest', 'number', 'breakup', 'cheat', 'crush', 'mind']) for (const q of ASKED[id][0]) for (const a of all(q)) {
    expect(a.head, q).toMatch(/一课(?:看不出|定不了)|掐指算不出来/); expect(a.plain, q).toBe(true); expect(a.todo.length, q).toBeGreaterThan(8); expect(a.todo, q).not.toMatch(/偏顺|偏不顺/);
  }
});
it('身体上的事：六宫没有一句吓人的，都说听医生的', () => {
  for (const id of ['spay', 'pet', 'conceive', 'surgery', 'check', 'heal']) for (const q of ASKED[id][0]) for (const a of all(q)) {
    expect(`${a.head}${a.say}${a.todo}`, q).not.toMatch(/不顺|不成|凶|争执|口角|输|准备|要当心|落空|没着落|拖/); expect(a.todo, q).toMatch(/医生/); expect(a.plain, q).toBe(true);
  }
});
it('「能……吗」问成不成，不答做不做；要不要的照旧答做不做', () => {
  expect(all('这周能发财吗')[0].head).toBe(ASK_SAY['大安'].money[0]); expect(all('我能追到她吗')[0].head).toBe(ASK_SAY['大安'].ok[0]);
  expect(all('要不要搬家')[0].head).toBe(ASK_SAY['大安'].do[0]); expect(all('能不能请假')[0].head).toBe(ASK_SAY['大安'].do[0]);
  for (const q of ['要不要跟闺蜜和好', '要不要跟他复合', '要不要表白']) expect(all(q)[0].head, q).toBe(ASK_SAY['大安'].do[0]);
});

beforeAll(() => ONES.xiaoliuren.preload());
beforeEach(() => { localStorage.clear(); Element.prototype.scrollIntoView = vi.fn(); });
afterEach(cleanup);
/** 折起来的古书原话不算（小吉那宫原文就有「来报喜」，测试跑在哪个时辰都要过）。 */
const ask = (q: string) => { const c = render(<XiaoliurenTool />).container; fireEvent.change(c.querySelector('input[type=text]')!, { target: { value: q } }); fireEvent.click(screen.getByRole('button', { name: '起一课' })); const r = c.querySelector('.dj-result')!.cloneNode(true) as Element; r.querySelectorAll('details').forEach((x) => x.remove()); return r.textContent!.replace(/[\u2060\u200b]/g, ''); };
it('页面上：猫绝育照常答，猫不吃不喝照旧叫人去看；问有没有结果的不问哪天出结果', () => {
  const a = ask('猫咪绝育手术顺利吗'); expect(a).toMatch(/起课时辰/); expect(a).toMatch(/头套/); expect(a).not.toMatch(/不吃不喝/); cleanup();
  for (const q of ['猫绝育完不吃不喝', '狗绝育伤口出血了']) { expect(ask(q), q).not.toMatch(/起课时辰/); cleanup(); }
  expect(ask('我和他有没有结果')).not.toMatch(/哪天出结果/); cleanup();
  const s = ask('老公是不是外面有人了'); expect(s).toMatch(/真假掐指算不出来/); expect(s).not.toMatch(/报喜|女性亲友带来/);
});
