import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { chartAxisStyle, chartGridStroke, chartCursorFill, chartTooltipStyle, CHART } from '../../utils/chartTheme';

const SeriesFootfallChart = ({ points = [], height = 240 }) => (
  <ResponsiveContainer width="100%" height={height}>
    <BarChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
      <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke()} vertical={false} />
      <XAxis dataKey="label" tick={chartAxisStyle()} tickLine={false} axisLine={false} interval="preserveStartEnd" />
      <YAxis tick={chartAxisStyle()} tickLine={false} axisLine={false} width={48} allowDecimals={false} />
      <Tooltip
        cursor={{ fill: chartCursorFill() }}
        formatter={(value, name, entry) => {
          const p = entry?.payload;
          if (p?.gap || value == null) return ['No data (offline)', 'Steps'];
          const reboot = p?.reboot ? ' · tile rebooted' : '';
          return [`${value} steps${reboot}`, 'Footfall'];
        }}
        contentStyle={chartTooltipStyle()}
      />
      <Bar dataKey="steps" name="Steps" radius={[3, 3, 0, 0]} maxBarSize={22} connectNulls={false}>
        {points.map((p, i) => (
          <Cell key={i} fill={p.reboot ? CHART.danger() : CHART.primary()} />
        ))}
      </Bar>
    </BarChart>
  </ResponsiveContainer>
);

export default SeriesFootfallChart;
