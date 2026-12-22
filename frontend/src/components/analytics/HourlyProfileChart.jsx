import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { chartAxisStyle, chartGridStroke, chartCursorFill, chartTooltipStyle, CHART } from '../../utils/chartTheme';

const HourlyProfileChart = ({ profile = [], height = 240 }) => (
  <ResponsiveContainer width="100%" height={height}>
    <BarChart data={profile} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
      <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke()} vertical={false} />
      <XAxis dataKey="hour" tick={chartAxisStyle()} tickLine={false} axisLine={false} />
      <YAxis tick={chartAxisStyle()} tickLine={false} axisLine={false} width={52} allowDecimals={false} />
      <Tooltip
        cursor={{ fill: chartCursorFill() }}
        formatter={(value) => [value == null ? 'No data' : value, 'Steps']}
        labelFormatter={(h) => {
          const row = profile.find((p) => p.hour === h);
          return row ? row.label : String(h);
        }}
        contentStyle={chartTooltipStyle()}
      />
      <Bar dataKey="steps" name="Steps" radius={[3, 3, 0, 0]} maxBarSize={22}>
        {profile.map((p, i) => (
          <Cell key={i} fill={p.steps === 0 ? CHART.neutral() : CHART.secondary()} />
        ))}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
);

export default HourlyProfileChart;
