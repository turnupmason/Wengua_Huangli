/** 日签农历那行后面的六曜：手机时区在日本的人才载入（N36），只写名字，点开是书里讲它的那一段。 */
import { LIUYAO_HREF, liuyao } from '../domain/liuyao';

export const Liuyao = ({ date }: { date: string }) => <>{' '}<a className="dj-inline" href={`${LIUYAO_HREF}&ri=${date}`}><span className="sr">六曜</span>{liuyao(date)}</a></>;
