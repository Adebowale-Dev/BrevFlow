import { z } from 'zod';
import { policy } from '../modules/stock/routes.js';
import {
  create,
  updates,
  inspection,
  decision,
  quote,
} from '../modules/stock/validation.js';
const response = { description: 'Successful response' };
const protectedOperation = (summary, body) => ({
  summary,
  security: [{ bearerAuth: [] }],
  ...(body
    ? {
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: `#/components/schemas/${body}` },
            },
          },
        },
      }
    : {}),
  responses: {
    200: response,
    201: response,
    400: { description: 'Invalid input' },
    401: { description: 'Authentication required' },
    403: { description: 'Permission or branch scope denied' },
    409: { description: 'Duplicate record' },
  },
});
const idParameter = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'string', pattern: '^[a-f0-9]{24}$' },
};
const listParameters = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
  {
    name: 'limit',
    in: 'query',
    schema: { type: 'integer', minimum: 1, maximum: 100 },
  },
  { name: 'search', in: 'query', schema: { type: 'string' } },
  {
    name: 'active',
    in: 'query',
    schema: { type: 'string', enum: ['true', 'false'] },
  },
  {
    name: 'sort',
    in: 'query',
    schema: {
      type: 'string',
      enum: ['name', '-name', 'createdAt', '-createdAt'],
    },
  },
];
const string = { type: 'string' };
const branchProperties = {
  name: string,
  code: string,
  address: string,
  operatingHours: string,
  deliveryZones: { type: 'array', items: string },
  deliveryEnabled: { type: 'boolean' },
  pickupEnabled: { type: 'boolean' },
  active: { type: 'boolean' },
};
const warehouseProperties = {
  branchId: string,
  name: string,
  code: string,
  address: string,
  active: { type: 'boolean' },
};
export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'BevFlow Foundation API',
    version: '1.0.0',
    description:
      'Phase 2. Authenticate with x-client-type: mobile to receive bearer tokens. Browser clients use HttpOnly cookies.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Login: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      Register: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: string,
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 12, maxLength: 72 },
          role: {
            type: 'string',
            enum: ['INDIVIDUAL_CUSTOMER', 'BUSINESS_CUSTOMER'],
          },
        },
      },
      Refresh: { type: 'object', properties: { refreshToken: string } },
      Organization: {
        type: 'object',
        required: ['name', 'email', 'address'],
        properties: {
          name: string,
          email: string,
          phone: string,
          address: string,
        },
      },
      Branch: {
        type: 'object',
        required: ['name', 'code', 'address', 'operatingHours'],
        properties: branchProperties,
      },
      BranchUpdate: { type: 'object', properties: branchProperties },
      Warehouse: {
        type: 'object',
        required: ['branchId', 'name', 'code', 'address'],
        properties: warehouseProperties,
      },
      WarehouseUpdate: {
        type: 'object',
        properties: {
          name: string,
          code: string,
          address: string,
          active: { type: 'boolean' },
        },
      },
      Employee: {
        type: 'object',
        required: ['name', 'email', 'password', 'role', 'branchIds'],
        properties: {
          name: string,
          email: string,
          password: { type: 'string', minLength: 12 },
          role: string,
          branchIds: { type: 'array', items: string },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Process liveness', responses: { 200: response } },
    },
    '/ready': {
      get: {
        summary: 'Database readiness',
        responses: {
          200: response,
          503: { description: 'Database unavailable' },
        },
      },
    },
    '/auth/login': {
      post: {
        ...protectedOperation('Sign in', 'Login'),
        security: [],
        parameters: [
          {
            name: 'x-client-type',
            in: 'header',
            schema: { type: 'string', enum: ['mobile'] },
          },
        ],
      },
    },
    '/auth/register': {
      post: {
        ...protectedOperation(
          'Register a customer (no wholesale or credit approval)',
          'Register',
        ),
        security: [],
        parameters: [
          {
            name: 'x-client-type',
            in: 'header',
            schema: { type: 'string', enum: ['mobile'] },
          },
        ],
      },
    },
    '/auth/refresh': {
      post: {
        ...protectedOperation('Rotate refresh token', 'Refresh'),
        security: [],
        parameters: [
          {
            name: 'x-client-type',
            in: 'header',
            schema: { type: 'string', enum: ['mobile'] },
          },
        ],
      },
    },
    '/auth/logout': {
      post: {
        ...protectedOperation('Revoke refresh session family', 'Refresh'),
        security: [],
      },
    },
    '/auth/me': { get: protectedOperation('Current user and permissions') },
    '/organizations': {
      get: protectedOperation('Read organization'),
      put: protectedOperation('Update organization', 'Organization'),
    },
    '/branches': {
      get: {
        ...protectedOperation('List accessible branches'),
        parameters: listParameters,
      },
      post: protectedOperation('Create branch', 'Branch'),
    },
    '/branches/{id}': {
      parameters: [idParameter],
      get: protectedOperation('Read scoped branch'),
      patch: protectedOperation('Update scoped branch', 'BranchUpdate'),
    },
    '/warehouses': {
      get: {
        ...protectedOperation('List scoped warehouses'),
        parameters: [
          ...listParameters,
          { name: 'branchId', in: 'query', schema: string },
        ],
      },
      post: protectedOperation('Create warehouse', 'Warehouse'),
    },
    '/warehouses/{id}': {
      parameters: [idParameter],
      patch: protectedOperation('Update scoped warehouse', 'WarehouseUpdate'),
    },
    '/employees': {
      get: {
        ...protectedOperation('List scoped employees'),
        parameters: listParameters,
      },
      post: protectedOperation(
        'Create employee (super admin only)',
        'Employee',
      ),
    },
    '/roles': { get: protectedOperation('List role grants') },
    '/permissions': { get: protectedOperation('List permissions') },
    '/audit-logs': {
      get: {
        ...protectedOperation('List immutable audit records'),
        parameters: listParameters,
      },
    },
  },
};

function stockOperation(kind, schema, permission) {
  const name = kind.replaceAll('-', '_');
  const json = z.toJSONSchema(schema, {
    io: 'input',
    target: 'openapi-3.0',
    unrepresentable: 'any',
  });
  delete json.$schema;
  openapi.components.schemas[name] = json;
  return protectedOperation(permission + ' ? ' + kind, name);
}
for (const [kind, [read, post, patch]] of Object.entries(policy)) {
  const params = listParameters.slice(0, 3);
  openapi.paths['/' + kind] = {
    get: { ...protectedOperation(read + ' ? ' + kind), parameters: params },
  };
  if (post)
    openapi.paths['/' + kind].post = stockOperation(kind, create[kind], post);
  if (patch)
    openapi.paths['/' + kind + '/{id}'] = {
      parameters: [idParameter],
      patch: stockOperation(
        kind + '-update',
        updates[kind] ??
          (kind === 'production-batches' ? inspection : decision),
        patch,
      ),
    };
}
openapi.paths['/prices/quote'] = {
  get: {
    ...protectedOperation('Effective pack price in kobo'),
    parameters: Object.keys(quote.shape).map((name) => ({
      name,
      in: 'query',
      required: true,
      schema: { type: name === 'packs' ? 'integer' : 'string' },
    })),
  },
};
openapi.paths['/stock-transfers/destinations'] = {
  get: protectedOperation('Active destination warehouse names and codes'),
};
