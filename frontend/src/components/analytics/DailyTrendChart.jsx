import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { chartAxisStyle, chartGridStroke, chartCursorFill, chartTooltipStyle, CHART } from '../../utils/chartTheme';

const shortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? isoDate
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const DailyTrendChart = ({ daily = [], height = 240 }) => {
  const data = daily.map((d) => ({ ...d, label: shortDate(d.date) }));
  const max = data.reduce((m, x) => Math.max(m, x.steps || 0), 0);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke()} vertical={false} />
        <XAxis dataKey="label" tick={chartAxisStyle()} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={chartAxisStyle()} tickLine={false} axisLine={false} width={52} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: chartCursorFill() }}
          formatter={(value) => [value == null ? 'No data' : value, 'Steps']}
          labelFormatter={(label, entries) => {
            const row = entries?.[0]?.payload;
            return row ? `${row.date} · ${label}` : String(label);
          }}
          contentStyle={chartTooltipStyle()}
        />
        <Bar dataKey="steps" name="Steps" radius={[3, 3, 0, 0]} maxBarSize={26}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.steps === max && d.steps > 0 ? CHART.accent() : CHART.primary()} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default DailyTrendChart;
