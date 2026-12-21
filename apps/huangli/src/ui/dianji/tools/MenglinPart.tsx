/**
 * 解梦结果里《梦林玄解》的几块（创始人 2026-12-18：以这部古书为主要依据，先给原文加白话，再列《周公解梦》《解梦大全》）：
 * 梦象条目（原文、白话、书里附的梦例）、梦徵（历代记下来的真梦）、做了不好的梦书里怎么化解（梦禳）、哪些梦可占（梦原）。
 * 匹配与数据见 domain/menglin.ts；这里只管显示。
 */
import { Fragment } from 'react';
import { tidy } from '../../tidy';
import { More, Tag } from '../answer';
import { mlJian, mlPlainCut, mlTag, mlTone, zhunVerdict, type MenglinCheck, type MenglinEntry, type MenglinGande, type MenglinText, type MenglinZheng } from '../../../domain/menglin';

/** 一条梦象：标题、书上的吉凶、白话在前、原文在后（原文用书上的标点），书里附的梦例收起。 */
/** 推算 C1：白话里的校勘话去掉后，原文行注一句（原文字不改）。 */
const CUT_NOTE = '；原文有缺字、存疑字，白话里从略';
function MlItem({ e }: { e: MenglinEntry }) {
  const bh = mlPlainCut(e.bh);
  return (
    <li className={e.jx === '吉' ? 'is-ji' : e.jx === '凶' ? 'is-xiong' : undefined}>
      {/* 设计复审 g4-42：「贞吉　否凶」两句判语原挤在一个标签里，按全角空格拆成两个 */}
      <b>{tidy(mlJian(e.t))}</b> {mlTag(e).split('　').filter(Boolean).map((t, i) => <Fragment key={i}>{i > 0 && ' '}<Tag tone={/凶/.test(t) ? 'xiong' : /吉/.test(t) ? 'ji' : mlTone(e.jx)}>{t}</Tag></Fragment>)}
      <p>{tidy(bh.text)}</p>
      <blockquote className="dj-yuan">
        {(e.y.length ? e.y.map(([, s]) => s) : e.li.map((l) => l.y)).map((s, i) => <p key={i}>{tidy(s)}</p>)}
        <small className="dj-by">{tidy(`《梦林玄解》${e.at}${bh.cut ? CUT_NOTE : ''}`)}</small>
      </blockquote>
      {e.y.length > 0 && e.li.length > 0 && (
        <details className="dj-about">
          <summary>{tidy(`书里附的梦例（${e.li.length} 则）`)}</summary>
          {e.li.map((l, i) => {
            const lb = mlPlainCut(l.bh);
            return (
              <div key={i} className="dj-li">
                {lb.text && <p>{tidy(lb.text)}</p>}
                <p className="dj-yuan">{tidy(l.y)}{lb.cut && <small className="dj-by">{tidy(CUT_NOTE.slice(1))}</small>}</p>
              </div>
            );
          })}
        </details>
      )}
    </li>
  );
}

/** 最贴近的几条，直接摊开。 */
/** loose：没有一条说的情形和梦对得上（第九轮回归 v13-B1），照直说只沾到字。 */
export function MlTop({ hits, loose = false }: { hits: MenglinEntry[]; loose?: boolean }) {
  if (!hits.length) return null;
  return (
    <section className="pro-card dj-ml">
      <h3>{tidy(loose ? '《梦林玄解》没有说到这个情形，只沾到梦里字的几条' : '《梦林玄解》怎么说')}<small>{tidy('明代陈士元、何栋如编，三十四卷')}</small></h3>
      <ul className="dj-cards">{hits.map((e) => <MlItem key={e.id} e={e} />)}</ul>
    </section>
  );
}

export function MlRest({ hits }: { hits: MenglinEntry[] }) {
  if (!hits.length) return null;
  return (
    <More title={`《梦林玄解》另外 ${hits.length} 条`}>
      <ul className="dj-cards">{hits.map((e) => <MlItem key={e.id} e={e} />)}</ul>
    </More>
  );
}

/** 甘德图：同一个梦，按做梦的季节、节气、日干支另有断语（卷二十五、二十六）。 */
export function MlGande({ hits, when }: { hits: MenglinGande[]; when: string }) {
  if (!hits.length) return null;
  return (
    <section className="pro-card dj-ml">
      <h3>{tidy('按做梦的时节')}<small>{tidy(`《梦林玄解》甘德图，${when}`)}</small></h3>
      <p>{tidy('书里另有两卷表，同一个梦按四季、春分秋分夏至冬至、当天的天干地支分别断吉凶。下面是这一天对得上的格子。')}</p>
      <ul className="dj-cards">
        {hits.map((g) => (
          <li key={g.id} className={/吉|利|贵/.test(g.g) && !/不/.test(g.g) ? 'is-ji' : /凶|不/.test(g.g) ? 'is-xiong' : undefined}>
            <b>{tidy(`${g.c}：${g.t.replace(/　/g, '')}`)}</b>
            {g.g && <> <Tag tone={/凶|不/.test(g.g) ? 'xiong' : /吉|利|贵/.test(g.g) ? 'ji' : 'ping'}>{g.g}</Tag></>}
            {g.y && <p>{tidy(g.y)}</p>}
            <small className="dj-by">{tidy(`《梦林玄解》${g.at}`)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 梦徵：书里收的历代真梦，白话一句在前，原文在后。 */
export function MlZheng({ hits }: { hits: MenglinZheng[] }) {
  if (!hits.length) return null;
  return (
    <More title={`古人做过的相似的梦（${hits.length} 则）`}>
      <p>{tidy('《梦林玄解》最后五卷「梦徵」，把史书、笔记里记下的梦和后来的事按类收在一起。')}</p>
      <ul className="dj-cards">
        {hits.map((z) => {
          const zb = mlPlainCut(z.bh);
          return (
            <li key={z.id}>
              <b>{tidy(mlJian(z.t))}</b>{z.ch && !z.ch.includes('□') && <small className="dj-by">{tidy(` ${z.ch}`)}</small>}{/* 书上朝代小注残了一字的（「北□」）不显示，免得像乱码 */}
              <p>{tidy(zb.text)}</p>
              <blockquote className="dj-yuan"><p>{tidy(z.y)}</p>{zb.cut && <small className="dj-by">{tidy(CUT_NOTE.slice(1))}</small>}</blockquote>
            </li>
          );
        })}
      </ul>
    </More>
  );
}

function MlText({ list }: { list: MenglinText[] }) {
  return (
    <>
      {list.map((x) => {
        const xb = mlPlainCut(x.bh);
        return (
          <div key={x.id} className="dj-mltext">
            <h4>{tidy(mlJian(x.t))}</h4>
            <p>{tidy(xb.text)}</p>
            <details className="dj-about">
              <summary>{tidy('看原文')}</summary>
              <blockquote className="dj-yuan">
                {x.y.map(([, s], i) => <p key={i}>{tidy(s)}</p>)}
                <small className="dj-by">{tidy(`《梦林玄解》${x.at}${xb.cut ? CUT_NOTE : ''}`)}</small>
              </blockquote>
            </details>
          </div>
        );
      })}
    </>
  );
}

/** 做了不好的梦：书里「梦禳」两卷的化解法。凶梦时默认展开。 */
export function MlRang({ list, open }: { list: MenglinText[]; open?: boolean }) {
  if (!list.length) return null;
  return (
    <More title="做了不好的梦，书里怎么化解" open={open}>
      <MlText list={list} />
    </More>
  );
}

/** 解梦之前先自查：做梦时的情形勾一勾，书里说「不占」的、身体引起的，就不必再解（2026-12-19 创始人：放在填梦之前，不准直接不用测）。 */
export function MlZhunAsk({ check, on, setOn, stop }: { check: MenglinCheck[]; on: number[]; setOn: (v: number[]) => void; stop: boolean }) {
  if (!check.length) return null;
  const picked = on.map((i) => check[i]);
  const verdict = zhunVerdict(picked);
  return (
    <div className="dj-zhun pro-wide">
      {/* 第九轮回归（ios17-8）：标题并进说明一段，首屏露出第一个勾选 */}
      <p className="dj-zhun-h"><b>先看这个梦要不要解：</b>{tidy('《梦林玄解》说，不是每个梦都要占。做这个梦时有下面哪种情形？可以多选；都没有就不用勾。')}</p>
      <ul className="dj-zhun-q">
        {check.map((c, i) => (
          <li key={i}>
            <label>
              <input type="checkbox" checked={on.includes(i)} onChange={(ev) => setOn(ev.target.checked ? [...on, i] : on.filter((x) => x !== i))} />
              {tidy(c.q)}
            </label>
          </li>
        ))}
      </ul>
      {verdict && (
        <div id="dj-zhun-a" tabIndex={-1} className="dj-zhun-a" aria-live="polite">
          <p><b>{tidy(verdict)}</b></p>
          {stop && <p>{tidy('所以这个梦不用再解了。如果勾错了，取消勾选就能照常解梦。')}</p>}
          {picked.map((c) => (
            <div key={c.q} className="dj-mltext">
              <p>{tidy(c.say)}</p>
              <blockquote className="dj-yuan">
                {c.src.map((s, j) => <p key={j}>{tidy(`「${s.y}」`)}<small className="dj-by">{tidy(`《梦林玄解》${s.at}「${s.t}」`)}</small></p>)}
              </blockquote>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** 结果里只留卷首与「梦原」讲哪些梦可占、哪些不必占的原文（自查在填梦之前）。 */
export function MlZhun({ list }: { list: MenglinText[] }) {
  if (!list.length) return null;
  return (
    <More title="哪些梦准、哪些不必当真：书里的原话">
      <MlText list={list} />
    </More>
  );
}
