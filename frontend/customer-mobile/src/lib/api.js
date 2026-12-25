import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', 'x-client-type': 'mobile' },
});
let accessToken;
let memoryRefresh = null;
let refreshing;
const read = () =>
  Platform.OS === 'web'
    ? Promise.resolve(memoryRefresh)
    : SecureStore.getItemAsync('bevflow.refresh');
async function store(value) {
  if (Platform.OS === 'web') {
    memoryRefresh = value;
    return;
  }
  if (value) await SecureStore.setItemAsync('bevflow.refresh', value);
  else await SecureStore.deleteItemAsync('bevflow.refresh');
}
export async function acceptSession(data) {
  await store(data.refreshToken);
  accessToken = data.accessToken;
}
export async function restoreSession() {
  const token = await read();
  if (!token) throw Error('No session');
  try {
    const response = await api.post('/auth/refresh', { refreshToken: token });
    await acceptSession(response.data.data);
  } catch (error) {
    accessToken = undefined;
    await store(null);
    throw error;
  }
}
export async function signOut() {
  const token = await read();
  try {
    if (token) await api.post('/auth/logout', { refreshToken: token });
  } finally {
    accessToken = undefined;
    await store(null);
  }
}
api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = 'Bearer ' + accessToken;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (
      error.response?.status === 401 &&
      request &&
      !request._retry &&
      (!request.url?.startsWith('/auth/') || request.url === '/auth/me')
    ) {
      request._retry = true;
      refreshing ??= restoreSession().finally(() => {
        refreshing = undefined;
      });
      await refreshing;
      return api(request);
    }
    throw error;
  },
);
export function errorMessage(error) {
  return axios.isAxiosError(error)
    ? (error.response?.data?.error?.message ??
        'Cannot reach BevFlow. Check your connection.')
    : 'Please sign in to continue.';
}
export default api;

export const currentUser = async () => (await api.get('/auth/me')).data.data;
export async function signIn(values, register = false) {
  const {
    data: { data },
  } = await api.post(register ? '/auth/register' : '/auth/login', values);
  if (!['INDIVIDUAL_CUSTOMER', 'BUSINESS_CUSTOMER'].includes(data.user.role)) {
    await api.post('/auth/logout', { refreshToken: data.refreshToken });
    return false;
  }
  await acceptSession(data);
  return true;
}
