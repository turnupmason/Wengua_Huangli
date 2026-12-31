/**
 * 推算「小儿关煞」：按孩子出生年月日时，看《鳌头通书》《臞仙肘后神枢》两书的关煞。结果先平静地说按书犯几个关（短标签），
 * 两书全表、书里的原话都收在「展开」里。逻辑在 domain/guansha.ts。
 * 只列书名、书里的旧俗禁忌与化解原话；各关「主」什么不列（多吓人、又涉疾病）。
 */
import { onlyHere } from '../../../services/stays';
import { Fragment, useState, type ReactNode } from 'react';
import { Bits, tidy } from '../../tidy';
import { Bad, BadTime, FastNote, Form, Live, ShareBar, Spend, lastBirth, noteBirth, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY, TimeZh, LATE_ZI, shiSay, useRun } from '../toolKit';
import { BirthInput } from '../../BirthInput';
import { Answer, More, TagTable, Todo } from '../answer';
import { bornKids, isLichunDay, LICHUN_NOTE, normTime, overdue, useJia } from '../../../services/jia';
import type { guansha, Bz, Hit } from '../../../domain/guansha';
import { DateBox } from '../../DateBox';
import { bornSum, late, shuExtra } from '../toolBase';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const calc = late(() => import('../../../domain/guansha'));

type F = { date: string; time: string; name: string };
type Res = { bz: Bz; rows: ReturnType<typeof guansha> };
const BOOK = { a: '《鳌头通书》', q: '《臞仙肘后神枢》' } as const;
const hours = (z: string) => [...z].map((c) => shiSay(c)).join('、');
/** 书里缺字印作「□」（如「□胸关」），页面上不显示这个方框。 */
const nm = (label: string) => label.replace(/□/g, '');
const short = (label: string) => nm(label).replace(/（.*）$/, '');
/** 每个关用大白话说是什么意思（2026-12-16 创始人「犯到的那些都需要白话文解释」）：照书上的俗忌与名字本意说，不说吓人的话、不涉疾病。 */
const PLAIN: Record<string, string> = {
  百日关: '出生头一百天要格外仔细照看，百日内少抱出大门（房门不忌）。打疫苗、体检照常去。',
  千日关: '「千日」大约是三岁以前，这几年多留心别让孩子受惊、着凉。',
  铁蛇关: '小时候带孩子要多费心些，平时多照看。',
  短命关: '老书只列了哪年哪个时辰，没说要做什么，平常照看就好。',
  夜啼关: '这样的孩子小时候夜里容易哭闹，哄睡多些耐心。',
  四柱关: '小时候别太早让孩子坐学步车、站在栏车里。',
  鸡飞关: '小时候胆子小、容易受惊；离井边、水边远些。',
  断桥关: '小时候少抱孩子过桥、过河。',
  落井关: '小时候离井边、水边、大水缸远些。',
  阎王关: '小时候睡觉、玩耍都多看着点。',
  鬼门关: '小时候少带孩子出远门；看病、打疫苗照常去。',
  李广箭: '借汉朝名将李广射箭作比；三、六、九、十二岁这几年多留心磕碰。',
  流霞: '小时候多留心磕碰、划伤。',
  白虎关: '小时候多留心磕碰、摔跤。',
  雷公关: '小时候怕大响声，打雷、放鞭炮时把孩子护好、捂住耳朵。',
  天狗关: '小时候离狗远些，别让狗吓着、咬着。',
  浴盆关: '刚出生时别用洗脚盆给孩子洗澡。',
  汤火煞: '小时候离开水、热汤、炉火远些，小心烫着。',
  四季关: '一年四季平常照看就好；老书只列了哪天哪个时辰，没说要做什么。',
  急脚关: '孩子小时候，家里尽量别大修房子、动土。',
  急脚煞: '学走路时多扶着，留心别摔着。',
  五鬼关: '小时候少去荒僻的地方。',
  金锁关: '别给孩子戴金银锁片、长命锁，衣服少用纽扣、串绳。',
  锁铁蛇关: '小时候少戴锁片、串绳一类的东西。',
  撞命关: '小时候多留心碰撞，跑跳的地方收拾平整。',
  胸关: '小时候多留心胸口别着凉，晚上盖好被子。',
  鬼关: '小时候天黑少带出门。',
};
/** 每个关左边写说的是哪样事，书里的旧名写在小字里。 */
const TOPIC: Record<string, string> = {
  百日关: '头一百天', 千日关: '三岁前', 夜啼关: '夜里哭闹', 四柱关: '学步车', 鸡飞关: '受惊', 浴盆关: '洗澡', 四季关: '四季照看' /* 不和短命关同一个叫法（iPhone 实拍 App-55） */, 急脚关: '家里动土', 金锁关: '戴的东西', 胸关: '胸口着凉',
  短命关: '平常照看', 阎王关: '多看着', 鬼门关: '出远门', 五鬼关: '去哪儿', 鬼关: '天黑出门', 撞命关: '碰撞', 铁蛇关: '多照看', 锁铁蛇关: '戴的东西', 白虎关: '磕碰',
  雷公关: '大响声', 李广箭: '磕碰', 流霞: '划伤', 天狗关: '遇到狗', 断桥关: '过桥', 落井关: '井边水边', 汤火煞: '烫着', 急脚煞: '学走路',
};
/** 只叫人平常多照看、没说具体哪一样的：总表里不当一样事列，说一句还有几个。 */
const VAGUE = ['短命关', '阎王关', '铁蛇关', '四季关'];
/** 旧名听着吓人的：小字里也不写，只在「两部古书怎么说」里见（第十一轮 r40-3）。 */
const SCARY = ['短命关', '阎王关', '鬼门关', '五鬼关', '鬼关', '撞命关'];
/** 上次查的那个孩子（只存本机）：离开再回来不用重填（r23-10）。 */
const LAST = 'huangli.guansha.last';
const lastForm = (): F | undefined => { try { const v = JSON.parse(localStorage.getItem(LAST) ?? 'null') as F | null; return v && typeof v.date === 'string' && typeof v.time === 'string' ? { ...v, name: String(v.name ?? '') } : undefined; } catch { return undefined; } };

function cell(h: Hit | undefined) {
  if (!h) return '—';
  if (h.zhis === '') return '书上没写';
  if (h.hit === true) return h.off ? '不算在内' : '犯';
  if (h.hit === false) return '不犯';
  if (h.zhis === undefined) return h.say?.startsWith('要知道') ? '要填出生时刻' : '另有推法'; // 推算 B9、C3：不写「请先生看」，推法在「两部古书怎么说」
  return `${[...h.zhis].join('、')}时`; // 2026-12-17：每格不再重复「生在……才算」，表上方说一次
}
/** 「两部古书怎么说」的一条：书名、关名单独一行，下面一行起是书上怎么排的。原来接在名字后面，带钟点的括号不能拆，行行长短不齐（D-0047 补活）。 */
const Line = ({ head, body }: { head: string; body: string }) => <><b>{tidy(head)}</b><br />{tidy(body)}</>;
function why(h: Hit, book: string) {
  const base = h.say ?? (h.on === '日' ? `生日逢${[...h.zhis!].join('、')}日。` : `生时逢${hours(h.zhis!)}。`);
  return { head: `${book}「${nm(h.label)}」`, body: `${base}${/「天德」/.test(h.freeSay ?? '') ? `${h.freeSay}。` : h.fix ? `书里还说，${h.fix}` : ''}${h.off ? '所以不算在内。' : ''}` };
}

/** 天德、月德是哪个字、带在哪一柱，家长看不懂：外面只说带没带，细的在「两部古书怎么说」。 */
const freeWord = (s: string) => (/「天德」/.test(s) ? `书里说生辰带「天德」「月德」两个吉字的可以化解，这个生辰${/没有这/.test(s) ? '没有' : '带着；能不能全解，书里没有明说，这里还是算上'}` : s);

export default function GuanshaTool() {
  const [jia] = useJia();
  const now = nowParts();
  const kids = bornKids(jia, now.date).filter((k) => k.birth && k.birth <= now.date);
  const k0 = kids[kids.length - 1];
  /** 「我家」里填的预产期：还没出生的不查。 */
  const unborn = (jia.kids ?? []).find((k) => k.birth > now.date) ?? overdue(jia, now.date);
  const typed = lastBirth('kid'), last = lastForm();
  const [form, setForm] = useDraft<F>('guansha', useSaved<F>() ?? (k0 ? { date: k0.birth, time: k0.time ?? (last?.date === k0.birth ? last.time : '') /* 上回填过时刻的，存了「我家」也不丢（盲审 s13） */, name: k0.name ?? '' } : typed && typed.birth <= now.date ? { date: typed.birth, time: typed.time ?? '', name: '' } : last ?? { date: '', time: '', name: '' }), jia.name);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = useRun([calc], () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `出生日期请选 ${RANGE_SAY}。` : '先填孩子的出生日期。');
    }
    if (form.date > now.date) {
      setRes(null);
      return fail('date', '还没出生的不查。生了以后，按真实的出生日期和时辰再看。');
    }
    ok();
    setRan(form);
    try { localStorage.setItem(LAST, JSON.stringify(form)); } catch { /* 存不下就只在这次打开里记着 */ }
    noteBirth({ birth: form.date, time: form.time });
    const bz = calc.now!.bzOf(form.date, okTime(form.time) ? normTime(form.time) : undefined);
    // 到今天出生了多少天：百日关、浴盆关书上说过了期限不忌（D-0047）
    const days = Math.round((Date.parse(now.date) - Date.parse(form.date)) / 864e5);
    setRes({ bz, rows: calc.now!.guansha(bz, days) });
  });
  useReplay(run);
  // D-0047：书上自带条件说不算的（夜里生的鸡飞关、满月后的浴盆关……）不计入个数，另列一行
  const hits = res?.rows.filter((r) => calc.now!.counts(r.a) || calc.now!.counts(r.q)) ?? [];
  const freed = res?.rows.filter((r) => !calc.now!.counts(r.a) && !calc.now!.counts(r.q) && (r.a?.off || r.q?.off)) ?? [];
  /** 没填时刻、书上又带条件的：在「两部古书怎么说」里先写一句。 */
  const later = res && !res.bz.tZhi ? res.rows.filter((r) => r.a?.hit === null && r.a.freeSay) : [];
  const fixRows = res?.rows.filter((r) => r.a && r.a.hit === null && r.a.zhis === undefined && r.a.fix) ?? [];
  // 第九轮 T7（z1-T4）：填的是大人的生日（16 岁以上、不是从「我家」点的孩子），不说「照常带孩子」
  const grown = !!ran && !ran.name && ran.date <= `${Number(now.date.slice(0, 4)) - 16}${now.date.slice(4)}`;
  const who = ran?.name || (grown ? '这个生日' : '孩子');
  const head = !res ? '' : hits.length ? (grown ? `按老书有 ${hits.length} 个关，长大了就不论` : '老书的意思：小时候多照看些就好') /* 第十轮 p28-9：大字先说怎么办，不先报「有 5 个关」吓人 */ : res.bz.tZhi ? (freed.length ? `按老书，${who}没有要算的关` : `按老书，${who}没有关煞`) : `按出生日期看的几个关，${who}都没犯；填上出生时刻才看得全`;
  const say = !res ? '' : grown ? '关煞是旧时看小孩子的说法，不用放在心上。' : hits.length ? `老书把「小时候哪样多留心」叫作「关」，${who}对上了 ${hits.length} 个；过了童年就不再论。` : '不用特别做什么，照常带孩子就好。';
  // 页面上逐个说的那几行；发出去的只带名目（见下）
  const topics = hits.map((r) => ({ key: r.key, tag: TOPIC[r.key] ?? short((r.a?.hit ? r.a : r.q)!.label), main: PLAIN[r.key] ?? '老书只列了时辰，没说要做什么，平常照看就好。' }));
  const real = [...new Set(topics.filter((t) => !VAGUE.includes(t.key)).map((t) => t.tag))].join('、'), vague = topics.filter((t) => VAGUE.includes(t.key)).length;
  const vagueSay = !vague ? '' : real ? `另外 ${vague} 个只是叫人平常多照看` : '都只是叫人平常多照看';
  const freedSay = freed.map((r) => { const h = (r.a?.off ? r.a : r.q)!; return `${short(h.label)}：按生日有这一关，${h.freeSay}，不算在内。`; });
  // 发出去的只带结论和要紧的两三句：对上几个、哪几样、书里说可以不算的；不带生日（D-0047 第 45 条）
  const shareLines = [say, ...(topics.length ? [`对上的：${[real, vagueSay].filter(Boolean).join('；')}`] : []), ...freedSay];
  // 条的颜色跟着大字走：要多照看的用提醒色；长大了不论的、没填时刻看不全的不分好坏；一个都没有的是好消息
  const tone = hits.length ? (grown ? undefined : 'ping') : res?.bz.tZhi ? 'ji' : undefined;
  return (
    <div className="dj-tool">
      <Form
        title="孩子的生辰" /* 第九轮 T7 表单标题（合主线后取主线；复审 g5-4 只要求不和 H1 同字） */
        runLabel="查关煞"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        sum={res && ran && bornSum(ran.date, ran.time)}
        note={`这些都是旧时民俗，和孩子的健康、将来无关。${onlyHere()}`}
      >
        {(kids.length > 1 || (kids.length === 1 && form.date !== kids[0].birth)) && (
          <div className="alm-place-pick sd-pick pro-wide" role="group" aria-labelledby="gs-who">
            <span id="gs-who">看谁</span>
            {kids.map((k) => <button key={k.name + k.birth} type="button" aria-pressed={form.date === k.birth && form.name === k.name} onClick={() => set({ date: k.birth, time: k.time ?? (lastBirth('kid')?.birth === k.birth ? lastBirth('kid')?.time : '') ?? '' /* 起名刚填过时刻的带过来（r23c-1） */, name: k.name })}>{k.name || '孩子'}</button>)}
          </div>
        )}
        {unborn && <p className="dj-lead pro-wide">{tidy(`${unborn.name || '宝宝'}还没出生，生了再看。`)}</p>}
        <Bad at={at('date')}><BirthInput label={unborn && form.name && form.date ? `${form.name}的出生日期` /* 上一句说的是没出生的那个（盲审六 x60f-11） */ : '出生日期'} value={form.date} onChange={(v) => set({ date: v, name: '' })} /></Bad>
        <label>出生时刻（选填）<DateBox type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /><TimeZh t={form.time} /></label>
        <BadTime t={form.time} /><FastNote d={form.date} t={form.time} onFix={(date, time) => set({ date, time })} />
        {isLichunDay(form.date) && !form.time && <p className="dj-lead pro-wide">{tidy(LICHUN_NOTE('孩子'))}</p>}
      </Form>
      <Live say={res ? '关煞已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <Answer
              tone={tone}
              head={head}
              say={say.replace(' 个', '\u00a0个')}
              // 设计复审 g5-38：卡里原唯一一行是「出生时刻 没填」，看不到是哪个关——先列关名，没填时刻的提示放最后、灰字
              rows={[
                ...(topics.length > 1 ? [['说的是', real ? <><Bits>{real}</Bits>{vagueSay && <small>{tidy(vagueSay)}</small>}</> : vagueSay] as [ReactNode, ReactNode]] : []),
                res.bz.tZhi ? ['出生时刻', <>{tidy(shiSay(res.bz.tZhi))}<small>{tidy("大多数关看生在哪个时辰")}</small></>] : ['出生时刻', <small>{tidy("没填；大多数关看生在哪个时辰，填上才看得全")}</small>],
              ]}
            />
            {hits.length > 0 && (
              <section>
                <h3 className="dj-h">{hits.length > 1 ? '这几个关' : '这个关'}是什么意思</h3>
                {grown && <p className="dj-scope">{tidy('说的都是小时候的事，现在不用做什么。')}</p>}
                <TagTable caption="对上的关和意思" rows={hits.map((r, i) => ({
                  tone: 'ping' as const,
                  tag: topics[i].tag,
                  main: topics[i].main.replace(/。$/, ''),
                  // D-0047：书上带条件的，条件就写在结论旁；一部书说不算、另一部照算的也写明
                  sub: [!SCARY.includes(r.key) && `书里叫「${short((r.a?.hit ? r.a : r.q)!.label)}」`, calc.now!.counts(r.a) && calc.now!.counts(r.q) ? '两部老书都有' : calc.now!.counts(r.a) ? '出自《鳌头通书》' : '出自《臞仙肘后神枢》', ...new Set([r.a, r.q].filter((h) => calc.now!.counts(h) && h!.freeSay).map((h) => freeWord(h!.freeSay!))), ...(r.a?.off ? [`《鳌头通书》也有这一关，${r.a.freeSay}，那一部不算`] : [])].filter(Boolean).join('；'),
                }))} />
              </section>
            )}
            {/* 和下面「可以这样用」同一种单子，左边线对齐 */}
            <Todo title="书里说可以不算的" items={freedSay} />
            <Todo
              items={[
                ...(hits.length ? ['家里老人问起犯了什么关，可以把这页给他们看，求个心安。'] : []), // 不加引号：引号里那几个字不拆，窄屏超大字第一行只剩半行
                ...(grown ? [] : ['这些和孩子的健康无关；身体不舒服，去看医生。']), // 填的是大人的生日就不说这句（同上面第九轮 T7）
              ]}
            />
            <ShareBar key={`s${JSON.stringify(ran)}`} tool="小儿关煞" path="guansha" {...(head.endsWith('；填上出生时刻才看得全') ? { big: `按出生日期看，${who}没犯关`, sub: '没填出生时刻，还没看全' } : { big: head }) /* 原来大字放不下，截掉的正是这半句（盲审五 w58f-4） */} lines={shareLines} note="旧时民俗，和孩子的健康无关" />
            <More title="两部古书怎么说">
              {hits.length > 0 && <p>{tidy('上面的叮嘱，书里写了的照书说，没写的是照这个关的名字说的。')}</p>}
              {hits.some((r) => TOPIC[r.key]) && <p>{tidy('下面是书里的旧名字，有的听着吓人，只是从前的叫法。')}</p>}
              <p>{tidy(`${who}是${res.bz.yGan}${res.bz.yZhi}年（${shuExtra(ran!.date, res.bz.yGan + res.bz.yZhi).slice(1).replace('（', '；').replace(/）$/, '')}）、${res.bz.mZhi}月、${res.bz.dGan}${res.bz.dZhi}日${res.bz.tZhi ? `${res.bz.tZhi}时` : ''}生（年、月按节气算${res.bz.tZhi ? '，钟点照出生当地的，不换成北京时间' : ''}）。${ran && isLichunDay(ran.date) && !okTime(ran.time) ? '这天正好立春，没填时刻，先当立春以后生的算；填上几点更准。' : ''}${ran && ran.time >= '23:00' ? LATE_ZI : ''}`)}</p>
              {!hits.length && !freed.length && res.bz.tZhi && <p>{tidy('两部书里都没有犯到的关。')}</p>}
              {/* 推算 B9：犯到的关和「另有推法」的关同在一张列表里，不一条列表、一条段落 */}
              {(hits.length > 0 || freed.length > 0 || later.length > 0 || fixRows.length > 0) && <ul className="dj-list">
                {[...hits, ...freed].map((r) => <li key={r.key}>{[r.a?.hit && why(r.a, BOOK.a), r.q?.hit && why(r.q, BOOK.q)].filter((w) => !!w).map((w, i) => <Fragment key={w.head}>{i > 0 && <br />}<Line head={!i && SCARY.includes(r.key) ? `${w.head}，就是上面的「${TOPIC[r.key]}」` : w.head} body={w.body} /></Fragment>)}</li>)}
                {later.map((r) => <li key={r.key}><Line head={`${BOOK.a}「${nm(r.a!.label)}」`} body={`生在${[...r.a!.zhis!].join('、')}时才算；${r.a!.freeSay}。`} /></li>)}
                {fixRows.map((r) => <li key={r.key}><Line head={`${BOOK.a}「${nm(r.a!.label)}」`} body={`${r.a!.say}书里还说，${r.a!.fix}`} /></li>)}
              </ul>}
            </More>
            <More title="两部书全部的关（对照表）">
              <p>{tidy('关的名字有的听着吓人，只是从前的叫法。')}</p>
              <p>{tidy(`「鳌头」是《鳌头通书》，「臞仙」是《臞仙肘后神枢》。${res.bz.tZhi ? `「犯」是孩子的生辰正落在书上那一格${res.rows.some((r) => r.a?.off || r.q?.off) ? '；「不算在内」是落在那一格、书里又说可以不算的' : ''}` : '没填出生时刻，看时辰的关写的是生在哪几个时辰才算犯，看出生日、月的关直接写犯、不犯'}；「另有推法」的见上一段；「—」是这部书没有这一项。`)}</p>
              <div className="dj-table is-short1">
                <table>
                  <thead><tr><th>关</th><th>鳌头</th><th>臞仙</th></tr></thead>
                  <tbody>
                    {res.rows.map((r) => <tr key={r.key}><td>{tidy(((x, q) => (q && q !== x ? `${x}（臞仙作${q}）` : x))(nm((r.a ?? r.q)!.label), r.q && nm(r.q.label)))}</td><td>{tidy(cell(r.a))}</td><td>{tidy(cell(r.q))}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </More>
          </>
        )}
      </div>
    </div>
  );
}
