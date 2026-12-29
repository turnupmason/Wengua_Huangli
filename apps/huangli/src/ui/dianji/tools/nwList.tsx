import { Nw } from '../../tidy';

/** 分隔符和前面的「）」一起量：「（7–9 点，早上）、」两个标点之间不空一大格。 */
export const nwList = (l: string[], sep = '、', end = '') => l.map((x, i) => <Nw key={i}>{`${x}${i < l.length - 1 ? sep : end}`}</Nw>);
