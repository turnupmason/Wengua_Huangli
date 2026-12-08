/**
 * 第三轮「待核实」核对后顺手改的显示（docs/feedback/2026-12-08-第三轮-待核实结论.md）。不改等级与基线。
 */
import { render, screen } from '@testing-library/react';
import { BirthInput } from '../src/ui/JiaCard';

describe('O-08 生日框另用中文写一遍日期', () => {
  it('填了公历生日：框旁写「即 1990年5月6日」；没填不写', () => {
    const { rerender } = render(<BirthInput label="你的生日" value="1990-05-06" onChange={() => {}} />);
    expect(screen.getByText('即 1990年5月6日')).toBeTruthy();
    rerender(<BirthInput label="你的生日" value="" onChange={() => {}} />);
    expect(screen.queryByText(/^即 /)).toBeNull();
  });
});
