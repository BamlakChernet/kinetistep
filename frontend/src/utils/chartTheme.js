

export const chartAxisStyle = () => ({ fontSize: 11, fill: 'var(--chart-axis)' });
export const chartGridStroke = () => 'var(--chart-grid)';
export const chartCursorFill = () => 'var(--chart-cursor)';
export const chartTooltipStyle = () => ({
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: 8,
  fontSize: 12,
  color: 'var(--chart-tooltip-text)',
});
export const chartLegendStyle = () => ({ fontSize: 12, color: 'var(--chart-axis)' });
export const CHART = {
  primary: () => 'var(--chart-primary)',
  secondary: () => 'var(--chart-secondary)',
  accent: () => 'var(--chart-accent)',
  danger: () => 'var(--chart-danger)',
  neutral: () => 'var(--chart-neutral)',
};

export default {
  chartAxisStyle, chartGridStroke, chartCursorFill, chartTooltipStyle, chartLegendStyle, CHART,
};
