// 只转出页面要的这几个：直接 import 整个文件，会把它给测试、别处用的转出也带进第一眼（scripts/splitDecls.ts）。
export { PickView, ready } from './PickView';
// 「哪天考」「我只有这几天」和连着办的那几件，外框在选日子页里、块后到：样式跟着页面先来，不然框先窄后宽
import './my-days.css';
import './also.css';
