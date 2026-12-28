import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartNoAxesCombined } from 'lucide-react';
import { useData } from '@/data/provider';
import { useI18n } from '@/i18n';
import {
  activeEnvironmentMetrics,
  units,
  type Metric,
  type Telemetry,
} from '@/data/contract';
import { telemetrySeries } from '@/data/derive';
import { Empty, fmtTime, NoData, Select, Status } from './ui';

export const metricLabels: Record<Metric, string> = {
  pm1: 'PM1 estimate',
  pm25: 'PM2.5 estimate',
  pm10: 'PM10 estimate',
  temperature: 'Temperature',
  humidity: 'Relative humidity',
  sound_amplitude: 'Relative sound amplitude',
};

export function Trend({
  samples,
  metric,
  node,
  source,
}: {
  samples: Telemetry[] | undefined;
  metric: Metric;
  node: string;
  source: string;
}) {
  const { t } = useI18n();

  if (!samples) {
    return (
      <div className="mx-5 mb-5 flex min-h-[228px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40">
        <NoData what="telemetry" />
      </div>
    );
  }

  const data = telemetrySeries(samples, metric, source, node);
  if (!data.some((d) => d.value !== null)) {
    return (
      <div className="mx-5 mb-5 flex min-h-[228px] items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40">
        <Empty
          title="No readings in this window"
          description="Air quality data will appear here when recorded."
          icon={<ChartNoAxesCombined size={26} />}
        />
      </div>
    );
  }

  return (
    <div className="px-4 pb-3 pt-1">
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 14, right: 16, left: 0, bottom: 8 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e887a" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#1e887a" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e2e8e5" strokeDasharray="3 4" />
          <XAxis
            dataKey="time"
            type="number"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(v) => fmtTime(new Date(v).toISOString())}
            tick={{ fontSize: 11, fill: '#64746e' }}
            minTickGap={42}
          />
          <YAxis tick={{ fontSize: 11, fill: '#64746e' }} width={48} domain={['auto', 'auto']} />
          <Tooltip
            labelFormatter={(v) => new Date(Number(v)).toLocaleString()}
            formatter={(v) => [
              v == null ? t.unavailable : `${String(v)} ${units[metric]}`,
              t.metrics[metric],
            ]}
          />
          <Area
            type="linear"
            connectNulls={false}
            dataKey="value"
            stroke="#147866"
            strokeWidth={2.5}
            fill="url(#trendFill)"
            dot={data.length === 1}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1.5 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <i className="inline-block h-[3px] w-5 rounded-full bg-primary" />
          {t.metrics[metric]} · {units[metric]}
        </span>
        <span>
          {source === 'simulated' ? 'SIMULATED' : source === 'manual' ? 'MANUAL' : 'LIVE'}
        </span>
      </div>
    </div>
  );
}

export function OverviewTrend() {
  const { snapshot } = useData();
  const { t } = useI18n();
  const [selected, setSelected] = useState('');
  const nodes = [
    ...new Set(
      snapshot?.telemetry
        .filter((x) => x.source === 'live' && x.metric === 'pm25')
        .map((x) => x.node_id) ?? []
    ),
  ];
  const node = nodes.includes(selected) ? selected : (nodes[0] ?? '');

  return (
    <>
      <div className="flex items-center justify-between gap-3 px-5 pb-2">
        <div className="text-sm font-semibold text-foreground">
          {t.metrics.pm25}
          <small className="block text-xs font-normal text-muted-foreground">µg/m³ · live</small>
        </div>
        <Select
          value={node}
          onChange={setSelected}
          label="Environmental node"
          options={nodes.length ? nodes.map((n) => ({ value: n, label: n })) : [{ value: '', label: 'No node data' }]}
        />
      </div>
      <Trend samples={snapshot?.telemetry} metric="pm25" node={node} source="live" />
    </>
  );
}

export function MetricGrid({
  samples,
  node,
  source,
}: {
  samples: Telemetry[] | undefined;
  node: string;
  source: string;
}) {
  const { t } = useI18n();
  const hasSound = !!samples?.some(
    (x) => x.node_id === node && x.source === source && x.metric === 'sound_amplitude'
  );
  const visibleMetrics: readonly Metric[] = hasSound
    ? [...activeEnvironmentMetrics, 'sound_amplitude']
    : activeEnvironmentMetrics;

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(215px,1fr))] gap-4">
      {visibleMetrics.map((m) => {
        const reading = samples
          ?.filter((x) => x.node_id === node && x.source === source && x.metric === m)
          .sort((a, b) => Date.parse(b.observed_at) - Date.parse(a.observed_at))[0];
        const fresh = !!reading && Date.now() - Date.parse(reading.observed_at) < 30000;

        return (
          <article
            key={m}
            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,37,28,0.03)]"
          >
            <span className="text-[13px] font-medium text-muted-foreground">{t.metrics[m]}</span>
            <strong className="text-[1.75rem] font-bold tracking-tight text-foreground tabular-nums leading-tight">
              {reading && reading.quality === 'valid' && reading.value !== null
                ? reading.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
                : '—'}{' '}
              <small className="text-xs font-medium tracking-normal text-muted-foreground">
                {units[m]}
              </small>
            </strong>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {reading ? (
                <>
                  <Status value={reading.quality} /> {!fresh && <Status value="stale" />}
                  <span>{fmtTime(reading.observed_at)}</span>
                </>
              ) : (
                <span>{t.unavailable}</span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
