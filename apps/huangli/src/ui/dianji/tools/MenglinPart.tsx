/**
 * 解梦结果里《梦林玄解》的几块（创始人 2026-12-18：以这部古书为主要依据，先给原文加白话，再列《周公解梦》《解梦大全》）：
 * 梦象条目（原文、白话、书里附的梦例）、梦徵（历代记下来的真梦）、做了不好的梦书里怎么化解（梦禳）、哪些梦可占（梦原）。
 * 匹配与数据见 domain/menglin.ts；这里只管显示。
 */
import { tidy, tidyBook } from '../../tidy';
import { More, Tag } from '../answer';
import { mlSoft, mlWord } from '../../../domain/dreamPlain';
import { mlJian, mlPlainCut, zhunVerdict, type MenglinCheck, type MenglinEntry, type MenglinGande, type MenglinText, type MenglinZheng } from '../../../domain/menglin';

/** 推算 C1：白话里的校勘话去掉后，原文行注一句（原文字不改）。 */
const CUT_NOTE = '；原文有缺字、存疑字，白话里从略';
/** 原文里有认不准、认不出的字，跟着出处说一句。 */
const signs = (...xs: string[]) => { const s = xs.join(''); return [/〔[^〔〕?？]+[?？]〕/.test(s) && '；〔某?〕是字迹模糊、按字形认的字', /〔[?？]〕|□/.test(s) && '；□、〔?〕是认不出的字'].filter(Boolean).join(''); };
/** 原话在后面补（useMenglin.ts）。 */
const WAIT = '正在取书里的原话…';
/** 书上的判语说成白话（第十轮 p10-1：「贞吉　否凶」看不懂；凶的不标红）。 */
const JX_SAY = { 吉: '老书说吉', 凶: '老书说凶', 平: '平常', 看情形: '看情形' } as const;
/**
 * 一条梦象：白话在前，原文、书上的判语、附的梦例收起（第十轮 p08-7：只留三行）。
 * q：摆在外面的那几条，题目用用户的话（「锅」，不用「釜甑」），只露头一两句白话。
 * said：上面结论卡「老书怎么说」写着的话；这一条要说的那里全有了，就只留题目和「看全文和原文」，不原样再念一遍。
 */
export function MlItem({ e, q, said = '' }: { e: MenglinEntry; q?: string; said?: string }) {
  const wait = !e.at; // 原文那一份还没到
  const bh = mlPlainCut(e.bh);
  const soft = q ? mlSoft(e) : '';
  const word = q ? mlWord(e, q) : '';
  const yuan = e.y.length ? e.y.map(([, s]) => s) : e.li.map((l) => l.y);
  return (
    <li>
      <b>{tidy(word ? `梦见${word}` : mlJian(e.t))}</b> <Tag tone={e.jx === '吉' ? 'ji' : 'ping'}>{JX_SAY[e.jx]}</Tag>
      {!(soft && soft.split('。').every((x) => said.includes(x))) && <p>{tidy(soft || (wait ? WAIT : bh.text))}</p>}
      <details className="dj-about">
        <summary>{soft && soft !== bh.text ? '看全文和原文' : '看原文'}</summary>
        {wait ? <p>{WAIT}</p> : <>
        {soft && soft !== bh.text && <p>{tidy(bh.text)}</p>}
        <blockquote className="dj-yuan">
          {yuan.map((s, i) => <p key={i}>{tidyBook(s)}</p>)}
          <small className="dj-by">{tidy(`《梦林玄解》${e.at}「${e.t}」${e.g ? `，书上判为「${e.g.replace(/　/g, '，')}」` : ''}${bh.cut ? CUT_NOTE : ''}${signs(...yuan)}`)}</small>
        </blockquote>
        {e.y.length > 0 && e.li.length > 0 && <p>{tidy(`书里附的梦例（${e.li.length} 则）：`)}</p>}
        {e.y.length > 0 && e.li.map((l, i) => {
          const lb = mlPlainCut(l.bh);
          return (
            <div key={i} className="dj-li">
              {lb.text && <p>{tidy(lb.text)}</p>}
              <p className="dj-yuan">{tidyBook(l.y)}{(lb.cut || signs(l.y)) && <small className="dj-by">{tidy(`${lb.cut ? CUT_NOTE : ''}${signs(l.y)}`.slice(1))}</small>}</p>
            </div>
          );
        })}
        </>}
      </details>
    </li>
  );
}

/** 说到这个梦、又说得温和的一两条，直接摆开。 */
export function MlTop({ hits, q, said }: { hits: MenglinEntry[]; q: string; said?: string }) {
  if (!hits.length) return null;
  return (
    <section className="pro-card dj-ml">
      <h3>{tidy('《梦林玄解》怎么说')}<small>{tidy('明代陈士元、何栋如编，三十四卷')}</small></h3>
      <ul className="dj-cards">{hits.map((e) => <MlItem key={e.id} e={e} q={q} said={said} />)}</ul>
    </section>
  );
}

/** 甘德图：同一个梦，按做梦的季节、节气、日干支另有断语（卷二十五、二十六）。 */
export function MlGande({ hits, when }: { hits: MenglinGande[]; when: string }) {
  if (!hits.length) return null;
  return (
    <More title="按做梦的时节，书里另有几格">
      <p>{tidy(`《梦林玄解》甘德图，${when}。`)}</p>
      <p>{tidy('书里另有两卷表，同一个梦按四季、春分秋分夏至冬至、当天的天干地支分别断吉凶。下面是这一天对得上的格子。')}</p>
      <ul className="dj-cards">
        {hits.map((g) => (
          <li key={g.id}>
            <b>{tidy(`${g.c}：${g.t.replace(/　/g, '')}`)}</b>
            {g.g && <> <Tag tone={/吉|利|贵/.test(g.g) && !/凶|不/.test(g.g) ? 'ji' : 'ping'}>{g.g}</Tag></>}
            {g.y && <p>{tidy(g.y)}</p>}
            <small className="dj-by">{tidy(`《梦林玄解》${g.at}`)}</small>
          </li>
        ))}
      </ul>
    </More>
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
              <p>{tidy(z.at ? zb.text : WAIT)}</p>
              <blockquote className="dj-yuan"><p>{tidyBook(z.y)}</p>{(zb.cut || signs(z.y)) && <small className="dj-by">{tidy(`${zb.cut ? CUT_NOTE : ''}${signs(z.y)}`.slice(1))}</small>}</blockquote>
            </li>
          );
        })}
      </ul>
    </More>
  );
}

function MlText({ list, warn }: { list: MenglinText[]; warn?: boolean }) {
  return (
    <>
      {list.map((x) => {
        const xb = mlPlainCut(x.bh);
        return (
          <div key={x.id} className="dj-mltext">
            <h4>{tidy(mlJian(x.t))}</h4>
            {warn && RANG_WARN.filter(([re]) => re.test(x.t + x.bh)).map(([, w]) => <p key={w} className="dj-warn">{tidy(w)}</p>)}
            <p>{tidy(`${warn ? '书里说：' : ''}${xb.text}`)}</p>
            <details className="dj-about">
              <summary>{tidy('看原文')}</summary>
              <blockquote className="dj-yuan">
                {x.y.map(([, s], i) => <p key={i}>{tidyBook(s)}</p>)}
                <small className="dj-by">{tidy(`《梦林玄解》${x.at}${xb.cut ? CUT_NOTE : ''}${signs(...x.y.map(([, s]) => s))}`)}</small>
              </blockquote>
            </details>
          </div>
        );
      })}
    </>
  );
}

/** 今天知道不能照做的（第十轮 p28-4），写在那一条最前。 */
const RANG_WARN: [RegExp, string][] = [
  [/丹砂|朱砂/, '丹砂、朱砂含汞，有毒，别戴在枕边，更别吞服。'],
  [/麝/, '麝香孕妇别碰。'],
];
/** 做了不好的梦：一律收起（第十轮 p28-3）；先给两三样今天做得到的，咒语、画符、药方再收一层（p21-12）。 */
export function MlRang({ list }: { list: MenglinText[] }) {
  if (!list.length) return null;
  return (
    <More title="做了不好的梦，心里不安怎么办">
      <ul>
        <li>{tidy('醒了把枕头翻个面，闭眼定定神再睡。')}</li>
        <li>{tidy('睡前少说话、少看手机，侧着睡，枕头垫高一点，别对着风口。')}</li>
        <li>{tidy('书里说「恶梦压不过善行」：把手头的事好好做，就不必怕。')}</li>
      </ul>
      <details className="dj-about">
        <summary>{tidy(`书里的老办法（咒语、画符、药方，${list.length} 篇）`)}</summary>
        <p>{tidy('古人的做法，读着看看就好，别照做；符纸、药物都别吞服。')}</p>
        <MlText list={list} warn />
      </details>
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
                {c.src.map((s, j) => <p key={j}>{tidyBook(`「${s.y}」`)}<small className="dj-by">{tidy(`《梦林玄解》${s.at}「${s.t}」`)}</small></p>)}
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
