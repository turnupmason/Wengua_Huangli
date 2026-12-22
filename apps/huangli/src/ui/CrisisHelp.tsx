/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。r28-1：看病、受伤、被打、借钱去赌的也用它（kind，用 helpKind 判）；lead 是这一页自己的一句。 */
import { crisisText, type HelpKind } from '../domain/qiuzhu';
import { holidayDefault } from '../services/holidayRegion';
import { tidy } from './tidy';

export function CrisisHelp({ kind, lead = '' }: { kind?: HelpKind; lead?: string }) {
  const t = crisisText(holidayDefault(), kind);
  return (
    <div className="alm-found" role="alert">
      <p style={{ margin: 0 }}><b>{tidy(lead + t.head)}</b>{tidy(t.near)}</p>
      {t.danger && <p style={{ margin: 0 }}>{tidy(t.danger)}</p>}
      {t.tel.map((x) => <p key={x.tel} className="alm-why-note"><a href={`tel:${x.tel.replace(/-/g, '')}`}>{x.label} {x.tel}</a></p>)}
    </div>
  );
}
