import { useQuery, useQueryClient, useIsFetching } from '@tanstack/react-query';
import {
  Building2,
  Warehouse,
  Users,
  ArrowUpRight,
  Plus,
  RefreshCw,
  CalendarDays,
  PackageOpen,
  CalendarClock,
  ChevronRight,
  History,
} from 'lucide-react';
import type { SessionUser } from '@bevflow/shared-types';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';

const metrics = [
  {
    key: 'branches',
    label: 'Branches',
    icon: Building2,
    permission: 'branch:read',
  },
  {
    key: 'warehouses',
    label: 'Warehouses',
    icon: Warehouse,
    permission: 'warehouse:read',
  },
  {
    key: 'employees',
    label: 'Team members',
    icon: Users,
    permission: 'employee:read',
  },
] as const;
type Metric = (typeof metrics)[number]['key'];
type Count = { isError: boolean; data?: { meta?: { total?: number } } };
type Props = {
  user: SessionUser;
  totals: Record<Metric, Count>;
  go: (view: Metric | 'stock' | 'audit-logs', alert?: string) => void;
  addBranch: () => void;
};
const zone = 'Africa/Lagos';
function count(result: Count) {
  return result.isError
    ? 'Unavailable'
    : (result.data?.meta?.total?.toLocaleString('en-NG') ?? '...');
}
function LotLink({ kind, go }: { kind: 'low' | 'expiry'; go: Props['go'] }) {
  const result = useQuery<{ meta: { total: number } }>({
    queryKey: ['stock', 'inventory', 'overview', kind],
    queryFn: () => api.list('inventory', { alert: kind, limit: 1 }),
    refetchInterval: 30000,
  });
  const low = kind === 'low';
  return (
    <button className="lot-link" onClick={() => go('stock', kind)}>
      <span className="tile-icon">
        {low ? <PackageOpen size={20} /> : <CalendarClock size={20} />}
      </span>
      <span>
        {low ? 'Low stock' : 'Expiry watch'}
        <small>
          {low
            ? 'Lots below their stock threshold'
            : 'Expired or due within 30 days'}
        </small>
      </span>
      <strong>{count(result)}</strong>
      <ChevronRight size={16} />
    </button>
  );
}
export function Overview({ user, totals, go, addBranch }: Props) {
  const can = (p: string) => user.permissions.includes(p);
  const inventory = can('stock:read') && can('catalogue:read');
  const audit = can('audit:read');
  const cache = useQueryClient();
  const fetching = useIsFetching();
  const events = useQuery<{ data: { action: string; createdAt: string }[] }>({
    queryKey: ['audit-logs', 'recent'],
    queryFn: () => api.list('audit-logs', { sort: '-createdAt', limit: 3 }),
    enabled: audit,
  });
  const visible = metrics.filter((m) => can(m.permission));
  return (
    <div className="home-view">
      <section className="welcome">
        <p>
          <CalendarDays size={15} />
          {new Date().toLocaleDateString('en-NG', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: zone,
          })}
        </p>
        <h1>Welcome, {user.name.trim().split(/\s+/)[0]}.</h1>
        <div>
          {can('branch:create') && (
            <Button onClick={addBranch}>
              <Plus size={16} />
              Add a branch
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => void cache.invalidateQueries()}
          >
            <RefreshCw className={fetching ? 'animate-spin' : ''} size={15} />
            Refresh
          </Button>
        </div>
      </section>
      {!!visible.length && (
        <section className="home-counts" aria-label="Workspace totals">
          {visible.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => go(key)}
              aria-label={
                'View ' + label.toLowerCase() + ' (' + count(totals[key]) + ')'
              }
            >
              <span className="tile-icon">
                <Icon size={21} />
              </span>
              <span>
                {label}
                <strong>{count(totals[key])}</strong>
              </span>
              <ArrowUpRight size={17} />
            </button>
          ))}
        </section>
      )}
      {(inventory || audit) && (
        <div className="home-panels">
          {inventory && (
            <section className="content-card">
              <h2>Stock alerts</h2>
              <LotLink kind="low" go={go} />
              <LotLink kind="expiry" go={go} />
            </section>
          )}
          {audit && (
            <section className="content-card">
              <h2>
                Recent activity
                <button onClick={() => go('audit-logs')}>
                  View audit trail <ArrowUpRight size={14} />
                </button>
              </h2>
              {events.isError ? (
                <p role="alert">Activity could not be loaded. Try Refresh.</p>
              ) : events.isPending ? (
                <p>Loading activity...</p>
              ) : events.data.data.length ? (
                events.data.data.map(({ action, createdAt }, i) => (
                  <p key={i}>
                    <History size={15} />
                    <span>
                      {action
                        .replace(/[._-]+/g, ' ')
                        .replace(/^./, (c) => c.toUpperCase())}
                    </span>
                    <time dateTime={createdAt}>
                      {new Date(createdAt).toLocaleString('en-NG', {
                        timeZone: zone,
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </time>
                  </p>
                ))
              ) : (
                <p>Changes made by your team will appear here.</p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
