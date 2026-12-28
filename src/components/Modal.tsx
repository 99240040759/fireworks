import { useRef, useState, type ReactNode } from 'react';
import { LoaderCircle, Plus } from 'lucide-react';
import type { Command, Permission } from '@/data/contract';
import { DataError } from '@/data/live-data.stub';
import { useData } from '@/data/provider';
import { useI18n } from '@/i18n';
import { useToast } from './Toast';
import { Button, Input, Notice, SelectNative, Textarea } from './ui';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';

export type Field = {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'select' | 'checkbox' | 'password';
  required?: boolean;
  options?: { value: string; label: string }[];
  initial?: string;
  placeholder?: string;
  help?: string;
  minLength?: number;
};

export type DialogSpec = {
  title: string;
  description: string;
  permission: Permission;
  fields: Field[];
  submit?: string;
  build: (v: Record<string, string>) => Command;
  danger?: boolean;
};

export function Modal({
  title,
  description,
  children,
  close,
  locked = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  close: () => void;
  locked?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !locked) close();
      }}
    >
      <DialogContent
        onCloseClick={close}
        locked={locked}
        onEscapeKeyDown={(e) => {
          if (locked) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (locked) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

export function Action({
  spec,
  label,
  icon,
  variant = 'secondary',
}: {
  spec: DialogSpec;
  label: string;
  icon?: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
}) {
  const d = useData();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant={variant}
        disabled={!d.can(spec.permission)}
        title={!d.can(spec.permission) ? `Requires ${spec.permission} permission` : undefined}
        onClick={() => setOpen(true)}
      >
        {icon}
        {label}
      </Button>
      {open && <CommandDialog spec={spec} close={() => setOpen(false)} />}
    </>
  );
}

export function AddAction({ spec, label }: { spec: DialogSpec; label: string }) {
  return <Action spec={spec} label={label} icon={<Plus size={17} />} variant="primary" />;
}

function CommandDialog({ spec, close }: { spec: DialogSpec; close: () => void }) {
  const d = useData();
  const { t } = useI18n();
  const { show } = useToast();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(spec.fields.map((f) => [f.name, f.initial ?? '']))
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [pendingRetry, setPendingRetry] = useState(false);
  const idRef = useRef<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      if (!idRef.current) idRef.current = crypto.randomUUID();
      const command = spec.build(values);
      const message = await d.run(command, idRef.current);
      setDone(message);
      show({ title: t.toastSavedTitle, description: message, tone: 'success' });
    } catch (e) {
      const isClientRejection = e instanceof DataError && e.status >= 400 && e.status < 500;
      const isBuildValidation = !(e instanceof DataError);
      if (isClientRejection || isBuildValidation) {
        idRef.current = null;
        setPendingRetry(false);
      } else {
        setPendingRetry(true);
      }
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={spec.title} description={spec.description} close={close} locked={busy}>
      {done ? (
        <DialogBody>
          <Notice tone="success">{done}</Notice>
          <div className="flex justify-end gap-2.5">
            <Button variant="primary" onClick={close}>
              Done
            </Button>
          </div>
        </DialogBody>
      ) : (
        <form onSubmit={submit}>
          <DialogBody>
            {spec.fields.map((f) => (
              <label
                className={
                  f.type === 'checkbox'
                    ? 'flex flex-row-reverse items-center justify-end gap-2.5 text-sm font-medium text-foreground cursor-pointer'
                    : 'flex flex-col gap-1.5 text-sm font-semibold text-foreground'
                }
                key={f.name}
              >
                <span>
                  {f.label}
                  {f.required && ' *'}
                </span>
                {f.type === 'textarea' ? (
                  <Textarea
                    required={f.required}
                    maxLength={2000}
                    disabled={busy || pendingRetry}
                    rows={4}
                    value={values[f.name]}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    placeholder={f.placeholder}
                  />
                ) : f.type === 'select' ? (
                  <SelectNative
                    className="w-full"
                    value={values[f.name]}
                    required={f.required}
                    disabled={busy || pendingRetry}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                  >
                    <option value="">Select…</option>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </SelectNative>
                ) : f.type === 'checkbox' ? (
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input accent-primary"
                    checked={values[f.name] === 'true'}
                    required={f.required}
                    disabled={busy || pendingRetry}
                    onChange={(e) => setValues({ ...values, [f.name]: String(e.target.checked) })}
                  />
                ) : (
                  <Input
                    type={f.type === 'password' ? 'password' : 'text'}
                    required={f.required}
                    minLength={f.minLength}
                    maxLength={200}
                    disabled={busy || pendingRetry}
                    value={values[f.name]}
                    onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                    placeholder={f.placeholder}
                  />
                )}
                {f.help && <small className="font-normal text-muted-foreground">{f.help}</small>}
              </label>
            ))}

            {err && (
              <Notice tone="danger">
                <span>
                  {err}
                  {pendingRetry ? ' Retry uses the same event ID.' : ''}
                </span>
              </Notice>
            )}

            <div className="mt-1 flex flex-wrap justify-end gap-2.5">
              <Button type="button" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" variant={spec.danger ? 'danger' : 'primary'} disabled={busy}>
                {busy && <LoaderCircle size={15} className="animate-spin" />}
                {busy ? 'Submitting…' : pendingRetry ? 'Retry submission' : (spec.submit ?? 'Submit')}
              </Button>
            </div>
          </DialogBody>
        </form>
      )}
    </Modal>
  );
}
