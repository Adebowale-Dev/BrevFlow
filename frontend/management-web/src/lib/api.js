import { createApiClient, createWebApi } from '@bevflow/api-client';
const client = createApiClient('/api/v1');
export { apiError } from '@bevflow/api-client';

export const api = {
  ...createWebApi(client),
  organization: async () => (await client.get('/organizations')).data.data,
  list: async (resource, params) =>
    (await client.get('/' + resource, { params })).data,
  async options(resource) {
    const rows = [];
    for (let page = 1; ; page++) {
      const { data, meta } = await api.list(resource, { page, limit: 100 });
      rows.push(...data);
      if (!data.length || rows.length >= meta.total) return rows;
    }
  },
  save(resource, body, id) {
    if (resource === 'organizations') return client.put('/organizations', body);
    return id
      ? client.patch('/' + resource + '/' + id, body)
      : client.post('/' + resource, body);
  },
};
