// 只转出页面要的这几个：直接 import 整个文件，会把它给测试、别处用的转出也带进第一眼（scripts/splitDecls.ts）。
import type { ComponentProps } from 'react';
import { homeNow } from '../services/digest';
import { AlmanacLeaf } from './AlmanacLeaf';

export { ElseFold } from './AlmanacLeaf';
/** 选日子页的日签。now：今天几号；给了就按本机记的事摆「今天」那句（那套算法跟日签一起来，不进选日子的第一眼）。 */
export const PickLeaf = ({ now, ...p }: Omit<ComponentProps<typeof AlmanacLeaf>, 'home'> & { now?: string }) => <AlmanacLeaf {...p} home={now ? homeNow(now) : undefined} />;
