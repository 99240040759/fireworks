import { useEffect, useState } from 'react';
import { Download, RefreshCw, Smartphone } from 'lucide-react';
import { useI18n } from '@/i18n';
import { Button } from './ui';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export function InstallPrompt({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [message, setMessage] = useState('');
  const [updateWaiting, setUpdateWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    let registration: ServiceWorkerRegistration | undefined;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;
        registration = reg;
        if (reg.waiting) setUpdateWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateWaiting(worker);
            }
          });
        });
      });
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      void registration;
    };
  }, []);

  function applyUpdate() {
    if (!updateWaiting) return;
    updateWaiting.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
      once: true,
    });
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3.5 ${
        compact ? '' : 'shadow-[0_1px_2px_rgba(16,37,28,0.03)]'
      }`}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-primary">
        <Smartphone size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-sm font-semibold text-foreground">
          {compact ? t.installCompactTitle : t.installTitle}
        </b>
        <p className="mt-0.5 text-xs text-muted-foreground leading-snug">{message || t.installDesc}</p>
      </div>
      {(updateWaiting || prompt) && (
        <div className="flex flex-wrap items-center gap-2">
          {updateWaiting && (
            <Button variant="secondary" size="sm" onClick={applyUpdate}>
              <RefreshCw size={15} /> {t.updateBtn}
            </Button>
          )}
          {prompt && (
            <Button
              variant="primary"
              size="sm"
              onClick={async () => {
                await prompt.prompt();
                const choice = await prompt.userChoice;
                setPrompt(null);
                setMessage(choice.outcome === 'accepted' ? t.installAccepted : t.installDismissed);
              }}
            >
              <Download size={15} /> {t.installBtn}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
