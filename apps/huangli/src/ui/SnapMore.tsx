import type { ShareMore } from '../domain/calendarShare';
import { tidy } from './tidy';

/** 分享卡（PickView 的 .alm-snap）上的理由和「另有 N 条」：服务器核对过签名才给，朋友不用登录。 */
export const SnapMore = ({ more }: { more?: ShareMore }) => (more ? <>
  {more.why.length > 0 && <p>{tidy(`${more.home ? '不看家里的情况，理由是' : '理由'}：${more.why.join('；')}。`)}</p>}
  {more.rest.length > 0 && <details className="alm-more">
    <summary>{tidy('旧俗讲究说了什么（不影响等级）')}</summary>
    {more.rest.map((x) => <p key={x}>{tidy(`${x.replace(/。$/, '')}。`)}</p>)}
  </details>}
</> : null);
