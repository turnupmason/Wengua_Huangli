import { lazyRetry } from './common';

// 入口、早期选日和正式详情共用一次 import，失败仍可由组件重试。
export const PickLeaf = lazyRetry(() => import('./AlmanacLeaf').then(m => m.AlmanacLeaf), '日签');
