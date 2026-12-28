import { useState } from 'react';
import { useData } from '@/data/provider';
import { useI18n } from '@/i18n';
import { activeEnvironmentMetrics, type Metric } from '@/data/contract';
import {
  Badge,
  ExportButton,
  fmtDate,
  Notice,
  PageTitle,
  Panel,
  Select,
  Status,
  Table,
} from '@/components/ui';
import { MetricGrid, Trend } from '@/components/telemetry';
import { cn } from '@/lib/utils';

export default function Environment() {
  const d = useData();
  const { t } = useI18n();
  const s = d.snapshot;

  const [source, setSource] = useState('live');
  const [device, setDevice] = useState('');
  const [metric, setMetric] = useState<Metric>('pm25');

  const nodes = [...new Set((s?.telemetry ?? []).filter((item) => item.source === source).map((item) => item.node_id))];
  const node = nodes.includes(device) ? device : (nodes[0] ?? '');
  const rows =
    s?.telemetry
      .filter((item) => item.node_id === node && item.metric === metric && item.source === source)
      .sort((a, b) => b.observed_at.localeCompare(a.observed_at)) ?? [];

  const hasSound = !!s?.telemetry.some(
    (item) => item.node_id === node && item.source === source && item.metric === 'sound_amplitude'
  );
  const selectableMetrics: readonly Metric[] = hasSound
    ? [...activeEnvironmentMetrics, 'sound_amplitude']
    : activeEnvironmentMetrics;

  return (
    <>
      <PageTitle
        title={t.navEnvironment}
        description="Ambient particulate, temperature, and humidity readings with timestamps and sample quality."
        action={<ExportButton kind="environment" filters={{ source, node, metric }} />}
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-secondary/75 p-1"
          aria-label="Telemetry source"
        >
          {['live', 'simulated', 'manual'].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={source === v}
              onClick={() => setSource(v)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-semibold transition-all',
                source === v
                  ? 'bg-card text-primary shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {v === 'live' ? 'Live measurements' : v === 'simulated' ? 'Simulated (tagged)' : 'Manual'}
            </button>
          ))}
        </div>

        <Select
          label="Node"
          value={node}
          onChange={setDevice}
          options={nodes.length ? nodes.map((n) => ({ value: n, label: n })) : [{ value: '', label: 'No node data' }]}
        />

        <Select
          label="Time window"
          value={String(d.hours)}
          onChange={(v) => d.setHours(Number(v))}
          options={[
            { value: '1', label: 'Last hour' },
            { value: '6', label: 'Last 6 hours' },
            { value: '24', label: 'Last 24 hours' },
            { value: '168', label: 'Last 7 days' },
          ]}
        />
      </div>

      {source === 'simulated' && (
        <Notice tone="warning">
          Showing simulated drill/test events only.
        </Notice>
      )}

      <MetricGrid samples={s?.telemetry} node={node} source={source} />

      <Panel
        title={`${t.metrics[metric]} trend`}
        description={
          s
            ? `${fmtDate(s.telemetry_window.from)} – ${fmtDate(s.telemetry_window.to)}`
            : 'Live valid readings.'
        }
        action={
          <Select
            label="Metric"
            value={metric}
            onChange={(v) => setMetric(v as Metric)}
            options={selectableMetrics.map((m) => ({ value: m, label: t.metrics[m] }))}
          />
        }
      >
        <Trend samples={s?.telemetry} metric={metric} node={node} source={source} />
      </Panel>

      <Panel
        title="Sample history"
        description="Recent environmental sensor readings recorded on site."
        action={<Badge>{s ? `${rows.length} records` : t.unavailable}</Badge>}
      >
        <Table
          headers={['Observed at', 'Received at', 'Node', 'Metric', 'Reading', 'Quality', 'Source']}
          rows={rows.slice(0, 200).map((reading) => [
            fmtDate(reading.observed_at),
            fmtDate(reading.received_at),
            reading.node_id,
            t.metrics[reading.metric],
            reading.value === null ? '—' : `${reading.value} ${reading.unit}`,
            <Status value={reading.quality} />,
            <Badge tone={reading.source === 'simulated' ? 'amber' : 'neutral'}>{reading.source}</Badge>,
          ])}
          empty="samples"
        />
        {rows.length > 200 && (
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            Displaying newest 200 of {rows.length}; use CSV export for full records.
          </p>
        )}
      </Panel>
    </>
  );
}
