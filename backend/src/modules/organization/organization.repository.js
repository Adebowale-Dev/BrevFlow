import { globalRoles } from '../identity/permissions.js';
export function branchFilter(actor, field = 'branchId') {
  return globalRoles.includes(actor.role)
    ? {}
    : { [field]: { $in: actor.branchIds } };
}
export function searchFilter(search) {
  return search
    ? {
        name: {
          $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
          $options: 'i',
        },
      }
    : {};
}
