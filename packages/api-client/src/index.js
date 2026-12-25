import axios from 'axios';
export function createApiClient(baseURL) {
  const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15000,
  });
  let refreshing;
  api.interceptors.response.use(
    (r) => r,
    async (error) => {
      const request = error.config;
      if (
        error.response?.status === 401 &&
        request &&
        !request._retry &&
        (!request.url?.startsWith('/auth/') || request.url === '/auth/me')
      ) {
        request._retry = true;
        refreshing ??= api.post('/auth/refresh', {}).finally(() => {
          refreshing = undefined;
        });
        await refreshing;
        return api(request);
      }
      return Promise.reject(error);
    },
  );
  return api;
}
export function apiError(error) {
  return axios.isAxiosError(error)
    ? (error.response?.data?.error?.message ??
        'Unable to connect. Check your connection and try again.')
    : 'Something went wrong. Please try again.';
}

export function createWebApi(client = createApiClient('/api/v1')) {
  return {
    currentUser: async () => (await client.get('/auth/me')).data.data,
    login: (values) => client.post('/auth/login', values),
    register: (values) => client.post('/auth/register', values),
    logout: () => client.post('/auth/logout', {}),
  };
}
