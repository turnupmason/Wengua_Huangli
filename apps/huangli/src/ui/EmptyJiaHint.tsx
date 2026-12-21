import { needsHouse } from '../services/jia';
import { tidy } from './tidy';

/** 首次来选日子的折叠栏和完整表单共用同一句提示。 */
export function EmptyJiaHint({ need, event, liteOn, open }: { need?: boolean | 'birth' | 'kid'; event?: string; liteOn?: boolean; open: boolean }) {
  return need ? (
    <span className="alm-jia-must">{tidy(need === 'kid' ? '点这里加孩子的生日（还没出生的填预产期）' /* fix16 D-09：下面「宝宝哪天出生？」已说明是通用结论，这里只指路 */ : [`还没按你家算，填上${need === 'birth' ? '生日' : '生日和大门朝向'}更准，`, <span className="alm-nw">点这里填</span>] /* 第九轮 U2（ios17pm-4）：句尾「填」不单独掉行；iOS 终版：「点这里填」整块不拆 */)}</span>
  ) : (
    <span className="alm-jia-empty">{event && event !== 'all' && !needsHouse(event) ? '还没填（填个生日，就能看冲不冲你）' : liteOn ? '填生日，看每天冲不冲你' /* 2026-12-16 小白通读：今日页只要生日，标题不说朝向 */ : open ? '填生日和房子朝向' : '点开填生日和房子朝向'}</span>
  );
}
