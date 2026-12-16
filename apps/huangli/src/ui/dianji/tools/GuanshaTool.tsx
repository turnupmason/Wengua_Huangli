/**
 * 推算「小儿关煞」：按孩子出生年月日时，并排列《鳌头通书》《臞仙肘后神枢》两书的关煞。逻辑在 domain/guansha.ts。
 * 只列书名、书里的旧俗禁忌与化解原话；各关「主」什么不列（多吓人、又涉疾病）。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { ZhDate } from '../../JiaCard';
import { ANIMALS, Bad, BadTime, Form, Live, Spend, ZHI_HOUR, nowParts, okTime, useBad, useDraft, useReplay, useReveal, useSaved, RANGE_SAY } from '../toolKit';
import { normTime, useJia } from '../../../services/jia';
import { ZHI } from '../../../domain/ganzhi';
import { bzOf, guansha, type Bz, type Hit } from '../../../domain/guansha';

type F = { date: string; time: string; name: string };
type Res = { bz: Bz; rows: ReturnType<typeof guansha> };
const BOOK = { a: '《鳌头通书》', q: '《臞仙肘后神枢》' } as const;
const hours = (z: string) => [...z].map((c) => `${c}时（${ZHI_HOUR[c]}）`).join('、');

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
  const who = ran?.name || '孩子';
  return (
    <div className="dj-tool">
      <Form
        title="小儿关煞"
        runLabel="查关煞"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="填孩子的出生日期和时刻，看两部旧通书说的「小儿关煞」犯不犯，书里有什么旧俗讲究。"
        note="这些都是旧时民俗的说法，书上说过了童年就不论，和孩子的健康、将来没有关系。"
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
      <Live say={res ? '两书的关煞已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy('先说一句：关煞是旧时给小孩看的民俗说法，书上说过了童年（「出童限」）就不再论，有的只论满月、百日；它不关乎孩子的健康和前途，看看了解旧俗就好。')}</p>
            <p className="dj-lead">{tidy(`${who}按节气算：${res.bz.yGan}${res.bz.yZhi}年（属${ANIMALS[ZHI.indexOf(res.bz.yZhi)]}），${res.bz.mZhi}月（按节气分的月），${res.bz.dGan}${res.bz.dZhi}日${res.bz.tZhi ? `，${res.bz.tZhi}时（${ZHI_HOUR[res.bz.tZhi]}）` : '，没填时刻'}。`)}</p>
            <h3 className="dj-h">两书对照</h3>
            <p className="dj-lead">{tidy(res.bz.tZhi ? '同一个关，两书的排法有的相同、有的不同，并排列出。' : '没填出生时刻：大多数关看生时，下表写出生在哪几个时辰才算。')}</p>
            <div className="dj-table">
              <table>
                <thead><tr><th>关</th><th>{BOOK.a}</th><th>{BOOK.q}</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => <tr key={r.key}><td>{(r.a ?? r.q)!.label}</td><td>{cell(r.a)}</td><td>{cell(r.q)}</td></tr>)}
                </tbody>
              </table>
            </div>
            <h3 className="dj-h">书里怎么说</h3>
            {hits.length ? (
              <ul className="dj-list">
                {hits.map((r) => <li key={r.key}>{tidy([r.a?.hit && why(r.a, BOOK.a), r.q?.hit && why(r.q, BOOK.q)].filter(Boolean).join(' '))}</li>)}
              </ul>
            ) : (
              <p className="dj-lead">{tidy(res.bz.tZhi ? '两书都没有犯到的关。' : '不看时辰的几项都没犯；填上出生时刻能看得全。')}</p>
            )}
            {res.rows.filter((r) => r.a && r.a.hit === null && r.a.zhis === undefined && r.a.fix).map((r) => <p key={r.key} className="dj-lead">{tidy(`${BOOK.a}「${r.a!.label}」：${r.a!.say}书里说：${r.a!.fix}`)}</p>)}
            {res.rows.flatMap((r) => [r.a, r.q]).filter((h) => h?.zhis === '' && h.doubt).map((h) => <p key={h!.label} className="dj-lead">{tidy(`「${h!.label}」：${h!.doubt}`)}</p>)}
            <p className="pro-why">{tidy('《鳌头通书》另有夜啼关的第一种排法（原书看不清，书里也说后一种有验）、直难关（只说怎么数、没说落到哪里算犯），这里没列。各关书上说的后果，这里一概不列。')}</p>
            <p className="pro-why">{tidy('这些说法流传在旧通书里，各地讲究也不一样，现在多半只当作老人家的心意。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
