/**
 * 推算「小儿关煞」：按孩子出生年月日时，看《鳌头通书》《臞仙肘后神枢》两书的关煞。结果先平静地说按书犯几个关（短标签），
 * 两书全表、书里的原话、看不清的地方都收在「展开」里。逻辑在 domain/guansha.ts。
 * 只列书名、书里的旧俗禁忌与化解原话；各关「主」什么不列（多吓人、又涉疾病）。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { ANIMALS, Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';
import { Answer, Basis, More, Tag, Todo } from '../answer';
import { normTime, useJia } from '../../../services/jia';
import { ZHI } from '../../../domain/ganzhi';
import { bzOf, guansha, type Bz, type Hit } from '../../../domain/guansha';

type F = { date: string; time: string; name: string };
type Res = { bz: Bz; rows: ReturnType<typeof guansha> };
const BOOK = { a: '《鳌头通书》', q: '《臞仙肘后神枢》' } as const;
const hours = (z: string) => [...z].map((c) => `${c}时（${ZHI_HOUR[c]}）`).join('、');
const short = (label: string) => label.replace(/（.*）$/, '');

function cell(h: Hit | undefined) {
  if (!h) return '书中没有';
  if (h.hit === true) return '犯';
  if (h.hit === false) return '不犯';
  if (h.zhis === '') return '查不到';
  if (h.zhis === undefined) return h.say?.startsWith('要知道') ? '要填出生时刻' : '没有代算';
  return `生在${[...h.zhis].join('、')}时才算`;
}
function why(h: Hit, book: string) {
  const base = h.say ?? (h.on === '日' ? `生日逢${[...h.zhis!].join('、')}日。` : `生时逢${hours(h.zhis!)}。`);
  return `${book}「${h.label}」：${base}${h.fix ? `书里说：${h.fix}` : ''}${h.doubt ? `（${h.doubt}）` : ''}`;
}

export default function GuanshaTool() {
  const [jia] = useJia();
  const [now] = useState(nowParts);
  const kids = (jia.kids ?? []).filter((k) => k.birth && k.birth <= now.date);
  const k0 = kids[kids.length - 1];
  const [form, setForm] = useDraft<F>('guansha', useSaved<F>() ?? { date: k0?.birth ?? '', time: k0?.time ?? '', name: k0?.name ?? '' }, jia.name);
  const set = (p: Partial<F>) => setForm({ ...form, ...p });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || form.date < '1901-01-01' || form.date > '2099-12-31') {
      setRes(null);
      return fail('date', form.date ? `出生日期请选 ${RANGE_SAY}。` : '请先填孩子的出生日期。');
    }
    ok();
    setRan(form);
    const bz = bzOf(form.date, okTime(form.time) ? normTime(form.time) : undefined);
    setRes({ bz, rows: guansha(bz) });
  };
  useReplay(run);
  const hits = res?.rows.filter((r) => r.a?.hit || r.q?.hit) ?? [];
  const both = hits.filter((r) => r.a?.hit && r.q?.hit).length;
  const who = ran?.name || '孩子';
  // 犯到的关里书上说的旧俗做法（只取「旧俗……」这种照着做的；「日干健旺」之类算命话留在展开里），同一句只说一次
  const fixes = [...new Map(hits.flatMap((r) => [r.a, r.q]).filter((h): h is Hit => !!h?.hit && !!h.fix?.startsWith('旧俗')).map((h) => [h.fix!, `${short(h.label)}：${h.fix!.slice(2).replace(/。$/, '')}`])).values()];
  return (
    <div className="dj-tool">
      <Form
        title="小儿关煞"
        runLabel="查关煞"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="填孩子的出生日期和时刻，看两部旧通书里说的「小儿关煞」。"
        note="这些都是旧时民俗的说法，和孩子的健康、将来没有关系。"
      >
        {kids.length > 0 && (
          <p className="alm-place-pick pro-wide">
            哪个孩子：
            {kids.map((k) => <button key={k.name + k.birth} type="button" aria-pressed={form.date === k.birth && form.name === k.name} onClick={() => set({ date: k.birth, time: k.time ?? '', name: k.name })}>{k.name}</button>)}
          </p>
        )}
        <Bad at={at('date')}><label>出生日期（公历）<input type="date" value={form.date} min="1901-01-01" max={now.date} onChange={(e) => set({ date: e.target.value, name: '' })} /><ZhDate value={form.date} /></label></Bad>
        <label>出生时刻（可空）<input type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <BadTime t={form.time} />
      </Form>
      <Live say={res ? `按两部书，犯 ${hits.length} 个关` : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <Answer
              tone="ping"
              head={hits.length ? `按两部老书，${who}犯 ${hits.length} 个关` : res.bz.tZhi ? `按两部老书，${who}没有犯到的关` : `不看时辰的几个关，${who}都没犯`}
              say={tidy('关煞是旧时给小孩看的民俗说法，书上说过了童年就不再论。它不关乎孩子的健康和前途，了解一下就好。')}
              rows={[
                ['犯到的', hits.length ? <>{hits.map((r) => <span key={r.key}><Tag tone="ping">{short((r.a?.hit ? r.a : r.q)!.label)}</Tag>{' '}</span>)}<small>{both === hits.length ? (hits.length === 1 ? '两部书都这样排' : '都是两部书都这样排') : both ? `其中 ${both} 个两部书都这样排` : hits.length === 1 ? '只有一部书这样排' : '各只有一部书这样排'}</small></> : '没有'],
                ['书里的老讲究', fixes.length ? <>{tidy(fixes.slice(0, 3).join('；'))}<small>老人家讲究的话，可以照着做；不做也无妨</small></> : <>书里没有要特别做的<small>照常带孩子就好</small></>],
                ['出生时刻', res.bz.tZhi ? <>{`${res.bz.tZhi}时（${ZHI_HOUR[res.bz.tZhi]}）`}<small>大多数关看生在哪个时辰</small></> : <>没填<small>大多数关看生在哪个时辰，填上才看得全</small></>],
              ]}
            />
            <Todo
              items={[
                '不用担心：这些只是旧俗，书上说过了童年就不论。孩子身体上的事，听医生的。',
                '家里老人问起「犯了什么关」，可以把上面的结果给他们看，求个心安。',
              ]}
            />
            <More title="犯到的关，书里原话怎么说">
              <p>{tidy(`${who}按节气算：${res.bz.yGan}${res.bz.yZhi}年（属${ANIMALS[ZHI.indexOf(res.bz.yZhi)]}），${res.bz.mZhi}月（按节气分的月），${res.bz.dGan}${res.bz.dZhi}日${res.bz.tZhi ? `，${res.bz.tZhi}时` : '，没填时刻'}。关煞就是按这几样查书上的表。`)}</p>
              {hits.length ? (
                <ul className="dj-list">
                  {hits.map((r) => <li key={r.key}>{tidy([r.a?.hit && why(r.a, BOOK.a), r.q?.hit && why(r.q, BOOK.q)].filter(Boolean).join(' '))}</li>)}
                </ul>
              ) : (
                <p>{tidy(res.bz.tZhi ? '两书都没有犯到的关。' : '不看时辰的几项都没犯；填上出生时刻能看得全。')}</p>
              )}
              {res.rows.filter((r) => r.a && r.a.hit === null && r.a.zhis === undefined && r.a.fix).map((r) => <p key={r.key}>{tidy(`${BOOK.a}「${r.a!.label}」：${r.a!.say}书里说：${r.a!.fix}`)}</p>)}
              <p>{tidy('各关书上说的后果，这里一概不列。')}</p>
            </More>
            <More title="两部书全部的关（对照表）">
              <p>{tidy(res.bz.tZhi ? '同一个关，两书的排法有的相同、有的不同，并排列出。「犯」是孩子的生辰正落在书上那一格。' : '没填出生时刻：大多数关看生时，表里写出生在哪几个时辰才算。')}</p>
              <div className="dj-table">
                <table>
                  <thead><tr><th>关</th><th>{BOOK.a}</th><th>{BOOK.q}</th></tr></thead>
                  <tbody>
                    {res.rows.map((r) => <tr key={r.key}><td>{(r.a ?? r.q)!.label}</td><td>{cell(r.a)}</td><td>{cell(r.q)}</td></tr>)}
                  </tbody>
                </table>
              </div>
              <p>{tidy('「查不到」是原书那一格没刻上；「没有代算」是原书数法里有字看不清，不替你推算。')}</p>
            </More>
            <More title="原书看不清、没有列出的地方">
              {res.rows.flatMap((r) => [r.a, r.q]).filter((h) => h?.zhis === '' && h.doubt).map((h) => <p key={h!.label}>{tidy(`「${h!.label}」：${h!.doubt}`)}</p>)}
              <p>{tidy('《鳌头通书》另有夜啼关的第一种排法（原书看不清，书里也说后一种有验）、直难关（只说怎么数、没说落到哪里算犯），这里没列。')}</p>
              <p>{tidy('这些说法流传在旧通书里，各地讲究也不一样，现在多半只当作老人家的心意。')}</p>
            </More>
            <Basis>{tidy('出处：《鳌头通书》《臞仙肘后神枢》。都是旧时民俗，仅作文化参考；孩子身体上的事请听医生的。')}</Basis>
          </>
        )}
      </div>
    </div>
  );
}
