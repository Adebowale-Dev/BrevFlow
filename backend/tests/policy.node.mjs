import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  roles,
  hasPermission,
  canAccessBranch,
} from '../src/modules/identity/permissions.js';
for (const role of roles) {
  test(role + ' has the expected provisioning and branch boundaries', () => {
    const actor = { role, branchIds: ['assigned'] };
    assert.equal(
      hasPermission(actor, 'employee:write'),
      role === 'SUPER_ADMIN',
    );
    assert.equal(hasPermission(actor, 'branch:create'), role === 'SUPER_ADMIN');
    assert.equal(
      canAccessBranch(actor, 'other'),
      ['SUPER_ADMIN', 'INVENTORY_DIRECTOR', 'EXECUTIVE'].includes(role),
    );
    if (role.endsWith('_CUSTOMER'))
      assert.equal(hasPermission(actor, 'branch:read'), false);
    if (role === 'BRANCH_MANAGER')
      assert.ok(
        canAccessBranch(actor, 'assigned') &&
          hasPermission(actor, 'branch:write'),
      );
  });
}
