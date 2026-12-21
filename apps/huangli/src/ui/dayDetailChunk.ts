import { lazyRetry } from './common';

// 今日预取与选日渲染共享模块就绪状态。只加载包装器，不把详情代码放进入口包。
export const DayDetail = lazyRetry(() => import('./DayDetail').then(m => m.DayDetail), '当日详情');
