/** 推算「做七排期」。 */
import { useEffect, useState, type ReactNode, useRef } from 'react';
import { Say } from '../../Say';
import { tidy, tidyWords, toldAs } from '../../tidy';
import { shareCard, copyWords } from '../toolShareLazy';
import { shareBase } from '../../../domain/shareBase';
import { SettingsLink } from '../../NoNotify';
import type { ZuoqiDay } from '../../../domain/zuoqi';
import { cleanName, putFamily, readFamily } from '../../../services/family';
import { lazyRetry } from '../../shell';
import { Answer,  More,    Todo } from '../answer';
import { nowParts,    Spend, useSaved, useDraft, useReplay,   Form,  useReveal, Live, useBad, Bad, RANGE_SAY, useRun } from '../toolKit';
import { cnDate, inRange, late, loadLunar } from '../toolBase';
import { BirthInput } from '../../BirthInput';
import './Zuoqi.css';

// 算法、历法库这些出结果才用得上：表单先出来，它们随后下；点「测算」时没到，表单自己会等（toolKit Form）
const cal = late(() => import('../../AddToCalendar'));
const calc = late(() => Promise.all([loadLunar(), import('../../../domain/zuoqi')]).then(([a, b]) => ({ ...a, ...b })));

const KeepJi = lazyRetry(() => import('../../OwnDays').then((x) => x.KeepJi), undefined, <></>);
late(() => KeepJi.preload()); // 排好以后才摆出来，先在后台下好

/** 做七排期（D-0021 第 29 条，第四轮 F-36）：填过世的日子，排出头七到七七、百日、周年、三周年（D-0022 第 39 点）；只排日期，不择日、不判吉凶。 */
export function ZuoqiTool() {
  // 第十轮复测 z9-N4 z9-N6：日课单丧事定稿、上次排过的，过世日存在本机（不放进网址），进来直接排好
  // 从替客户出的单子点过来的：[过世日子, 哪家, 刚点过来]；头一次带出来，往后同一个日子也不当成我家的存下来（盲审三 t09m-H2）
  const [guest] = useState(() => { try { const g = JSON.parse(sessionStorage.getItem('huangli.zuoqi.guest') ?? 'null'); return Array.isArray(g) && typeof g[0] === 'string' && inRange(g[0]) ? { d: g[0] as string, who: String(g[1] ?? ''), now: !!g[2] } : null; } catch { return null; } });
  useEffect(() => { if (guest) try { sessionStorage.setItem('huangli.zuoqi.guest', JSON.stringify([guest.d, guest.who])); } catch { /* 私密窗口 */ } }, [guest]);
  const [kept] = useState(() => { if (guest?.now) return guest.d; try { const t = nowParts().date, d = JSON.parse(localStorage.getItem('huangli.zuoqi') ?? '""') || (readFamily().filter((x) => x.kind === 'ji' && x.from && Date.parse(t) - Date.parse(x.from) < 1200 * 864e5).map((x) => x.from!).sort().pop() ?? '') /* 只在家里的日子记过忌日的，不叫人再填一遍（盲审三 t11m-15） */; return typeof d === 'string' && inRange(d) && d <= t ? d : ''; } catch { return ''; } });
  const [date, setDate] = useDraft('zuoqi', useSaved<string>() ?? '', '', kept || undefined);
  // 第八轮二 pick#15（x20-W5、x20-RT4）：称呼（奶奶、外公）选填，印在图上、文字和日历里
  // 记下过的、这次开着填过的，回来称呼还在（N26-10）
  const [keptWho] = useState(() => { try { const [d, w] = JSON.parse(localStorage.getItem('huangli.zuoqi.who') ?? '[]') as string[]; return kept && d === kept && typeof w === 'string' ? w : ''; } catch { return ''; } }); // 没点「记下」的，关掉再开称呼也在（盲审五 w51m-4）
  const [who0, setWho] = useDraft('zuoqi-who', guest?.now ? guest.who : readFamily().find((x) => x.kind === 'ji' && !!kept && x.from === kept)?.name.replace(/^亲人$/, '') || keptWho);
  const who = who0.trim();
  const [ran, setRan] = useState<string | null>(null);
  const [res, setRes] = useState<ZuoqiDay[] | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = useRun([calc], () => {
    // 第七轮 C5（x12）：过世的日子不能晚于今天（原来 2030-01-01 也照排，还用掉免费 1 次；校验不过不出结果、不记次数）
    const why = !date ? '先选过世的日子。' : !inRange(date) ? `请选 ${RANGE_SAY}。` : date > nowParts().date ? '过世的日子不能晚于今天，请再看一下填的日子。' : '';
    if (why) {
      setRes(null);
      return fail('date', why);
    }
    ok();
    setRan(date);
    setShared('');
    setRes(calc.now!.zuoqi(date));
    if (!guest || guest.d !== date) try { localStorage.setItem('huangli.zuoqi', JSON.stringify(date)); localStorage.setItem('huangli.zuoqi.who', JSON.stringify([date, who])); const had = readFamily().find((x) => x.kind === 'ji' && x.from === date), name = cleanName(who); if (had && name && had.name !== name) putFamily({ ...had, name }); /* 记下以后改了称呼的，一起改 */ } catch { /* 存不了就算了 */ } // 第九轮 X11（w6-B2）：选日子祭祀页认出做七那几天（只存本机）
  });
  useReplay(run, !!kept);
  const lunar = (d: string) => {
    const l = calc.now!.Solar.fromYmd(...(d.split('-').map(Number) as [number, number, number])).getLunar();
    return `农历${l.getMonthInChinese()}月${l.getDayInChinese()}`;
  };
  const [shared, setShared] = useState(''), put = useRef(0);
  const week = (d: string) => `周${'日一二三四五六'[new Date(`${d}T00:00:00Z`).getUTCDay()]}`;
  // 第六轮 I-18（D-0023 第 17 点）：排好的日期能复制、做成图发家族群；带农历
  const lines = (r: ZuoqiDay[]) => r.map((x) => `${x.label}：${cnDate(x.date)} ${week(x.date)}（${lunar(x.date)}）${x.note ? `，${x.note}` : ''}`);
  // 第九轮 T7（x9-RUI1）：图上一行放得下：括号里不写「农历」两字（大字下已写农历）；每行都带年份，不只头七没有（盲审五 w48m-20）
  // 第三十批：「按农历过世那天算」单列一行说一次，周年、三周年各自一行放得下（原来折成两行，行尾剩一个「按」字）
  const imgLines = (r: ZuoqiDay[]) => [...r.map((x) => `${x.label}：${cnDate(x.date)} ${week(x.date)}（${lunar(x.date).replace(/^农历/, '')}）`), ...(r.some((x) => x.note) ? ['周年、三周年按农历过世那天算'] : []), ...r.filter((x) => x.note?.includes('；')).map((x) => `${x.label}${x.note!.split('；')[1]}`)];
  return (
    <div className="dj-tool">
      <Form title="过世的日子" runLabel="排日期" onRun={run} stale={!!ran && ran !== date} showTitle sum={!!res && !!ran && `${who ? `${who}，` : ''}${cnDate(ran)}过世，${lunar(ran)}` /* 折行只在逗号后：「外公，」不单占一行 */}>
        <Bad at={at('date')}><BirthInput label="哪天过世" note="只记得农历的，点「农历」填。" value={date} max={nowParts().date} onChange={(v) => { setDate(v); ok(); setShared(''); }} /></Bad>
        <Say max={8} value={who0} onValue={(v) => { setWho(v); setShared(''); }}>{(box, help) => <><label>称呼（选填）<input {...box} type="text" placeholder="如：奶奶、外公" /></label>{help}</>}</Say>
      </Form>
      <Live say={Array.isArray(res) ? '头七到七七、百日、周年和三周年的日期已排出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {Array.isArray(res) && ran && (
          <>
            {/* fix16 E-22：换了日子重排的，再记一次（填错改一次后才锁） */}
            <Spend key={ran} input={ran} />
            {(() => {
              const today = nowParts().date;
              const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
              const qi = res.slice(0, 7), zhuang = calc.now!.zhuangQi(res);
              // 三周年也过了的：大字写下一个忌日；过了的每行都标「已过」、字淡下去（清单一 69、清单二低 24）
              const coming = calc.now!.zuoqiAhead(res, ran, today); // 第十一轮 r19-9：过了的不进日历
              const allPast = res.every((x) => x.date < today), ji = allPast ? coming[0] : null, next = ji ? undefined : coming[0];
              // 周年和三周年中间那年的忌日也列出来（iPhone 实拍 App-5）
              const list = next?.label === '忌日' ? [...res.slice(0, 9), next, ...res.slice(9)] : res;
              // 设计复审 g5-26：不在今年的日子带年份；在今年的不带，320 宽超大字一行放得下
              const passed = !!next && res[0].date < today; // 第十一轮 r19-6：头七过了的，大字写下一次是哪天
              const on = (d: string) => (d.slice(0, 4) === today.slice(0, 4) ? md : cnDate)(d), day = (x: { date: string }) => on(x.date);
              const pick = (x: ZuoqiDay) => `#/pick?e=jisi&m=${x.date.slice(0, 7)}&d=${x.date}&zq=${encodeURIComponent(x.label)}`;
              // 2100 年起的那天，选日子页查不到，不给点（盲审四 v29m-6）
              const dayA = (x: ZuoqiDay, cls: string) => (inRange(x.date) ? <a className={cls} href={pick(x)}>{cnDate(x.date)}</a> : <span>{cnDate(x.date)}</span>);
              return (
                <>
                  {/* 2026-12-16 第二轮：一句话是头七、七七哪天；百日、周年在要点里；七次做七一张表 */}
                  <Answer
                    head={ji ? `${ji.date === today ? '今天是忌日' : '下一个忌日'}：${day(ji)} ${week(ji.date)}` : passed ? `${next.date === today ? '今天是' : next.label === '忌日' ? '下一个' : '下一次是'}${next.label}：${day(next)} ${week(next.date)}` : [qi[0], qi[6]].map((x, i) => <span key={x.label} className="dj-ph">{tidyWords(`${x.label}：${(i ? md : on)(x.date)} ${week(x.date)}${i ? '' : '，'}`)}</span>) /* 「七七：」和它的日期一块折行，不把日期单掉下来；接着头七说，不再带年份（下面的表里有） */}
                    say={ji ? `忌日按农历过世那天算，每年一次。${ji.note?.split('；')[1] ? `${ji.note.split('；')[1]}。` : ''}头七到三周年都已过，日期列在下面。` : `${passed && next.date !== today ? '可以提前约好家人。' : ''}${qi[6].date >= today ? '过世当天算第一天，每七天一次' : next?.label === '百日' ? '过世当天算第一天，数到第一百天' : '忌日按农历过世那天算，每年一次'}；日子是定的，不必另挑。` /* 过世是哪天，上面收起的那一行写着 */}
                    rows={list.slice(7).map((x) => [x.label, <>{dayA(x, x.date < today ? 'dj-inline is-past' : 'dj-inline')} <span className="alm-nw">{week(x.date)}</span><small><span className="alm-nw">{lunar(x.date)}</span>{((rest) => (rest ? tidy(`，${rest}`) : null))([x.note?.replace(/^按农历过世那天算；?/, '') /* 2026-12-17：下面「各地的不同算法」已说按农历，只留取月底那半句；周年、三周年各说各的 */, x.date < today && '已过'].filter(Boolean).join('，'))}</small></>] as [string, ReactNode])}
                  />
                  {!(guest && guest.d === ran) && <KeepJi death={ran} who={who} />}
                  <div className="dj-table is-short1 dj-zuoqi">
                    <table>
                      <thead><tr><th>哪一次</th><th>第几天</th><th>公历日期与农历</th></tr></thead>
                      <tbody>
                        {qi.map((x) => (
                          <tr key={x.label} className={x.date < today ? 'is-past' : undefined}>
                            <td>{tidy(x.label)}</td>
                            {/* 第六轮 L-19：WebKit 窄屏「第 14」「天」、「（农」「历冬月初七）」不拆开 */}
                            <td><span className="alm-nw">第 {x.day} 天</span></td>
                            <td>{dayA(x, 'dj-inline')} <span className="alm-nw">{week(x.date)}</span><small className="alm-nw" style={{ display: 'block' }}>{lunar(x.date) /* 第八轮二 share#3（x20-B7）：农历日期整段一个文字块，繁体字表整段换成「十一月十三」（tidy 拆成「冬｜月十三」时漏换） */}{x.date < today && '，已过'}{x.date === today && '，今天'}{zhuang.includes(x) && '，撞七'}</small></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Todo
                    items={[
                      ...(next && !passed ? [tidy(next.date === today ? `今天就是${next.label}。` : `下一次是${next.label}：${md(next.date)} ${week(next.date)}，可以提前约好家人。`)] : []),
                      tidy(`日子不用另挑；点日期，看那天几点祭拜合适。${list.every((x) => inRange(x.date)) ? '' : '时辰只能查到 2099年底，以后的只排日子。'}`), /* 第六轮 I-38：每一次都能点到选日子看那天祭祀拜神 */
                      ...(zhuang.length ? [tidy('「撞七」是说那天的农历逢初七、十七、廿七，民间的说法，照家里长辈的做法就好。')] : []), // 盲审三 t10f-8：表里有、没解释
                    ]}
                  />
                  <fieldset className="dj-share dj-exports no-print" disabled={ran !== date} aria-label="分享排期">
                    <button type="button" onClick={() => shareCard({ tool: '做七排期', list: true, big: `${who ? `${who}：` : ''}过世 ${cnDate(ran)}` /* 第九轮 T7（x9-RUI1）：两行时在「：」后断，不从年份中间断 */, sub: `${lunar(ran)}，过世当天算第一天`, lines: imgLines(list), file: '做七排期', sang: true })}>分享图片</button>
                    <button type="button" onClick={async () => setShared(await copyWords([`${who ? `${who}的` : ''}做七排期（问卦•黄历）`, `过世的日子：${cnDate(ran)}（${lunar(ran)}）`, ...lines(list), '过世当天算第一天，各地算法不同，请按家乡习惯', `${shareBase()}#/tuisuan/zuoqi` /* App 里 location 不是网址，发出去的写官网，和别的推算一样 */].join('\n')))}>复制文字</button>
                    <button type="button" onClick={async () => { if (Date.now() - put.current < 1500) return; put.current = Date.now(); /* 手快点两下只下一份 */ setShared(await cal.get().then((m) => m.deliverIcs(calc.now!.zuoqiIcs(coming, who), `${who ? `${who}的` : ''}做七排期`), () => '没弄好：网断了或太慢，连上网再点一次。')); }}>加到日历</button>
                    {shared && <span role={toldAs(shared)}>{shared}{shared === cal.now?.NO_CALENDAR && <SettingsLink cal />}</span>}
                  </fieldset>
                  <p className="dj-scope">{tidy(ji ? `「加到日历」加的是下一个忌日，${day(ji)}。` : `「加到日历」只加还没到的 ${coming.length} 个日期${coming.length < 4 ? `：${coming.map((x) => x.label).join('、')}` : ''}，加一次就好。`)}</p>
                  <More title="各地的不同算法">
                    <p>{tidy("这里按最常见的算法排：过世当天算第一天，头七是第七天，七七是第四十九天，百日是第一百天。有的地方从过世第二天起算，都晚一天。")}</p>
                    <p>{tidy("日子按你填的那一天算。夜里十一点以后过世的，有的地方算第二天；照家里长辈或请的师傅的算法，差一天的把日期改成第二天再排一遍。")}</p>
                    <p>{tidy("七七之后，有的地方每十天再「做旬」一次，做四次，到第一百天做百日；多数地方只做七。现在也有人家把四十九天缩成二十四天：头七、七七各七天，中间五次每两天一次。")}</p>
                    <p>{tidy("周年、三周年按农历过世那天算，满一年、满三年。过世在闰月的，按同名的平月；那个月没有这一天的，取月底。古礼的「大祥」和有的地方的「做三年」是满两年那天，早一年。")}</p>
                    <p>{tidy(`做七那天碰上农历初七、十七、廿七，有的地方叫「撞七」。这是民间的说法，书上没有，各地讲究还相反，照家里长辈的做法。${((z) => (z.length ? `这次${z.map((x) => `${x.label}（${lunar(x.date).replace(/^农历/, '')}）`).join('、')}是这样的日子。` : '这次一个也没碰上。'))(calc.now!.zhuangQi(res))}`)}</p>
                    <p>{tidy("哪一次最要紧、由谁来办，各地也不同。拿不准的照家乡习惯，问问家里长辈。")}</p>
                  </More>
                </>
              );
            })()}
          </>
        )}
      </div>
    </div>
  );
}
