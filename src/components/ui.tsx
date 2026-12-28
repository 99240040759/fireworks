import { useState, type ReactNode } from 'react';
import { m } from 'motion/react';
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  ChevronRight,
  Database,
  Inbox,
  Info,
  Search,
  TriangleAlert,
  WifiOff,
} from 'lucide-react';
import type { ExportKind } from '@/data/contract';
import { useData } from '@/data/provider';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge as ShadBadge, type BadgeProps } from './ui/badge';
import { Alert } from './ui/alert';
import { SelectNative } from './ui/input';
import { TableBody, TableCell, TableHead, TableHeader, TableRoot, TableRow } from './ui/table';

export { Button };
export { Input, Textarea, SelectNative } from './ui/input';

export const fmtDate = (v: string | null | undefined) =>
  v
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(v)
      )
    : '—';

export const fmtTime = (v: string | null | undefined) =>
  v ? new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' }).format(new Date(v)) : '—';

export const human = (s: string) => s.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: BadgeProps['tone'];
  className?: string;
}) {
  return (
    <ShadBadge tone={tone} className={className}>
      {children}
    </ShadBadge>
  );
}

export function Status({ value }: { value: string }) {
  const { statusText } = useI18n();
  const v = value.toLowerCase();
  const tone: BadgeProps['tone'] = [
    'online',
    'valid',
    'recorded',
    'completed',
    'confirmed',
    'resolved',
    'observed',
    'active',
    'yes',
  ].includes(v)
    ? 'green'
    : [
          'pending',
          'stale',
          'uncertain',
          'needs_review',
          'warming_up',
          'acknowledged',
          'not_observed',
        ].includes(v)
      ? 'amber'
      : ['offline', 'invalid', 'missing', 'cancelled', 'inactive', 'no'].includes(v)
        ? 'red'
        : 'neutral';

  return <Badge tone={tone}>{statusText(value)}</Badge>;
}

export function Notice({
  children,
  tone = 'warning',
  icon,
  inset = false,
  className,
}: {
  children: ReactNode;
  tone?: 'warning' | 'info' | 'danger' | 'success';
  icon?: ReactNode;
  inset?: boolean;
  className?: string;
}) {
  const defaultIcon =
    tone === 'danger' ? (
      <AlertCircle className="h-[17px] w-[17px]" />
    ) : tone === 'success' ? (
      <CheckCircle2 className="h-[17px] w-[17px]" />
    ) : tone === 'info' ? (
      <Info className="h-[17px] w-[17px]" />
    ) : (
      <TriangleAlert className="h-[17px] w-[17px]" />
    );

  return (
    <Alert tone={tone} className={cn(inset && 'mx-5 mb-5', className)}>
      <span className="mt-0.5 shrink-0">{icon ?? defaultIcon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </Alert>
  );
}

export function PageStack({
  children,
  animate = true,
  className,
}: {
  children: ReactNode;
  animate?: boolean;
  className?: string;
}) {
  if (!animate) {
    return <div className={cn('flex flex-col gap-5', className)}>{children}</div>;
  }
  return (
    <m.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn('flex flex-col gap-5', className)}
    >
      {children}
    </m.div>
  );
}

export function StatGrid({
  children,
  columns = 4,
}: {
  children: ReactNode;
  columns?: 3 | 4;
}) {
  return (
    <div
      className={cn(
        'grid gap-4',
        columns === 3
          ? 'grid-cols-2 md:grid-cols-3'
          : 'grid-cols-2 lg:grid-cols-4'
      )}
    >
      {children}
    </div>
  );
}

export function SplitGrid({
  children,
  variant = 'even',
}: {
  children: ReactNode;
  variant?: 'even' | 'wide-left' | 'auth' | 'cards';
}) {
  const variantClasses =
    variant === 'wide-left'
      ? 'grid-cols-1 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]'
      : variant === 'auth'
        ? 'mx-auto my-2 grid-cols-1 md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] w-full max-w-[960px]'
        : variant === 'cards'
          ? 'grid-cols-1 md:grid-cols-2'
          : 'grid-cols-1 lg:grid-cols-2';

  return <div className={cn('grid items-stretch gap-5', variantClasses)}>{children}</div>;
}

export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <h1 className="text-[1.65rem] font-bold tracking-tight text-foreground sm:text-[1.95rem] leading-tight">
          {title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-[15px]">{description}</p>
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('min-w-0 overflow-hidden', className)}>
      <CardHeader>
        <div className="min-w-0 flex-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </CardHeader>
      {children}
    </Card>
  );
}

export function PanelBody({
  children,
  gap = 'md',
  className = '',
}: {
  children: ReactNode;
  gap?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <CardContent className={cn('flex flex-col', gap === 'sm' ? 'gap-3' : 'gap-4', className)}>
      {children}
    </CardContent>
  );
}

export function ListRows({
  children,
  flush = false,
}: {
  children: ReactNode;
  flush?: boolean;
}) {
  return <div className={cn('divide-y divide-border/70', !flush && 'px-5 pb-4')}>{children}</div>;
}

export function ListRow({
  icon,
  title,
  subtitle,
  trailing,
  href,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  href?: string;
}) {
  const inner = (
    <>
      {icon && (
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-primary">
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1 break-words">
        <b className="block text-[14px] font-semibold text-foreground leading-snug">{title}</b>
        {subtitle && <small className="mt-0.5 block text-xs text-muted-foreground">{subtitle}</small>}
      </div>
      {trailing && <div className="flex shrink-0 flex-wrap items-center gap-2">{trailing}</div>}
    </>
  );

  return href ? (
    <a
      href={href}
      className="flex min-h-[52px] items-center gap-3 py-3 transition-colors hover:bg-accent/35 -mx-2 px-2 rounded-md"
    >
      {inner}
    </a>
  ) : (
    <div className="flex min-h-[52px] flex-wrap items-center gap-3 py-3 sm:flex-nowrap">{inner}</div>
  );
}

export function Stat({
  label,
  value,
  detail,
  icon,
  tone = 'mint',
}: {
  label: string;
  value: ReactNode;
  detail: string;
  icon: ReactNode;
  tone?: 'mint' | 'orange' | 'blue' | 'slate';
}) {
  const toneClass =
    tone === 'orange'
      ? 'bg-amber-50 text-amber-700'
      : tone === 'blue'
        ? 'bg-sky-50 text-sky-700'
        : tone === 'slate'
          ? 'bg-secondary text-muted-foreground'
          : 'bg-emerald-50 text-primary';

  return (
    <m.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.14 }}
      className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(16,37,28,0.03)] sm:p-5"
    >
      <div className="flex min-h-[36px] items-center justify-between gap-2 text-[13px] font-semibold text-muted-foreground">
        <span className="leading-snug">{label}</span>
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', toneClass)}>
          {icon}
        </span>
      </div>
      <div className="mt-2 min-h-[40px] text-[1.95rem] font-bold tracking-tight text-foreground tabular-nums leading-tight sm:text-[2.15rem]">
        {value}
      </div>
      <div className="mt-1.5 text-xs text-muted-foreground leading-snug">{detail}</div>
    </m.article>
  );
}

export function Empty({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[180px] w-full flex-col items-center justify-center gap-1.5 px-5 py-6 text-center">
      <span className="mb-1 grid h-11 w-11 place-items-center rounded-xl bg-secondary text-muted-foreground">
        {icon ?? <Inbox size={22} />}
      </span>
      <strong className="text-sm font-semibold text-foreground">{title}</strong>
      <p className="max-w-[290px] text-xs text-muted-foreground leading-relaxed">{description}</p>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function NoData({ what = 'records' }: { what?: string }) {
  const { state, refreshing } = useData();
  const { t } = useI18n();
  return (
    <Empty
      icon={state === 'connected' ? <Inbox size={22} /> : <Database size={22} />}
      title={
        refreshing
          ? t.retrieving(what)
          : state === 'connected'
            ? t.noDataRecorded(what)
            : t.noDataFound(what)
      }
      description={state === 'connected' ? '—' : t.connectBackendHint}
      action={
        state !== 'connected' ? (
          <a
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            href="#/settings"
          >
            {t.connectionSettings} <ChevronRight size={15} />
          </a>
        ) : undefined
      }
    />
  );
}

export function Table({
  headers,
  rows,
  empty = 'records',
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  return rows.length ? (
    <TableRoot>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {headers.map((h) => (
            <TableHead key={h}>{h}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r, i) => (
          <TableRow key={i}>
            {r.map((c, j) => (
              <TableCell key={j}>{c}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </TableRoot>
  ) : (
    <NoData what={empty} />
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search records',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex min-h-[40px] min-w-[210px] flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 text-muted-foreground transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20 sm:max-w-xs">
      <Search size={16} className="shrink-0" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-[80px] border-0 bg-transparent py-1.5 text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
      />
    </label>
  );
}

export function Select({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <SelectNative aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </SelectNative>
  );
}

export function ExportButton({
  kind,
  filters,
}: {
  kind: ExportKind;
  filters?: Record<string, string>;
}) {
  const d = useData();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  return (
    <div className="inline-flex flex-col gap-1">
      <Button
        disabled={!d.can('export') || busy}
        onClick={async () => {
          setBusy(true);
          setErr('');
          try {
            await d.download(kind, filters);
          } catch (e) {
            setErr(String(e instanceof Error ? e.message : e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <ArrowDownToLine size={15} />
        {busy ? 'Exporting…' : 'Export CSV'}
      </Button>
      {err && (
        <small role="alert" className="text-xs font-medium text-destructive">
          {err}
        </small>
      )}
    </div>
  );
}

export function ConnectionBanner({ allowSetup = true }: { allowSetup?: boolean }) {
  const d = useData();
  const { t } = useI18n();
  if (d.state === 'connected') return null;
  if (!d.snapshot && d.state === 'unauthorized') return null;

  const hasCachedSnapshot = !!d.snapshot;

  return (
    <Alert tone="warning" className="items-center justify-between gap-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-200/70 text-amber-900">
          <WifiOff size={18} />
        </span>
        <div className="min-w-0">
          <strong className="block text-[13.5px] font-semibold">
            {d.state === 'unconfigured'
              ? t.connUnconfigured
              : d.state === 'unauthorized'
                ? t.connUnauthorized
                : d.state === 'connecting'
                  ? t.connConnecting
                  : hasCachedSnapshot
                    ? t.connInterrupted(fmtTime(d.snapshot?.snapshot_at))
                    : t.connUnavailable}
          </strong>
          <p className="mt-0.5 text-xs opacity-90">{d.error || t.connFallbackDesc}</p>
        </div>
      </div>
      {allowSetup && (
        <Button asChild variant="secondary" size="sm">
          <a href="#/settings">{t.configureConnection}</a>
        </Button>
      )}
    </Alert>
  );
}
