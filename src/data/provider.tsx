import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import * as api from './live-data.stub';
import type { Snapshot, Command, Permission, ExportKind } from './contract';
import { permissionFor } from './derive';

type State = 'unconfigured' | 'connecting' | 'connected' | 'error' | 'unauthorized';

type Context = {
  base: string;
  snapshot: Snapshot | null;
  state: State;
  error: string;
  refreshing: boolean;
  stream: boolean;
  hours: number;
  setHours: (n: number) => void;
  connect: (s: string) => void;
  refresh: () => Promise<void>;
  can: (p: Permission) => boolean;
  run: (c: Command, id: string) => Promise<string>;
  login: (u: string, p: string) => Promise<void>;
  logout: () => Promise<void>;
  download: (kind: ExportKind, filters?: Record<string, string>) => Promise<void>;
};

const DataContext = createContext<Context | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [base, setBase] = useState(api.getBase);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [state, setState] = useState<State>('connecting');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [stream, setStream] = useState(false);
  const [hours, setHoursInternal] = useState(1);

  const requestRef = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const snapRef = useRef<Snapshot | null>(null);

  const refresh = useCallback(async () => {
    if (requestRef.current) return;

    const ctl = new AbortController();
    requestRef.current = ctl;
    const current = generation.current;
    setRefreshing(true);
    if (!snapRef.current) setState('connecting');

    try {
      const next = await api.readSnapshot(base, hours, ctl.signal);
      if (current !== generation.current || ctl.signal.aborted) return;
      snapRef.current = next;
      setSnapshot(next);
      setError('');
      setState('connected');
    } catch (e) {
      if (current !== generation.current || ctl.signal.aborted) return;
      const isUnauthorized = e instanceof api.DataError && e.status === 401;
      if (isUnauthorized) {
        // 401 before sign-in or after session expiry is normal signed-out state, not a UI error.
        snapRef.current = null;
        setSnapshot(null);
        setError('');
        setState('unauthorized');
      } else {
        // Preserve last committed read-only snapshot across transient network drops
        // so employees/supervisors are not booted out mid-session while offline.
        setState('error');
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (requestRef.current === ctl) {
        requestRef.current = null;
        setRefreshing(false);
      }
    }
  }, [base, hours]);

  function invalidate() {
    generation.current++;
    requestRef.current?.abort();
    requestRef.current = null;
    snapRef.current = null;
    setSnapshot(null);
    setRefreshing(false);
    setStream(false);
    setError('');
  }

  function connect(value: string) {
    const next = api.saveBase(value);
    invalidate();
    setState('connecting');
    setBase(next);
    if (next === base) {
      void refresh();
    }
  }

  function setHours(n: number) {
    if (n === hours) return;
    invalidate();
    setState('connecting');
    setHoursInternal(n);
  }

  const stateRef = useRef<State>('connecting');
  stateRef.current = state;

  useEffect(() => {
    const offline = () => {
      generation.current++;
      requestRef.current?.abort();
      requestRef.current = null;
      setStream(false);
      setState('error');
      setError('Network disconnected. Write actions are disabled until the connection returns.');
      setRefreshing(false);
    };
    const online = () => {
      if (stateRef.current !== 'unauthorized' && stateRef.current !== 'unconfigured') {
        void refresh();
      }
    };

    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    void refresh();
    const timer = setInterval(() => {
      if (stateRef.current === 'connected' || stateRef.current === 'error') {
        void refresh();
      }
    }, 10000);

    return () => {
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
      clearInterval(timer);
      generation.current++;
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [refresh]);

  useEffect(() => {
    if (state !== 'connected' || !snapRef.current) return;
    let stop = () => {};
    function open() {
      stop();
      if (snapRef.current) {
        stop = api.subscribe(base, snapRef.current.cursor, () => void refresh(), setStream);
      }
    }
    open();
    const timer = setInterval(() => {
      if (!navigator.onLine) return;
      open();
    }, 60000);

    return () => {
      clearInterval(timer);
      stop();
    };
  }, [base, state, refresh]);

  const can = (p: Permission) =>
    !!snapshot && state === 'connected' && snapshot.session.permissions.includes(p);

  async function run(command: Command, id: string): Promise<string> {
    if (!can(permissionFor[command.type] as Permission)) {
      throw new Error('A connected and authorized backend session is required.');
    }
    const receipt = await api.submitCommand(base, command, id);
    requestRef.current?.abort();
    requestRef.current = null;
    await refresh();
    return receipt.message || `Committed: ${receipt.status.replaceAll('_', ' ')}`;
  }

  async function login(u: string, p: string): Promise<void> {
    await api.signIn(base, u, p);
    requestRef.current?.abort();
    requestRef.current = null;
    await refresh();
  }

  async function logout(): Promise<void> {
    await api.signOut(base);
    invalidate();
    setState('unauthorized');
    setError('');
  }

  async function download(kind: ExportKind, filters?: Record<string, string>): Promise<void> {
    if (!can('export')) {
      throw new Error('The backend must grant export permission.');
    }
    const blob = await api.exportCSV(base, kind, hours, filters);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fireguard-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <DataContext.Provider
      value={{
        base,
        snapshot,
        state,
        error,
        refreshing,
        stream,
        hours,
        setHours,
        connect,
        refresh,
        can,
        run,
        login,
        logout,
        download,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('Missing DataProvider');
  return ctx;
}
