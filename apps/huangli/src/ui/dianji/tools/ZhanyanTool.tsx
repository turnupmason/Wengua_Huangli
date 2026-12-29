/**
 * 推算「眼跳耳鸣占」：选征兆和时辰（默认此刻），一句白话结论；《玉匣记》十二时辰原句、《臞仙肘后神枢》的说法收起。逻辑在 domain/zhanyan.ts。
 */
import { useState } from 'react';
import { tidy } from '../../tidy';
import { SIGNS, calmOf, dayRow, keptNote, signLabel, toneOf, zhanyan, type Zhan } from '../../../domain/zhanyan';
import { Answer, More, Todo, phrases, type Tone } from '../answer';
import { PERIOD } from '../../../domain/hourSay';
import { Bad, Form, Live, ShareBar, Spend, phoneNow, useBad, useDraft, useReplay, useReveal, useSaved, useUsedBooks, ZHI_HOUR } from '../toolKit';

type F = { sign: string; zhi: string };
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const zhiNow = () => ZHI[Math.floor((Number(phoneNow().time.slice(0, 2)) /* 跳的时候看的是手机上的钟（第十一轮 r12-3） */ + 1) / 2) % 12];
const VERDICT: Record<Tone, string> = { ji: '算好兆头', xiong: '算要留点神的', ping: '不算好也不算坏' };
const BODY = ['眼跳', '耳鸣', '耳热', '面热', '肉颤', '心惊'];

export default function ZhanyanTool() {
  const [form, setForm] = useDraft<F>('zhanyan', useSaved<F>() ?? { sign: '', zhi: zhiNow() }, '', undefined, { zhi: zhiNow() });
  const [ran, setRan] = useState<F | null>(null);
  const [res, setRes] = useState<Zhan | null>(null);
  const { fail, ok, at } = useBad();
  const box = useReveal(res);
  useUsedBooks(...(res && !res.quxian.length && res.yaming === undefined ? ['《玉匣记》'] : []));
  const run = () => {
    if (!form.sign) {
      setRes(null);
      return fail('sign', '先选遇到了什么。');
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
        sum={res && ran && `${signLabel(ran.sign)}，${ran.zhi}时（${ZHI_HOUR[ran.zhi]}）`}
      >
        <Bad at={at('sign')}><label>遇到的事
          <select value={form.sign} onChange={(e) => setForm({ ...form, sign: e.target.value })}>
            {!form.sign && <option value="">请选择</option>}
            {SIGNS.map((s) => <option key={s.key} value={s.key}>{signLabel(s.key)}</option>)}
          </select>
        </label></Bad>
        <label>什么时候（时辰）
          <select value={form.zhi} onChange={(e) => setForm({ ...form, zhi: e.target.value })}>
            {[...ZHI].map((z) => <option key={z} value={z}>{PERIOD[z]}</option>)}
          </select>
        </label>
      </Form>
      <Live say={res ? '老话的说法已列出' : ''} />
      <div ref={box} tabIndex={-1} className="dj-result">
        {res && ran && (() => {
          const s = SIGNS.find((x) => x.key === res.key)!;
          const name = s.plain || res.key;
          const sides = res.lr?.map(([who, t]) => ({ who, say: calmOf(t), tone: toneOf(t) }));
          const tone: Tone = sides ? (sides[0].tone === sides[1].tone ? sides[0].tone : 'ping') : toneOf(res.yxj);
          // 第十轮 p25-5：大字直接写老话，不写「是平常事」（和下面「会有女子来、婚姻事」对不上，有趣的埋了）
          const head = sides ? sides.map((x) => `${x.who}：${x.say}`).join('；') : `${name}：${calmOf(res.yxj)}`;
          const kept = keptNote(res.yxj); // 分左右的几样里没有这种句子
          const verdict = !sides ? VERDICT[tone] : sides[0].tone === sides[1].tone ? `左右都${VERDICT[tone]}` : `${sides[0].who}${VERDICT[sides[0].tone]}，${sides[1].who}${VERDICT[sides[1].tone]}`;
          return (
            <>
              <Spend key={JSON.stringify(ran)} input={ran} />
              <Answer
                tone={tone}
                // 设计复审 g5-48：原「什么时候」一行只是重复输入，改作一句白话说这是按哪个时辰的说法
                say={`《玉匣记》按${res.zhi}时说的，换个时辰就不同。听听就好。`}
                head={head}
              />
              <Todo
                items={[
                  // 火苗乱窜先顾安全，排第一
                  ...(res.key === '火逸' ? ['先看看火：灶火、蜡烛乱窜多是风大或柴、油、灯芯的缘故，把火调小、周围别放易燃的东西。'] : []),
                  tone === 'ji' ? '开开心心过这一天。' : tone === 'xiong' ? '说话和气些、出门小心些。' : '照平常过就好。',
                  ...(res.key === '鹊噪' && tone !== 'ji' ? ['听到不顺耳的喜鹊叫，老办法是心里默念「乾元亨利贞」、上下牙轻叩三下。'] : []),
                  ...(BODY.includes(res.key) ? ['身上这些感觉多半是累了、睡得少，早点休息；老是不停或不舒服，去看医生。'] : []),
                ]}
              />
              <ShareBar tool="眼跳耳鸣占" path="zhanyan" big={head} lines={[`${PERIOD[res.zhi]}，${verdict}`, '老话听听就好']} />
              <More title="十二个时辰的原话">
                <div className="dj-table is-short1 is-time">
                  <table>
                    <caption className="sr">《玉匣记》{res.key}十二时辰</caption>
                    <thead><tr><th>时辰</th><th>{tidy('《玉匣记》')}</th></tr></thead>
                    <tbody>{dayRow(res.key).map(([z, t]) => <tr key={z} aria-current={z === res.zhi ? 'true' : undefined}><td>{z === res.zhi ? <b>{z}时</b> : `${z}时`}<span className="dj-cell-src">{/（(.+)，/.exec(PERIOD[z])?.[1] /* 时辰、钟点分两行，右边的原话才放得宽 */}</span></td><td>{phrases(t.replace('．', '，'))}</td></tr>)}</tbody>
                  </table>
                </div>
                <p>{tidy('书上的「主」是「预示」的意思，如「主有客至」是说会有客人来。')}</p>
                {kept && <p>{tidy(`${kept}。`)}</p>}
                {res.quxian.length === 0 && res.yaming === undefined && <p>{tidy(`另一部《臞仙肘后神枢》里，没有「${name}」的占法。`)}</p>}
                {/火逸|衣留/.test(res.key) && <p>{tidy(`「${res.key}」书里只有名字，没解释；说成${signLabel(res.key)}，是民间通行的说法。`)}</p>}
                {/眼/.test(name) && <p>{tidy('俗话「左眼跳财，右眼跳灾」是另一种说法，不分时辰。')}</p>}
              </More>
              {(res.quxian.length > 0 || res.yaming !== undefined) && (
                <More title="另一部古书怎么说">
                  {res.yaming !== undefined ? (
                    res.yaming ? (
                      <>
                        <p>{tidy(`《臞仙肘后神枢》乌鸦、喜鹊一起占，要看从哪一方飞来叫。${res.yaming.col}时：`)}</p>
                        <div className="dj-table is-short1">
                          <table>
                            <caption className="sr">{res.yaming.col}时鸦鹊从各方来叫所主</caption>
                            <thead><tr><th>从哪方来</th><th>书上说</th></tr></thead>
                            <tbody>{res.yaming.rows.map(([f, t]) => <tr key={f}><td>{tidy(f)}</td><td>{phrases(t.replace('．', '，'))}</td></tr>)}</tbody>
                          </table>
                        </div>
                      </>
                    ) : (
                      <p>{tidy('《臞仙肘后神枢》只看白天（早上 3 点到晚上 7 点）喜鹊、乌鸦从哪一方来叫。')}</p>
                    )
                  ) : (
                    <ul className="dj-list">
                      {res.quxian.map(([book, plain]) => <li key={book}>{tidy(`《臞仙肘后神枢》：${plain}`)}<small className="dj-by">{tidy(["（原文：", book, "）"])}</small></li>)}
                    </ul>
                  )}
                  {res.key === '鹊噪' && <p>{tidy('《玉匣记》又说：喜鹊、乌鸦对着自己叫、叫声和平常不同的才算数。')}</p>}
                </More>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
