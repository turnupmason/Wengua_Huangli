/**
 * 推算「哪年哪月动工」：房子坐向（可加当家人生日）三年里逐年、逐月书上对动工起房怎么说。推算在服务器（server/donggong.ts，与选日子竖造同一套判定），
 * 会员走会员接口，免费试 1 次走试用接口。具体哪一天仍到「选日子 → 修造起房」挑。
 */
import { useContext, useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { SHAN_RING, menXiang } from '../../../domain/almanacShared';
import { ZHI } from '../../../domain/ganzhi';
import { leadBirth, useJia, usePlace, yearGz } from '../../../services/jia';
import { AlmanacLocked, fetchDonggong } from '../../../services/api';
import type { DgMonth, DgPart, DonggongAnswer } from '../../../../server/donggong';
import { ANIMALS, Bad, CHAO_HINT, Hint, JIAN_HINT, Form, Live, Spend, TrialCtx, nowParts, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';

const ZX_OPTIONS = SHAN_RING.map((_, i) => SHAN_RING[(i + 12) % 24]);
/** 四维山的两个兼向（同 src/domain/pro.ts SHAN_JIAN）。 */
const SHAN_JIAN: Record<string, string[]> = { 艮: ['兼丑未', '兼寅申'], 巽: ['兼辰戌', '兼巳亥'], 坤: ['兼未丑', '兼申寅'], 乾: ['兼戌辰', '兼亥巳'] };
const MON = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const GONG_FANG: Record<string, string> = { 坎: '正北', 坤: '西南', 震: '正东', 巽: '东南', 乾: '西北', 兑: '正西', 艮: '东北', 离: '正南' };
const md = (d: string) => `${Number(d.slice(5, 7))}月${Number(d.slice(8))}日`;
const VERDICT_SAY: Record<DgMonth['verdict'], string> = { 书上看好: '没有整月的忌，又有吉星到：', 平: '', 不宜: '这个月这个朝向不宜动工：' };
/** 吉项的短说法：「本月（丙午入中宫顺飞）丁丑到向首午（真贵人）：……」→「本月本命真贵人到向首午」。 */
const shortGood = (g: string) => (/^(今年|本月)（/.test(g) ? g.replace(/^(今年|本月)（[^）]*）..到(.+?)（(.+?)）.*$/, '$1本命$3到$2') : g.replace(/（.*$/, ''));
type F = { shan: string; place: string; jian: string; birth: string; year: string };

function Items({ title, list }: { title: string; list: string[] }) {
  if (!list.length) return null;
  return (
    <>
      <p className="dj-lead">{title}</p>
      <ul className="dj-list">{list.map((x) => <li key={x}>{tidy(x)}</li>)}</ul>
    </>
  );
}
function PartDetail({ p, yongji }: { p: DgPart; yongji?: string | null }) {
  return (
    <>
      <Items title="不宜（选日子里这段时间每一天动工都不选）：" list={p.bad} />
      <Items title="稍有不利（选日子里每一天降一等）：" list={p.minor} />
      <Items title="书上说好的：" list={p.good} />
      <Items title="书上要留意的（不改选日子的等级）：" list={p.caution} />
      <Items title="只提醒：" list={p.notes} />
      {yongji !== undefined && <p className="dj-lead">{tidy(yongji === null ? '《永吉通书》卷八这个月的竖造日子空着没列。' : /^无/.test(yongji) ? '《永吉通书》卷八说这个月这个坐向竖造没有吉日。' : /犯|冲/.test(yongji) ? `《永吉通书》卷八这个月这一格写「${yongji}」，不列竖造日子；和上面的说法不一样时，两说并列，请师傅定。` : `《永吉通书》卷八这个月列的竖造日子：${yongji.split(/\s+/).join('、')}（日子好坏仍以选日子为准）。`)}</p>}
    </>
  );
}

export default function DonggongTool() {
  const [now] = useState(nowParts);
  const [jia] = useJia();
  const [sel] = usePlace(jia);
  const places = [{ name: '家', shan: jia.shan ?? '' }, ...(jia.places ?? [])].filter((p) => p.shan);
  const start = places.find((p) => p.name === (sel || '家')) ?? (places.length === 1 ? places[0] : undefined);
  const blank: F = { shan: start?.shan ?? '', place: start?.name ?? '', jian: '', birth: leadBirth(jia) ?? '', year: now.date.slice(0, 4) };
  const [form, setForm] = useDraft<F>('donggong', useSaved<F>() ?? blank, JSON.stringify([jia.name, start, blank.birth]));
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const trial = useContext(TrialCtx);
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<DonggongAnswer | 'net' | 'locked' | null>(null);
  const [busy, setBusy] = useState(false);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const gz = form.birth ? yearGz(form.birth) : undefined;
  const run = async () => {
    const y = Number(form.year);
    const why: [string, string] | null = !form.shan ? ['shan', '先选房子大门朝向，再点「看年月」。']
      : form.birth && (form.birth < '1901-01-01' || form.birth > now.date || !yearGz(form.birth)) ? ['birth', '当家人的生日请填 1901 年到今天之间的日子，或者空着。']
      : !Number.isInteger(y) || y < 1902 || y > 2096 ? ['year', '从哪一年看起：请填 1902 到 2096 之间的年份。']
      : null;
    if (why) {
      setRes(null);
      return fail(...why);
    }
    ok();
    setBusy(true);
    setRes(null);
    setRan(form);
    try {
      const g = form.birth ? yearGz(form.birth) : undefined;
      setRes(await fetchDonggong({ shan: form.shan, ...(form.jian ? { jian: form.jian } : {}), ...(g ? { gz: g } : {}), year: y }, !!trial));
    } catch (e) {
      setRes(e instanceof AlmanacLocked ? 'locked' : 'net');
    } finally {
      setBusy(false);
    }
  };
  useReplay(run);
  const dir = (s: string) => `大门朝${menXiang(s).dir}`;
  const a = res && typeof res === 'object' ? res : null;
  const today = nowParts().date;
  const monthName = (m: DgMonth) => `${MON[m.monthNo - 1]}${m.part ? `（${m.part}）` : ''}`;
  const shortWhy = (m: DgMonth, y: DgPart) =>
    m.verdict === '不宜' ? (m.bad.length ? m.bad : y.bad).map((x) => x.replace(/^房子坐向（.山）/, '')).join('；')
      : m.verdict === '书上看好' ? [...m.good, ...y.good].map(shortGood).join('；')
        : [...m.minor, ...y.minor].length ? `稍有不利：${[...m.minor, ...y.minor].map((x) => x.replace(/^房子坐向（.山）/, '')).join('；')}`
          : m.good.length || y.good.length ? `有吉星到（${[...m.good, ...y.good].map(shortGood).join('；')}），也有要留意的（${[...m.caution, ...y.caution].map((x) => x.replace(/（.*$/, '').replace(/^《永吉通书》月家凶星：/, '')).join('；')}）`
            : '没有整月的大忌，也没有特别的吉星';
  return (
    <div className="dj-tool">
      <Form
        title="哪年哪月动工"
        runLabel="看年月"
        onRun={run}
        busy={busy}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="选房子大门朝向（四个斜角朝向再选兼向），填当家人的生日（可空），看从这一年起三年里，哪年哪月书上说可以动工起房、哪些月份不宜。"
        note="完整生日留在本机，查询时只提交朝向、兼向、起始年和出生年的干支。"
      >
        {places.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪一处：
            {places.map((p) => <button key={p.name} type="button" aria-pressed={form.place === p.name} onClick={() => set({ shan: p.shan, place: p.name, jian: '' })}>{p.name}</button>)}
          </p>
        )}
        <Bad at={at('shan')}><label>房子大门朝向<Hint>{CHAO_HINT}</Hint>
          <select value={form.shan} onChange={(e) => set({ shan: e.target.value, place: places.find((p) => p.name === form.place)?.shan === e.target.value ? form.place : '', jian: '' })}>
            {!form.shan && <option value="">请选择</option>}
            {ZX_OPTIONS.map((s) => <option key={s} value={s}>{dir(s)}（坐{s}山）</option>)}
          </select>
        </label></Bad>
        {SHAN_JIAN[form.shan] && (
          <label>门有没有偏一点（兼向，可空）<Hint>{JIAN_HINT}</Hint>
            <select value={form.jian} onChange={(e) => set({ jian: e.target.value })}>
              <option value="">不兼，或不知道</option>
              {SHAN_JIAN[form.shan].map((j) => <option key={j} value={j}>坐{form.shan}兼{j[1]}：门往{j[2]}（{menXiang(SHAN_RING[(SHAN_RING.indexOf(j[2]) + 12) % 24]).dir}）偏一点</option>)}
            </select>
          </label>
        )}
        <Bad at={at('birth')}><label>当家人的生日（公历，可空）{gz ? `：属${ANIMALS[ZHI.indexOf(gz[1])]}` : ''}<input type="date" value={form.birth} min="1901-01-01" max={now.date} onChange={(e) => set({ birth: e.target.value })} /><ZhDate value={form.birth} /></label></Bad>
        <Bad at={at('year')}><label>从哪一年看起<input type="number" inputMode="numeric" min={1902} max={2096} value={form.year} onChange={(e) => set({ year: e.target.value })} /></label></Bad>
      </Form>
      <Live say={a ? '三年逐月已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res === 'net' ? <p className="alm-state is-error" role="alert">暂时连不上，稍后再试。</p> : res === 'locked' ? <p className="alm-state is-error" role="alert">这个工具要会员才能用。</p> : a && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${ran.place && ran.place !== '家' ? `${ran.place} · ` : ''}${dir(a.shan)}，坐${a.shan}山（${GONG_FANG[a.gong]}，${a.gong}宫）、向${a.xiang}${SHAN_JIAN[a.shan] ? (ran.jian ? `，${ran.jian}` : '，没选兼向') : ''}${a.gz ? `；当家人${a.gz}年生，属${ANIMALS[ZHI.indexOf(a.gz[1])]}` : '；没填当家人生日，不看本命'}。`)}</p>
            <p className="dj-lead">{tidy('「年」「月」都按节气算：一年从立春起，一个月从这个月的节（如惊蛰、清明）起。下面每个月只说这一整月都适用的话；具体哪一天，要到选日子里挑。')}</p>
            <p className="dj-lead"><a className="dj-inline" href={`#/pick?e=xiuzao&m=${today.slice(0, 7)}`}>去「选日子 → 修造起房」挑具体哪天 ›</a></p>
            {a.years.map((y) => {
              const ms = y.months.filter((m) => m.to >= today);
              const yearSay = y.bad.length ? `这一年这个朝向书上说不宜动工：${y.bad.map((x) => x.replace(/^房子坐向（.山）今年逢/, '')).join('；')}。` : y.minor.length ? `这一年这个朝向稍有不利：${y.minor.map((x) => x.replace(/^房子坐向（.山）今年逢/, '')).join('；')}；书上说可以化解，选日子里只降一等。` : '这一年这个朝向没有整年的大忌，看下面各月。';
              return (
                <section key={y.yearGz}>
                  <h3 className="dj-h">{tidy(`${y.from.slice(0, 4)} 年（${y.yearGz}年，${md(y.from)}立春起）`)}</h3>
                  <p className="dj-lead">{tidy(yearSay)}</p>
                  <p className="dj-lead">{tidy(`《永吉通书》卷八坐${a.shan}山这一年：${y.yongji.grade ? `「${y.yongji.grade}」` : '书上没标利不利'}${y.yongji.sha.length ? `，列了${y.yongji.sha.join('、')}` : ''}。`)}</p>
                  {(y.good.length + y.caution.length + y.notes.length > 0) && (
                    <details className="alm-more"><summary>这一年整年都有的几条</summary><PartDetail p={{ ...y, bad: [], minor: [] }} /></details>
                  )}
                  {ms.length < y.months.length && <p className="dj-lead">已过去的月份不列。</p>}
                  <ul className="dj-list">
                    {ms.map((m) => (
                      <li key={m.from}>
                        <strong>{tidy(`${monthName(m)}（${md(m.from)}–${md(m.to)}）：${m.verdict}`)}</strong>
                        <br />
                        {tidy(`${VERDICT_SAY[m.verdict]}${shortWhy(m, y)}。`)}
                        <details className="alm-more"><summary>细看这个月</summary><PartDetail p={m} yongji={m.yongji} /></details>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            {a.noGua && <p className="pro-why">{tidy(`《永吉通书》卷八各卦都有一张月家吉凶星表，唯独没有震卦（甲、卯、乙三山），所以坐${a.shan}山不列那一张表的吉星、凶星。`)}</p>}
            <p className="pro-why">{tidy('各书说法不全一样：月家三煞《协纪辨方书》说不选，《永吉通书》一说只有年家才有；年克山家、阴府太岁有的书说可以化解。这里「不宜」「稍有不利」都照选日子的判定；尊星、帝星《协纪辨方书》认为没有道理，只照录《永吉通书》。动工前请以当地先生实地看的为准。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
