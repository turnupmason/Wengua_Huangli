/** 古书论日、古书论年共用：一条条列各书说法。 */
import { Fragment } from 'react';
import { tidy, tidyBook } from '../../tidy';
import { toJian as quickJian } from '../../../domain/fanti';
import { type BookEntry } from '../../../domain/bookDay';

/** 折叠标题照里面的东西叫：诗、原文、占辞是书上的原话，不叫「推算依据」。 */
export const foldName = (e: BookEntry): string => (e.lines.some((l) => l.label === '诗') ? '诗和卜辞' : e.book === '《四民月令》' ? '原文' : e.book === '《开元占经》' ? '占辞' : e.lines.some((l) => l.label === '原文') ? '原文和说明' : '推算依据');
export function BookEntries({ entries }: { entries: BookEntry[] }) {
  return (
    <>
      {entries.map((e) => (
        <section key={e.book} className="pro-card">
          <h3>{tidy(e.book)}<small>{tidy(e.title)}</small></h3>
          {e.plain && <p className="dj-lead">{tidy([<b>白话</b>, "：", e.plain])}</p>}
          {e.lines.length > 0 && <details className="dj-about dj-book-lines" open={!e.plain}>
            <summary>{tidy(["看", e.book, "的", foldName(e)])}</summary>
            <dl className="dj-intro">
              {e.lines.map((l, i) => (
                <Fragment key={i}>
                  <dt>{tidy(l.label)}</dt>
                  {/* 地母经的诗、卜是韵文：宋体，一句一行（字不改） */}
                  {l.label === '诗' || l.label === '卜辞'
                    ? <dd className="dj-verse">{tidyBook(l.text.replace(/（疑[为作是][^）]*）/g, '').split('。').filter(Boolean).map((t, k) => <span key={k}>{t}。</span>))}</dd>
                    : l.fold ? <dd><details className="dj-about"><summary>{tidy(l.text.slice(0, l.text.indexOf('：')))}</summary>{l.text.slice(l.text.indexOf('：') + 1)}</details></dd>
                    : <dd>{tidyBook(l.text)}</dd>}
                </Fragment>
              ))}
            </dl>
          </details>}
        </section>
      ))}
    </>
  );
}
