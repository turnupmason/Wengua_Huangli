/**
 * 推算「眼跳耳鸣占」：选征兆和时辰（默认此刻），列《玉匣记》那一句；《臞仙肘后神枢》有同一征兆的并列。逻辑在 domain/zhanyan.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { SIGNS, dayRow, signLabel, zhanyan, type Zhan } from '../../../domain/zhanyan';
import { Bad, Explain, Form, Live, Spend, ZHI_HOUR, nowParts, useBad, useDraft, useReplay, useReveal, useSaved } from '../toolKit';

type F = { sign: string; zhi: string };
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const zhiNow = () => ZHI[Math.floor((Number(nowParts().time.slice(0, 2)) + 1) / 2) % 12];

export default function ZhanyanTool() {
  const [form, setForm] = useDraft<F>('zhanyan', useSaved<F>() ?? { sign: '', zhi: zhiNow() });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Zhan | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  const run = () => {
    if (!form.sign) {
      setRes(null);
      return fail('sign', '先选遇到了什么，再点「看看」。');
    }
    ok();
    setRan(form);
    setRes(zhanyan(form.sign, form.zhi));
  };
  useReplay(run);
  return (
    <div className="dj-tool">
      <Form
        title="遇到了什么"
        runLabel="看看"
        onRun={run}
        stale={!!ran && JSON.stringify(ran) !== JSON.stringify(form)}
        lead="眼皮跳、耳朵发烫、打喷嚏、喜鹊叫……选遇到的事和时辰，看古书怎么说。"
        note="《玉匣记》按十二个时辰各说一句；《臞仙肘后神枢》有同样说法的，一并列出。"
      >
        <Bad at={at('sign')}><label>遇到的事
          <select value={form.sign} onChange={(e) => setForm({ ...form, sign: e.target.value })}>
            {!form.sign && <option value="">请选择</option>}
            {SIGNS.map((s) => <option key={s.key} value={s.key}>{signLabel(s.key)}</option>)}
          </select>
        </label></Bad>
        <label>什么时辰
          <select value={form.zhi} onChange={(e) => setForm({ ...form, zhi: e.target.value })}>
            {[...ZHI].map((z) => <option key={z} value={z}>{z}时（{ZHI_HOUR[z]}）</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? '书上的说法已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (
          <>
            <Spend key={JSON.stringify(ran)} input={ran} />
            <p className="dj-lead">{tidy(`${res.zhi}时（${ZHI_HOUR[res.zhi]}）${signLabel(res.key)}。`)}</p>
            <h3 className="dj-h">《玉匣记》怎么说</h3>
            {res.lr ? (
              <ul className="dj-list">
                {res.lr.map(([who, say]) => <li key={who}>{tidy(`${who}：${say}。`)}</li>)}
              </ul>
            ) : (
              <p className="dj-lead">{tidy(res.yxj)}</p>
            )}
            {res.key === '鹊噪' && (
              <p className="dj-lead">{tidy('《玉匣记》又说：鸦鹊对着自己叫、叫声和平常不同的才算数；听到不好的叫声，默念「乾元亨利贞」，叩齿三通，可转凶为吉。')}</p>
            )}
            <h3 className="dj-h">《臞仙肘后神枢》怎么说</h3>
            {res.yaming !== undefined ? (
              res.yaming ? (
                <>
                  <p className="dj-lead">{tidy(`书中鸦鹊同占，要看从哪一方飞来叫。${res.yaming.col}时：`)}</p>
                  <div className="dj-table is-short1">
                    <table>
                      <caption className="sr">{res.yaming.col}时鸦鹊从各方来叫所主</caption>
                      <thead><tr><th>从哪方来</th><th>书上说</th></tr></thead>
                      <tbody>{res.yaming.rows.map(([f, s]) => <tr key={f}><td>{f}</td><td>{tidy(s)}</td></tr>)}</tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="dj-lead">书中占鸦鹊只列白天寅时到酉时，夜里不占。</p>
              )
            ) : res.quxian.length ? (
              <ul className="dj-list">
                {res.quxian.map(([book, plain]) => <li key={book}>{tidy(plain)}<small className="dj-by">（原文：{book}）</small></li>)}
              </ul>
            ) : (
              <p className="dj-lead">这部书没有说到这一项。</p>
            )}
            <Explain title={`${res.key}十二个时辰的说法`} fold>
              <div className="dj-table is-short1">
                <table>
                  <caption className="sr">《玉匣记》{res.key}十二时辰</caption>
                  <thead><tr><th>时辰</th><th>《玉匣记》</th></tr></thead>
                  <tbody>{dayRow(res.key).map(([z, s]) => <tr key={z} aria-current={z === res.zhi ? 'true' : undefined}><td>{z === res.zhi ? <b>{z}时</b> : `${z}时`}</td><td>{tidy(s)}</td></tr>)}</tbody>
                </table>
              </div>
            </Explain>
            <p className="pro-why">{tidy(res.heavy || res.yaming ? '书上有的话说得重，那是旧时的说法，听听就好，不必放在心上。' : '这些是旧时的说法，图个吉利，听听就好。')}</p>
          </>
        )}
      </div>
    </div>
  );
}
