/** 首页倒数点开：那个节日、节气，古书里的一句，后面接一屏看全。不是节日的名字、日子对不上的（「小满生日」）不出。按需加载。 */
import { JIE, SHU, jieHash, jieKey, jiesOf, quoted } from '../domain/jieQuotes';
import { tidy, tidyUser, withGo } from './tidy';

/** 一句原话带书名。 */
export const JieYuan = ({ k }: { k: string }) => tidyUser(`${quoted(JIE[k][0])}《${SHU[JIE[k][0][0]][1]}》`);

export function JieMore({ name, date }: { name: string; date: string }) {
  const k = jieKey(name);
  if (!k || !jiesOf(date).includes(k)) return null;
  return <div className="jie-more"><p>{tidy(JIE[k][0][3])}</p><blockquote><JieYuan k={k} /></blockquote><p><a href={jieHash(k)}>{withGo(`古书里的${k}${JIE[k].length > 1 ? `，${JIE[k].length} 条一屏看全` : ''}`)}</a></p></div>;
}
