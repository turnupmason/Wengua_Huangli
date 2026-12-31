// 只转出页面要的这几个：直接 import 整个文件，会把它给测试、别处用的转出也带进第一眼（scripts/splitDecls.ts）。
export { TodayView } from './TodayView';
import './r10-today.css';
