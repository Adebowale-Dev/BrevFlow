'use client';
import { Stock } from './stock';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  Building2,
  Warehouse,
  Users,
  Settings2,
  ShieldCheck,
  Search,
  Plus,
  ArrowUpRight,
  LogOut,
  SunMoon,
  Menu,
  MapPin,
  ArrowRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Leaf,
} from 'lucide-react';
import type { ApiResponse, Branch, SessionUser } from '@bevflow/shared-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, apiError } from '@/lib/api';
import { SignIn } from './sign-in';
import { DataTable } from './data-table';
import {
  ResourceDialog,
  type ResourceKind,
  type ResourceRecord,
} from './resource-dialog';
import { toast } from 'sonner';
type View =
  | 'stock'
  | 'overview'
  | 'branches'
  | 'warehouses'
  | 'employees'
  | 'organizations'
  | 'audit-logs';
type Row = ResourceRecord & {
  role?: string;
  action?: string;
  resourceId?: string;
  createdAt?: string;
  branchIds?: string[];
};
const navigation = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: '' },
  {
    id: 'branches',
    label: 'Branches',
    icon: Building2,
    permission: 'branch:read',
  },
  {
    id: 'warehouses',
    label: 'Warehouses',
    icon: Warehouse,
    permission: 'warehouse:read',
  },
  {
    id: 'stock',
    label: 'Products & stock',
    icon: Warehouse,
    permission: 'catalogue:read',
  },
  {
    id: 'employees',
    label: 'People',
    icon: Users,
    permission: 'employee:read',
  },
  {
    id: 'organizations',
    label: 'Organization',
    icon: Settings2,
    permission: 'organization:read',
  },
  {
    id: 'audit-logs',
    label: 'Audit trail',
    icon: ShieldCheck,
    permission: 'audit:read',
  },
] as const;
export function Dashboard() {
  const cache = useQueryClient();
  const { resolvedTheme, setTheme } = useTheme();
  const [view, setView] = useState<View>('overview'),
    [search, setSearch] = useState(''),
    [page, setPage] = useState(1),
    [status, setStatus] = useState(''),
    [menu, setMenu] = useState(false),
    [editing, setEditing] = useState<{
      kind: ResourceKind;
      record?: ResourceRecord;
    } | null>(null);
  const me = useQuery<SessionUser>({
    queryKey: ['me'],
    queryFn: api.currentUser,
  });
  const can = (p: string) => !!me.data?.permissions.includes(p);
  const branches = useQuery<ApiResponse<Branch[]>>({
    queryKey: ['branches', 'all'],
    queryFn: () => api.list('branches', { limit: 100 }),
    enabled: can('branch:read'),
  });
  const warehouses = useQuery<ApiResponse<Row[]>>({
    queryKey: ['warehouses', 'count'],
    queryFn: () => api.list('warehouses', { limit: 1 }),
    enabled: can('warehouse:read'),
  });
  const employees = useQuery<ApiResponse<Row[]>>({
    queryKey: ['employees', 'count'],
    queryFn: () => api.list('employees', { limit: 1 }),
    enabled: can('employee:read'),
  });
  const organization = useQuery<ResourceRecord | null>({
    queryKey: ['organizations'],
    queryFn: api.organization,
    enabled: can('organization:read'),
  });
  const resource = view === 'overview' ? 'branches' : view;
  const records = useQuery<ApiResponse<Row[]>>({
    queryKey: [resource, 'list', search, page, status],
    queryFn: () =>
      api.list(resource, {
        search,
        page,
        limit: 10,
        ...(status ? { active: status } : {}),
        sort: resource === 'audit-logs' ? '-createdAt' : 'name',
      }),
    enabled:
      !!me.data &&
      resource !== 'stock' &&
      resource !== 'organizations' &&
      can(
        navigation.find((n) => n.id === resource)?.permission ?? 'branch:read',
      ),
  });
  function go(next: View) {
    setView(next);
    setSearch('');
    setPage(1);
    setStatus('');
    setMenu(false);
  }
  async function logout() {
    try {
      await api.logout();
      cache.setQueryData(['me'], null);
      cache.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      setView('overview');
    } catch (e) {
      toast.error(apiError(e));
    }
  }
  if (me.isPending)
    return (
      <main className="loading-screen" aria-label="Loading workspace">
        <div className="brand">
          <span className="brand-mark">b.</span>BevFlow
        </div>
        <div className="skeleton" />
      </main>
    );
  if (!me.data)
    return (
      <SignIn
        onSuccess={() => {
          void me.refetch();
        }}
      />
    );
  const isEmployee = !['BUSINESS_CUSTOMER', 'INDIVIDUAL_CUSTOMER'].includes(
    me.data.role,
  );
  if (!isEmployee)
    return (
      <main className="loading-screen">
        <h1>Employee workspace</h1>
        <p>This account does not have access to management operations.</p>
        <Button onClick={logout}>Sign out</Button>
      </main>
    );
  const current = navigation.find((n) => n.id === view)!;
  const writePermission =
    resource === 'branches'
      ? 'branch:create'
      : resource === 'warehouses'
        ? 'warehouse:write'
        : resource === 'employees'
          ? 'employee:write'
          : '';
  const editable =
    (resource === 'branches' && can('branch:write')) ||
    (resource === 'warehouses' && can('warehouse:write'));
  const columns: ColumnDef<Row>[] =
    resource === 'audit-logs'
      ? [
          { accessorKey: 'action', header: 'Action' },
          { accessorKey: 'resourceId', header: 'Record reference' },
          {
            accessorKey: 'createdAt',
            header: 'Recorded',
            cell: ({ row }) =>
              new Date(row.original.createdAt!).toLocaleString('en-NG', {
                timeZone: 'Africa/Lagos',
              }),
          },
        ]
      : [
          {
            accessorKey: 'name',
            header: resource === 'employees' ? 'Team member' : 'Name',
            cell: ({ row }) => (
              <div className="table-name">
                <span className="table-initial">
                  {row.original.name?.slice(0, 1)}
                </span>
                <div>
                  <strong>{row.original.name}</strong>
                  <small>{row.original.code ?? row.original.email}</small>
                </div>
              </div>
            ),
          },
          {
            accessorKey: resource === 'employees' ? 'role' : 'address',
            header: resource === 'employees' ? 'Role' : 'Location',
            cell: ({ getValue }) =>
              String(getValue() ?? '—').replaceAll('_', ' '),
          },
          {
            accessorKey: 'active',
            header: 'Status',
            cell: ({ getValue }) => (
              <span className={getValue() ? 'status active' : 'status'}>
                <i />
                {getValue() ? 'Active' : 'Inactive'}
              </span>
            ),
          },
          ...(editable
            ? [
                {
                  id: 'actions',
                  header: '',
                  cell: ({ row }: { row: { original: Row } }) => (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setEditing({
                          kind: resource as ResourceKind,
                          record: row.original,
                        })
                      }
                    >
                      Edit
                      <ArrowUpRight size={14} />
                    </Button>
                  ),
                },
              ]
            : []),
        ];
  return (
    <div className="workspace">
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <button type="button" onClick={() => go('overview')} className="brand">
          <span className="brand-mark">b.</span>BevFlow
        </button>
        <div className="organization-switch">
          <span className="org-icon">
            <Building2 size={19} />
          </span>
          <div>
            <strong>{organization.data?.name ?? 'Your organization'}</strong>
            <small>Management workspace</small>
          </div>
        </div>
        <p className="nav-caption">WORKSPACE</p>
        <nav aria-label="Main navigation">
          {navigation
            .filter((n) => !n.permission || can(n.permission))
            .map((n) => (
              <button
                key={n.id}
                onClick={() => go(n.id)}
                className={view === n.id ? 'nav-item selected' : 'nav-item'}
                aria-current={view === n.id ? 'page' : undefined}
              >
                <n.icon size={18} />
                {n.label}
                {view === n.id && <span className="nav-dot" />}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="scope-note">
            <ShieldCheck size={18} />
            <p>Your workspace is scoped to your role and assigned branches.</p>
          </div>
          <div className="user-card">
            <span className="avatar">{me.data.name.slice(0, 1)}</span>
            <div>
              <strong>{me.data.name}</strong>
              <small>{me.data.role.replaceAll('_', ' ').toLowerCase()}</small>
            </div>
            <button onClick={logout} aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-toggle"
              aria-label="Toggle navigation"
              onClick={() => setMenu(!menu)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{current.label}</strong>
          </div>
          <div className="topbar-right">
            <span className="timezone">Africa / Lagos</span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle light and dark theme"
              onClick={() =>
                setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
            >
              <SunMoon size={19} />
            </Button>
            <span className="avatar small">{me.data.name.slice(0, 1)}</span>
          </div>
        </header>
        <main className="main-content">
          {view === 'stock' ? (
            <Stock user={me.data} />
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <p className="eyebrow">
                    {view === 'overview'
                      ? 'YOUR BUSINESS, CONNECTED'
                      : 'OPERATIONS / ' + current.label.toUpperCase()}
                  </p>
                  <h1>
                    {view === 'overview'
                      ? 'A clear view of your network.'
                      : current.label}
                  </h1>
                  <p className="muted">
                    {view === 'overview'
                      ? 'Manage the places and people that keep BevFlow moving.'
                      : view === 'organizations'
                        ? 'The details that define your company.'
                        : 'View and manage records within your assigned scope.'}
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => void cache.invalidateQueries()}
                >
                  <RefreshCw size={15} />
                  Refresh
                </Button>
              </div>
              {view === 'overview' && (
                <>
                  <section className="overview-banner">
                    <div>
                      <span className="banner-tag">
                        <Leaf size={13} />
                        WORKSPACE FOUNDATION
                      </span>
                      <h2>
                        Great operations start
                        <br />
                        with strong connections.
                      </h2>
                      <p>
                        Bring your branches, warehouses, and people into one
                        place.
                      </p>
                      {can('branch:create') && (
                        <Button
                          onClick={() => setEditing({ kind: 'branches' })}
                        >
                          Add a branch
                          <ArrowUpRight size={17} />
                        </Button>
                      )}
                    </div>
                    <div className="network-art" aria-hidden="true">
                      <div className="network-orbit orbit-one" />
                      <div className="network-orbit orbit-two" />
                      <div className="network-center">
                        <span>b.</span>
                      </div>
                      <div className="network-node node-one">
                        <Warehouse size={25} />
                      </div>
                      <div className="network-node node-two">
                        <Building2 size={25} />
                      </div>
                      <div className="network-node node-three">
                        <Users size={25} />
                      </div>
                    </div>
                  </section>
                  <section className="stats-grid" aria-label="Workspace totals">
                    {[
                      {
                        label: 'Distribution branches',
                        result: branches,
                        permission: 'branch:read',
                        icon: Building2,
                        view: 'branches',
                      },
                      {
                        label: 'Warehouses',
                        result: warehouses,
                        permission: 'warehouse:read',
                        icon: Warehouse,
                        view: 'warehouses',
                      },
                      {
                        label: 'Team members',
                        result: employees,
                        permission: 'employee:read',
                        icon: Users,
                        view: 'employees',
                      },
                    ]
                      .filter((item) => can(item.permission))
                      .map((item) => (
                        <button
                          className="stat-card"
                          key={item.label}
                          onClick={() => go(item.view as View)}
                        >
                          <div className="stat-top">
                            <span>{item.label}</span>
                            <item.icon size={19} />
                          </div>
                          <strong>
                            {item.result.isError
                              ? '—'
                              : (item.result.data?.meta?.total ?? '…')}
                          </strong>
                          <div className="stat-bottom">
                            <span>
                              {item.result.isError
                                ? 'Unable to load'
                                : 'Within your access scope'}
                            </span>
                            <ArrowUpRight size={16} />
                          </div>
                        </button>
                      ))}
                  </section>
                </>
              )}
              {view === 'organizations' ? (
                <section className="content-card organization-card">
                  <div className="section-heading">
                    <div>
                      <h2>Company profile</h2>
                      <p className="muted">
                        Default currency: NGN · Timezone: Africa/Lagos
                      </p>
                    </div>
                    {can('organization:write') && (
                      <Button
                        onClick={() =>
                          setEditing({
                            kind: 'organizations',
                            record: organization.data ?? undefined,
                          })
                        }
                      >
                        {organization.data
                          ? 'Edit profile'
                          : 'Set up organization'}
                      </Button>
                    )}
                  </div>
                  {organization.isError ? (
                    <p role="alert" className="error-box">
                      {apiError(organization.error)}
                    </p>
                  ) : organization.data ? (
                    <dl className="profile-grid">
                      {['name', 'email', 'phone', 'address'].map((key) => (
                        <div key={key}>
                          <dt>{key}</dt>
                          <dd>
                            {String(
                              organization.data?.[
                                key as keyof ResourceRecord
                              ] || 'Not provided',
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <div className="empty-state">
                      <Building2 size={32} />
                      <h3>Give your organization a home.</h3>
                      <p>Add company details to personalize your workspace.</p>
                    </div>
                  )}
                </section>
              ) : can(
                  navigation.find((n) => n.id === resource)?.permission ??
                    'branch:read',
                ) ? (
                <section className="content-card">
                  <div className="section-heading">
                    <div>
                      <h2>
                        {view === 'overview'
                          ? 'Your branch network'
                          : current.label}
                      </h2>
                      <p className="muted">
                        {records.data?.meta?.total ?? 0} records in your scope
                      </p>
                    </div>
                    {view === 'overview' ? (
                      <Button variant="ghost" onClick={() => go('branches')}>
                        View all branches
                        <ArrowRight size={16} />
                      </Button>
                    ) : (
                      writePermission &&
                      can(writePermission) && (
                        <Button
                          onClick={() =>
                            setEditing({ kind: resource as ResourceKind })
                          }
                        >
                          <Plus size={16} />
                          Add{' '}
                          {resource === 'employees'
                            ? 'employee'
                            : resource === 'warehouses'
                              ? 'warehouse'
                              : 'branch'}
                        </Button>
                      )
                    )}
                  </div>
                  <div className="table-toolbar">
                    {resource !== 'audit-logs' && (
                      <div className="search-field">
                        <Search size={17} />
                        <Input
                          aria-label="Search records"
                          placeholder="Search by name…"
                          value={search}
                          onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                          }}
                        />
                      </div>
                    )}
                    {['branches', 'warehouses'].includes(resource) && (
                      <select
                        aria-label="Filter by status"
                        value={status}
                        onChange={(e) => {
                          setStatus(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="">All statuses</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                      </select>
                    )}
                  </div>
                  {records.isPending ? (
                    <div className="table-loading" aria-label="Loading records">
                      {[1, 2, 3].map((i) => (
                        <div className="skeleton" key={i} />
                      ))}
                    </div>
                  ) : records.isError ? (
                    <div className="empty-state">
                      <p role="alert" className="error-box">
                        {apiError(records.error)}
                      </p>
                      <Button
                        variant="outline"
                        onClick={() => records.refetch()}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : records.data?.data.length ? (
                    <DataTable data={records.data.data} columns={columns} />
                  ) : (
                    <div className="empty-state">
                      <MapPin size={32} />
                      <h3>
                        {search
                          ? 'No matching records.'
                          : 'A fresh start for your network.'}
                      </h3>
                      <p>
                        {search
                          ? 'Try a different name or filter.'
                          : 'Your records will appear here once they are added.'}
                      </p>
                    </div>
                  )}
                  <div className="pagination">
                    <span>
                      Page {page} of{' '}
                      {Math.max(
                        1,
                        Math.ceil((records.data?.meta?.total ?? 0) / 10),
                      )}
                    </span>
                    <div>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Previous page"
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                      >
                        <ChevronLeft size={16} />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label="Next page"
                        disabled={page * 10 >= (records.data?.meta?.total ?? 0)}
                        onClick={() => setPage(page + 1)}
                      >
                        <ChevronRight size={16} />
                      </Button>
                    </div>
                  </div>
                </section>
              ) : (
                <section className="content-card empty-state">
                  <ShieldCheck size={32} />
                  <h2>Your account is ready.</h2>
                  <p>
                    Your operational tools will appear as they become available
                    for your role.
                  </p>
                </section>
              )}
            </>
          )}
          <footer className="workspace-footer">
            <span>BevFlow · Operations workspace</span>
            <span>Built around your business.</span>
          </footer>
        </main>
      </div>
      {editing && (
        <ResourceDialog
          {...editing}
          branches={branches.data?.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => void cache.invalidateQueries()}
        />
      )}
    </div>
  );
}
