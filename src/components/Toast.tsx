import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Info,
  TriangleAlert,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

export type ToastTone = 'success' | 'info' | 'warning';

type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
};

export type GuideStep = {
  title: string;
  body: string;
  targetId?: string;
};

type TourState = {
  steps: GuideStep[];
  index: number;
  prevLabel: string;
  nextLabel: string;
  finishLabel: string;
  stepOf: (cur: number, total: number) => string;
};

type ToastContextValue = {
  show: (opts: { title: string; description?: string; tone?: ToastTone; duration?: number }) => void;
  startTour: (opts: TourState) => void;
  closeTour: () => void;
  tourActive: boolean;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const [tour, setTour] = useState<TourState | null>(null);
  const timers = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id);
    if (t) window.clearTimeout(t);
    timers.current.delete(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const show = useCallback(
    ({
      title,
      description,
      tone = 'success',
      duration = 4200,
    }: {
      title: string;
      description?: string;
      tone?: ToastTone;
      duration?: number;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      const timer = window.setTimeout(() => dismiss(id), duration);
      timers.current.set(id, timer);
    },
    [dismiss]
  );

  const focusStepTarget = useCallback((step: GuideStep | undefined) => {
    if (!step?.targetId) return;
    const el = document.getElementById(step.targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  const startTour = useCallback(
    (opts: TourState) => {
      setTour(opts);
      window.setTimeout(() => focusStepTarget(opts.steps[opts.index]), 60);
    },
    [focusStepTarget]
  );

  const closeTour = useCallback(() => setTour(null), []);

  useEffect(() => {
    if (!tour) return;
    focusStepTarget(tour.steps[tour.index]);
  }, [tour, focusStepTarget]);

  const value = useMemo<ToastContextValue>(
    () => ({ show, startTour, closeTour, tourActive: !!tour }),
    [show, startTour, closeTour, tour]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Standard reassuring action toasts */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-20 z-50 flex w-[min(370px,calc(100vw-2rem))] flex-col gap-2"
      >
        <AnimatePresence>
          {items.map((item) => (
            <m.div
              key={item.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-xl border bg-card p-3.5 shadow-lg',
                item.tone === 'success'
                  ? 'border-emerald-300'
                  : item.tone === 'warning'
                    ? 'border-amber-300'
                    : 'border-border'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg',
                  item.tone === 'success'
                    ? 'bg-emerald-100 text-emerald-800'
                    : item.tone === 'warning'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-sky-100 text-sky-800'
                )}
              >
                {item.tone === 'success' ? (
                  <CheckCircle2 size={16} />
                ) : item.tone === 'warning' ? (
                  <TriangleAlert size={16} />
                ) : (
                  <Info size={16} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <b className="block text-sm font-semibold text-foreground">{item.title}</b>
                {item.description && (
                  <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close notification"
                onClick={() => dismiss(item.id)}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X size={14} />
              </button>
            </m.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Step-by-step interactive toast guide for employees */}
      <AnimatePresence>
        {tour && tour.steps[tour.index] && (
          <m.aside
            aria-label="Guided app walkthrough"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-4 left-1/2 z-50 w-[min(460px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl border-2 border-primary/40 bg-card p-4 shadow-2xl sm:p-5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
                <Compass size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
                    {tour.stepOf(tour.index + 1, tour.steps.length)}
                  </span>
                  <button
                    type="button"
                    aria-label="Close guide"
                    onClick={closeTour}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X size={15} />
                  </button>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-foreground">
                  {tour.steps[tour.index].title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                  {tour.steps[tour.index].body}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={tour.index === 0}
                onClick={() =>
                  setTour((prev) => (prev ? { ...prev, index: Math.max(0, prev.index - 1) } : null))
                }
              >
                <ChevronLeft size={15} /> {tour.prevLabel}
              </Button>
              {tour.index + 1 < tour.steps.length ? (
                <Button
                  type="button"
                  size="lg"
                  variant="primary"
                  onClick={() =>
                    setTour((prev) =>
                      prev ? { ...prev, index: Math.min(prev.steps.length - 1, prev.index + 1) } : null
                    )
                  }
                >
                  {tour.nextLabel} <ChevronRight size={16} />
                </Button>
              ) : (
                <Button type="button" size="lg" variant="primary" onClick={closeTour}>
                  <CheckCircle2 size={16} /> {tour.finishLabel}
                </Button>
              )}
            </div>
          </m.aside>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('ToastProvider missing.');
  return ctx;
}
