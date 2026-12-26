'use client';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { api, apiError } from '@/lib/api';
import { toast } from 'sonner';
import type { SessionUser } from '@bevflow/shared-types';

type Row = { _id: string; [key: string]: unknown };
const pages = [
  [
    'categories',
    'Categories',
    'catalogue:read',
    'catalogue:write',
    'name',
    'name active',
  ],
  [
    'products',
    'Products',
    'catalogue:read',
    'catalogue:write',
    'categoryId name description imageUrl',
    'name categoryId description imageUrl active',
  ],
  [
    'variants',
    'Variants',
    'catalogue:read',
    'catalogue:write',
    'productId sku barcode sizeMl packaging unitsPerPack minPacks lowStock returnable',
    'sku productId barcode sizeMl packaging unitsPerPack minPacks lowStock returnable active',
  ],
  [
    'price-bands',
    'HQ limits',
    'price:read',
    'band:write',
    'variantId tier minKobo maxKobo',
    'variantId tier minKobo maxKobo revision',
  ],
  [
    'prices',
    'Branch prices',
    'price:read',
    'price:write',
    'branchId variantId tier minPacks priceKobo startsAt exception',
    'branchId variantId tier minPacks priceKobo startsAt status bandRevision',
  ],
  [
    'production-batches',
    'Production batches',
    'stock:read',
    'batch:write',
    'warehouseId variantId number manufacturedAt expiresAt quantity',
    'number warehouseId variantId manufacturedAt expiresAt quantity approved rejected quarantined status notes',
  ],
  [
    'inventory',
    'Inventory',
    'stock:read',
    '',
    '',
    'warehouseId variantId batchId available reserved inTransit damaged expired quarantined returned expiresAt',
  ],
  [
    'stock-transfers',
    'Transfers',
    'stock:read',
    'stock:write',
    'inventoryId toWarehouseId quantity',
    'warehouseId toWarehouseId variantId batchId quantity status',
  ],
  [
    'stock-counts',
    'Stock counts',
    'stock:read',
    'stock:write',
    'inventoryId condition counted reason',
    'warehouseId variantId batchId expected condition counted reason status',
  ],
  [
    'stock-reservations',
    'Reservations',
    'stock:read',
    'reserve:write',
    'branchId variantId quantity minutes',
    'branchId variantId quantity expiresAt status',
  ],
  [
    'stock-movements',
    'Movements',
    'stock:read',
    '',
    '',
    'createdAt warehouseId variantId batchId action delta',
  ],
];
const options: Record<string, string[]> = {
  condition: ['COUNT', 'DAMAGED', 'QUARANTINED'],
  tier: ['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'],
  packaging: ['BOTTLE', 'CAN', 'CARTON', 'CRATE', 'PACK'],
};
const refs: Record<string, string> = {
  categoryId: 'categories',
  productId: 'products',
  variantId: 'variants',
  branchId: 'branches',
  warehouseId: 'warehouses',
  toWarehouseId: 'stock-transfers/destinations',
  batchId: 'production-batches',
  inventoryId: 'inventory',
};
const numbers =
  'sizeMl unitsPerPack minPacks lowStock minKobo maxKobo priceKobo quantity approved rejected quarantined minutes counted'.split(
    ' ',
  );
const labels: Record<string, string> = {
  sku: 'SKU',
  sizeMl: 'Size (ml)',
  minPacks: 'Minimum packs',
  unitsPerPack: 'Units per pack',
  lowStock: 'Low stock threshold',
  priceKobo: 'Price per pack (kobo)',
  minKobo: 'Minimum (kobo)',
  maxKobo: 'Maximum (kobo)',
  inventoryId: 'Stock lot',
  toWarehouseId: 'Destination warehouse',
  exception: 'Request an exception',
  imageUrl: 'Image URL (HTTPS)',
  number: 'Batch number',
  counted: 'Remaining available units',
  minutes: 'Hold time (1–120 minutes)',
};
const label = (key: string) =>
  labels[key] ??
  key
    .replace(/Id$/, '')
    .replace(/[A-Z]/g, (l) => ' ' + l.toLowerCase())
    .replace(/^./, (l) => l.toUpperCase());
function pretty(value: unknown, key: string) {
  if (value == null) return '—';
  if (key.endsWith('At'))
    return new Date(String(value)).toLocaleString('en-NG', {
      timeZone: 'Africa/Lagos',
    });
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (key === 'delta')
    return Object.entries(value)
      .filter(([, v]) => v)
      .map(([k, v]) => k + ' ' + (Number(v) > 0 ? '+' : '') + v)
      .join(', ');
  return String(value);
}
export function Stock({
  user,
  initialAlert = '',
}: {
  user: SessionUser;
  initialAlert?: string;
}) {
  const can = (permission: string) => user.permissions.includes(permission);
  const visible = pages.filter((p) => can(p[2]));
  const [tab, setTab] = useState(initialAlert ? 'inventory' : visible[0][0]);
  const selected = visible.find((p) => p[0] === tab) ?? visible[0];
  return (
    <>
      <div className="stock-tabs">
        {visible.map(([key, title]) => (
          <Button
            key={key}
            variant={selected[0] === key ? 'default' : 'outline'}
            onClick={() => setTab(key)}
          >
            {title}
          </Button>
        ))}
      </div>
      <StockPage
        key={selected[0]}
        pageInfo={selected}
        user={user}
        initialAlert={initialAlert}
      />
    </>
  );
}
function StockPage({
  initialAlert,
  pageInfo,
  user,
}: {
  initialAlert: string;
  pageInfo: string[];
  user: SessionUser;
}) {
  const [kind, title, , permission, create, columns] = pageInfo;
  const [page, setPage] = useState(1),
    [alert, setAlert] = useState(kind === 'inventory' ? initialAlert : ''),
    [editor, setEditor] = useState<{
      fields: string;
      row?: Row;
      action?: string;
    } | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const cache = useQueryClient();
  const can = (p: string) => user.permissions.includes(p);
  const list = useQuery<{ data: Row[]; meta: { total: number } }>({
    queryKey: ['stock', kind, page, alert],
    queryFn: () =>
      api.list(kind, { page, limit: 15, alert: alert || undefined }),
    refetchInterval: 30000,
  });
  const lookups = useQuery<Record<string, Row[]>>({
    queryKey: ['stock-options', user.id, kind],
    queryFn: async () => {
      const keys = [
        ...new Set(
          (columns + ' ' + create)
            .split(' ')
            .map((k) => refs[k])
            .filter(Boolean),
        ),
      ];
      if (keys.includes('inventory'))
        keys.push('warehouses', 'variants', 'production-batches');
      return Object.fromEntries(
        await Promise.all(
          [...new Set(keys)].map(async (key) => [key, await api.options(key)]),
        ),
      );
    },
  });
  function display(key: string, value: unknown): string {
    const r = lookups.data?.[refs[key]]?.find((x) => x._id === value);
    if (!r) return pretty(value, key);
    if (key === 'inventoryId')
      return ['warehouseId', 'variantId', 'batchId', 'available']
        .map((k) => display(k, r[k]))
        .join(' · ');
    if (key === 'toWarehouseId') return r.name + ' ? ' + r.code;
    return String(r.name ?? r.sku ?? r.number ?? value);
  }
  function actions(row: Row) {
    const choices: string[] = [];
    const own = user.id === row.requestedBy;
    const scoped = (key: string) =>
      ['SUPER_ADMIN', 'INVENTORY_DIRECTOR'].includes(user.role) ||
      user.branchIds.includes(String(row[key]));
    if (
      ['categories', 'products', 'variants'].includes(kind) &&
      can(permission)
    )
      choices.push('edit', row.active ? 'deactivate' : 'activate');
    if (
      kind === 'production-batches' &&
      row.status === 'PENDING' &&
      can('batch:inspect')
    )
      choices.push('inspect');
    if (
      row.status === 'PENDING' &&
      !own &&
      ['prices', 'stock-counts', 'stock-transfers'].includes(kind) &&
      scoped('branchId') &&
      can(kind === 'prices' ? 'price:approve' : 'stock:approve')
    )
      choices.push('approve', 'reject');
    if (kind === 'stock-transfers' && can('stock:write')) {
      if (row.status === 'APPROVED' && scoped('branchId'))
        choices.push('dispatch');
      if (row.status === 'IN_TRANSIT' && scoped('toBranchId'))
        choices.push('receive');
    }
    if (row.status === 'HELD' && can('reserve:write')) choices.push('release');
    return choices.map((action) => (
      <Button
        key={action}
        variant="outline"
        size="sm"
        onClick={() => {
          setError('');
          setEditor({
            row,
            action,
            fields:
              action === 'inspect'
                ? 'approved rejected quarantined notes'
                : action === 'edit'
                  ? kind === 'variants'
                    ? 'minPacks lowStock'
                    : create.replace('categoryId ', '')
                  : '',
          });
        }}
      >
        {label(action)}
      </Button>
    ));
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    const { action, row, fields } = editor;
    const form = new FormData(event.currentTarget);
    const body: Record<string, unknown> = {};
    setBusy(true);
    setError('');
    try {
      if (!fields)
        Object.assign(
          body,
          action === 'activate' || action === 'deactivate'
            ? { active: action === 'activate' }
            : { action },
        );
      else
        for (const k of fields.split(' ')) {
          const v = String(form.get(k) ?? '').trim();
          if (['returnable', 'exception'].includes(k)) body[k] = form.has(k);
          else if (v)
            body[k] = numbers.includes(k)
              ? Number(v)
              : k.endsWith('At')
                ? new Date(v).toISOString()
                : v;
        }
      await api.save(kind, body, row?._id);
      setEditor(null);
      toast.success('Saved');
      await cache.invalidateQueries({
        predicate: (q) => String(q.queryKey[0]).startsWith('stock'),
      });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p className="muted">
            {list.data?.meta.total ?? 0} records · Stock in individual units ·
            Times shown in Lagos
          </p>
        </div>
        {can(permission) && (
          <Button
            onClick={() => {
              setError('');
              setEditor({ fields: create });
            }}
          >
            {kind === 'price-bands' ? 'Set limits' : 'Add record'}
          </Button>
        )}
      </div>
      {kind === 'inventory' && (
        <div className="table-toolbar">
          <select
            aria-label="Stock alerts"
            value={alert}
            onChange={(e) => {
              setAlert(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All stock lots</option>
            <option value="low">Low stock by lot</option>
            <option value="expiry">Expired or due within 30 days</option>
          </select>
        </div>
      )}
      {(list.error || lookups.error) && (
        <p role="alert">{apiError(list.error ?? lookups.error)}</p>
      )}
      {list.isPending ? (
        <p className="empty-state">Loading…</p>
      ) : list.data?.data.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Actions</th>
                {columns.split(' ').map((k) => (
                  <th key={k}>{label(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.data.data.map((row) => (
                <tr key={row._id}>
                  <td>{actions(row)}</td>
                  {columns.split(' ').map((k) => (
                    <td key={k}>
                      {k === 'imageUrl' && row[k] ? (
                        <a
                          href={String(row[k])}
                          target="_blank"
                          rel="noreferrer"
                        >
                          View image
                        </a>
                      ) : (
                        display(k, row[k])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">No matching records.</p>
      )}
      <div className="pagination">
        <Button
          variant="outline"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        Page {page}
        <Button
          variant="outline"
          disabled={page * 15 >= (list.data?.meta.total ?? 0)}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
      {editor && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          className="resource-dialog"
          onCancel={() => setEditor(null)}
        >
          <form onSubmit={save}>
            <h2>
              {label(editor.action ?? 'add')} · {title}
            </h2>
            {kind === 'price-bands' && (
              <p>
                Changing limits retires existing prices for this SKU and tier.
                Set new branch prices afterwards.
              </p>
            )}
            {editor.row && (
              <p>
                {columns
                  .split(' ')
                  .slice(0, 5)
                  .map((k) => display(k, editor.row?.[k]))
                  .join(' · ')}
              </p>
            )}
            <div className="form-stack">
              {editor.fields
                .split(' ')
                .filter(Boolean)
                .map((k) => (
                  <label key={k}>
                    {label(k)}
                    {refs[k] || options[k] ? (
                      <select name={k} required defaultValue="">
                        <option value="">Select…</option>
                        {options[k]?.map((v) => <option key={v}>{v}</option>) ??
                          lookups.data?.[refs[k]]
                            ?.filter((r) => r.active !== false)
                            .map((r) => (
                              <option key={r._id} value={r._id}>
                                {display(k, r._id)}
                              </option>
                            ))}
                      </select>
                    ) : ['returnable', 'exception'].includes(k) ? (
                      <input type="checkbox" name={k} />
                    ) : (
                      <input
                        name={k}
                        required={
                          ![
                            'imageUrl',
                            'description',
                            'barcode',
                            'startsAt',
                          ].includes(k)
                        }
                        defaultValue={String(editor.row?.[k] ?? '')}
                        type={
                          numbers.includes(k)
                            ? 'number'
                            : k.endsWith('At')
                              ? 'datetime-local'
                              : k === 'imageUrl'
                                ? 'url'
                                : 'text'
                        }
                        min={0}
                      />
                    )}
                  </label>
                ))}
            </div>
            {error && (
              <p role="alert" className="error-box">
                {error}
              </p>
            )}
            <div className="dialog-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditor(null)}
              >
                Cancel
              </Button>
              <Button disabled={busy}>{busy ? 'Saving…' : 'Confirm'}</Button>
            </div>
          </form>
        </dialog>
      )}
    </section>
  );
}
