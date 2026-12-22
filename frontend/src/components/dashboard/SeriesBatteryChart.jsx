import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { chartAxisStyle, chartGridStroke, chartTooltipStyle, chartLegendStyle, CHART } from '../../utils/chartTheme';

const SeriesBatteryChart = ({ points = [], height = 240 }) => (
  <ResponsiveContainer width="100%" height={height}>
    <LineChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
      <CartesianGrid strokeDasharray="3 3" stroke={chartGridStroke()} />
      <XAxis dataKey="label" tick={chartAxisStyle()} tickLine={false} axisLine={false} interval="preserveStartEnd" />
      <YAxis yAxisId="v" tick={chartAxisStyle()} tickLine={false} axisLine={false} width={48} domain={['auto', 'auto']} />
      <YAxis yAxisId="i" orientation="right" tick={chartAxisStyle()} tickLine={false} axisLine={false} width={44} allowDecimals={false} />
      <Tooltip
        formatter={(value, name) => (value == null ? ['No data', name] : [value, name])}
        contentStyle={chartTooltipStyle()}
      />
      <Legend wrapperStyle={chartLegendStyle()} />
      <Line yAxisId="v" type="monotone" dataKey="battery_v" name="Battery V" stroke={CHART.secondary()} strokeWidth={2} dot={false} connectNulls={false} />
      <Line yAxisId="i" type="monotone" dataKey="charge_ma" name="Charge mA" stroke={CHART.accent()} strokeWidth={1.5} dot={false} connectNulls={false} />
    </LineChart>
  </ResponsiveContainer>
);

export default SeriesBatteryChart;
