/** 轻生一类的话：只给关心的话和求助电话（第十一轮 r28-3）。命中与否用 domain/qiuzhu 的 isCrisis 判。 */
import { crisisText } from '../domain/qiuzhu';
import { holidayDefault } from '../services/holidayRegion';
import { tidy } from './tidy';

export function CrisisHelp() {
  const t = crisisText(holidayDefault());
  return (
    <div className="alm-found" role="alert">
      <p style={{ margin: 0 }}><b>{tidy(t.head)}</b>{tidy(t.near)}</p>
      <p style={{ margin: 0 }}>{tidy(t.danger)}</p>
      {t.tel.map((x) => <p key={x.tel} className="alm-why-note"><a href={`tel:${x.tel}`}>{x.label} {x.tel}</a></p>)}
    </div>
  );
}
