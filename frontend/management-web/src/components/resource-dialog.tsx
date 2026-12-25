'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, apiError } from '@/lib/api';
import type { Branch } from '@bevflow/shared-types';
import { toast } from 'sonner';
export type ResourceKind =
  'branches' | 'warehouses' | 'employees' | 'organizations';
export type ResourceRecord = {
  _id?: string;
  name?: string;
  code?: string;
  email?: string;
  phone?: string;
  address?: string;
  operatingHours?: string;
  deliveryZones?: string[];
  deliveryEnabled?: boolean;
  pickupEnabled?: boolean;
  active?: boolean;
  branchId?: string;
};
export function ResourceDialog({
  kind,
  record,
  branches,
  onClose,
  onSaved,
}: {
  kind: ResourceKind;
  record?: ResourceRecord;
  branches: Branch[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const titles = {
    branches: 'branch',
    warehouses: 'warehouse',
    employees: 'employee',
    organizations: 'organization',
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const body: Record<string, unknown> = Object.fromEntries(form.entries());
    if (kind === 'branches') {
      body.deliveryZones = String(body.deliveryZones || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      for (const field of ['active', 'pickupEnabled', 'deliveryEnabled'])
        body[field] = form.has(field);
    }
    if (kind === 'warehouses') body.active = form.has('active');
    if (kind === 'employees') body.branchIds = form.getAll('branchIds');
    try {
      await api.save(kind, body, record?._id);
      toast.success('Saved successfully');
      onSaved();
      onClose();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  const field = (
    name: string,
    label: string,
    required = true,
    type = 'text',
  ) => (
    <label key={name}>
      {label}
      <Input
        name={name}
        type={type}
        required={required}
        defaultValue={String(record?.[name as keyof ResourceRecord] ?? '')}
        minLength={name === 'password' ? 12 : undefined}
        maxLength={name === 'password' ? 72 : 300}
      />
    </label>
  );
  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      className="resource-dialog"
      aria-labelledby="dialog-title"
    >
      <form onSubmit={submit}>
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">WORKSPACE SETUP</p>
            <h2 id="dialog-title">
              {record ? 'Edit' : 'Add'} {titles[kind]}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </Button>
        </div>
        <div className="form-stack">
          {field('name', kind === 'employees' ? 'Full name' : 'Name')}
          {(kind === 'branches' || kind === 'warehouses') &&
            field('code', 'Code (uppercase letters, numbers or hyphens)')}
          {kind !== 'employees' && field('address', 'Address')}
          {kind === 'organizations' && (
            <>
              {field('email', 'Company email', true, 'email')}
              {field('phone', 'Phone', false, 'tel')}
            </>
          )}
          {kind === 'branches' && (
            <>
              {field('operatingHours', 'Operating hours')}
              <label>
                Delivery zones (comma-separated)
                <Input
                  name="deliveryZones"
                  defaultValue={record?.deliveryZones?.join(', ')}
                />
              </label>
              <div className="check-row">
                {(['active', 'pickupEnabled', 'deliveryEnabled'] as const).map(
                  (key, i) => (
                    <label key={key}>
                      <input
                        type="checkbox"
                        name={key}
                        defaultChecked={
                          record?.[key] ?? key !== 'deliveryEnabled'
                        }
                      />
                      {['Active', 'Warehouse pickup', 'Company delivery'][i]}
                    </label>
                  ),
                )}
              </div>
            </>
          )}
          {kind === 'warehouses' && (
            <>
              {!record && (
                <label>
                  Branch
                  <select name="branchId" required defaultValue="">
                    <option value="" disabled>
                      Select a branch
                    </option>
                    {branches
                      .filter((b) => b.active)
                      .map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label className="check-row">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={record?.active ?? true}
                />
                Active warehouse
              </label>
            </>
          )}
          {kind === 'employees' && (
            <>
              {field('email', 'Work email', true, 'email')}
              {field(
                'password',
                'Initial password (12–72 characters)',
                true,
                'password',
              )}
              <label>
                Role
                <select name="role" required defaultValue="">
                  <option value="" disabled>
                    Select a role
                  </option>
                  {[
                    'EXECUTIVE',
                    'PRODUCTION_OFFICER',
                    'INVENTORY_DIRECTOR',
                    'BRANCH_MANAGER',
                    'WAREHOUSE_OFFICER',
                    'SALES_OFFICER',
                    'FINANCE_OFFICER',
                    'MARKETING_MANAGER',
                    'CUSTOMER_SUPPORT_OFFICER',
                    'LOGISTICS_OFFICER',
                    'DELIVERY_DRIVER',
                  ].map((role) => (
                    <option key={role}>{role}</option>
                  ))}
                </select>
              </label>
              <fieldset>
                <legend>Assigned branches</legend>
                <p className="muted text-sm">
                  Required except for executives and inventory directors, who
                  have organization-wide scope.
                </p>
                {branches
                  .filter((b) => b.active)
                  .map((b) => (
                    <label className="check-row" key={b._id}>
                      <input type="checkbox" name="branchIds" value={b._id} />
                      {b.name}
                    </label>
                  ))}
              </fieldset>
            </>
          )}
          {error && (
            <p role="alert" className="error-box">
              {error}
            </p>
          )}
        </div>
        <div className="dialog-actions">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save ' + titles[kind]}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
