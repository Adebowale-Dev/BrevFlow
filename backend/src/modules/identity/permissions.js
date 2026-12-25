export const roles = [
  'SUPER_ADMIN',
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
  'BUSINESS_CUSTOMER',
  'INDIVIDUAL_CUSTOMER',
];
export const permissions = [
  'catalogue:read',
  'catalogue:write',
  'price:read',
  'price:write',
  'price:approve',
  'band:write',
  'batch:write',
  'batch:inspect',
  'stock:read',
  'stock:write',
  'stock:approve',
  'reserve:write',
  'organization:read',
  'organization:write',
  'branch:read',
  'branch:create',
  'branch:write',
  'warehouse:read',
  'warehouse:write',
  'employee:read',
  'employee:write',
  'audit:read',
];
export const grants = {
  SUPER_ADMIN: permissions,
  EXECUTIVE: [
    'organization:read',
    'branch:read',
    'warehouse:read',
    'employee:read',
    'audit:read',
  ],
  INVENTORY_DIRECTOR: [
    'organization:read',
    'branch:read',
    'warehouse:read',
    'warehouse:write',
  ],
  BRANCH_MANAGER: [
    'organization:read',
    'branch:read',
    'branch:write',
    'warehouse:read',
    'warehouse:write',
    'employee:read',
  ],
  WAREHOUSE_OFFICER: ['branch:read', 'warehouse:read'],
  PRODUCTION_OFFICER: ['branch:read', 'warehouse:read'],
  SALES_OFFICER: ['branch:read'],
  FINANCE_OFFICER: ['branch:read'],
  MARKETING_MANAGER: ['branch:read'],
  CUSTOMER_SUPPORT_OFFICER: ['branch:read'],
  LOGISTICS_OFFICER: ['branch:read', 'warehouse:read'],
  DELIVERY_DRIVER: [],
  BUSINESS_CUSTOMER: [],
  INDIVIDUAL_CUSTOMER: [],
};
const scopeGrants = {
  EXECUTIVE: ['catalogue:read', 'price:read', 'stock:read'],
  INVENTORY_DIRECTOR: [
    'catalogue:read',
    'stock:read',
    'stock:write',
    'stock:approve',
    'batch:inspect',
    'price:read',
  ],
  PRODUCTION_OFFICER: ['catalogue:read', 'stock:read', 'batch:write'],
  BRANCH_MANAGER: [
    'catalogue:read',
    'price:read',
    'price:write',
    'stock:read',
    'stock:write',
    'stock:approve',
    'reserve:write',
  ],
  WAREHOUSE_OFFICER: ['catalogue:read', 'stock:read', 'stock:write'],
  SALES_OFFICER: ['catalogue:read', 'price:read'],
  FINANCE_OFFICER: ['catalogue:read', 'price:read', 'price:approve'],
};
for (const [role, extra] of Object.entries(scopeGrants))
  grants[role].push(...extra);
export const globalRoles = ['SUPER_ADMIN', 'EXECUTIVE', 'INVENTORY_DIRECTOR'];
export function hasPermission(actor, permission) {
  return grants[actor.role].includes(permission);
}
export function canAccessBranch(actor, id) {
  return globalRoles.includes(actor.role) || actor.branchIds.includes(id);
}
