import { lazyRetry } from './shell';

// 入口、早期选日和正式详情共用一次 import，失败仍可由组件重试。
export const PickLeaf = lazyRetry(() => import('./leafPage').then(m => m.PickLeaf), '日签');
