import { needsHouse } from '../services/jia';
import { tidy } from './tidy';

/** 首次来选日子的折叠栏和完整表单共用同一句提示。 */
export function EmptyJiaHint({ need, event, liteOn, open }: { need?: boolean | 'birth' | 'kid'; event?: string; liteOn?: boolean; open: boolean }) {
  // 复审 g2-8、g2-62：整句用次级墨色，只把「点这里填」标成链接色（不拆行）；已展开时不再叫人「点这里」，说填好后点保存
  const go = (t: string) => (open ? <span className="alm-nw">填好后点「保存」</span> : <span className="alm-jia-go alm-nw">{t}</span>);
  return need ? (
    <span className="alm-jia-must">{need === 'kid' ? tidy('点这里加孩子的生日（还没出生的填预产期）') /* fix16 D-09：下面「宝宝哪天出生？」已说明是通用结论，这里只指路 */ : <>{`还没按我家算，填上${need === 'birth' ? '生日' : '生日和大门朝向'}更准，`}{go('点这里填')}</>}</span>
  ) : (
    <span className="alm-jia-empty">{event && event !== 'all' && !needsHouse(event) ? <>{'还没填，填上生日能看冲不冲你，' /* 复审 g2-50：和「还没按你家算……点这里填」同一句式 */}{go('点这里填')}</> : liteOn ? '填生日，看每天冲不冲你' /* 2026-12-16 小白通读：今日页只要生日，标题不说朝向 */ : '填生日和房子朝向' /* 复审：不说「点开」 */}</span>
  );
}
